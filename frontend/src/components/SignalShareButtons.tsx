import { useState } from "react";
import { Check, Copy } from "lucide-react";

export function SignalShareButtons({
  title,
  slug,
}: {
  title: string;
  slug: string;
}) {
  const [copied, setCopied] = useState(false);
  const shareUrl = `https://trendshift.io/signal/posts/${slug}`;
  const intent = `https://x.com/intent/post?text=${encodeURIComponent(title)}&url=${encodeURIComponent(shareUrl)}`;

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(
        `${window.location.origin}/signal/posts/${slug}`
      );
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // clipboard unavailable
    }
  }

  return (
    <div className="mt-6">
      <div className="flex flex-wrap gap-2">
        <a
          href={intent}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Share on X"
          className="bg-foreground text-background hover:bg-foreground/80 focus-ring inline-flex h-8 items-center justify-center gap-1.5 rounded-md px-3 text-sm font-medium whitespace-nowrap transition-colors [&_svg]:size-3.5 [&_svg]:shrink-0"
        >
          Share on
          <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
          </svg>
        </a>
        <button
          type="button"
          onClick={copyLink}
          className="border bg-background hover:bg-accent hover:text-accent-foreground dark:border-input focus-ring inline-flex h-8 items-center justify-center gap-1.5 rounded-md px-3 text-sm font-medium whitespace-nowrap transition-colors [&_svg]:size-3.5 [&_svg]:shrink-0"
        >
          {copied ? (
            <Check className="text-primary" />
          ) : (
            <Copy />
          )}
          {copied ? "Copied" : "Copy link"}
        </button>
      </div>
    </div>
  );
}
