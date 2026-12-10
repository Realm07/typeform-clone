"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Icon } from "@/components/shared/Icon";
import { Logo } from "@/components/shared/Logo";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { ShareDialog } from "@/components/dashboard/ShareDialog";
import { ResponsesPanel } from "./ResponsesPanel";
import { SummaryPanel } from "./SummaryPanel";
import { exportResponsesUrl } from "@/lib/api";
import type {
  Form,
  ResponseListItem,
  ResultsSummary,
} from "@/lib/types";

type Tab = "summary" | "responses";

interface ResultsClientProps {
  form: Form;
  summary: ResultsSummary;
  responses: ResponseListItem[];
  initialTab?: Tab;
}

export function ResultsClient({
  form,
  summary,
  responses,
  initialTab = "summary",
}: ResultsClientProps) {
  const [tab, setTab] = useState<Tab>(initialTab);
  const [shareOpen, setShareOpen] = useState(false);

  useEffect(() => {
    function syncTabFromUrl() {
      const params = new URLSearchParams(window.location.search);
      setTab(params.get("tab") === "responses" ? "responses" : "summary");
    }

    window.addEventListener("popstate", syncTabFromUrl);
    return () => window.removeEventListener("popstate", syncTabFromUrl);
  }, []);

  function changeTab(next: Tab) {
    setTab(next);
    const url = new URL(window.location.href);
    if (next === "responses") {
      url.searchParams.set("tab", "responses");
    } else {
      url.searchParams.delete("tab");
    }
    window.history.replaceState(null, "", url);
  }

  const responseWord = useMemo(
    () => (summary.started_responses === 1 ? "response" : "responses"),
    [summary.started_responses],
  );

  return (
    <div className="results-page">
      <header className="results-header">
        <div className="results-header-main">
          <Link href="/" className="results-logo" aria-label="typeform home">
            <Logo small />
          </Link>
          <span className="results-divider" />
          <div className="results-heading">
            <p className="eyebrow">Results</p>
            <h1>{form.title}</h1>
          </div>
          <div className="results-actions">
            <StatusBadge status={form.status} />
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => setShareOpen(true)}
              aria-label="Share typeform"
            >
              <Icon name="share" size={15} />
              <span className="results-action-label">Share</span>
            </button>
            <a
              href={exportResponsesUrl(form.id)}
              className="btn btn-secondary btn-sm"
              aria-label="Export responses as CSV"
            >
              <Icon name="upload" size={15} />
              <span className="results-action-label">Export CSV</span>
            </a>
            <Link
              href={`/forms/${form.id}`}
              className="btn btn-primary btn-sm"
              aria-label="Edit form"
            >
              <Icon name="edit" size={15} />
              <span className="results-action-label">Edit form</span>
            </Link>
          </div>
        </div>

        <div className="results-tabs-row">
          <nav className="results-tabs" aria-label="Results sections">
            <button
              type="button"
              className={
                tab === "summary"
                  ? "results-tab results-tab-active"
                  : "results-tab"
              }
              onClick={() => changeTab("summary")}
              aria-current={tab === "summary" ? "page" : undefined}
            >
              Summary
            </button>
            <button
              type="button"
              className={
                tab === "responses"
                  ? "results-tab results-tab-active"
                  : "results-tab"
              }
              onClick={() => changeTab("responses")}
              aria-current={tab === "responses" ? "page" : undefined}
            >
              Responses
              <span className="results-tab-count">{responses.length}</span>
            </button>
          </nav>
          <p className="results-tabs-meta">
            {summary.started_responses} {responseWord} started ·{" "}
            {summary.completion_rate}% completed
          </p>
        </div>
      </header>

      <main className="results-main">
        {tab === "summary" ? (
          <SummaryPanel
            form={form}
            summary={summary}
            onShare={() => setShareOpen(true)}
          />
        ) : (
          <ResponsesPanel form={form} responses={responses} />
        )}
      </main>

      <ShareDialog
        open={shareOpen}
        onClose={() => setShareOpen(false)}
        form={{ title: form.title, slug: form.slug, status: form.status }}
      />
    </div>
  );
}
