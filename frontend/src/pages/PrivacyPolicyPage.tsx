import { Shell } from "@/components/Shell";
import { useDocumentTitle } from "@/lib/useDocumentTitle";

export default function PrivacyPolicyPage() {
  useDocumentTitle("Privacy Policy | Trendshift");
  return (
    <Shell variant="standalone">
      <div className="max-w-360 animate-fade-in mx-auto px-4 pt-8 pb-4 sm:px-6 sm:pt-12 lg:px-8 lg:pb-6">
        <div className="mx-auto max-w-5xl">
          <div className="border-border/70 bg-card text-card-foreground max-w-3xl rounded-[1.75rem] border px-5 py-8 shadow-[0_1px_2px_hsl(var(--scrim)/0.03),0_28px_64px_-52px_hsl(var(--scrim)/0.42)] sm:px-10 sm:py-10">
            <div className="flex flex-col gap-10">
            <header>
              <div className="border-primary/20 bg-primary/[0.06] text-primary mb-4 inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-[10px] font-bold tracking-[0.18em] uppercase">Legal · Privacy</div>
              <h1 className="text-3xl leading-[1.08] font-bold tracking-[-0.04em] text-balance sm:text-4xl">Privacy Policy for Trendshift</h1>
              <p className="text-muted-foreground border-border/70 bg-resting/30 mt-4 inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-medium">
                <span className="font-bold">Effective date:</span> July 19, 2026
              </p>
              <div className="text-muted-foreground mt-4 text-[15px] leading-7">
                Welcome to Trendshift (https://trendshift.io). This Privacy
                Policy explains how we collect, use, and protect your
                information when you use our website and services.
              </div>
            </header>

            <div className="flex flex-col gap-8">
              <article>
                <h2 className="text-xl font-semibold tracking-[-0.02em] text-foreground">
                  Information we collect
                </h2>
                <p className="text-muted-foreground mt-3 leading-7">
                  When you create an account on Trendshift, we collect your name
                  and email address. Sign-in is passwordless — you receive a
                  one-time login code by email, or sign in with Google — so we
                  never collect or store a password. We also collect usage data
                  such as pages visited, features used, and interactions with
                  the platform. Additionally, we automatically collect technical
                  information including your IP address, browser type, and
                  device information when you visit our website.
                </p>
              </article>

              <article>
                <h2 className="text-xl font-semibold tracking-[-0.02em] text-foreground">
                  How we use your information
                </h2>
                <p className="text-muted-foreground mt-3 leading-7">
                  We use the information we collect to provide, maintain, and
                  improve our services. This includes authenticating your
                  account, personalizing your experience, sending one-time login
                  codes and other important service-related communications, and
                  analyzing usage patterns to enhance the platform.
                </p>
              </article>

              <article>
                <h2 className="text-xl font-semibold tracking-[-0.02em] text-foreground">Cookies</h2>
                <p className="text-muted-foreground mt-3 leading-7">
                  Trendshift uses cookies to manage your authentication session
                  and keep you signed in. These are essential cookies required
                  for the platform to function properly. We may also use
                  analytics cookies to understand how visitors interact with our
                  website, which helps us improve the user experience.
                </p>
              </article>

              <article>
                <h2 className="text-xl font-semibold tracking-[-0.02em] text-foreground">
                  Third-party services
                </h2>
                <p className="text-muted-foreground mt-3 leading-7">
                  We do not sell or disclose your personal data to third
                  parties, except as required to deliver our services (e.g.,
                  payment processors) or to fulfill applicable legal
                  obligations. Such third-party service providers are
                  contractually prohibited from using your data for any purpose
                  beyond what is necessary to perform the services they provide
                  on our behalf.
                </p>
              </article>

              <article>
                <h2 className="text-xl font-semibold tracking-[-0.02em] text-foreground">Data security</h2>
                <p className="text-muted-foreground mt-3 leading-7">
                  We are committed to protecting your personal information and
                  continuously apply industry security best practices to
                  safeguard your data. While no method of transmission over the
                  internet or electronic storage is entirely without risk, we
                  actively work to keep our security measures up to date.
                </p>
              </article>

              <article>
                <h2 className="text-xl font-semibold tracking-[-0.02em] text-foreground">
                  Changes to this policy
                </h2>
                <p className="text-muted-foreground mt-3 leading-7">
                  We may update this privacy policy from time to time. When we
                  make changes, we will notify users through the platform. Your
                  continued use of Trendshift after changes are posted
                  constitutes acceptance of the updated policy.
                </p>
              </article>

              <article>
                <h2 className="text-xl font-semibold tracking-[-0.02em] text-foreground">Contact</h2>
                <p className="text-muted-foreground mt-3 leading-7">
                  If you have any questions about this Privacy Policy, please
                  reach out to us at{" "}
                  <a
                    href="mailto:hello@trendshift.io"
                    className="text-primary font-medium hover:underline hover:underline-offset-4"
                  >
                    hello@trendshift.io
                  </a>
                </p>
              </article>
            </div>
            </div>
          </div>
        </div>
      </div>
    </Shell>
  );
}
