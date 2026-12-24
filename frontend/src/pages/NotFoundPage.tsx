import React from "react";
import { Link } from "@/components/AppLink";
import { Shell } from "@/components/Shell";
import { useDocumentTitle } from "@/lib/useDocumentTitle";

export default function NotFoundPage() {
  useDocumentTitle("Page not found | Trendshift");
  return (
    <Shell>
      <div className="bg-card text-card-foreground border-border mx-auto max-w-xl rounded-lg border px-6 py-16 text-center">
        <p className="text-primary font-mono text-sm font-semibold">404</p>
        <h1 className="text-display mt-2 text-balance">Page not found</h1>
        <p className="text-muted-foreground mx-auto mt-4 max-w-md text-sm leading-relaxed">
          The page you are looking for does not exist or may have moved.
        </p>
        <Link
          href="/"
          className="bg-primary text-primary-foreground hover:bg-primary-hover focus-ring mt-7 inline-flex h-9 items-center justify-center rounded-md px-4 py-2 text-sm font-medium transition-colors"
        >
          Back to trending
        </Link>
      </div>
    </Shell>
  );
}
