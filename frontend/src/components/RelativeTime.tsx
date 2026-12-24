import React, { useSyncExternalStore } from "react";
import { formatDistanceToNow } from "@/lib/relative-time";

let listeners = new Set<() => void>();
let timer: ReturnType<typeof setInterval> | null = null;

function subscribe(listener: () => void) {
  listeners.add(listener);
  if (timer === null) {
    timer = setInterval(() => {
      listeners.forEach((cb) => cb());
    }, 60_000);
  }
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0 && timer !== null) {
      clearInterval(timer);
      timer = null;
    }
  };
}

function getServerSnapshot(): number | null {
  return null;
}

export function RelativeTime({
  date,
  prefix,
  icon,
}: {
  date?: string | null;
  prefix?: string;
  icon?: React.ReactNode;
}) {
  const now = useSyncExternalStore<number | null>(
    subscribe,
    () => Date.now(),
    getServerSnapshot
  );
  const relative =
    date && now !== null ? formatDistanceToNow(date, now) : null;
  if (!date || !relative) return null;
  return (
    <div className="flex items-center gap-1">
      {icon}
      <span>
        {prefix}
        {relative}
      </span>
    </div>
  );
}
