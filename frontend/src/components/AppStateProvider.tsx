import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  authLogout,
  getAuthUser,
  getSecurityScanOverview,
  toggleUserBookmark,
  toggleUserLike,
} from "@/services/api";
import { setAuthToken } from "@/services/http";
import type {
  SecurityScanOverviewResponse,
  SecurityScanOverviewScan,
  TrendingRepo,
} from "@/types/trendshift";
import { createInitialsAvatarUrl } from "@/lib/avatar";

export interface AuthUser {
  username: string;
  email?: string;
  avatarUrl: string;
  provider: "github" | "google" | "email";
  token?: string;
  isAdmin?: boolean;
}

export interface ScannerTarget {
  id?: string;
  fullName?: string;
  startNew?: boolean;
}

interface AppStateContextValue {
  likedIds: Record<string, boolean>;
  bookmarkedRepos: Record<string, TrendingRepo>;
  submittedRepos: TrendingRepo[];
  repositoryScans: Record<string, SecurityScanOverviewScan>;
  scanOverviewLoaded: boolean;
  refreshSecurityScanOverview: () => Promise<void>;
  toggleLike: (repoId: string) => void;
  toggleBookmark: (repo: TrendingRepo) => void;
  addSubmittedRepo: (repo: TrendingRepo) => void;
  isSearchOpen: boolean;
  setSearchOpen: (open: boolean) => void;
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  searchMode: "basic" | "ai";
  setSearchMode: (mode: "basic" | "ai") => void;
  isSubmitOpen: boolean;
  setSubmitOpen: (open: boolean) => void;
  isSignInOpen: boolean;
  setSignInOpen: (open: boolean) => void;
  user: AuthUser | null;
  signIn: (user: AuthUser) => void;
  signOut: () => void;
  theme: "light" | "dark";
  toggleTheme: () => void;
  repoModalId: string | null;
  openRepoModal: (id: string) => void;
  closeRepoModal: () => void;
  scannerTarget: ScannerTarget | null;
  openScanner: (target?: ScannerTarget) => void;
  closeScanner: () => void;
}

const AppStateContext = createContext<AppStateContextValue | null>(null);

export function AppStateProvider({ children }: { children: React.ReactNode }) {
  const [likedIds, setLikedIds] = useState<Record<string, boolean>>({});
  const [bookmarkedRepos, setBookmarkedRepos] = useState<Record<string, TrendingRepo>>({});
  const [submittedRepos, setSubmittedRepos] = useState<TrendingRepo[]>([]);
  const [isSearchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchMode, setSearchMode] = useState<"basic" | "ai">("basic");
  const [isSubmitOpen, setSubmitOpen] = useState(false);
  const [isSignInOpen, setSignInOpen] = useState(false);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [repoModalId, setRepoModalId] = useState<string | null>(null);
  const [scannerTarget, setScannerTarget] = useState<ScannerTarget | null>(null);
  const [scanOverview, setScanOverview] =
    useState<SecurityScanOverviewResponse | null>(null);
  const [scanOverviewLoaded, setScanOverviewLoaded] = useState(false);

  const scanOverviewInFlightRef = useRef(false);
  const scannerWasOpenRef = useRef(false);

  const refreshSecurityScanOverview = useCallback(async () => {
    if (scanOverviewInFlightRef.current) return;
    scanOverviewInFlightRef.current = true;
    try {
      const result = await getSecurityScanOverview();
      setScanOverview(result);
    } catch {
      // Keep the last known scan statuses when a refresh fails.
    } finally {
      scanOverviewInFlightRef.current = false;
      setScanOverviewLoaded(true);
    }
  }, []);

  const repositoryScans = useMemo(() => {
    const scans: Record<string, SecurityScanOverviewScan> = {};
    for (const repository of scanOverview?.repositories ?? []) {
      if (!repository.scan) continue;
      scans[String(repository.id)] = repository.scan;
      scans[repository.full_name.toLowerCase()] = repository.scan;
    }
    return scans;
  }, [scanOverview]);

  useEffect(() => {
    void refreshSecurityScanOverview();

    const refreshWhenVisible = () => {
      if (document.visibilityState === "visible") {
        void refreshSecurityScanOverview();
      }
    };

    document.addEventListener("visibilitychange", refreshWhenVisible);
    window.addEventListener("focus", refreshWhenVisible);
    return () => {
      document.removeEventListener("visibilitychange", refreshWhenVisible);
      window.removeEventListener("focus", refreshWhenVisible);
    };
  }, [refreshSecurityScanOverview]);

  const hasActiveScans = Boolean(
    scanOverview &&
      (scanOverview.summary.queued > 0 || scanOverview.summary.running > 0)
  );

  useEffect(() => {
    const timer = window.setInterval(
      () => {
        if (document.visibilityState === "visible") {
          void refreshSecurityScanOverview();
        }
      },
      hasActiveScans ? 4000 : 30000
    );
    return () => window.clearInterval(timer);
  }, [hasActiveScans, refreshSecurityScanOverview]);

  useEffect(() => {
    if (scannerTarget !== null) {
      scannerWasOpenRef.current = true;
      return;
    }
    if (scannerWasOpenRef.current) {
      scannerWasOpenRef.current = false;
      void refreshSecurityScanOverview();
    }
  }, [scannerTarget, refreshSecurityScanOverview]);

  useEffect(() => {
    let cancelled = false;

    async function restoreSession() {
      try {
        const savedLikes = localStorage.getItem("ts_likes");
        if (savedLikes) setLikedIds(JSON.parse(savedLikes));
        const savedBookmarks = localStorage.getItem("ts_bookmarks");
        if (savedBookmarks) setBookmarkedRepos(JSON.parse(savedBookmarks));
        const savedSubmitted = localStorage.getItem("ts_submitted");
        if (savedSubmitted) setSubmittedRepos(JSON.parse(savedSubmitted));
        const savedTheme = localStorage.getItem("ts_theme");
        if (savedTheme === "dark") {
          setTheme("dark");
          document.documentElement.classList.add("dark");
        }

        const savedToken = localStorage.getItem("ts_auth_token");
        if (savedToken) setAuthToken(savedToken);

        let res;
        try {
          res = await getAuthUser("");
        } catch (error) {
          if (!savedToken) throw error;
          setAuthToken(null);
          localStorage.removeItem("ts_auth_token");
          res = await getAuthUser("");
        }
        if (!cancelled) {
          setUser({
            username: res.user.name,
            email: res.user.email,
            avatarUrl: createInitialsAvatarUrl(res.user.name),
            provider: "email",
            token: savedToken ?? undefined,
            isAdmin: Boolean(res.user.is_admin),
          });
        }
      } catch {
        // No active session — user is not signed in
      }
    }

    restoreSession();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const toggleLike = (repoId: string) => {
    setLikedIds((prev) => {
      const next = { ...prev, [repoId]: !prev[repoId] };
      try {
        localStorage.setItem("ts_likes", JSON.stringify(next));
      } catch {}
      return next;
    });
    if (user) {
      toggleUserLike(user.token ?? "", repoId).catch(() => {});
    }
  };

  const toggleBookmark = (repo: TrendingRepo) => {
    setBookmarkedRepos((prev) => {
      const next = { ...prev };
      if (next[repo.id]) {
        delete next[repo.id];
      } else {
        next[repo.id] = repo;
      }
      try {
        localStorage.setItem("ts_bookmarks", JSON.stringify(next));
      } catch {}
      return next;
    });
    if (user) {
      toggleUserBookmark(user.token ?? "", repo.id).catch(() => {});
    }
  };

  const addSubmittedRepo = (repo: TrendingRepo) => {
    setSubmittedRepos((prev) => {
      const filtered = prev.filter((r) => r.fullName !== repo.fullName);
      const next = [repo, ...filtered];
      try {
        localStorage.setItem("ts_submitted", JSON.stringify(next));
      } catch {}
      return next;
    });
  };

  const signIn = (nextUser: AuthUser) => {
    setUser(nextUser);
    setAuthToken(nextUser.token ?? null);
    try {
      if (nextUser.token) {
        localStorage.setItem("ts_auth_token", nextUser.token);
      } else {
        localStorage.removeItem("ts_auth_token");
      }
      localStorage.setItem(
        "ts_user",
        JSON.stringify({
          username: nextUser.username,
          email: nextUser.email,
          avatarUrl: nextUser.avatarUrl,
          provider: nextUser.provider,
          isAdmin: Boolean(nextUser.isAdmin),
        })
      );
    } catch {}
  };

  const signOut = () => {
    if (user) {
      authLogout(user.token ?? "").catch(() => {});
    }
    setAuthToken(null);
    setUser(null);
    try {
      localStorage.removeItem("ts_user");
      localStorage.removeItem("ts_auth_token");
    } catch {}
  };

  const openRepoModal = useCallback((id: string) => {
    setSearchOpen(false);
    setSubmitOpen(false);
    setSignInOpen(false);
    setRepoModalId(id);
  }, []);

  const closeRepoModal = useCallback(() => {
    setRepoModalId(null);
  }, []);

  const openScanner = useCallback((target?: ScannerTarget) => {
    setSearchOpen(false);
    setSubmitOpen(false);
    setSignInOpen(false);
    setScannerTarget(target ?? {});
  }, []);

  const closeScanner = useCallback(() => {
    setScannerTarget(null);
  }, []);

  const toggleTheme = () => {
    setTheme((prev) => {
      const next = prev === "light" ? "dark" : "light";
      if (next === "dark") {
        document.documentElement.classList.add("dark");
      } else {
        document.documentElement.classList.remove("dark");
      }
      try {
        localStorage.setItem("ts_theme", next);
      } catch {}
      return next;
    });
  };

  return (
    <AppStateContext.Provider
      value={{
        likedIds,
        bookmarkedRepos,
        submittedRepos,
        repositoryScans,
        scanOverviewLoaded,
        refreshSecurityScanOverview,
        toggleLike,
        toggleBookmark,
        addSubmittedRepo,
        isSearchOpen,
        setSearchOpen,
        searchQuery,
        setSearchQuery,
        searchMode,
        setSearchMode,
        isSubmitOpen,
        setSubmitOpen,
        isSignInOpen,
        setSignInOpen,
        user,
        signIn,
        signOut,
        theme,
        toggleTheme,
        repoModalId,
        openRepoModal,
        closeRepoModal,
        scannerTarget,
        openScanner,
        closeScanner,
      }}
    >
      {children}
    </AppStateContext.Provider>
  );
}

export function useAppState() {
  const ctx = useContext(AppStateContext);
  if (!ctx) {
    throw new Error("useAppState must be used inside AppStateProvider");
  }
  return ctx;
}
