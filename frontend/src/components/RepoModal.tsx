import React, { useCallback, useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import { AlertCircle, Code2, Loader2, X } from "lucide-react";
import type { RepoDetailData } from "@/types/trendshift";
import { getRepoDetail } from "@/services/api";
import { useAppState } from "./AppStateProvider";
import { RepoDetailView } from "./RepoDetailView";

const FOCUSABLE_SELECTOR = [
  "a[href]",
  "button:not([disabled])",
  "input:not([disabled])",
  "select:not([disabled])",
  "textarea:not([disabled])",
  '[tabindex]:not([tabindex="-1"])',
].join(",");

function ModalSkeleton() {
  return (
    <div className="min-h-screen" role="status" aria-live="polite">
      <span className="sr-only">Loading repository details</span>
      <div className="mx-auto px-4 sm:px-6 lg:px-8 max-w-360 pt-12 sm:pt-16 pb-14 sm:pb-16">
        <div className="animate-pulse">
          <div className="bg-primary/10 h-6 w-72 max-w-full rounded-md sm:h-7.5" />
          <div className="mt-5 flex flex-wrap items-center gap-3">
            <div className="bg-resting h-8 w-32 rounded-md" />
            <div className="bg-resting h-8 w-14 rounded-md" />
            <div className="bg-resting h-8 w-14 rounded-md" />
          </div>
          <div className="mt-5 flex flex-wrap gap-x-6 gap-y-3">
            {Array.from({ length: 6 }).map((_, index) => (
              <div key={index} className="bg-resting h-4 w-24 rounded" />
            ))}
          </div>
        </div>
      </div>
      <div className="border-border/70 bg-accent/50 border-y">
        <div className="mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-16 max-w-360">
          <div className="animate-pulse">
            <div className="bg-primary/10 h-6 w-40 rounded-md" />
            <div className="bg-resting mt-2 h-4 w-80 max-w-full rounded" />
            <div className="bg-card border-border mt-6 rounded-lg border p-4 md:p-6">
              <div className="bg-resting h-5 w-48 rounded" />
              <div className="bg-resting mt-1.5 h-4 w-96 max-w-full rounded" />
              <div className="bg-resting mt-6 h-56 w-full rounded-md sm:h-64" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function ModalError({
  message,
  loading,
  onRetry,
  onClose,
}: {
  message: string;
  loading: boolean;
  onRetry: () => void;
  onClose: () => void;
}) {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center gap-2 px-4 py-16 text-center">
      <span className="bg-resting text-muted-foreground flex size-10 items-center justify-center rounded-full">
        <AlertCircle className="size-5" />
      </span>
      <p className="text-foreground mt-1 text-sm font-medium">
        {message === "Repository not found"
          ? "Repository not found"
          : "Could not load repository details"}
      </p>
      <p className="text-muted-foreground max-w-md text-sm">
        {message === "Repository not found"
          ? "This repository is not available in the live Trendshift or GitHub data."
          : message}
      </p>
      <div className="mt-3 flex items-center gap-2">
        <button
          type="button"
          onClick={onRetry}
          disabled={loading}
          className="focus-ring bg-primary text-primary-foreground hover:bg-primary-hover inline-flex h-9 items-center justify-center gap-2 rounded-md px-4 py-2 text-sm font-medium transition-colors disabled:pointer-events-none disabled:opacity-60"
        >
          {loading && <Loader2 className="size-4 animate-spin" />}
          Try again
        </button>
        <button
          type="button"
          onClick={onClose}
          className="focus-ring border-border bg-background hover:bg-accent inline-flex h-9 items-center justify-center rounded-md border px-4 py-2 text-sm font-medium transition-colors"
        >
          Close
        </button>
      </div>
    </div>
  );
}

export function RepoModalHost() {
  const {
    repoModalId,
    openRepoModal,
    closeRepoModal,
    isSearchOpen,
    isSubmitOpen,
    isSignInOpen,
  } = useAppState();
  const { pathname } = useLocation();

  const [detail, setDetail] = useState<RepoDetailData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [retryNonce, setRetryNonce] = useState(0);

  const cacheRef = useRef<Map<string, RepoDetailData>>(new Map());
  const panelRef = useRef<HTMLDivElement | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);
  const restoreFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (pathname) {
      closeRepoModal();
    }
  }, [pathname, closeRepoModal]);

  const handleClose = useCallback(() => {
    closeRepoModal();
  }, [closeRepoModal]);

  useEffect(() => {
    if (!repoModalId) return;
    let cancelled = false;
    const controller = new AbortController();
    const cached = cacheRef.current.get(repoModalId);
    setError(null);
    if (cached) {
      setDetail(cached);
      setLoading(false);
      return;
    }
    setDetail(null);
    setLoading(true);
    getRepoDetail(repoModalId, controller.signal)
      .then((data) => {
        if (!data) {
          throw new Error("Repository not found");
        }
        cacheRef.current.set(repoModalId, data);
        if (!cancelled) {
          setDetail(data);
          setLoading(false);
        }
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        if (err instanceof DOMException && err.name === "AbortError") return;
        setError(err instanceof Error ? err.message : "Failed to load repository details");
        setLoading(false);
      });
    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [repoModalId, retryNonce]);

  useEffect(() => {
    if (!repoModalId) return;
    scrollRef.current?.scrollTo({ top: 0 });
  }, [repoModalId]);

  useEffect(() => {
    if (!repoModalId) return;
    const body = document.body;
    const previousOverflow = body.style.overflow;
    const previousPaddingRight = body.style.paddingRight;
    const scrollbarWidth = window.innerWidth - document.documentElement.clientWidth;
    restoreFocusRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    body.style.overflow = "hidden";
    if (scrollbarWidth > 0) {
      body.style.paddingRight = `${scrollbarWidth}px`;
    }
    const focusTimer = window.setTimeout(() => {
      closeButtonRef.current?.focus({ preventScroll: true });
    }, 0);
    return () => {
      window.clearTimeout(focusTimer);
      body.style.overflow = previousOverflow;
      body.style.paddingRight = previousPaddingRight;
      restoreFocusRef.current?.focus?.({ preventScroll: true });
    };
  }, [repoModalId]);

  useEffect(() => {
    if (!repoModalId) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        if (isSearchOpen || isSubmitOpen || isSignInOpen) return;
        event.preventDefault();
        closeRepoModal();
        return;
      }
      if (event.key !== "Tab") return;
      const panel = panelRef.current;
      if (!panel) return;
      const focusables = Array.from(
        panel.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)
      ).filter(
        (element) =>
          element.offsetParent !== null ||
          element === document.activeElement ||
          element.getClientRects().length > 0
      );
      if (focusables.length === 0) {
        event.preventDefault();
        panel.focus();
        return;
      }
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      const active = document.activeElement;
      if (event.shiftKey) {
        if (active === first || !panel.contains(active)) {
          event.preventDefault();
          last.focus();
        }
      } else if (active === last || !panel.contains(active)) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [
    repoModalId,
    isSearchOpen,
    isSubmitOpen,
    isSignInOpen,
    closeRepoModal,
  ]);

  useEffect(() => {
    const onClickCapture = (event: MouseEvent) => {
      if (event.defaultPrevented) return;
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
        return;
      }
      const target = event.target;
      if (!(target instanceof Element)) return;
      const anchor = target.closest("a");
      if (!(anchor instanceof HTMLAnchorElement)) return;
      if (anchor.target && anchor.target !== "_self") return;
      if (anchor.hasAttribute("download")) return;
      const rawHref = anchor.getAttribute("href");
      if (!rawHref || rawHref.startsWith("#")) return;
      if (/^(?:mailto:|tel:|javascript:)/i.test(rawHref)) return;
      let url: URL;
      try {
        url = new URL(anchor.href, window.location.href);
      } catch {
        return;
      }
      if (url.origin !== window.location.origin) return;

      const repoMatch = url.pathname.match(/^\/repositories\/([^/]+)\/?$/);
      if (repoMatch) {
        event.preventDefault();
        event.stopPropagation();
        let id: string;
        try {
          id = decodeURIComponent(repoMatch[1]);
        } catch {
          id = repoMatch[1];
        }
        openRepoModal(id);
        return;
      }

      const panel = panelRef.current;
      if (panel && panel.contains(anchor)) {
        closeRepoModal();
      }
    };
    document.addEventListener("click", onClickCapture, true);
    return () => document.removeEventListener("click", onClickCapture, true);
  }, [openRepoModal, closeRepoModal]);

  if (!repoModalId) return null;

  const title = detail?.repo.fullName ?? (loading ? "Loading repository..." : "Repository details");

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-1.5 sm:p-4 md:p-6">
      <div
        aria-hidden
        className="bg-scrim/70 animate-fade-in-fast absolute inset-0 backdrop-blur-sm"
        onClick={handleClose}
      />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="repo-modal-title"
        tabIndex={-1}
        className="bg-field shadow-overlay animate-modal-in border-border relative flex h-[96dvh] max-h-[96dvh] w-[calc(100vw-0.75rem)] flex-col overflow-hidden rounded-xl border outline-none sm:h-[90vh] sm:max-h-[90vh] sm:w-[92vw] md:w-[90vw] md:max-w-[1600px]"
      >
        <header className="bg-field/95 border-border/70 relative z-20 flex h-12 shrink-0 items-center justify-between gap-3 border-b px-3 backdrop-blur sm:px-4">
          <div className="flex min-w-0 items-center gap-2">
            {detail?.repo.avatarUrl ? (
              <img
                src={detail.repo.avatarUrl}
                alt=""
                width={20}
                height={20}
                className="border-border bg-resting size-5 shrink-0 rounded-md border object-cover"
              />
            ) : (
              <span className="bg-resting text-muted-foreground hidden size-6 shrink-0 items-center justify-center rounded-md sm:inline-flex">
                <Code2 className="size-3.5" />
              </span>
            )}
            <h2
              id="repo-modal-title"
              className="text-foreground truncate text-sm font-semibold"
            >
              {title}
            </h2>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <span className="text-muted-foreground hidden font-mono text-[11px] sm:inline">
              ESC
            </span>
            <button
              ref={closeButtonRef}
              type="button"
              onClick={handleClose}
              aria-label="Close repository details"
              className="focus-ring text-muted-foreground hover:bg-accent hover:text-foreground inline-flex size-8 items-center justify-center rounded-md transition-colors outline-none"
            >
              <X className="size-4" />
            </button>
          </div>
        </header>
        <div
          ref={scrollRef}
          className="min-h-0 flex-1 overflow-y-auto overscroll-contain"
        >
          {loading ? (
            <ModalSkeleton />
          ) : error ? (
            <ModalError
              message={error}
              loading={loading}
              onRetry={() => setRetryNonce((value) => value + 1)}
              onClose={handleClose}
            />
          ) : detail ? (
            <RepoDetailView detail={detail} />
          ) : null}
        </div>
      </div>
    </div>
  );
}
