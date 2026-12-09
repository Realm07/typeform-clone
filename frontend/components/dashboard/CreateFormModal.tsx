"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Modal } from "@/components/shared/Modal";
import { api, getErrorMessage } from "@/lib/api";
import type { Form } from "@/lib/types";

interface CreateFormModalProps {
  open: boolean;
  onClose: () => void;
  onCreated: (form: Form) => void;
}

export function CreateFormModal({
  open,
  onClose,
  onCreated,
}: CreateFormModalProps) {
  const [title, setTitle] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (open) {
      setTitle("");
      setError("");
      setBusy(false);
    }
  }, [open]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const cleanTitle = title.trim();
    if (!cleanTitle) {
      setError("Please give your form a name.");
      return;
    }

    setBusy(true);
    setError("");
    try {
      const form = await api.createForm(cleanTitle);
      onCreated(form);
    } catch (problem) {
      setError(getErrorMessage(problem));
      setBusy(false);
    }
  }

  return (
    <Modal open={open} onClose={onClose} title="Create a typeform">
      <form onSubmit={handleSubmit} className="modal-form">
        <div className="form-field">
          <label className="field-label" htmlFor="new-form-title">
            Form name
          </label>
          <input
            id="new-form-title"
            className="input"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            placeholder="Customer feedback"
            maxLength={200}
            autoFocus
          />
          <p className="field-hint">
            You can change this later. A starter question is added for you.
          </p>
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
            {busy ? "Creating…" : "Create form"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
