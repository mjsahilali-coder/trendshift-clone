import React, { useState } from "react";
import { Link } from "@/components/AppLink";
import { useNavigate } from "react-router-dom";
import { Loader2, ShieldCheck } from "lucide-react";
import { createInitialsAvatarUrl } from "@/lib/avatar";
import { authGoogle, authLogin, authRegister } from "@/services/api";
import { useAppState } from "./AppStateProvider";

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
    <div className="bg-field relative flex min-h-screen flex-col">
      <button
        type="button"
        onClick={() => openScanner()}
        className="bg-primary text-primary-foreground hover:bg-primary-hover focus-ring absolute top-4 right-4 z-10 inline-flex h-8 items-center justify-center gap-1.5 rounded-md px-3 text-xs font-medium whitespace-nowrap transition-colors"
      >
        <ShieldCheck className="size-3.5" />
        <span className="hidden sm:inline">Security Scan</span>
        <span className="sm:hidden">Scan</span>
      </button>
      <div className="flex flex-1 justify-center px-4 pt-[12vh]">
        <div className="w-full max-w-sm">
          <div className="mb-2 w-36">
            <Link href="/" aria-label="Trendshift home">
              <img
                src="/trendshift-logo.svg"
                alt="Trendshift"
                width={160}
                height={64}
                className="h-auto w-36 dark:invert dark:hue-rotate-180"
              />
            </Link>
          </div>
          <div className="mb-6">
            <h1 className="text-display text-balance">
              Discover trends that matter
            </h1>
            <p className="text-muted-foreground mt-2 text-sm">
              A signal layer for building your own open-source trend analysis
            </p>
          </div>

          <div className="bg-card text-card-foreground ring-ring/5 rounded-xl border shadow-none ring-8">
            <div className="p-8">
              <div className="mb-5 grid grid-cols-2 gap-1 rounded-lg bg-muted p-1 text-xs">
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode("login");
                    setError(null);
                  }}
                  className={`rounded-md py-1.5 font-medium transition-colors ${
                    authMode === "login"
                      ? "bg-background text-foreground shadow-xs"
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
                  className={`rounded-md py-1.5 font-medium transition-colors ${
                    authMode === "register"
                      ? "bg-background text-foreground shadow-xs"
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
                        className="text-sm leading-none font-medium"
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
                        className="focus-ring border-border placeholder:text-muted-foreground flex h-9 w-full rounded-md border bg-transparent px-3 py-1 text-base shadow-none transition-colors outline-none md:text-sm"
                      />
                    </div>
                  )}
                  <div className="grid gap-1.5">
                    <label
                      className="text-sm leading-none font-medium"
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
                      className="focus-ring border-border placeholder:text-muted-foreground flex h-9 w-full rounded-md border bg-transparent px-3 py-1 text-base shadow-none transition-colors outline-none file:border-0 file:bg-transparent file:text-sm file:font-medium md:text-sm"
                    />
                  </div>
                  <div className="grid gap-1.5">
                    <label
                      className="text-sm leading-none font-medium"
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
                      className="focus-ring border-border placeholder:text-muted-foreground flex h-9 w-full rounded-md border bg-transparent px-3 py-1 text-base shadow-none transition-colors outline-none md:text-sm"
                    />
                  </div>
                  {authMode === "register" && (
                    <div className="grid gap-1.5">
                      <label
                        className="text-sm leading-none font-medium"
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
                        className="focus-ring border-border placeholder:text-muted-foreground flex h-9 w-full rounded-md border bg-transparent px-3 py-1 text-base shadow-none transition-colors outline-none md:text-sm"
                      />
                    </div>
                  )}
                  {error && (
                    <p className="text-xs text-red-500" role="alert">
                      {error}
                    </p>
                  )}
                  <button
                    data-slot="button"
                    type="submit"
                    disabled={submitting}
                    className="bg-primary text-primary-foreground hover:bg-primary-hover focus-ring mt-2 inline-flex h-9 w-full items-center justify-center gap-2 rounded-md px-4 py-2 text-sm font-medium whitespace-nowrap transition-colors disabled:pointer-events-none disabled:opacity-50"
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

                <div className="my-3.5 flex items-center gap-3">
                  <div
                    role="none"
                    className="bg-border h-[1px] w-full flex-1"
                  />
                  <span className="text-muted-foreground text-xs">or</span>
                  <div
                    role="none"
                    className="bg-border h-[1px] w-full flex-1"
                  />
                </div>

                <button
                  type="button"
                  onClick={handleGoogle}
                  disabled={submitting}
                  className="border-border bg-background hover:bg-accent hover:text-accent-foreground focus-ring inline-flex h-10 w-full items-center justify-center gap-2 rounded-md border text-sm font-medium transition-colors disabled:pointer-events-none disabled:opacity-50"
                >
                  <GoogleLogo />
                  <span>{submitting ? "Signing in..." : "Continue with Google"}</span>
                </button>

                <p className="text-muted-foreground mt-6 text-xs">
                  By continuing, you agree to our{" "}
                  <Link
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-foreground hover:text-primary underline underline-offset-2 transition-colors"
                    href="/tos"
                  >
                    Terms and Conditions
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
        </div>
      </div>

      <footer className="text-muted-foreground flex flex-col-reverse items-center gap-3 px-6 py-6 sm:flex-row sm:justify-between sm:gap-4">
        <p className="flex items-center gap-1.5 text-xs">
          <span>© 2026 Trendshift</span>
          <span aria-hidden="true">·</span>
          <span>Built by Julian Li</span>
          <span aria-hidden="true">❤️</span>
        </p>
        <nav className="flex items-center gap-5 text-sm">
          <Link
            className="hover:text-foreground transition-colors"
            href="/tos"
          >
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
