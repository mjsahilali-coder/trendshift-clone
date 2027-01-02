import { API_BASE_URL } from "./http";

const REPORT_COOLDOWN_MS = 15_000;

let installed = false;
let lastReportAt = 0;

type ClientErrorInput = {
  message: string;
  stack?: string;
  source?: string;
};

export function reportClientError(input: ClientErrorInput): void {
  if (!import.meta.env.PROD || typeof window === "undefined") return;

  const now = Date.now();
  if (now - lastReportAt < REPORT_COOLDOWN_MS) return;
  lastReportAt = now;

  try {
    const body = JSON.stringify({
      message: input.message.slice(0, 2000),
      stack: input.stack ? input.stack.slice(0, 6000) : null,
      source: (input.source ?? "web").slice(0, 40),
      path: window.location.pathname.slice(0, 300),
      url: window.location.href.slice(0, 500),
    });

    void fetch(`${API_BASE_URL}/client-errors`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body,
      keepalive: true,
    }).catch(() => {});
  } catch {
    // Error reporting must never affect the app.
  }
}

export function installGlobalErrorReporting(): void {
  if (installed || typeof window === "undefined") return;
  installed = true;

  window.addEventListener("error", (event) => {
    const error = event.error;
    reportClientError({
      message: event.message || (error instanceof Error ? error.message : "Unknown error"),
      stack: error instanceof Error ? error.stack : undefined,
      source: "window",
    });
  });

  window.addEventListener("unhandledrejection", (event) => {
    const reason: unknown = event.reason;
    const error = reason instanceof Error ? reason : null;
    reportClientError({
      message: error?.message ?? (typeof reason === "string" ? reason : "Unhandled promise rejection"),
      stack: error?.stack,
      source: "promise",
    });
  });
}
