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
      className="animate-fade-in-fast fixed inset-0 z-50 flex items-start justify-center bg-black/50 p-4 pt-16 backdrop-blur-md"
      onClick={() => setSearchOpen(false)}
    >
      <div
        className="surface-card bg-card shadow-overlay animate-modal-in w-full max-w-2xl overflow-hidden rounded-[1.75rem]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="border-border/60 flex items-center gap-3 border-b px-5 py-4">
          <span className="bg-primary/10 text-primary grid size-9 shrink-0 place-items-center rounded-xl">
            <Search className="size-4" />
          </span>
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={
              searchMode === "ai"
                ? "Ask AI: e.g. open-source alternatives to Retool for internal dashboards..."
                : "Search repositories, developers..."
            }
            className="text-foreground placeholder:text-muted-foreground/75 w-full bg-transparent text-[15px] outline-none"
          />
          {loading && <Loader2 className="text-primary size-4 shrink-0 animate-spin" />}
          <button
            type="button"
            onClick={() => setSearchOpen(false)}
            className="text-muted-foreground hover:bg-resting hover:text-foreground focus-ring shrink-0 rounded-xl p-2 transition-colors outline-none"
            aria-label="Close search"
          >
            <X className="size-4" />
          </button>
        </div>

        <div className="max-h-[440px] space-y-1 overflow-y-auto p-2">
          {results.length === 0 && !loading ? (
            <div className="text-muted-foreground p-10 text-center text-sm">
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
                className="hover:bg-resting/75 group flex w-full items-start justify-between gap-4 rounded-xl px-3.5 py-3 text-left transition-colors"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="text-foreground group-hover:text-primary truncate text-sm font-semibold tracking-[-0.01em] transition-colors">
                      {repo.fullName}
                    </span>
                    {repo.language && (
                      <span className="bg-primary/10 text-primary rounded-full px-2 py-0.5 text-[10px] font-semibold">
                        {repo.language}
                      </span>
                    )}
                  </div>
                  <p className="text-muted-foreground mt-1 line-clamp-1 text-xs leading-relaxed">
                    {repo.description || "No description"}
                  </p>
                </div>
                <div className="text-foreground flex shrink-0 items-center gap-1 rounded-full bg-amber-500/10 px-2.5 py-1 text-xs font-semibold tabular-nums text-amber-700 dark:text-amber-300">
                  <Star className="size-3.5 fill-current" />
                  <span>{repo.starsFormatted}</span>
                </div>
              </button>
            ))
          )}
        </div>

        <div className="border-border/60 bg-resting/50 text-muted-foreground flex items-center justify-between border-t px-5 py-2.5 text-xs">
          <span>Live data from Trendshift &amp; GitHub Search API</span>
          <span className="border-border/70 bg-card text-muted-foreground rounded-full border px-2 py-0.5 font-mono text-[10px]">
            ESC to close
          </span>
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
      className="animate-fade-in-fast fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-md"
      onClick={() => {
        setSubmitOpen(false);
        setSubmitted(null);
      }}
    >
      <div
        className="surface-card bg-card shadow-overlay animate-modal-in w-full max-w-md rounded-[1.75rem] p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span className="bg-primary/10 text-primary grid size-9 place-items-center rounded-xl">
              <Plus className="size-4.5" />
            </span>
            <h3 className="text-foreground text-base font-semibold tracking-[-0.015em]">
              Submit repository
            </h3>
          </div>
          <button
            type="button"
            onClick={() => {
              setSubmitOpen(false);
              setSubmitted(null);
            }}
            className="text-muted-foreground hover:bg-resting hover:text-foreground focus-ring rounded-xl p-2 transition-colors outline-none"
          >
            <X className="size-4" />
          </button>
        </div>
        <p className="text-muted-foreground mt-3 text-xs leading-relaxed">
          Enter any public GitHub repository (<span className="font-mono">owner/repo</span> or full URL) to index its live stats into your feed.
        </p>

        <form onSubmit={handleSubmit} className="mt-4 space-y-3">
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="e.g. vercel/next.js or https://github.com/owner/repo"
            className="focus-ring border-border/70 bg-background/70 text-foreground placeholder:text-muted-foreground/75 focus:border-primary/50 w-full rounded-xl border px-3.5 py-2.5 text-sm outline-none transition-colors"
            required
          />
          {error && <p className="text-xs text-red-500">{error}</p>}
          {submitted && (
            <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs">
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
                  className="text-muted-foreground hover:text-foreground inline-flex items-center gap-1"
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
              className="btn-ghost h-10 rounded-xl px-4 text-xs font-semibold"
            >
              Close
            </button>
            <button
              type="submit"
              disabled={loading}
              className="btn-primary inline-flex h-10 items-center gap-1.5 rounded-xl px-4 text-xs font-semibold disabled:opacity-60"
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

  const inputClass =
    "focus-ring border-border/70 bg-background/75 text-foreground placeholder:text-muted-foreground/70 focus:border-primary/45 h-11 w-full rounded-xl border px-3.5 text-sm outline-none transition-colors";

  return (
    <div
      className="animate-fade-in-fast fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-md"
      onClick={() => setSignInOpen(false)}
    >
      <div
        className="surface-card bg-card shadow-overlay animate-modal-in w-full max-w-md rounded-[1.75rem] p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="from-primary to-primary/70 grid size-10 shrink-0 place-items-center rounded-2xl bg-gradient-to-br text-white shadow-[0_10px_22px_-12px_hsl(var(--primary)/0.9)]">
              <Github className="size-4.5" />
            </span>
            <div>
              <h3 className="text-base leading-tight font-semibold tracking-[-0.015em] text-foreground">
                Sign in to Trendshift
              </h3>
              <p className="text-muted-foreground mt-0.5 text-xs">
                Sync likes, bookmarks and submissions
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setSignInOpen(false)}
            className="text-muted-foreground hover:bg-resting hover:text-foreground focus-ring rounded-xl p-2 transition-colors outline-none"
            aria-label="Close sign in"
          >
            <X className="size-4" />
          </button>
        </div>

        <div className="border-border/70 bg-resting/70 mt-5 grid grid-cols-2 gap-1 rounded-xl border p-1 text-[13px]">
          <button
            type="button"
            onClick={() => {
              setMode("github");
              setError(null);
            }}
            className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2 font-semibold transition-all ${
              mode === "github"
                ? "bg-card text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <Github className="size-4" />
            <span>GitHub</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("email");
              setError(null);
            }}
            className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2 font-semibold transition-all ${
              mode === "email"
                ? "bg-card text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <Mail className="size-4" />
            <span>Email</span>
          </button>
        </div>

        <form onSubmit={handleSignIn} className="mt-4 flex flex-col gap-3">
          {mode === "github" ? (
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-foreground">
                GitHub username
              </label>
              <input
                autoFocus
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="e.g. torvalds"
                className={inputClass}
                required
              />
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              <div className="border-border/70 bg-resting/70 grid grid-cols-2 gap-1 rounded-xl border p-1 text-xs">
                <button
                  type="button"
                  onClick={() => {
                    setEmailAction("register");
                    setError(null);
                  }}
                  className={`rounded-lg py-1.5 font-semibold transition-all ${
                    emailAction === "register"
                      ? "bg-card text-foreground shadow-sm"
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
                  className={`rounded-lg py-1.5 font-semibold transition-all ${
                    emailAction === "login"
                      ? "bg-card text-foreground shadow-sm"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  Sign in
                </button>
              </div>
              {emailAction === "register" && (
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-foreground">
                    Name
                  </label>
                  <input
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Your name"
                    className={inputClass}
                    required
                  />
                </div>
              )}
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-foreground">
                  Email address
                </label>
                <input
                  autoFocus
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className={inputClass}
                  required
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-foreground">
                  Password
                </label>
                <input
                  type="password"
                  minLength={8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 8 characters"
                  className={inputClass}
                  required
                />
              </div>
              {emailAction === "register" && (
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-foreground">
                    Confirm password
                  </label>
                  <input
                    type="password"
                    minLength={8}
                    value={passwordConfirm}
                    onChange={(e) => setPasswordConfirm(e.target.value)}
                    placeholder="Repeat password"
                    className={inputClass}
                    required
                  />
                </div>
              )}
            </div>
          )}

          {error && (
            <p className="rounded-xl border border-red-500/25 bg-red-500/10 px-3 py-2 text-xs text-red-700 dark:text-red-300">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="btn-primary focus-ring mt-1 inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl text-sm font-semibold outline-none disabled:opacity-60"
          >
            {loading && <Loader2 className="size-4 animate-spin" />}
            <span>{mode === "github" ? "Continue with GitHub" : "Continue with Email"}</span>
          </button>
        </form>
        <p className="text-muted-foreground mt-3 text-center text-[11px]">
          By continuing you agree to our Terms and Privacy Policy.
        </p>
      </div>
    </div>
  );
}
