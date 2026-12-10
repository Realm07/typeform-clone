"use client";

import { useEffect, useRef, useState } from "react";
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
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const previewTitle = form.preview_questions[0] || "Let's get started";

  useEffect(() => {
    if (busy && menuOpen) {
      setMenuOpen(false);
    }
  }, [busy, menuOpen]);

  useEffect(() => {
    if (!menuOpen) {
      return;
    }

    const focusTimer = window.setTimeout(() => {
      menuRef.current
        ?.querySelector<HTMLButtonElement>('[role="menuitem"]')
        ?.focus();
    }, 0);

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        setMenuOpen(false);
        menuButtonRef.current?.focus();
        return;
      }

      if (
        event.key !== "ArrowDown" &&
        event.key !== "ArrowUp" &&
        event.key !== "Home" &&
        event.key !== "End"
      ) {
        return;
      }

      const items = Array.from(
        menuRef.current?.querySelectorAll<HTMLButtonElement>(
          '[role="menuitem"]:not([disabled])',
        ) || [],
      );
      if (items.length === 0) return;

      event.preventDefault();
      const currentIndex = items.indexOf(
        document.activeElement as HTMLButtonElement,
      );
      let nextIndex = 0;
      if (event.key === "ArrowDown") {
        nextIndex =
          currentIndex === -1 ? 0 : (currentIndex + 1) % items.length;
      } else if (event.key === "ArrowUp") {
        nextIndex =
          currentIndex === -1
            ? items.length - 1
            : (currentIndex - 1 + items.length) % items.length;
      } else if (event.key === "End") {
        nextIndex = items.length - 1;
      }
      items[nextIndex]?.focus();
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.clearTimeout(focusTimer);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [menuOpen]);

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

          <div
            className="card-menu-wrapper"
            onBlur={(event) => {
              if (
                menuOpen &&
                !event.currentTarget.contains(
                  event.relatedTarget as Node | null,
                )
              ) {
                setMenuOpen(false);
              }
            }}
          >
            <button
              ref={menuButtonRef}
              type="button"
              className={
                menuOpen
                  ? "icon-button icon-button-sm is-active"
                  : "icon-button icon-button-sm"
              }
              aria-label={`Actions for ${form.title}`}
              aria-haspopup="menu"
              aria-expanded={menuOpen}
              disabled={busy}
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
                <div className="card-menu" role="menu" ref={menuRef}>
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
          {form.partial_count > 0 ? (
            <>
              <span className="meta-separator">·</span>
              <span>{form.partial_count} partial</span>
            </>
          ) : null}
          <span className="meta-separator">·</span>
          <span>Edited {timeAgo(form.updated_at)}</span>
        </div>
      </div>
    </article>
  );
}
