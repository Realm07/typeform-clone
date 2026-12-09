"use client";

import { useEffect, useState } from "react";
import { Icon } from "@/components/shared/Icon";
import { Modal } from "@/components/shared/Modal";
import { useToast } from "@/components/shared/ToastProvider";
import { copyToClipboard } from "@/lib/clipboard";
import type { FormStatus } from "@/lib/types";

interface ShareForm {
  title: string;
  slug: string;
  status: FormStatus;
}

interface ShareDialogProps {
  open: boolean;
  onClose: () => void;
  form: ShareForm | null;
  onPublish?: () => Promise<void>;
  publishing?: boolean;
}

function escapeHtmlAttribute(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

export function ShareDialog({
  open,
  onClose,
  form,
  onPublish,
  publishing = false,
}: ShareDialogProps) {
  const [tab, setTab] = useState<"link" | "embed">("link");
  const [origin, setOrigin] = useState("");
  const { showToast } = useToast();

  useEffect(() => {
    if (open) {
      setTab("link");
      setOrigin(window.location.origin);
    }
  }, [open, form?.slug]);

  const publicUrl = form && origin ? `${origin}/f/${form.slug}` : "";
  const embedCode = publicUrl
    ? `<iframe src="${escapeHtmlAttribute(publicUrl)}" width="100%" height="640" style="border:0;border-radius:12px" title="${escapeHtmlAttribute(form?.title || "typeform")}"></iframe>`
    : "";

  async function copy(value: string, message: string) {
    try {
      await copyToClipboard(value);
      showToast(message);
    } catch {
      showToast("Copy failed. Please select and copy manually.", "error");
    }
  }

  return (
    <Modal open={open} onClose={onClose} title="Share your typeform" size="small">
      {form?.status !== "published" ? (
        <div className="share-publish-prompt">
          <div className="share-publish-icon">
            <Icon name="link" size={22} />
          </div>
          <h3>Publish to get a shareable link</h3>
          <p>
            This typeform is still a draft. Publish it and anyone with the link
            can fill it out — no login required.
          </p>
          {onPublish ? (
            <button
              type="button"
              className="btn btn-primary"
              onClick={onPublish}
              disabled={publishing}
            >
              {publishing ? <span className="spinner" /> : null}
              {publishing ? "Publishing…" : "Publish typeform"}
            </button>
          ) : null}
        </div>
      ) : (
        <>
          <div className="share-tabs" role="tablist" aria-label="Share options">
            <button
              type="button"
              role="tab"
              aria-selected={tab === "link"}
              className={
                tab === "link" ? "share-tab share-tab-active" : "share-tab"
              }
              onClick={() => setTab("link")}
            >
              <Icon name="link" size={16} />
              Link
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === "embed"}
              className={
                tab === "embed" ? "share-tab share-tab-active" : "share-tab"
              }
              onClick={() => setTab("embed")}
            >
              <Icon name="external" size={16} />
              Embed
            </button>
          </div>

          {tab === "link" ? (
            <div className="share-panel">
              <label className="field-label" htmlFor="public-link">
                Public link
              </label>
              <div className="copy-field">
                <input
                  id="public-link"
                  className="input"
                  value={publicUrl}
                  readOnly
                  onFocus={(event) => event.target.select()}
                />
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => copy(publicUrl, "Link copied")}
                >
                  <Icon name="copy" size={16} />
                  Copy
                </button>
              </div>
              <p className="field-hint">
                Anyone with this link can fill out your typeform. Responses
                appear under Results.
              </p>
              <div className="share-actions">
                <a
                  href={publicUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="btn btn-secondary"
                >
                  <Icon name="external" size={16} />
                  Open form
                </a>
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={() => copy(embedCode, "Embed code copied")}
                >
                  <Icon name="copy" size={16} />
                  Copy embed code
                </button>
              </div>
            </div>
          ) : (
            <div className="share-panel">
              <p className="field-label">Embed on your website</p>
              <p className="field-hint share-embed-hint">
                Paste this code into any page to show the form inline.
              </p>
              <pre className="embed-code">{embedCode}</pre>
              <div className="share-actions">
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => copy(embedCode, "Embed code copied")}
                >
                  <Icon name="copy" size={16} />
                  Copy code
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </Modal>
  );
}
