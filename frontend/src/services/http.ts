export const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL || "http://localhost:8000/api"
).replace(/\/+$/, "");

const WAKE_RETRY_WINDOW_MS = 95_000;
const WAKE_RETRY_DELAY_MS = 3_000;
const KEEP_ALIVE_INTERVAL_MS = 10 * 60 * 1000;

function wakeEndpoint(): string | null {
  try {
    const host = new URL(API_BASE_URL).hostname;
    if (host.endsWith(".containers.snapdeploy.app")) {
      const subdomain = host.split(".")[0];
      return `https://snapdeploy.dev/api/public/wake/${subdomain}`;
    }
  } catch {
    // Non-URL or relative base: no wake endpoint.
  }
  return null;
}

let authToken: string | null = null;

export function setAuthToken(token: string | null): void {
  authToken = token;
}

function shouldIncludeCredentials(): boolean {
  if (typeof window === "undefined") return false;
  try {
    const api = new URL(API_BASE_URL, window.location.origin);
    if (api.origin === window.location.origin) return true;
    const loopback = new Set(["localhost", "127.0.0.1", "[::1]"]);
    return loopback.has(api.hostname) && loopback.has(window.location.hostname);
  } catch {
    return false;
  }
}

const INCLUDE_CREDENTIALS = shouldIncludeCredentials();

let lastWakeAt = 0;

function triggerWake(): void {
  const url = wakeEndpoint();
  const now = Date.now();
  if (!url || now - lastWakeAt < 15_000) return;
  lastWakeAt = now;
  try {
    void fetch(url, { method: "POST", mode: "no-cors", keepalive: true });
  } catch {
    // Best effort: the retry loop will surface any failure.
  }
}

if (typeof window !== "undefined" && wakeEndpoint()) {
  window.setInterval(() => {
    if (document.visibilityState === "visible") {
      void fetch(`${API_BASE_URL}/health`, { cache: "no-store" }).catch(() => {});
    }
  }, KEEP_ALIVE_INTERVAL_MS);
}

export class ApiError extends Error {
  status: number;
  payload: unknown;

  constructor(status: number, message: string, payload: unknown = null) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.payload = payload;
  }
}

async function requestWithWake(
  path: string,
  init: RequestInit
): Promise<Response> {
  const canWaitForWake = wakeEndpoint() !== null;
  const startedAt = Date.now();
  const method = (init.method ?? "GET").toUpperCase();
  const isSafeMethod = method === "GET" || method === "HEAD";

  for (;;) {
    if (init.signal?.aborted) {
      throw new DOMException("Aborted", "AbortError");
    }

    const headers = new Headers(init.headers);
    if (!headers.has("Accept")) headers.set("Accept", "application/json");
    if (init.body && !headers.has("Content-Type")) {
      headers.set("Content-Type", "application/json");
    }
    if (authToken && !headers.has("Authorization")) {
      headers.set("Authorization", `Bearer ${authToken}`);
    }

    let response: Response | null = null;
    try {
      response = await fetch(`${API_BASE_URL}${path}`, {
        ...init,
        credentials: INCLUDE_CREDENTIALS ? "include" : "omit",
        headers,
      });
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") {
        throw error;
      }
    }

    if (response && response.status !== 503) {
      return response;
    }

    // A network failure on an unsafe method might already have reached the
    // server, so only 503 responses (request never processed) are retried there.
    const canRetry = response !== null || isSafeMethod;
    if (canRetry && canWaitForWake && Date.now() - startedAt < WAKE_RETRY_WINDOW_MS) {
      triggerWake();
      await new Promise((resolve) => setTimeout(resolve, WAKE_RETRY_DELAY_MS));
      continue;
    }

    if (response) {
      return response;
    }

    triggerWake();
    throw new ApiError(
      0,
      "Could not connect to the Trendshift API. Make sure the Laravel backend is running.",
      null
    );
  }
}

export async function apiRequest<T>(
  path: string,
  init: RequestInit = {}
): Promise<T> {
  const response = await requestWithWake(path, init);

  const raw = await response.text();
  let payload: unknown = null;
  if (raw) {
    try {
      payload = JSON.parse(raw);
    } catch {
      payload = null;
    }
  }

  if (!response.ok) {
    const data = payload as { error?: unknown; message?: unknown } | null;
    const message =
      (typeof data?.error === "string" && data.error) ||
      (typeof data?.message === "string" && data.message) ||
      `Request failed with status ${response.status}`;
    throw new ApiError(response.status, message, payload);
  }

  return payload as T;
}
