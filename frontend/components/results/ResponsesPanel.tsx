"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Icon } from "@/components/shared/Icon";
import { LocalTime } from "@/components/shared/LocalTime";
import { exportResponsesUrl } from "@/lib/api";
import { formatDuration, pluralize } from "@/lib/format";
import type { Form, ResponseListItem, ResponseStatus } from "@/lib/types";

type StatusFilter = "all" | ResponseStatus;

interface ResponsesPanelProps {
  form: Form;
  responses: ResponseListItem[];
}

const FILTERS: { key: StatusFilter; label: string }[] = [
  { key: "all", label: "All" },
  { key: "completed", label: "Completed" },
  { key: "partial", label: "Partial" },
];

export function ResponsesPanel({ form, responses }: ResponsesPanelProps) {
  const [filter, setFilter] = useState<StatusFilter>("all");
  const [search, setSearch] = useState("");

  const counts = useMemo(
    () => ({
      all: responses.length,
      completed: responses.filter(
        (response) => response.status === "completed",
      ).length,
      partial: responses.filter((response) => response.status === "partial")
        .length,
    }),
    [responses],
  );

  const visible = useMemo(() => {
    const query = search.trim().toLowerCase();
    return responses.filter((response) => {
      const matchesFilter =
        filter === "all" || response.status === filter;
      const haystack = [
        String(response.id),
        response.public_id,
        response.status,
      ]
        .join(" ")
        .toLowerCase();
      return matchesFilter && (!query || haystack.includes(query));
    });
  }, [responses, filter, search]);

  return (
    <div className="responses">
      <div className="responses-toolbar">
        <div className="filter-tabs" role="tablist" aria-label="Filter responses">
          {FILTERS.map((item) => (
            <button
              key={item.key}
              type="button"
              role="tab"
              aria-selected={filter === item.key}
              className={
                filter === item.key
                  ? "filter-tab filter-tab-active"
                  : "filter-tab"
              }
              onClick={() => setFilter(item.key)}
            >
              {item.label}
              <span className="filter-count">{counts[item.key]}</span>
            </button>
          ))}
        </div>

        <div className="responses-toolbar-right">
          <label className="search-box search-box-sm">
            <Icon name="search" size={16} />
            <span className="sr-only">Search responses</span>
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search by ID"
            />
          </label>
          <a
            href={exportResponsesUrl(form.id)}
            className="btn btn-secondary btn-sm"
          >
            <Icon name="upload" size={15} />
            Export
          </a>
        </div>
      </div>

      {responses.length === 0 ? (
        <div className="empty-state responses-empty">
          <div className="empty-state-icon">
            <Icon name="clock" size={22} />
          </div>
          <h3>No responses yet</h3>
          <p>
            Responses appear here as soon as people start your typeform. Share
            the link to invite your first respondent.
          </p>
        </div>
      ) : visible.length === 0 ? (
        <div className="empty-state responses-empty">
          <div className="empty-state-icon">
            <Icon name="search" size={22} />
          </div>
          <h3>No matching responses</h3>
          <p>Try a different status filter or a shorter search.</p>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => {
              setFilter("all");
              setSearch("");
            }}
          >
            Clear filters
          </button>
        </div>
      ) : (
        <div className="response-table" role="table" aria-label="Responses">
          <div className="response-table-head" role="row">
            <span role="columnheader">Response</span>
            <span role="columnheader">Status</span>
            <span role="columnheader">Started</span>
            <span role="columnheader">Submitted</span>
            <span role="columnheader">Duration</span>
            <span role="columnheader">Answers</span>
            <span role="columnheader" aria-label="Open" />
          </div>

          {visible.map((response) => (
            <Link
              key={response.id}
              href={`/forms/${form.id}/results/${response.id}`}
              className="response-row"
              role="row"
            >
              <span className="response-id" role="cell">
                #{response.id}
              </span>
              <span role="cell">
                <span
                  className={
                    response.status === "completed"
                      ? "response-status response-status-completed"
                      : "response-status response-status-partial"
                  }
                >
                  <span />
                  {response.status === "completed" ? "Completed" : "Partial"}
                </span>
              </span>
              <span className="response-time" role="cell">
                <LocalTime isoDate={response.started_at} />
              </span>
              <span className="response-time" role="cell">
                <LocalTime isoDate={response.submitted_at} />
              </span>
              <span className="response-duration" role="cell">
                {formatDuration(response.duration_seconds)}
              </span>
              <span className="response-answers" role="cell">
                {response.answer_count}{" "}
                {pluralize(response.answer_count, "answer")}
              </span>
              <span className="response-open" role="cell">
                <Icon name="arrow-right" size={16} />
              </span>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
