import React from "react";
import { AlertCircle, ArrowRight, Loader2 } from "lucide-react";
import { Link } from "@/components/AppLink";

function SkeletonRows() {
  return (
    <div className="flex flex-col gap-3">
      {[0, 1, 2, 3].map((i) => (
        <div
          key={i}
          className="border-border/60 bg-card flex items-start gap-3.5 rounded-2xl border p-4 shadow-[0_1px_2px_hsl(var(--scrim)/0.03)]"
        >
          <div className="skeleton size-10 shrink-0 rounded-xl" />
          <div className="min-w-0 flex-1 space-y-2.5">
            <div className="flex items-center gap-2">
              <div
                className="skeleton h-4 rounded-full"
                style={{ width: `${38 + ((i * 13) % 24)}%` }}
              />
              <div className="skeleton h-5 w-20 rounded-full" />
            </div>
            <div className="skeleton h-3 w-full max-w-md rounded-full" />
            <div className="skeleton h-3 w-2/3 max-w-xs rounded-full" />
            <div className="flex gap-2 pt-1">
              <div className="skeleton h-6 w-14 rounded-full" />
              <div className="skeleton h-6 w-14 rounded-full" />
              <div className="skeleton h-6 w-20 rounded-full" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

export function PageLoading({ label = "Loading live data..." }: { label?: string }) {
  return (
    <div role="status" aria-live="polite" className="animate-fade-in-fast">
      <span className="sr-only">{label}</span>
      <div className="surface-card bg-card relative overflow-hidden rounded-[1.75rem] p-4 sm:p-6">
        <div className="flex items-center gap-3">
          <span className="bg-primary/10 text-primary grid size-10 shrink-0 place-items-center rounded-2xl">
            <Loader2 className="size-4 animate-spin" />
          </span>
          <div className="min-w-0 flex-1 space-y-2">
            <div className="skeleton h-5 w-48 rounded-full" />
            <div className="skeleton h-3 w-72 max-w-full rounded-full" />
          </div>
          <span className="text-muted-foreground hidden text-xs font-medium sm:block">
            {label}
          </span>
        </div>
        <div className="mt-6">
          <SkeletonRows />
        </div>
      </div>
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
      className="surface-card bg-card relative overflow-hidden rounded-[1.75rem] px-6 py-14 text-center"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-16 left-1/2 size-48 -translate-x-1/2 rounded-full bg-red-400/10 blur-3xl"
      />
      <div className="relative mx-auto flex max-w-md flex-col items-center">
        <span className="grid size-12 place-items-center rounded-2xl bg-red-500/10 text-red-600 dark:text-red-300">
          <AlertCircle className="size-5" />
        </span>
        <p className="font-display mt-4 text-2xl leading-none tracking-[-0.01em]">
          Could not load live data
        </p>
        <p className="text-muted-foreground mt-2.5 text-sm leading-relaxed">
          {message}
        </p>
        {onRetry && (
          <button
            type="button"
            onClick={onRetry}
            className="btn-primary focus-ring mt-5 inline-flex h-10 items-center justify-center gap-2 rounded-xl px-5 text-sm outline-none"
          >
            Try again
          </button>
        )}
      </div>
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
    <div className="surface-card bg-card mx-auto max-w-xl overflow-hidden rounded-[1.75rem] px-6 py-16 text-center">
      <span className="font-display text-primary text-6xl leading-none">404</span>
      <h1 className="font-display mt-3 text-3xl leading-tight tracking-[-0.01em]">
        {title}
      </h1>
      <p className="text-muted-foreground mx-auto mt-3 max-w-sm text-sm leading-relaxed">
        {message}
      </p>
      <Link
        href={backHref}
        className="btn-primary focus-ring mt-6 inline-flex h-10 items-center justify-center gap-2 rounded-xl px-5 text-sm outline-none"
      >
        {backLabel}
        <ArrowRight className="size-4" />
      </Link>
    </div>
  );
}
