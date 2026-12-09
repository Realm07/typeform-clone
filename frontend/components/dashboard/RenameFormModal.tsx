"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Modal } from "@/components/shared/Modal";
import { api, getErrorMessage } from "@/lib/api";
import type { FormSummary } from "@/lib/types";

interface RenameFormModalProps {
  form: FormSummary | null;
  onClose: () => void;
  onRenamed: (formId: number, title: string) => void;
}

export function RenameFormModal({
  form,
  onClose,
  onRenamed,
}: RenameFormModalProps) {
  const [title, setTitle] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (form) {
      setTitle(form.title);
      setError("");
      setBusy(false);
    }
  }, [form]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!form) return;
    const cleanTitle = title.trim();
    if (!cleanTitle) {
      setError("The form name cannot be empty.");
      return;
    }

    setBusy(true);
    setError("");
    try {
      const updated = await api.updateForm(form.id, { title: cleanTitle });
      onRenamed(updated.id, updated.title);
    } catch (problem) {
      setError(getErrorMessage(problem));
      setBusy(false);
    }
  }

  return (
    <Modal
      open={form !== null}
      onClose={onClose}
      title="Rename typeform"
    >
      <form onSubmit={handleSubmit} className="modal-form">
        <div className="form-field">
          <label className="field-label" htmlFor="rename-form-title">
            Form name
          </label>
          <input
            id="rename-form-title"
            className="input"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            maxLength={200}
            autoFocus
          />
          {error ? <p className="field-error">{error}</p> : null}
        </div>
        <div className="modal-actions">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={onClose}
            disabled={busy}
          >
            Cancel
          </button>
          <button type="submit" className="btn btn-primary" disabled={busy}>
            {busy ? <span className="spinner" /> : null}
            {busy ? "Saving…" : "Save"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
