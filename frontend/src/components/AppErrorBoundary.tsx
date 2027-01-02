import React from "react";
import { reportClientError } from "@/services/errorReporting";

const CHUNK_RELOAD_KEY = "ts_chunk_reload_at";
const CHUNK_RELOAD_COOLDOWN_MS = 30_000;

export function isChunkLoadError(error: unknown): boolean {
  const message =
    error instanceof Error
      ? `${error.name} ${error.message}`
      : String(error ?? "");
  return /dynamically imported module|importing a module script failed|loading chunk|chunkloaderror|unable to preload/i.test(
    message
  );
}

export function reloadOnceForChunkError(): boolean {
  try {
    const last = Number(sessionStorage.getItem(CHUNK_RELOAD_KEY) ?? "0");
    if (Number.isFinite(last) && Date.now() - last < CHUNK_RELOAD_COOLDOWN_MS) {
      return false;
    }
    sessionStorage.setItem(CHUNK_RELOAD_KEY, String(Date.now()));
  } catch {
    // Storage unavailable: still allow a reload, the cooldown just cannot persist.
  }
  return true;
}

type AppErrorBoundaryProps = {
  children: React.ReactNode;
};

type AppErrorBoundaryState = {
  error: Error | null;
};

export class AppErrorBoundary extends React.Component<
  AppErrorBoundaryProps,
  AppErrorBoundaryState
> {
  state: AppErrorBoundaryState = { error: null };

  static getDerivedStateFromError(error: unknown): AppErrorBoundaryState {
    return {
      error: error instanceof Error ? error : new Error(String(error)),
    };
  }

  componentDidCatch(error: unknown): void {
    reportClientError({
      message: error instanceof Error ? error.message : String(error),
      stack: error instanceof Error ? error.stack : undefined,
      source: "error-boundary",
    });
    if (isChunkLoadError(error) && reloadOnceForChunkError()) {
      window.location.reload();
    }
  }

  render() {
    const { error } = this.state;
    if (!error) return this.props.children;

    const chunkError = isChunkLoadError(error);

    return (
      <div className="bg-field text-foreground grid min-h-screen place-items-center px-4">
        <div className="max-w-md text-center">
          <p className="text-muted-foreground text-xs font-bold tracking-[0.22em] uppercase">
            Trendshift
          </p>
          <h1 className="font-display mt-3 text-2xl">
            This page could not be loaded
          </h1>
          <p className="text-muted-foreground mt-2 text-sm">
            {chunkError
              ? "A new version of the site may have been released. Reload to load the latest build."
              : "Something went wrong while rendering this page. Reload to try again."}
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="bg-primary text-primary-foreground focus-ring mt-6 inline-flex h-10 items-center justify-center rounded-xl px-5 text-sm font-semibold outline-none"
          >
            Reload page
          </button>
        </div>
      </div>
    );
  }
}
