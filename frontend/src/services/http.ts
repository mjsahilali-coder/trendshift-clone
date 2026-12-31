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
  const method = (init.method || "GET").toUpperCase();
  const canWaitForWake =
    wakeEndpoint() !== null && (method === "GET" || method === "HEAD");
  const startedAt = Date.now();

  for (;;) {
    if (init.signal?.aborted) {
      throw new DOMException("Aborted", "AbortError");
    }

    let response: Response | null = null;
    try {
      response = await fetch(`${API_BASE_URL}${path}`, {
        ...init,
        credentials: "include",
        headers: {
          Accept: "application/json",
          ...(init.body ? { "Content-Type": "application/json" } : {}),
          ...(init.headers ?? {}),
        },
      });
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") {
        throw error;
      }
    }

    if (response && response.status !== 503) {
      return response;
    }

    if (canWaitForWake && Date.now() - startedAt < WAKE_RETRY_WINDOW_MS) {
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
