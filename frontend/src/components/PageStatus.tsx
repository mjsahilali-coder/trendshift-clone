import React from "react";
import { AlertCircle, Loader2 } from "lucide-react";

export function PageLoading({ label = "Loading live data..." }: { label?: string }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="bg-card text-card-foreground border-border flex items-center justify-center gap-2 rounded-lg border px-4 py-16 text-sm text-muted-foreground"
    >
      <Loader2 className="size-4 animate-spin text-primary" />
      <span>{label}</span>
    </div>
  );
}

export function PageError({
  message,
  onRetry,
}: {
  message: string;
  onRetry?: () => void;
}) {
  return (
    <div
      role="alert"
      className="bg-card text-card-foreground border-border flex flex-col items-center justify-center gap-2 rounded-lg border px-4 py-16 text-center"
    >
      <span className="bg-resting text-muted-foreground flex size-10 items-center justify-center rounded-full">
        <AlertCircle className="size-5" />
      </span>
      <p className="text-foreground mt-1 text-sm font-medium">
        Could not load live data
      </p>
      <p className="text-muted-foreground max-w-md text-sm">{message}</p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="focus-ring bg-primary text-primary-foreground hover:bg-primary-hover mt-3 inline-flex h-9 items-center justify-center gap-2 rounded-md px-4 py-2 text-sm font-medium transition-colors"
        >
          Try again
        </button>
      )}
    </div>
  );
}

export function MissingContent({
  title,
  message,
  backHref = "/",
  backLabel = "Back to trending",
}: {
  title: string;
  message: string;
  backHref?: string;
  backLabel?: string;
}) {
  return (
    <div className="mx-auto max-w-xl px-4 py-20 text-center sm:px-6">
      <h1 className="text-display text-balance">{title}</h1>
      <p className="text-muted-foreground mt-4 text-base leading-relaxed">{message}</p>
      <a
        href={backHref}
        className="bg-primary text-primary-foreground hover:bg-primary-hover focus-ring mt-7 inline-flex h-9 items-center justify-center rounded-md px-4 py-2 text-sm font-medium transition-colors"
      >
        {backLabel}
      </a>
    </div>
  );
}
