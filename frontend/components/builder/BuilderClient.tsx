"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { Icon } from "@/components/shared/Icon";
import { Logo } from "@/components/shared/Logo";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { useToast } from "@/components/shared/ToastProvider";
import { ShareDialog } from "@/components/dashboard/ShareDialog";
import { api, getErrorMessage } from "@/lib/api";
import { questionTypeLabel } from "@/lib/question-types";
import type {
  Form,
  FormSettingsPatch,
  JumpInput,
  Question,
  QuestionPatch,
  QuestionType,
} from "@/lib/types";
import { BuilderOutline } from "./BuilderOutline";
import { BuilderPreview } from "./BuilderPreview";
import { LogicPanel } from "./LogicPanel";
import { QuestionEditor } from "./QuestionEditor";
import { ThemePanel } from "./ThemePanel";

type Selection = number | "start" | "ending";
type SaveState = "saved" | "saving" | "error";

interface BuilderClientProps {
  initialForm: Form;
}

export function BuilderClient({ initialForm }: BuilderClientProps) {
  const router = useRouter();
  const { showToast } = useToast();
  const [form, setForm] = useState<Form>(initialForm);
  const [selected, setSelected] = useState<Selection>("start");
  const [adding, setAdding] = useState(false);
  const [randomising, setRandomising] = useState(false);
  const [randomMenuOpen, setRandomMenuOpen] = useState(false);
  const [replaceOpen, setReplaceOpen] = useState(false);
  const [replacing, setReplacing] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Question | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [saveState, setSaveState] = useState<SaveState>("saved");
  const firstSelection = useRef(true);

  const questionTimers = useRef(new Map<number, number>());
  const questionPatches = useRef(new Map<number, QuestionPatch>());
  const formTimer = useRef<number | null>(null);
  const formPatch = useRef<FormSettingsPatch>({});
  const pendingSaves = useRef(0);
  const saveFailed = useRef(false);
  const dirtyRef = useRef(false);
  const leavingRef = useRef(false);
  const randomMenuRef = useRef<HTMLDivElement>(null);
  const randomMenuButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const timers = questionTimers.current;
    return () => {
      timers.forEach((timer) => window.clearTimeout(timer));
      if (formTimer.current !== null) {
        window.clearTimeout(formTimer.current);
      }
    };
  }, []);

  // Warn before a reload or tab close while edits are still queued or failed.
  useEffect(() => {
    function handleBeforeUnload(event: BeforeUnloadEvent) {
      if (!dirtyRef.current) return;
      event.preventDefault();
      event.returnValue = "";
    }

    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, []);

  // On narrow screens the outline sits above the canvas, so choosing a section
  // should bring its editor into view instead of leaving it below the fold.
  useEffect(() => {
    if (firstSelection.current) {
      firstSelection.current = false;
      return;
    }
    if (!window.matchMedia("(max-width: 1020px)").matches) {
      return;
    }
    document
      .querySelector(".builder-canvas")
      ?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [selected]);

  // The randomise split-button menu mirrors the dashboard card menu: focus
  // moves to the first item, arrows cycle, and Escape returns to the trigger.
  useEffect(() => {
    if (!randomMenuOpen) return;

    const focusTimer = window.setTimeout(() => {
      randomMenuRef.current
        ?.querySelector<HTMLButtonElement>('[role="menuitem"]')
        ?.focus();
    }, 0);

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        setRandomMenuOpen(false);
        randomMenuButtonRef.current?.focus();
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
        randomMenuRef.current?.querySelectorAll<HTMLButtonElement>(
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
  }, [randomMenuOpen]);

  function beginSave() {
    if (pendingSaves.current === 0) {
      saveFailed.current = false;
    }
    pendingSaves.current += 1;
    setSaveState("saving");
  }

  function endSave(ok: boolean) {
    pendingSaves.current = Math.max(0, pendingSaves.current - 1);
    if (!ok) saveFailed.current = true;
    if (pendingSaves.current === 0) {
      if (saveFailed.current) {
        setSaveState("error");
        dirtyRef.current = true;
      } else {
        setSaveState("saved");
        dirtyRef.current =
          questionPatches.current.size > 0 ||
          Object.keys(formPatch.current).length > 0;
      }
    }
  }

  async function flushQuestion(
    questionId: number,
    notify = true,
  ): Promise<boolean> {
    const patch = questionPatches.current.get(questionId);
    if (!patch || Object.keys(patch).length === 0) return true;
    questionPatches.current.delete(questionId);

    const timer = questionTimers.current.get(questionId);
    if (timer) {
      window.clearTimeout(timer);
      questionTimers.current.delete(questionId);
    }

    beginSave();
    try {
      await api.updateQuestion(form.id, questionId, patch);
      endSave(true);
      return true;
    } catch (problem) {
      endSave(false);
      // Keep the failed edit queued so the next save or retry can send it.
      questionPatches.current.set(questionId, {
        ...patch,
        ...(questionPatches.current.get(questionId) || {}),
      });
      if (notify) showToast(getErrorMessage(problem), "error");
      return false;
    }
  }

  async function flushFormPatch(notify = true): Promise<boolean> {
    const patch = formPatch.current;
    if (Object.keys(patch).length === 0) return true;
    formPatch.current = {};

    if (formTimer.current !== null) {
      window.clearTimeout(formTimer.current);
      formTimer.current = null;
    }

    if (patch.title !== undefined && !patch.title.trim()) {
      return true;
    }

    beginSave();
    try {
      await api.updateForm(form.id, patch);
      endSave(true);
      return true;
    } catch (problem) {
      endSave(false);
      formPatch.current = {
        ...patch,
        ...formPatch.current,
      };
      if (notify) showToast(getErrorMessage(problem), "error");
      return false;
    }
  }

  async function flushAll(notify = true): Promise<boolean> {
    const ids = Array.from(questionPatches.current.keys());
    const outcomes = await Promise.all([
      ...ids.map((questionId) => flushQuestion(questionId, notify)),
      flushFormPatch(notify),
    ]);

    // A debounced save may already have been in flight when this gate started.
    // Wait for it too so navigation never races a request that is about to fail.
    while (pendingSaves.current > 0) {
      await new Promise((resolve) => window.setTimeout(resolve, 25));
    }

    return (
      outcomes.every(Boolean) &&
      !saveFailed.current &&
      questionPatches.current.size === 0 &&
      Object.keys(formPatch.current).length === 0
    );
  }

  async function ensureSaved(): Promise<boolean> {
    const saved = await flushAll(false);
    if (!saved) {
      showToast(
        "Your latest changes could not be saved. Check your connection and try again.",
        "error",
      );
    }
    return saved;
  }

  async function navigateAfterSave(href: string) {
    if (leavingRef.current) return;
    if (!(await ensureSaved())) return;
    leavingRef.current = true;
    router.push(href);
  }

  function applyQuestionPatch(question: Question, patch: QuestionPatch): Question {
    const next: Question = { ...question, ...patch } as Question;
    if (patch.jumps) {
      next.jumps = patch.jumps.map((jump, index) => ({
        id: -(index + 1),
        value: jump.value,
        target_question_id: jump.target_question_id,
      }));
    }
    return next;
  }

  function handleQuestionPatch(questionId: number, patch: QuestionPatch) {
    dirtyRef.current = true;
    setForm((current) => ({
      ...current,
      questions: current.questions.map((question) =>
        question.id === questionId
          ? applyQuestionPatch(question, patch)
          : question,
      ),
    }));

    const merged = {
      ...(questionPatches.current.get(questionId) || {}),
      ...patch,
    };
    questionPatches.current.set(questionId, merged);

    const existing = questionTimers.current.get(questionId);
    if (existing) window.clearTimeout(existing);
    questionTimers.current.set(
      questionId,
      window.setTimeout(() => {
        void flushQuestion(questionId);
      }, 600),
    );
  }

  function handleLogicPatch(questionId: number, jumps: JumpInput[]) {
    handleQuestionPatch(questionId, { jumps });
    const timer = questionTimers.current.get(questionId);
    if (timer) window.clearTimeout(timer);
    questionTimers.current.set(
      questionId,
      window.setTimeout(() => {
        void flushQuestion(questionId);
      }, 250),
    );
  }

  function applyFormPatch(current: Form, patch: FormSettingsPatch): Form {
    return { ...current, ...patch } as Form;
  }

  function handleFormPatch(patch: FormSettingsPatch) {
    dirtyRef.current = true;
    setForm((current) => applyFormPatch(current, patch));
    formPatch.current = { ...formPatch.current, ...patch };

    if (formTimer.current !== null) window.clearTimeout(formTimer.current);
    formTimer.current = window.setTimeout(() => {
      void flushFormPatch();
    }, 550);
  }

  async function refreshForm(preferredSelection?: Selection) {
    try {
      const fresh = await api.getForm(form.id);
      setForm(fresh);
      if (typeof preferredSelection === "number") {
        const exists = fresh.questions.some(
          (question) => question.id === preferredSelection,
        );
        setSelected(exists ? preferredSelection : "start");
      }
    } catch {
      // The toast from the failed action already explains the problem.
    }
  }

  async function handleAddQuestion(type: QuestionType) {
    setAdding(true);
    try {
      const created = await api.createQuestion(form.id, { type });
      setForm((current) => ({
        ...current,
        questions: [...current.questions, created],
      }));
      setSelected(created.id);
      showToast(`${questionTypeLabel(type)} question added`);
    } catch (problem) {
      showToast(getErrorMessage(problem), "error");
    } finally {
      setAdding(false);
    }
  }

  async function handleRandomise() {
    setRandomising(true);
    // Do not strand edits from the form the creator was just working on.
    if (!(await ensureSaved())) {
      setRandomising(false);
      return;
    }
    try {
      const created = await api.randomiseForm();
      showToast("A fresh random typeform is ready");
      router.push(`/forms/${created.id}`);
    } catch (problem) {
      showToast(getErrorMessage(problem), "error");
      setRandomising(false);
    }
  }

  async function handleReplace() {
    setReplacing(true);
    if (!(await ensureSaved())) {
      setReplacing(false);
      return;
    }
    try {
      const updated = await api.replaceWithRandomForm(form.id);

      questionTimers.current.forEach((timer) => window.clearTimeout(timer));
      questionTimers.current.clear();
      questionPatches.current.clear();
      formPatch.current = {};
      if (formTimer.current !== null) {
        window.clearTimeout(formTimer.current);
        formTimer.current = null;
      }

      setForm(updated);
      setSelected("start");
      setReplaceOpen(false);
      dirtyRef.current = false;
      saveFailed.current = false;
      pendingSaves.current = 0;
      setSaveState("saved");
      showToast("This typeform is now a fresh random one");
    } catch (problem) {
      showToast(getErrorMessage(problem), "error");
    } finally {
      setReplacing(false);
    }
  }

  function reorderQuestions(sourceIndex: number, targetIndex: number) {
    if (
      sourceIndex === targetIndex ||
      sourceIndex < 0 ||
      targetIndex < 0 ||
      sourceIndex >= form.questions.length ||
      targetIndex >= form.questions.length
    ) {
      return;
    }

    const nextQuestions = [...form.questions];
    const [moved] = nextQuestions.splice(sourceIndex, 1);
    nextQuestions.splice(targetIndex, 0, moved);
    const ordered = nextQuestions.map((question, index) => ({
      ...question,
      position: index,
    }));

    setForm((current) => ({ ...current, questions: ordered }));

    api
      .reorderQuestions(
        form.id,
        ordered.map((question) => question.id),
      )
      .catch((problem) => {
        showToast(getErrorMessage(problem), "error");
        void refreshForm();
      });
  }

  function handleReorder(sourceId: number, targetId: number) {
    const sourceIndex = form.questions.findIndex(
      (question) => question.id === sourceId,
    );
    const targetIndex = form.questions.findIndex(
      (question) => question.id === targetId,
    );
    reorderQuestions(sourceIndex, targetIndex);
  }

  function handleMove(questionId: number, direction: -1 | 1) {
    const sourceIndex = form.questions.findIndex(
      (question) => question.id === questionId,
    );
    reorderQuestions(sourceIndex, sourceIndex + direction);
  }

  async function handleDeleteQuestion() {
    if (!deleteTarget) return;
    setDeleting(true);

    // Drop any debounced edits for the question we are about to remove so a
    // late save cannot fire against a deleted id.
    const pendingTimer = questionTimers.current.get(deleteTarget.id);
    if (pendingTimer) {
      window.clearTimeout(pendingTimer);
      questionTimers.current.delete(deleteTarget.id);
    }
    questionPatches.current.delete(deleteTarget.id);

    const deletedIndex = form.questions.findIndex(
      (question) => question.id === deleteTarget.id,
    );
    const remaining = form.questions.filter(
      (question) => question.id !== deleteTarget.id,
    );
    const fallback: Selection =
      remaining.length > 0
        ? remaining[Math.min(Math.max(deletedIndex, 0), remaining.length - 1)].id
        : "start";
    try {
      await api.deleteQuestion(form.id, deleteTarget.id);
      setForm((current) => ({
        ...current,
        questions: current.questions
          .filter((question) => question.id !== deleteTarget.id)
          .map((question, index) => ({ ...question, position: index })),
      }));
      if (selected === deleteTarget.id) {
        setSelected(fallback);
      }
      setDeleteTarget(null);
      showToast("Question deleted");
      void refreshForm(fallback);
    } catch (problem) {
      showToast(getErrorMessage(problem), "error");
    } finally {
      setDeleting(false);
    }
  }

  async function handlePublish() {
    setPublishing(true);
    if (!(await ensureSaved())) {
      setPublishing(false);
      return;
    }
    try {
      const updated =
        form.status === "published"
          ? await api.unpublishForm(form.id)
          : await api.publishForm(form.id);
      setForm((current) => ({
        ...current,
        status: updated.status,
        published_at: updated.published_at,
        slug: updated.slug,
      }));
      showToast(
        updated.status === "published"
          ? "Your typeform is live"
          : "Your typeform is now a draft",
      );
    } catch (problem) {
      showToast(getErrorMessage(problem), "error");
    } finally {
      setPublishing(false);
    }
  }

  async function handleSharePublish() {
    setPublishing(true);
    if (!(await ensureSaved())) {
      setPublishing(false);
      return;
    }
    try {
      const updated = await api.publishForm(form.id);
      setForm((current) => ({
        ...current,
        status: updated.status,
        published_at: updated.published_at,
        slug: updated.slug,
      }));
      showToast("Your typeform is live");
    } catch (problem) {
      showToast(getErrorMessage(problem), "error");
    } finally {
      setPublishing(false);
    }
  }

  const selectedQuestion =
    typeof selected === "number"
      ? form.questions.find((question) => question.id === selected) || null
      : null;
  const selectedIndex = selectedQuestion
    ? form.questions.findIndex(
        (question) => question.id === selectedQuestion.id,
      )
    : -1;

  return (
    <div className="builder">
      <header className="builder-topbar">
        <div className="builder-topbar-left">
          <Link
            href="/"
            className="builder-back"
            aria-label="Back to my forms"
            onClick={(event) => {
              event.preventDefault();
              void navigateAfterSave("/");
            }}
          >
            <Icon name="arrow-left" size={18} />
          </Link>
          <Link
            href="/"
            className="builder-logo-link"
            aria-label="typeform home"
            onClick={(event) => {
              event.preventDefault();
              void navigateAfterSave("/");
            }}
          >
            <Logo small />
          </Link>
          <span className="builder-topbar-divider" />
          <div className="builder-title-wrap">
            <input
              className="builder-topbar-title-input"
              value={form.title}
              onChange={(event) => handleFormPatch({ title: event.target.value })}
              onBlur={() => {
                if (!form.title.trim()) {
                  handleFormPatch({ title: "Untitled form" });
                }
              }}
              maxLength={200}
              aria-label="Form title"
            />
            <div className="builder-title-meta">
              <StatusBadge status={form.status} />
              <span className="meta-separator">·</span>
              <span>
                {form.questions.length}{" "}
                {form.questions.length === 1 ? "question" : "questions"}
              </span>
            </div>
          </div>
        </div>

        <div className="builder-topbar-right">
          <span
            className={
              saveState === "error"
                ? "builder-save-state builder-save-state-error"
                : "builder-save-state"
            }
          >
            {saveState === "saving" ? (
              <>
                <span className="spinner" />
                Saving
              </>
            ) : saveState === "error" ? (
              <>
                <Icon name="warning" size={14} />
                Not saved
              </>
            ) : (
              <>
                <Icon name="check" size={14} />
                Saved
              </>
            )}
          </span>

          <div
            className="builder-randomise-group"
            onBlur={(event) => {
              if (
                randomMenuOpen &&
                !event.currentTarget.contains(
                  event.relatedTarget as Node | null,
                )
              ) {
                setRandomMenuOpen(false);
              }
            }}
          >
            <button
              type="button"
              className="btn btn-sm builder-topbar-action builder-randomise-button"
              onClick={() => void handleRandomise()}
              disabled={randomising}
              aria-label="Create a random typeform"
              title="Create a random typeform"
            >
              {randomising ? (
                <span className="spinner" />
              ) : (
                <Icon name="dice" size={16} />
              )}
              <span className="builder-action-label">
                {randomising ? "Randomising" : "Randomise"}
              </span>
            </button>
            <button
              ref={randomMenuButtonRef}
              type="button"
              className="btn btn-sm builder-randomise-toggle"
              aria-label="More randomise options"
              title="More randomise options"
              aria-haspopup="menu"
              aria-expanded={randomMenuOpen}
              disabled={randomising || replacing}
              onClick={() => setRandomMenuOpen((open) => !open)}
            >
              <Icon name="chevron-down" size={14} />
            </button>

            {randomMenuOpen ? (
              <>
                <button
                  type="button"
                  className="card-menu-scrim"
                  tabIndex={-1}
                  aria-hidden="true"
                  onClick={() => setRandomMenuOpen(false)}
                />
                <div
                  className="card-menu builder-randomise-menu"
                  role="menu"
                  ref={randomMenuRef}
                >
                  <button
                    type="button"
                    role="menuitem"
                    className="menu-item"
                    onClick={() => {
                      setRandomMenuOpen(false);
                      void handleRandomise();
                    }}
                  >
                    <Icon name="dice" size={16} />
                    New random typeform
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    className="menu-item"
                    onClick={() => {
                      setRandomMenuOpen(false);
                      setReplaceOpen(true);
                    }}
                  >
                    <Icon name="refresh" size={16} />
                    Replace this form
                  </button>
                </div>
              </>
            ) : null}
          </div>

          <button
            type="button"
            className="btn btn-ghost btn-sm builder-topbar-action"
            onClick={() => setPreviewOpen(true)}
            aria-label="Preview form"
          >
            <Icon name="eye" size={16} />
            <span className="builder-action-label">Preview</span>
          </button>

          <Link
            href={`/forms/${form.id}/results`}
            className="btn btn-ghost btn-sm builder-topbar-action"
            aria-label="View results"
            onClick={(event) => {
              event.preventDefault();
              void navigateAfterSave(`/forms/${form.id}/results`);
            }}
          >
            <Icon name="chart" size={16} />
            <span className="builder-action-label">Results</span>
          </Link>

          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => setShareOpen(true)}
            aria-label="Share typeform"
          >
            <Icon name="share" size={15} />
            <span className="builder-action-label">Share</span>
          </button>

          <button
            type="button"
            className="btn btn-primary btn-sm builder-publish-button"
            onClick={handlePublish}
            disabled={publishing}
          >
            {publishing ? (
              <span className="spinner" />
            ) : (
              <Icon name="external" size={15} />
            )}
            {form.status === "published" ? "Unpublish" : "Publish"}
          </button>
        </div>
      </header>

      <div className="builder-body">
        <BuilderOutline
          questions={form.questions}
          selected={selected}
          adding={adding}
          onSelect={setSelected}
          onReorder={handleReorder}
          onAdd={handleAddQuestion}
        />

        <main className="builder-canvas">
          {selected === "start" ? (
            <section className="builder-editor">
              <div className="builder-editor-head">
                <div className="builder-editor-type">
                  <span className="builder-type-icon">
                    <Icon name="sparkles" size={17} />
                  </span>
                  <div>
                    <p className="builder-panel-label">Form</p>
                    <span className="builder-type-name">Welcome screen</span>
                  </div>
                </div>
                <span className="builder-head-chip">First impression</span>
              </div>

              <div className="builder-editor-body">
                <div className="builder-field">
                  <label className="builder-field-label" htmlFor="form-title">
                    Form title
                  </label>
                  <textarea
                    id="form-title"
                    className="builder-title-input"
                    value={form.title}
                    onChange={(event) =>
                      handleFormPatch({ title: event.target.value })
                    }
                    onBlur={() => {
                      if (!form.title.trim()) {
                        handleFormPatch({ title: "Untitled form" });
                      }
                    }}
                    rows={2}
                    maxLength={200}
                    placeholder="Name your typeform"
                  />
                </div>

                <div className="builder-field">
                  <label
                    className="builder-field-label"
                    htmlFor="form-description"
                  >
                    Description <span className="builder-optional">Optional</span>
                  </label>
                  <textarea
                    id="form-description"
                    className="textarea builder-description-input"
                    value={form.description}
                    onChange={(event) =>
                      handleFormPatch({ description: event.target.value })
                    }
                    rows={3}
                    maxLength={1500}
                    placeholder="Tell people what this form is about and why their answers matter."
                  />
                </div>

                <div className="builder-welcome-preview">
                  <p className="builder-panel-label">Welcome screen preview</p>
                  <div className="builder-welcome-card">
                    <h2>{form.title || "Untitled form"}</h2>
                    <p>
                      {form.description ||
                        "Your description will appear here. Keep it short and friendly."}
                    </p>
                    <span className="builder-welcome-meta">
                      {form.questions.length} question
                      {form.questions.length === 1 ? "" : "s"} · about{" "}
                      {Math.max(1, Math.round(form.questions.length * 0.35))} min
                    </span>
                    <span className="builder-welcome-button">
                      Start
                      <Icon name="arrow-right" size={14} />
                    </span>
                  </div>
                </div>

                <div className="builder-type-note">
                  <Icon name="sparkles" size={15} />
                  <span>
                    Tip: a short, specific title and one friendly sentence gets
                    more completions than a long introduction.
                  </span>
                </div>
              </div>
            </section>
          ) : null}

          {selected === "ending" ? (
            <section className="builder-editor">
              <div className="builder-editor-head">
                <div className="builder-editor-type">
                  <span className="builder-type-icon">
                    <Icon name="check-circle" size={17} />
                  </span>
                  <div>
                    <p className="builder-panel-label">Form</p>
                    <span className="builder-type-name">Thank you screen</span>
                  </div>
                </div>
                <span className="builder-head-chip">After submission</span>
              </div>

              <div className="builder-editor-body">
                <div className="builder-field">
                  <label
                    className="builder-field-label"
                    htmlFor="thank-you-title"
                  >
                    Title
                  </label>
                  <textarea
                    id="thank-you-title"
                    className="builder-title-input"
                    value={form.thank_you_title}
                    onChange={(event) =>
                      handleFormPatch({ thank_you_title: event.target.value })
                    }
                    rows={2}
                    maxLength={200}
                    placeholder="Thanks for completing this typeform"
                  />
                </div>

                <div className="builder-field">
                  <label
                    className="builder-field-label"
                    htmlFor="thank-you-message"
                  >
                    Message <span className="builder-optional">Optional</span>
                  </label>
                  <textarea
                    id="thank-you-message"
                    className="textarea builder-description-input"
                    value={form.thank_you_message}
                    onChange={(event) =>
                      handleFormPatch({ thank_you_message: event.target.value })
                    }
                    rows={3}
                    maxLength={1500}
                    placeholder="Say thank you and let people know what happens next."
                  />
                </div>

                <div className="builder-welcome-preview">
                  <p className="builder-panel-label">Thank you screen preview</p>
                  <div className="builder-welcome-card builder-ending-card">
                    <span className="builder-ending-check">
                      <Icon name="check" size={22} />
                    </span>
                    <h2>
                      {form.thank_you_title ||
                        "Thanks for completing this typeform"}
                    </h2>
                    <p>
                      {form.thank_you_message ||
                        "Your response has been recorded."}
                    </p>
                  </div>
                </div>
              </div>
            </section>
          ) : null}

          {selectedQuestion ? (
            <QuestionEditor
              question={selectedQuestion}
              index={selectedIndex}
              total={form.questions.length}
              onPatch={handleQuestionPatch}
              onMove={handleMove}
              onDelete={setDeleteTarget}
            />
          ) : null}

          {selected !== "start" &&
          selected !== "ending" &&
          !selectedQuestion ? (
            <div className="builder-editor builder-missing">
              <p>That question no longer exists.</p>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setSelected("start")}
              >
                Back to the form
              </button>
            </div>
          ) : null}
        </main>

        <aside className="builder-side">
          <ThemePanel form={form} onPatch={handleFormPatch} />
          <LogicPanel
            question={selectedQuestion}
            questions={form.questions}
            onPatch={handleLogicPatch}
          />
        </aside>
      </div>

      {previewOpen ? (
        <BuilderPreview form={form} onClose={() => setPreviewOpen(false)} />
      ) : null}

      <ShareDialog
        open={shareOpen}
        onClose={() => setShareOpen(false)}
        form={{ title: form.title, slug: form.slug, status: form.status }}
        onPublish={handleSharePublish}
        publishing={publishing}
      />

      <ConfirmDialog
        open={replaceOpen}
        title="Replace this typeform?"
        description={
          replaceOpen
            ? `“${form.title || "This typeform"}” will be replaced with a brand-new random typeform. Its current questions and any responses collected will be permanently deleted. The public link stays the same.`
            : ""
        }
        confirmLabel="Replace typeform"
        dangerous
        busy={replacing}
        onConfirm={handleReplace}
        onClose={() => {
          if (!replacing) setReplaceOpen(false);
        }}
      />

      <ConfirmDialog
        open={deleteTarget !== null}
        title="Delete question?"
        description={
          deleteTarget
            ? `“${deleteTarget.title || "Untitled question"}” will be removed. Logic jumps that point to it will also be deleted.`
            : ""
        }
        confirmLabel="Delete question"
        dangerous
        busy={deleting}
        onConfirm={handleDeleteQuestion}
        onClose={() => setDeleteTarget(null)}
      />
    </div>
  );
}
