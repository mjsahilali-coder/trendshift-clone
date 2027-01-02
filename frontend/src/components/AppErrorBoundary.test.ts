import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  isChunkLoadError,
  reloadOnceForChunkError,
} from "./AppErrorBoundary";

function memoryStorage(): Storage {
  const store = new Map<string, string>();
  return {
    get length() {
      return store.size;
    },
    clear: () => store.clear(),
    getItem: (key: string) => store.get(key) ?? null,
    key: (index: number) => Array.from(store.keys())[index] ?? null,
    removeItem: (key: string) => {
      store.delete(key);
    },
    setItem: (key: string, value: string) => {
      store.set(key, value);
    },
  };
}

describe("isChunkLoadError", () => {
  it("detects failed dynamic imports", () => {
    expect(
      isChunkLoadError(
        new TypeError(
          "Failed to fetch dynamically imported module: https://example.com/assets/LoginPage-abc.js"
        )
      )
    ).toBe(true);
    expect(
      isChunkLoadError(new Error("Importing a module script failed."))
    ).toBe(true);
    expect(isChunkLoadError(new Error("Loading chunk 42 failed"))).toBe(true);
    expect(isChunkLoadError(new Error("Unable to preload CSS for /a.css"))).toBe(
      true
    );
  });

  it("ignores ordinary runtime errors", () => {
    expect(isChunkLoadError(new Error("Cannot read properties of null"))).toBe(
      false
    );
    expect(isChunkLoadError(null)).toBe(false);
    expect(isChunkLoadError(undefined)).toBe(false);
  });
});

describe("reloadOnceForChunkError", () => {
  beforeEach(() => {
    vi.stubGlobal("sessionStorage", memoryStorage());
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  it("allows the first reload and blocks immediate repeats", () => {
    expect(reloadOnceForChunkError()).toBe(true);
    expect(reloadOnceForChunkError()).toBe(false);
  });

  it("allows another reload after the cooldown", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2027-01-02T10:00:00Z"));

    expect(reloadOnceForChunkError()).toBe(true);
    vi.advanceTimersByTime(31_000);
    expect(reloadOnceForChunkError()).toBe(true);
  });
});
