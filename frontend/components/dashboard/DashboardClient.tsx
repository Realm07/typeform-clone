"use client";

import { useDeferredValue, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { Icon } from "@/components/shared/Icon";
import { useToast } from "@/components/shared/ToastProvider";
import { CreateFormModal } from "./CreateFormModal";
import { FormCard } from "./FormCard";
import { RenameFormModal } from "./RenameFormModal";
import { ShareDialog } from "./ShareDialog";
import { api, getErrorMessage } from "@/lib/api";
import { pluralize } from "@/lib/format";
import type { Form, FormSummary } from "@/lib/types";

type Filter = "all" | "published" | "draft";

const FILTERS: { key: Filter; label: string }[] = [
  { key: "all", label: "All" },
  { key: "published", label: "Published" },
  { key: "draft", label: "Drafts" },
];

function toSummary(form: Form): FormSummary {
  return {
    id: form.id,
    title: form.title,
    description: form.description,
    slug: form.slug,
    status: form.status,
    theme_color: form.theme_color,
    background_color: form.background_color,
    background_color_2: form.background_color_2,
    font_family: form.font_family,
    question_count: form.questions.length,
    response_count: 0,
    partial_count: 0,
    preview_questions: form.questions.slice(0, 2).map((item) => item.title),
    created_at: form.created_at,
    updated_at: form.updated_at,
  };
}

export function DashboardClient({
  initialForms,
}: {
  initialForms: FormSummary[];
}) {
  const router = useRouter();
  const { showToast } = useToast();
  const [forms, setForms] = useState(initialForms);
  const [search, setSearch] = useState("");
  const deferredSearch = useDeferredValue(search);
  const [filter, setFilter] = useState<Filter>("all");
  const [createOpen, setCreateOpen] = useState(false);
  const [renameTarget, setRenameTarget] = useState<FormSummary | null>(null);
  const [shareTarget, setShareTarget] = useState<FormSummary | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<FormSummary | null>(null);
  const [busyFormId, setBusyFormId] = useState<number | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [publishingShare, setPublishingShare] = useState(false);
  const [randomising, setRandomising] = useState(false);

  const counts = useMemo(
    () => ({
      all: forms.length,
      published: forms.filter((form) => form.status === "published").length,
      draft: forms.filter((form) => form.status === "draft").length,
    }),
    [forms],
  );

  const visibleForms = useMemo(() => {
    const query = deferredSearch.trim().toLowerCase();
    return forms.filter((form) => {
      const matchesFilter =
        filter === "all" || form.status === filter;
      const searchable = [
        form.title,
        form.description,
        ...form.preview_questions,
      ]
        .join(" ")
        .toLowerCase();
      return matchesFilter && (!query || searchable.includes(query));
    });
  }, [forms, filter, deferredSearch]);

  function mergeForm(formId: number, changes: Partial<FormSummary>) {
    setForms((current) =>
      current.map((form) =>
        form.id === formId ? { ...form, ...changes } : form,
      ),
    );
    setShareTarget((current) =>
      current && current.id === formId
        ? { ...current, ...changes }
        : current,
    );
  }

  function handleCreated(form: Form) {
    setCreateOpen(false);
    showToast("Your typeform is ready");
    router.push(`/forms/${form.id}`);
  }

  async function handleRandomise() {
    setRandomising(true);
    try {
      const created = await api.randomiseForm();
      showToast("A fresh random typeform is ready");
      router.push(`/forms/${created.id}`);
    } catch (problem) {
      showToast(getErrorMessage(problem), "error");
      setRandomising(false);
    }
  }

  function handleRenamed(formId: number, title: string) {
    mergeForm(formId, { title, updated_at: new Date().toISOString() });
    setRenameTarget(null);
    showToast("Form renamed");
  }

  async function handleDuplicate(form: FormSummary) {
    setBusyFormId(form.id);
    try {
      const copied = await api.duplicateForm(form.id);
      setForms((current) => [toSummary(copied), ...current]);
      showToast("Form duplicated");
    } catch (problem) {
      showToast(getErrorMessage(problem), "error");
    } finally {
      setBusyFormId(null);
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.deleteForm(deleteTarget.id);
      setForms((current) =>
        current.filter((form) => form.id !== deleteTarget.id),
      );
      setDeleteTarget(null);
      showToast("Form deleted");
    } catch (problem) {
      showToast(getErrorMessage(problem), "error");
    } finally {
      setDeleting(false);
    }
  }

  async function handleTogglePublish(form: FormSummary) {
    setBusyFormId(form.id);
    try {
      const updated =
        form.status === "published"
          ? await api.unpublishForm(form.id)
          : await api.publishForm(form.id);
      mergeForm(form.id, {
        status: updated.status,
        slug: updated.slug,
        updated_at: updated.updated_at,
      });
      showToast(
        updated.status === "published"
          ? "Your typeform is live"
          : "Your typeform is now a draft",
      );
    } catch (problem) {
      showToast(getErrorMessage(problem), "error");
    } finally {
      setBusyFormId(null);
    }
  }

  async function handleSharePublish() {
    if (!shareTarget) return;
    setPublishingShare(true);
    try {
      const updated = await api.publishForm(shareTarget.id);
      mergeForm(shareTarget.id, {
        status: updated.status,
        slug: updated.slug,
        updated_at: updated.updated_at,
      });
      showToast("Your typeform is live");
    } catch (problem) {
      showToast(getErrorMessage(problem), "error");
    } finally {
      setPublishingShare(false);
    }
  }

  function resetFilters() {
    setFilter("all");
    setSearch("");
  }

  return (
    <div className="dashboard-page">
      <header className="dashboard-header">
        <div className="dashboard-heading">
          <p className="dashboard-breadcrumb">My workspace</p>
          <h1 className="dashboard-title">
            Forms
            <span className="dashboard-title-count">{forms.length}</span>
          </h1>
        </div>

        <div className="dashboard-actions">
          <label className="search-box">
            <Icon name="search" size={18} />
            <span className="sr-only">Search forms</span>
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search forms"
            />
          </label>
          <button
            type="button"
            className="btn btn-secondary dashboard-randomise-button"
            onClick={() => void handleRandomise()}
            disabled={randomising}
          >
            {randomising ? (
              <span className="spinner" />
            ) : (
              <Icon name="dice" size={18} />
            )}
            {randomising ? "Randomising" : "Randomise"}
          </button>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => setCreateOpen(true)}
          >
            <Icon name="plus" size={18} />
            Create a typeform
          </button>
        </div>
      </header>

      <div className="dashboard-toolbar">
        <div className="filter-tabs" role="group" aria-label="Filter forms">
          {FILTERS.map((item) => (
            <button
              key={item.key}
              type="button"
              aria-pressed={filter === item.key}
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
        <p className="toolbar-result-count">
          {visibleForms.length}{" "}
          {pluralize(visibleForms.length, "typeform")}
        </p>
      </div>

      {visibleForms.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state-icon">
            <Icon
              name={forms.length === 0 ? "sparkles" : "search"}
              size={22}
            />
          </div>
          <h3>
            {forms.length === 0 ? "No typeforms yet" : "No forms found"}
          </h3>
          <p>
            {forms.length === 0
              ? "Start with a blank page. Your first question is already waiting inside."
              : "Try a different search or filter to find what you're looking for."}
          </p>
          {forms.length === 0 ? (
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => setCreateOpen(true)}
            >
              <Icon name="plus" size={17} />
              Create a typeform
            </button>
          ) : (
            <button
              type="button"
              className="btn btn-secondary"
              onClick={resetFilters}
            >
              Clear filters
            </button>
          )}
        </div>
      ) : (
        <div className="form-grid">
          {visibleForms.map((form) => (
            <FormCard
              key={form.id}
              form={form}
              busy={busyFormId === form.id}
              onEdit={() => router.push(`/forms/${form.id}`)}
              onResults={() => router.push(`/forms/${form.id}/results`)}
              onShare={() => setShareTarget(form)}
              onRename={() => setRenameTarget(form)}
              onDuplicate={() => handleDuplicate(form)}
              onDelete={() => setDeleteTarget(form)}
              onTogglePublish={() => handleTogglePublish(form)}
            />
          ))}

          {!search.trim() && filter !== "draft" ? (
            <button
              type="button"
              className="form-card-new"
              onClick={() => setCreateOpen(true)}
            >
              <span className="form-card-new-icon">
                <Icon name="plus" size={22} />
              </span>
              <span className="form-card-new-title">Create a typeform</span>
              <span className="form-card-new-hint">Start from a blank page</span>
            </button>
          ) : null}
        </div>
      )}

      <CreateFormModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onCreated={handleCreated}
      />

      <RenameFormModal
        form={renameTarget}
        onClose={() => setRenameTarget(null)}
        onRenamed={handleRenamed}
      />

      <ShareDialog
        open={shareTarget !== null}
        onClose={() => setShareTarget(null)}
        form={shareTarget}
        onPublish={handleSharePublish}
        publishing={publishingShare}
      />

      <ConfirmDialog
        open={deleteTarget !== null}
        title="Delete typeform?"
        description={
          deleteTarget
            ? `“${deleteTarget.title}” and every response will be permanently deleted. This cannot be undone.`
            : ""
        }
        confirmLabel="Delete form"
        dangerous
        busy={deleting}
        onConfirm={handleDelete}
        onClose={() => setDeleteTarget(null)}
      />
    </div>
  );
}
