import React, { useState } from "react";
import { Link } from "@/components/AppLink";
import { useNavigate } from "react-router-dom";
import { Bot, Loader2, Radio, ShieldCheck, Sparkles, TrendingUp } from "lucide-react";
import { createInitialsAvatarUrl } from "@/lib/avatar";
import { authGoogle, authLogin, authRegister } from "@/services/api";
import { useAppState } from "./AppStateProvider";
import { TrendshiftLogoIcon } from "./Icons";

type GoogleTokenResponse = {
  access_token?: string;
  error?: string;
  error_description?: string;
};

type GoogleTokenError = {
  type?: string;
  message?: string;
};

type GoogleTokenClient = {
  requestAccessToken: (overrides?: { prompt?: string }) => void;
};

type GoogleIdentity = {
  accounts: {
    oauth2: {
      initTokenClient: (config: {
        client_id: string;
        scope: string;
        callback: (response: GoogleTokenResponse) => void;
        error_callback?: (error: GoogleTokenError) => void;
      }) => GoogleTokenClient;
    };
  };
};

declare global {
  interface Window {
    google?: GoogleIdentity;
  }
}

let googleScriptPromise: Promise<void> | null = null;

function loadGoogleIdentityScript(): Promise<void> {
  if (window.google?.accounts?.oauth2) return Promise.resolve();

  if (!googleScriptPromise) {
    googleScriptPromise = new Promise<void>((resolve, reject) => {
      const existing = document.querySelector<HTMLScriptElement>(
        'script[data-google-identity="true"]'
      );
      const script = existing ?? document.createElement("script");
      script.src = "https://accounts.google.com/gsi/client";
      script.async = true;
      script.defer = true;
      script.dataset.googleIdentity = "true";
      script.addEventListener("load", () => resolve());
      script.addEventListener("error", () => {
        googleScriptPromise = null;
        reject(new Error("Failed to load Google sign-in. Please try again."));
      });
      if (!existing) document.head.appendChild(script);
    });
  }

  return googleScriptPromise;
}

function GoogleLogo() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="size-4 shrink-0">
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47a5.53 5.53 0 0 1-2.4 3.63v3h3.86c2.26-2.09 3.56-5.17 3.56-8.87z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09A11.99 11.99 0 0 0 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.27 14.29a7.2 7.2 0 0 1 0-4.58V6.62H1.29a12 12 0 0 0 0 10.76l3.98-3.09z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.69 1.29 6.62l3.98 3.09C6.22 6.86 8.87 4.75 12 4.75z"
      />
    </svg>
  );
}

export function LoginForm() {
  const [authMode, setAuthMode] = useState<"login" | "register">("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [passwordConfirm, setPasswordConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const { signIn, openScanner } = useAppState();
  const navigate = useNavigate();

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const cleanEmail = email.trim();
    if (!cleanEmail) return;
    setSubmitting(true);
    try {
      const res =
        authMode === "register"
          ? await authRegister({
              name: name.trim() || cleanEmail.split("@")[0] || "User",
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
      navigate("/", { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Authentication failed");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleGoogle() {
    setError(null);
    const clientId = (import.meta.env.VITE_GOOGLE_CLIENT_ID || "").trim();
    if (!clientId) {
      setError(
        "Google sign-in is not configured yet. Please sign in or sign up with email and password."
      );
      return;
    }

    setSubmitting(true);
    try {
      await loadGoogleIdentityScript();
      const google = window.google;
      if (!google?.accounts?.oauth2) {
        throw new Error("Google sign-in failed to load. Please try again.");
      }

      const tokenClient = google.accounts.oauth2.initTokenClient({
        client_id: clientId,
        scope: "openid email profile",
        callback: async (response) => {
          if (response.error || !response.access_token) {
            setSubmitting(false);
            if (
              response.error !== "access_denied" &&
              response.error !== "popup_closed_by_user"
            ) {
              setError(
                response.error_description || "Google sign-in was cancelled."
              );
            }
            return;
          }

          try {
            const res = await authGoogle({
              access_token: response.access_token,
            });
            signIn({
              username: res.user.name,
              email: res.user.email,
              avatarUrl: createInitialsAvatarUrl(res.user.name),
              provider: "google",
              token: res.token,
              isAdmin: Boolean(res.user.is_admin),
            });
            navigate("/", { replace: true });
          } catch (err) {
            setError(
              err instanceof Error ? err.message : "Google sign-in failed"
            );
          } finally {
            setSubmitting(false);
          }
        },
        error_callback: (err) => {
          setSubmitting(false);
          if (err.type !== "popup_closed") {
            setError(err.message || "Google sign-in was cancelled.");
          }
        },
      });

      tokenClient.requestAccessToken({ prompt: "select_account" });
    } catch (err) {
      setSubmitting(false);
      setError(err instanceof Error ? err.message : "Google sign-in failed");
    }
  }

  return (
    <div className="relative flex min-h-screen flex-col overflow-hidden">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-32 -left-24 size-96 rounded-full bg-primary/15 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-1/3 -right-24 size-80 rounded-full bg-amber-300/20 blur-3xl"
      />

      <div className="relative z-10 flex items-center justify-between gap-3 px-4 pt-4 sm:px-6 sm:pt-5">
        <Link
          href="/"
          aria-label="Trendshift home"
          className="group inline-flex items-center gap-2.5"
        >
          <span className="from-primary relative grid size-10 shrink-0 place-items-center overflow-hidden rounded-[14px] bg-gradient-to-br via-emerald-600 to-emerald-700 text-white shadow-[0_12px_26px_-14px_hsl(var(--primary)/0.85)] transition-transform group-hover:scale-[1.04]">
            <TrendshiftLogoIcon className="size-6" />
            <span
              aria-hidden="true"
              className="absolute top-1.5 right-1.5 size-1.5 rounded-full bg-amber-300"
            />
          </span>
          <span className="flex flex-col leading-none">
            <span className="font-display text-[1.65rem] leading-none tracking-[-0.01em]">
              Trendshift
            </span>
            <span className="text-muted-foreground mt-1 text-[8px] font-bold tracking-[0.22em] uppercase">
              Open source radar
            </span>
          </span>
        </Link>
        <button
          type="button"
          onClick={() => openScanner()}
          className="focus-ring relative inline-flex h-9 items-center justify-center gap-1.5 overflow-hidden rounded-xl bg-[linear-gradient(135deg,#f59e0b,#ea580c_55%,#e11d48)] px-3.5 text-xs font-bold whitespace-nowrap text-white shadow-[0_10px_24px_-12px_rgba(234,88,12,0.8)] transition-all outline-none hover:-translate-y-0.5 hover:brightness-105"
        >
          <span
            aria-hidden="true"
            className="absolute inset-0 bg-[linear-gradient(120deg,rgba(255,255,255,0.28),transparent_45%)]"
          />
          <ShieldCheck className="relative size-3.5" />
          <span className="relative">
            <span className="hidden sm:inline">Security Scan</span>
            <span className="sm:hidden">Scan</span>
          </span>
        </button>
      </div>

      <main className="relative z-10 mx-auto grid w-full max-w-5xl flex-1 items-center gap-8 px-4 py-8 lg:grid-cols-[minmax(0,1fr)_25rem] lg:gap-12 lg:py-10">
        <section className="relative hidden overflow-hidden rounded-[2rem] bg-[linear-gradient(150deg,#0d2118,#143425_55%,#1b4630)] p-9 text-white shadow-[0_36px_80px_-44px_rgba(6,43,26,0.9)] lg:block xl:p-11">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-20 -right-16 size-64 rounded-full bg-emerald-300/15 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-24 -left-16 size-64 rounded-full bg-amber-300/15 blur-3xl"
          />
          <div className="relative">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/12 bg-white/6 px-3 py-1.5 text-[10px] font-bold tracking-[0.18em] text-emerald-100/85 uppercase backdrop-blur">
              <Sparkles className="size-3.5" />
              Trendshift Signal
            </span>
            <h1 className="mt-6 text-4xl leading-[1.06] font-bold tracking-[-0.04em] text-balance xl:text-[2.9rem]">
              Discover trends{" "}
              <span className="font-display font-normal text-emerald-300 italic">
                that matter
              </span>
            </h1>
            <p className="mt-4 max-w-md text-sm leading-relaxed text-white/65">
              A signal layer for building your own open-source trend analysis —
              live rankings, mentions radar and an AI assistant in one place.
            </p>

            <ul className="mt-8 flex flex-col gap-4">
              <li className="flex items-start gap-3">
                <span className="grid size-9 shrink-0 place-items-center rounded-xl border border-white/10 bg-white/8 text-emerald-200">
                  <TrendingUp className="size-4" />
                </span>
                <div>
                  <p className="text-sm font-semibold">Live momentum ranking</p>
                  <p className="mt-0.5 text-xs leading-relaxed text-white/55">
                    Daily, weekly, monthly and yearly GitHub trends in one feed
                  </p>
                </div>
              </li>
              <li className="flex items-start gap-3">
                <span className="grid size-9 shrink-0 place-items-center rounded-xl border border-white/10 bg-white/8 text-amber-200">
                  <Radio className="size-4" />
                </span>
                <div>
                  <p className="text-sm font-semibold">Mentions radar</p>
                  <p className="mt-0.5 text-xs leading-relaxed text-white/55">
                    Follow what builders are saying on X, Reddit and Hacker News
                  </p>
                </div>
              </li>
              <li className="flex items-start gap-3">
                <span className="grid size-9 shrink-0 place-items-center rounded-xl border border-white/10 bg-white/8 text-emerald-200">
                  <Bot className="size-4" />
                </span>
                <div>
                  <p className="text-sm font-semibold">AI assistant built in</p>
                  <p className="mt-0.5 text-xs leading-relaxed text-white/55">
                    Ask for repos, topics or stats without leaving the feed
                  </p>
                </div>
              </li>
            </ul>

            <div className="mt-9 flex items-center gap-2 text-[11px] font-medium text-emerald-100/70">
              <span className="relative flex size-1.5">
                <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-300/60" />
                <span className="relative inline-flex size-1.5 rounded-full bg-emerald-300" />
              </span>
              Live momentum, updated continuously
            </div>
          </div>
        </section>

        <section className="w-full">
          <div className="mb-6 lg:hidden">
            <h1 className="text-3xl leading-[1.08] font-bold tracking-[-0.04em] text-balance">
              Discover trends{" "}
              <span className="font-display text-primary font-normal italic">
                that matter
              </span>
            </h1>
            <p className="text-muted-foreground mt-2 text-sm leading-relaxed">
              A signal layer for building your own open-source trend analysis
            </p>
          </div>

          <div className="surface-card bg-card overflow-hidden rounded-[1.75rem] shadow-[0_1px_2px_hsl(var(--scrim)/0.04),0_32px_80px_-48px_hsl(var(--scrim)/0.4)]">
            <div className="p-6 sm:p-7">
              <div className="bg-resting mb-5 grid grid-cols-2 gap-1 rounded-2xl p-1 text-xs">
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode("login");
                    setError(null);
                  }}
                  className={`h-9 rounded-xl font-semibold transition-all ${
                    authMode === "login"
                      ? "bg-card text-foreground shadow-segment-thumb"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  Sign in
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode("register");
                    setError(null);
                  }}
                  className={`h-9 rounded-xl font-semibold transition-all ${
                    authMode === "register"
                      ? "bg-card text-foreground shadow-segment-thumb"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  Sign up
                </button>
              </div>
              <form onSubmit={handleSubmit}>
                <div className="grid gap-4">
                  {authMode === "register" && (
                    <div className="grid gap-1.5">
                      <label
                        className="text-foreground/80 text-xs font-semibold"
                        htmlFor="name"
                      >
                        Name
                      </label>
                      <input
                        type="text"
                        id="name"
                        name="name"
                        required
                        autoComplete="name"
                        placeholder="Your full name"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        className="focus-ring border-border/70 bg-background/70 text-foreground placeholder:text-muted-foreground/70 h-11 w-full rounded-xl border px-3.5 text-sm transition-colors outline-none focus:border-primary/45"
                      />
                    </div>
                  )}
                  <div className="grid gap-1.5">
                    <label
                      className="text-foreground/80 text-xs font-semibold"
                      htmlFor="email"
                    >
                      Email
                    </label>
                    <input
                      type="email"
                      id="email"
                      name="email"
                      required
                      autoComplete="email"
                      placeholder="Your email address"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="focus-ring border-border/70 bg-background/70 text-foreground placeholder:text-muted-foreground/70 h-11 w-full rounded-xl border px-3.5 text-sm transition-colors outline-none focus:border-primary/45"
                    />
                  </div>
                  <div className="grid gap-1.5">
                    <label
                      className="text-foreground/80 text-xs font-semibold"
                      htmlFor="password"
                    >
                      Password
                    </label>
                    <input
                      type="password"
                      id="password"
                      name="password"
                      required
                      minLength={8}
                      autoComplete={
                        authMode === "register" ? "new-password" : "current-password"
                      }
                      placeholder="Minimum 8 characters"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="focus-ring border-border/70 bg-background/70 text-foreground placeholder:text-muted-foreground/70 h-11 w-full rounded-xl border px-3.5 text-sm transition-colors outline-none focus:border-primary/45"
                    />
                  </div>
                  {authMode === "register" && (
                    <div className="grid gap-1.5">
                      <label
                        className="text-foreground/80 text-xs font-semibold"
                        htmlFor="password_confirmation"
                      >
                        Confirm password
                      </label>
                      <input
                        type="password"
                        id="password_confirmation"
                        name="password_confirmation"
                        required
                        minLength={8}
                        autoComplete="new-password"
                        placeholder="Repeat password"
                        value={passwordConfirm}
                        onChange={(e) => setPasswordConfirm(e.target.value)}
                        className="focus-ring border-border/70 bg-background/70 text-foreground placeholder:text-muted-foreground/70 h-11 w-full rounded-xl border px-3.5 text-sm transition-colors outline-none focus:border-primary/45"
                      />
                    </div>
                  )}
                  {error && (
                    <p
                      className="rounded-xl border border-red-500/25 bg-red-500/8 px-3 py-2.5 text-xs font-medium text-red-600 dark:text-red-300"
                      role="alert"
                    >
                      {error}
                    </p>
                  )}
                  <button
                    data-slot="button"
                    type="submit"
                    disabled={submitting}
                    className="btn-primary focus-ring mt-1 inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl px-4 text-sm outline-none disabled:pointer-events-none disabled:opacity-50"
                  >
                    {submitting && <Loader2 className="size-4 animate-spin" />}
                    <span>
                      {submitting
                        ? authMode === "register"
                          ? "Creating account..."
                          : "Signing in..."
                        : authMode === "register"
                          ? "Create account"
                          : "Sign in with email"}
                    </span>
                  </button>
                </div>

                <div className="my-4 flex items-center gap-3">
                  <div role="none" className="bg-border h-[1px] w-full flex-1" />
                  <span className="text-muted-foreground text-[11px] font-medium">
                    or
                  </span>
                  <div role="none" className="bg-border h-[1px] w-full flex-1" />
                </div>

                <button
                  type="button"
                  onClick={handleGoogle}
                  disabled={submitting}
                  className="btn-ghost focus-ring inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl text-sm outline-none disabled:pointer-events-none disabled:opacity-50"
                >
                  <GoogleLogo />
                  <span>{submitting ? "Signing in..." : "Continue with Google"}</span>
                </button>

                <p className="text-muted-foreground mt-5 text-center text-[11px] leading-relaxed">
                  By continuing, you agree to our{" "}
                  <Link
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-foreground hover:text-primary underline underline-offset-2 transition-colors"
                    href="/tos"
                  >
                    Terms &amp; Conditions
                  </Link>{" "}
                  and{" "}
                  <Link
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-foreground hover:text-primary underline underline-offset-2 transition-colors"
                    href="/privacy-policy"
                  >
                    Privacy Policy
                  </Link>
                </p>
              </form>
            </div>
          </div>
        </section>
      </main>

      <footer className="text-muted-foreground relative z-10 flex flex-col-reverse items-center gap-2 px-6 py-5 text-center sm:flex-row sm:justify-between sm:text-left">
        <p className="text-xs">© 2026 Trendshift. Built for builders.</p>
        <nav className="flex items-center gap-5 text-xs font-medium">
          <Link className="hover:text-foreground transition-colors" href="/tos">
            Terms and conditions
          </Link>
          <Link
            className="hover:text-foreground transition-colors"
            href="/privacy-policy"
          >
            Privacy policy
          </Link>
        </nav>
      </footer>
    </div>
  );
}
