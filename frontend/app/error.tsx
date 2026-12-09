"use client";

import Link from "next/link";
import { Logo } from "@/components/shared/Logo";
import { API_URL } from "@/lib/api";

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="page-message">
      <Logo />
      <div className="page-message-card">
        <p className="eyebrow">Something went wrong</p>
        <h1>We couldn&apos;t load this page.</h1>
        <p>
          {error.message ||
            "The server did not answer. Please try again in a moment."}
        </p>
        <p className="page-message-hint">
          API: <code>{API_URL || "same origin (/api)"}</code>
        </p>
        <div className="page-message-actions">
          <button type="button" className="btn btn-primary" onClick={reset}>
            Try again
          </button>
          <Link href="/" className="btn btn-secondary">
            Back to forms
          </Link>
        </div>
      </div>
    </div>
  );
}
