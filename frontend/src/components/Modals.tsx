import React, { useEffect, useState } from "react";
import { Search, Star, X, Plus, Loader2, ExternalLink, CheckCircle2, Github, Mail } from "lucide-react";
import { useAppState } from "./AppStateProvider";
import type { TrendingRepo } from "@/types/trendshift";
import { createInitialsAvatarUrl } from "@/lib/avatar";
import { authLogin, authRegister, searchRepositories, submitRepository } from "@/services/api";
import { lookupGithubUser } from "@/services/github";

export function SearchModal() {
  const { isSearchOpen, setSearchOpen, searchQuery: query, setSearchQuery: setQuery, searchMode, openRepoModal } =
    useAppState();
  const [results, setResults] = useState<TrendingRepo[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!isSearchOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSearchOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isSearchOpen, setSearchOpen]);

  useEffect(() => {
    if (!isSearchOpen) return;
    let cancelled = false;
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const matches = await searchRepositories(query);
        if (!cancelled) {
          setResults(matches);
        }
      } catch {
        // ignore
      } finally {
        if (!cancelled) setLoading(false);
      }
    }, 220);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [query, isSearchOpen]);

  if (!isSearchOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/45 p-4 pt-16 backdrop-blur-xs"
      onClick={() => setSearchOpen(false)}
    >
      <div
        className="w-full max-w-2xl overflow-hidden rounded-xl border bg-background shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 border-b px-4 py-3">
          <Search className="size-4 text-muted-foreground" />
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={
              searchMode === "ai"
                ? "Ask AI: e.g. open-source alternatives to Retool for internal dashboards..."
                : "Search repositories, developers..."
            }
            className="w-full bg-transparent text-sm text-foreground outline-none placeholder:text-muted-foreground"
          />
          {loading && <Loader2 className="size-4 animate-spin text-primary" />}
          <button
            type="button"
            onClick={() => setSearchOpen(false)}
            className="rounded-md p-1 text-muted-foreground hover:bg-accent hover:text-foreground"
            aria-label="Close search"
          >
            <X className="size-4" />
          </button>
        </div>

        <div className="max-h-[420px] overflow-y-auto divide-y">
          {results.length === 0 && !loading ? (
            <div className="p-8 text-center text-sm text-muted-foreground">
              No matching repositories found for &ldquo;{query}&rdquo;.
            </div>
          ) : (
            results.map((repo) => (
              <button
                key={`${repo.id}-${repo.fullName}`}
                type="button"
                onClick={() => {
                  setSearchOpen(false);
                  openRepoModal(repo.id);
                }}
                className="flex w-full items-start justify-between gap-4 px-4 py-3 text-left transition-colors hover:bg-accent/60"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="font-medium text-sm text-foreground truncate">
                      {repo.fullName}
                    </span>
                    {repo.language && (
                      <span className="rounded bg-resting px-1.5 py-0.5 text-[11px] text-muted-foreground">
                        {repo.language}
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 line-clamp-1 text-xs text-muted-foreground">
                    {repo.description || "No description"}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-1 text-xs font-medium text-foreground tabular-nums">
                  <Star className="size-3.5 text-amber-400 fill-amber-400" />
                  <span>{repo.starsFormatted}</span>
                </div>
              </button>
            ))
          )}
        </div>

        <div className="flex items-center justify-between border-t bg-resting/60 px-4 py-2 text-xs text-muted-foreground">
          <span>Live data from Trendshift &amp; GitHub Search API</span>
          <span className="font-mono">ESC to close</span>
        </div>
      </div>
    </div>
  );
}

export function SubmitRepoModal() {
  const { isSubmitOpen, setSubmitOpen, addSubmittedRepo, openRepoModal } = useAppState();
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState<TrendingRepo | null>(null);

  if (!isSubmitOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const repo = await submitRepository(input);
      addSubmittedRepo(repo);
      setSubmitted(repo);
      setInput("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to submit repository");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-xs"
      onClick={() => {
        setSubmitOpen(false);
        setSubmitted(null);
      }}
    >
      <div
        className="w-full max-w-md rounded-xl border bg-background p-5 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <h3 className="text-base font-semibold text-foreground">
            Submit repository
          </h3>
          <button
            type="button"
            onClick={() => {
              setSubmitOpen(false);
              setSubmitted(null);
            }}
            className="rounded-md p-1 text-muted-foreground hover:bg-accent"
          >
            <X className="size-4" />
          </button>
        </div>
        <p className="mt-1 text-xs text-muted-foreground">
          Enter any public GitHub repository (<span className="font-mono">owner/repo</span> or full URL) to index its live stats into your feed.
        </p>

        <form onSubmit={handleSubmit} className="mt-4 space-y-3">
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="e.g. vercel/next.js or https://github.com/owner/repo"
            className="w-full rounded-lg border bg-background px-3 py-2 text-sm text-foreground outline-none focus:border-primary"
            required
          />
          {error && <p className="text-xs text-red-500">{error}</p>}
          {submitted && (
            <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs">
              <div className="flex items-center gap-1.5 font-semibold text-emerald-700 dark:text-emerald-300">
                <CheckCircle2 className="size-4" />
                <span>Added {submitted.fullName} ({submitted.starsFormatted} stars)</span>
              </div>
              <div className="mt-1.5 flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    const repoId = submitted.id;
                    setSubmitOpen(false);
                    setSubmitted(null);
                    openRepoModal(repoId);
                  }}
                  className="text-primary focus-ring rounded-sm underline outline-none"
                >
                  View insights
                </button>
                <a
                  href={submitted.githubUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-muted-foreground hover:text-foreground"
                >
                  GitHub <ExternalLink className="size-3" />
                </a>
              </div>
            </div>
          )}
          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={() => setSubmitOpen(false)}
              className="rounded-lg border px-3 py-1.5 text-xs font-medium text-muted-foreground hover:bg-accent"
            >
              Close
            </button>
            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3.5 py-1.5 text-xs font-medium text-primary-foreground hover:bg-primary-hover disabled:opacity-60"
            >
              {loading ? <Loader2 className="size-3.5 animate-spin" /> : <Plus className="size-3.5" />}
              <span>Submit</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function SignInModal() {
  const { isSignInOpen, setSignInOpen, signIn } = useAppState();
  const [mode, setMode] = useState<"github" | "email">("email");
  const [emailAction, setEmailAction] = useState<"login" | "register">("register");
  const [username, setUsername] = useState("");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [passwordConfirm, setPasswordConfirm] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isSignInOpen) return null;

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      if (mode === "github") {
        const clean = username.trim().replace(/^@/, "");
        if (!clean) throw new Error("Please enter your GitHub username.");
        let avatarUrl = `https://github.com/${encodeURIComponent(clean)}.png?size=64`;
        let resolvedName = clean;
        try {
          const gh = await lookupGithubUser(clean);
          if (gh) {
            resolvedName = gh.login ?? clean;
            avatarUrl = gh.avatar_url ?? avatarUrl;
          }
        } catch {
          // fallback to github.com avatar URL
        }
        signIn({
          username: resolvedName,
          avatarUrl,
          provider: "github",
        });
      } else {
        const cleanEmail = email.trim();
        if (!cleanEmail.includes("@")) throw new Error("Please enter a valid email address.");
        const res =
          emailAction === "register"
            ? await authRegister({
                name: name.trim() || cleanEmail.split("@")[0],
                email: cleanEmail,
                password,
                password_confirmation: passwordConfirm,
              })
            : await authLogin({ email: cleanEmail, password });

        signIn({
          username: res.user.name,
          email: res.user.email,
          avatarUrl: createInitialsAvatarUrl(res.user.name),
          provider: "email",
          token: res.token,
          isAdmin: Boolean(res.user.is_admin),
        });
      }
      setUsername("");
      setName("");
      setEmail("");
      setPassword("");
      setPasswordConfirm("");
      setSignInOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Sign in failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-xs"
      onClick={() => setSignInOpen(false)}
    >
      <div
        className="w-full max-w-md rounded-xl border bg-background p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <h3 className="text-base font-semibold text-foreground">
            Sign in to Trendshift
          </h3>
          <button
            type="button"
            onClick={() => setSignInOpen(false)}
            className="rounded-md p-1 text-muted-foreground hover:bg-accent"
            aria-label="Close sign in"
          >
            <X className="size-4" />
          </button>
        </div>
        <p className="mt-1 text-xs text-muted-foreground">
          Sync your liked repositories, bookmarks, and submitted projects across sessions.
        </p>

        <div className="mt-4 grid grid-cols-2 gap-1 rounded-lg bg-resting p-1 text-xs">
          <button
            type="button"
            onClick={() => {
              setMode("github");
              setError(null);
            }}
            className={`inline-flex items-center justify-center gap-1.5 rounded-md py-1.5 font-medium transition-colors ${
              mode === "github"
                ? "bg-background text-foreground shadow-xs"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <Github className="size-3.5" />
            <span>GitHub</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("email");
              setError(null);
            }}
            className={`inline-flex items-center justify-center gap-1.5 rounded-md py-1.5 font-medium transition-colors ${
              mode === "email"
                ? "bg-background text-foreground shadow-xs"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <Mail className="size-3.5" />
            <span>Email</span>
          </button>
        </div>

        <form onSubmit={handleSignIn} className="mt-4 space-y-3">
          {mode === "github" ? (
            <div>
              <label className="mb-1 block text-xs font-medium text-foreground">
                GitHub username
              </label>
              <input
                autoFocus
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="e.g. torvalds"
                className="w-full rounded-lg border bg-background px-3 py-2 text-sm text-foreground outline-none focus:border-primary"
                required
              />
            </div>
          ) : (
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-1 rounded-md bg-resting p-1 text-xs">
                <button
                  type="button"
                  onClick={() => {
                    setEmailAction("register");
                    setError(null);
                  }}
                  className={`rounded py-1 font-medium transition-colors ${
                    emailAction === "register"
                      ? "bg-background text-foreground shadow-xs"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  Sign up
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setEmailAction("login");
                    setError(null);
                  }}
                  className={`rounded py-1 font-medium transition-colors ${
                    emailAction === "login"
                      ? "bg-background text-foreground shadow-xs"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  Sign in
                </button>
              </div>
              {emailAction === "register" && (
                <div>
                  <label className="mb-1 block text-xs font-medium text-foreground">
                    Name
                  </label>
                  <input
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Your name"
                    className="w-full rounded-lg border bg-background px-3 py-2 text-sm text-foreground outline-none focus:border-primary"
                    required
                  />
                </div>
              )}
              <div>
                <label className="mb-1 block text-xs font-medium text-foreground">
                  Email address
                </label>
                <input
                  autoFocus
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full rounded-lg border bg-background px-3 py-2 text-sm text-foreground outline-none focus:border-primary"
                  required
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-foreground">
                  Password
                </label>
                <input
                  type="password"
                  minLength={8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 8 characters"
                  className="w-full rounded-lg border bg-background px-3 py-2 text-sm text-foreground outline-none focus:border-primary"
                  required
                />
              </div>
              {emailAction === "register" && (
                <div>
                  <label className="mb-1 block text-xs font-medium text-foreground">
                    Confirm password
                  </label>
                  <input
                    type="password"
                    minLength={8}
                    value={passwordConfirm}
                    onChange={(e) => setPasswordConfirm(e.target.value)}
                    placeholder="Repeat password"
                    className="w-full rounded-lg border bg-background px-3 py-2 text-sm text-foreground outline-none focus:border-primary"
                    required
                  />
                </div>
              )}
            </div>
          )}

          {error && <p className="text-xs text-red-500">{error}</p>}

          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={() => setSignInOpen(false)}
              className="rounded-lg border px-3 py-1.5 text-xs font-medium text-muted-foreground hover:bg-accent"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-4 py-1.5 text-xs font-semibold text-primary-foreground hover:bg-primary-hover disabled:opacity-60"
            >
              {loading && <Loader2 className="size-3.5 animate-spin" />}
              <span>{mode === "github" ? "Continue with GitHub" : "Continue with Email"}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
