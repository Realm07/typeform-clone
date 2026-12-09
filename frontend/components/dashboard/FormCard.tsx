"use client";

import { useState } from "react";
import { Icon } from "@/components/shared/Icon";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { pluralize, timeAgo } from "@/lib/format";
import { formThemeStyle } from "@/lib/theme";
import type { FormSummary } from "@/lib/types";

interface FormCardProps {
  form: FormSummary;
  busy: boolean;
  onEdit: () => void;
  onResults: () => void;
  onShare: () => void;
  onRename: () => void;
  onDuplicate: () => void;
  onDelete: () => void;
  onTogglePublish: () => void;
}

export function FormCard({
  form,
  busy,
  onEdit,
  onResults,
  onShare,
  onRename,
  onDuplicate,
  onDelete,
  onTogglePublish,
}: FormCardProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const previewTitle = form.preview_questions[0] || "Let's get started";

  function choose(action: () => void) {
    setMenuOpen(false);
    action();
  }

  return (
    <article
      className={menuOpen ? "form-card form-card-menu-open" : "form-card"}
      aria-busy={busy}
    >
      <button
        type="button"
        className="form-card-preview"
        style={formThemeStyle(form)}
        onClick={onEdit}
        aria-label={`Edit ${form.title}`}
      >
        <span className="form-card-preview-progress">
          <span />
        </span>
        <span className="form-card-preview-content">
          <span className="form-card-preview-index">1 →</span>
          <span className="form-card-preview-question">{previewTitle}</span>
          <span className="form-card-preview-input">
            <span />
          </span>
          <span className="form-card-preview-footer">
            <span className="form-card-preview-ok">OK</span>
            <span className="form-card-preview-hint">press Enter ↵</span>
          </span>
        </span>
        <span className="form-card-preview-wordmark">typeform</span>
      </button>

      <div className="form-card-body">
        <div className="form-card-heading">
          <button type="button" className="form-card-title" onClick={onEdit}>
            {form.title}
          </button>

          <div className="card-menu-wrapper">
            <button
              type="button"
              className={
                menuOpen
                  ? "icon-button icon-button-sm is-active"
                  : "icon-button icon-button-sm"
              }
              aria-label={`Actions for ${form.title}`}
              aria-haspopup="menu"
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen((open) => !open)}
            >
              {busy ? (
                <span className="spinner" />
              ) : (
                <Icon name="more" size={18} />
              )}
            </button>

            {menuOpen ? (
              <>
                <button
                  type="button"
                  className="card-menu-scrim"
                  tabIndex={-1}
                  aria-hidden="true"
                  onClick={() => setMenuOpen(false)}
                />
                <div className="card-menu" role="menu">
                  <button
                    type="button"
                    role="menuitem"
                    className="menu-item"
                    onClick={() => choose(onEdit)}
                  >
                    <Icon name="edit" size={16} />
                    Edit form
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    className="menu-item"
                    onClick={() => choose(onResults)}
                  >
                    <Icon name="chart" size={16} />
                    View results
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    className="menu-item"
                    onClick={() => choose(onShare)}
                  >
                    <Icon name="share" size={16} />
                    Share
                  </button>
                  <div className="menu-divider" />
                  <button
                    type="button"
                    role="menuitem"
                    className="menu-item"
                    onClick={() => choose(onRename)}
                  >
                    <Icon name="text" size={16} />
                    Rename
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    className="menu-item"
                    onClick={() => choose(onDuplicate)}
                  >
                    <Icon name="copy" size={16} />
                    Duplicate
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    className="menu-item"
                    onClick={() => choose(onTogglePublish)}
                  >
                    <Icon
                      name={form.status === "published" ? "eye" : "check-circle"}
                      size={16}
                    />
                    {form.status === "published" ? "Unpublish" : "Publish"}
                  </button>
                  <div className="menu-divider" />
                  <button
                    type="button"
                    role="menuitem"
                    className="menu-item menu-item-danger"
                    onClick={() => choose(onDelete)}
                  >
                    <Icon name="trash" size={16} />
                    Delete
                  </button>
                </div>
              </>
            ) : null}
          </div>
        </div>

        {form.description ? (
          <p className="form-card-description">{form.description}</p>
        ) : (
          <p className="form-card-description form-card-description-muted">
            {form.question_count}{" "}
            {pluralize(form.question_count, "question")}
          </p>
        )}

        <div className="form-card-meta">
          <StatusBadge status={form.status} />
          <span className="meta-separator">·</span>
          <span>
            {form.response_count}{" "}
            {pluralize(form.response_count, "response")}
          </span>
          <span className="meta-separator">·</span>
          <span>Edited {timeAgo(form.updated_at)}</span>
        </div>
      </div>
    </article>
  );
}
