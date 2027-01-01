import { Shell } from "@/components/Shell";
import { useDocumentTitle } from "@/lib/useDocumentTitle";

export default function TermsPage() {
  useDocumentTitle("Terms and Conditions | Trendshift");
  return (
    <Shell variant="standalone">
      <div className="max-w-360 animate-fade-in mx-auto px-4 pt-8 pb-4 sm:px-6 sm:pt-12 lg:px-8 lg:pb-6">
        <div className="mx-auto max-w-5xl">
          <div className="border-border/70 bg-card text-card-foreground max-w-3xl rounded-[1.75rem] border px-5 py-8 shadow-[0_1px_2px_hsl(var(--scrim)/0.03),0_28px_64px_-52px_hsl(var(--scrim)/0.42)] sm:px-10 sm:py-10">
            <div className="flex flex-col gap-10">
            <header>
              <div className="border-primary/20 bg-primary/[0.06] text-primary mb-4 inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-[10px] font-bold tracking-[0.18em] uppercase">Legal · Terms</div>
              <h1 className="text-3xl leading-[1.08] font-bold tracking-[-0.04em] text-balance sm:text-4xl">Terms and Conditions for Trendshift</h1>
              <p className="text-muted-foreground border-border/70 bg-resting/30 mt-4 inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-medium">
                <span className="font-bold">Effective date:</span> July 19, 2026
              </p>
              <div className="text-muted-foreground mt-4 text-[15px] leading-7">
                Welcome to Trendshift (https://trendshift.io). By using our
                website and services, you agree to comply with the following
                terms.
              </div>
            </header>

            <div className="flex flex-col gap-8">
              <article>
                <h2 className="text-xl font-semibold tracking-[-0.02em] text-foreground">Overview</h2>
                <p className="text-muted-foreground mt-3 leading-7">
                  Trendshift is a platform that tracks and showcases trending
                  GitHub repositories and developers. These Terms and Conditions
                  cover how you can use our website and services.
                </p>
              </article>

              <article>
                <h2 className="text-xl font-semibold tracking-[-0.02em] text-foreground">Accounts</h2>
                <p className="text-muted-foreground mt-3 leading-7">
                  When you create an account on Trendshift, you sign in with a
                  one-time code sent to your email, or with your Google account.
                  You are responsible for keeping access to your email and
                  Google account secure, since anyone who can receive your login
                  codes can access your account. Please provide accurate
                  information, and do not share your account or let anyone else
                  access it on your behalf
                </p>
              </article>

              <article>
                <h2 className="text-xl font-semibold tracking-[-0.02em] text-foreground">Acceptable use</h2>
                <p className="text-muted-foreground mt-3 leading-7">
                  We want Trendshift to be a helpful resource for everyone. When
                  using our platform, please do not:
                </p>
                <ul className="text-muted-foreground mt-3 list-disc space-y-2 pl-6 leading-7">
                  <li>Abuse, harass, or send unwanted communications to other users</li>
                  <li>Impersonate other users, developers, or organizations</li>
                  <li>
                    Interfere with the operation of Trendshift or attempt to
                    gain unauthorized access to our systems
                  </li>
                  <li>Use Trendshift for any illegal or unauthorized purpose</li>
                </ul>
              </article>

              <article id="subscriptions" className="scroll-mt-24">
                <h2 className="text-xl font-semibold tracking-[-0.02em] text-foreground">
                  Subscriptions and billing
                </h2>
                <p className="text-muted-foreground mt-3 leading-7">
                  Paid access to the Trendshift Signal API is sold as a monthly
                  subscription, billed through our payment processor, Stripe. By
                  subscribing, you authorize us to charge your payment method the
                  plan price each billing period until you cancel.
                </p>
                <p className="text-muted-foreground mt-3 leading-7">
                  The raw data returned by the API is licensed for use within
                  your own products and analysis. You may not re-distribute,
                  resell, or publish the raw API data, or a substantial
                  reproduction of it, to other people or companies without our
                  written permission. Insights and analysis you derive from the
                  data are yours to use and share.
                </p>
                <p className="text-muted-foreground mt-3 leading-7">
                  You can cancel your subscription at any time from your billing
                  page. Cancellation takes effect at the end of the current
                  billing period: your access continues until then, and you are
                  not charged again.
                </p>
              </article>

              <article>
                <h2 className="text-xl font-semibold tracking-[-0.02em] text-foreground">
                  Intellectual property
                </h2>
                <p className="text-muted-foreground mt-3 leading-7">
                  The repository and developer data shown on Trendshift comes
                  from publicly available sources on GitHub. The analysis,
                  rankings, trend data, and presentation of this information are
                  the intellectual property of Trendshift. You retain ownership
                  of any content you create on our platform, but you grant us a
                  license to display and distribute it as part of our services
                </p>
              </article>

              <article>
                <h2 className="text-xl font-semibold tracking-[-0.02em] text-foreground">Third-party data</h2>
                <p className="text-muted-foreground mt-3 leading-7">
                  Trendshift is not affiliated with or endorsed by GitHub.
                  Repository and developer information is sourced from publicly
                  available GitHub APIs and pages. We do our best to keep this
                  data accurate and up to date, but we cannot guarantee its
                  completeness or timeliness
                </p>
              </article>

              <article>
                <h2 className="text-xl font-semibold tracking-[-0.02em] text-foreground">
                  Disclaimer and limitation of liability
                </h2>
                <p className="text-muted-foreground mt-3 leading-7">
                  Trendshift is provided &quot;as is&quot; without warranties of
                  any kind. We do not guarantee the accuracy, reliability, or
                  availability of our data or services. To the fullest extent
                  permitted by law, Trendshift shall not be liable for any
                  indirect, incidental, or consequential damages arising from
                  your use of the platform
                </p>
              </article>

              <article>
                <h2 className="text-xl font-semibold tracking-[-0.02em] text-foreground">
                  Account termination
                </h2>
                <p className="text-muted-foreground mt-3 leading-7">
                  We reserve the right to suspend or terminate your account if
                  you violate these terms or engage in behavior that harms the
                  platform or other users. You may also delete your account at
                  any time. Upon termination, your right to access Trendshift
                  will cease immediately
                </p>
              </article>

              <article>
                <h2 className="text-xl font-semibold tracking-[-0.02em] text-foreground">Changes to terms</h2>
                <p className="text-muted-foreground mt-3 leading-7">
                  We may update these Terms and Conditions from time to time.
                  When we make changes, we will notify users through the
                  platform. Your continued use of Trendshift after changes are
                  posted constitutes acceptance of the updated terms
                </p>
              </article>

              <article>
                <h2 className="text-xl font-semibold tracking-[-0.02em] text-foreground">Contact</h2>
                <p className="text-muted-foreground mt-3 leading-7">
                  If you have any questions about these Terms and Conditions,
                  please reach out to us at{" "}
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
