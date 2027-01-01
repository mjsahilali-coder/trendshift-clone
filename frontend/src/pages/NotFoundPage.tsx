import React from "react";
import { Shell } from "@/components/Shell";
import { MissingContent } from "@/components/PageStatus";
import { useDocumentTitle } from "@/lib/useDocumentTitle";

export default function NotFoundPage() {
  useDocumentTitle("Page not found | Trendshift");
  return (
    <Shell>
      <MissingContent
        title="Page not found"
        message="The page you are looking for does not exist or may have moved."
        backHref="/"
        backLabel="Back to trending"
      />
    </Shell>
  );
}
