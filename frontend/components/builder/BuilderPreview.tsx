"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Icon } from "@/components/shared/Icon";
import { QuestionField } from "@/components/filler/QuestionField";
import { formThemeStyle } from "@/lib/theme";
import type { Form } from "@/lib/types";
import { validateAnswer } from "@/lib/validation";

interface BuilderPreviewProps {
  form: Form;
  onClose: () => void;
}

type PreviewStage = "welcome" | "question" | "ending";
type Device = "desktop" | "mobile";

export function BuilderPreview({ form, onClose }: BuilderPreviewProps) {
  const [stage, setStage] = useState<PreviewStage>("welcome");
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [error, setError] = useState("");
  const [device, setDevice] = useState<Device>("desktop");
  const [history, setHistory] = useState<number[]>([]);

  const themeStyle = useMemo(() => formThemeStyle(form), [form]);
  const questions = form.questions;
  const current = questions[index];
  const total = questions.length || 1;
  const progress = Math.round(((index + 1) / total) * 100);

  function next() {
    if (!current) return;
    const problem = validateAnswer(current, answers[current.id] || "");
    if (problem) {
      setError(problem);
      return;
    }
    setError("");

    const value = answers[current.id] || "";
    let target: number | "end" =
      index + 1 >= questions.length ? "end" : index + 1;
    const jump = current.jumps.find((rule) => rule.value === value);
    if (jump) {
      if (jump.target_question_id === null) {
        target = "end";
      } else {
        const jumpIndex = questions.findIndex(
          (item) => item.id === jump.target_question_id,
        );
        if (jumpIndex !== -1) target = jumpIndex;
      }
    }

    if (target === "end") {
      setStage("ending");
      return;
    }
    setHistory((previous) => [...previous, index]);
    setIndex(target);
  }

  function back() {
    setError("");
    if (history.length > 0) {
      const previous = history[history.length - 1];
      setHistory((entries) => entries.slice(0, -1));
      setIndex(previous);
      return;
    }
    if (index === 0) {
      setHistory([]);
      setStage("welcome");
      return;
    }
    setIndex(Math.max(0, index - 1));
  }

  function restart() {
    setStage("welcome");
    setIndex(0);
    setAnswers({});
    setError("");
    setHistory([]);
  }

  // Keep the latest next() available to the keyboard listener without
  // re-registering it on every keystroke.
  const nextRef = useRef(next);
  nextRef.current = next;

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        onClose();
        return;
      }

      if (event.key !== "Enter" || event.shiftKey) return;

      const target = event.target as HTMLElement | null;
      const tag = target?.tagName?.toLowerCase();
      if (tag === "button" || tag === "select") return;

      event.preventDefault();
      if (stage === "welcome") {
        if (questions.length > 0) setStage("question");
      } else if (stage === "question") {
        nextRef.current();
      } else {
        setStage("welcome");
        setIndex(0);
        setAnswers({});
        setError("");
        setHistory([]);
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [onClose, questions.length, stage]);

  return (
    <div className="builder-preview-overlay" role="dialog" aria-modal="true">
      <header className="builder-preview-bar">
        <div className="builder-preview-title">
          <span className="builder-preview-live-dot" />
          Preview
          <span className="builder-preview-note">No responses are recorded</span>
        </div>
        <div className="builder-preview-devices">
          <button
            type="button"
            className={
              device === "desktop"
                ? "builder-device-button builder-device-active"
                : "builder-device-button"
            }
            onClick={() => setDevice("desktop")}
            aria-label="Desktop preview"
          >
            <Icon name="monitor" size={17} />
          </button>
          <button
            type="button"
            className={
              device === "mobile"
                ? "builder-device-button builder-device-active"
                : "builder-device-button"
            }
            onClick={() => setDevice("mobile")}
            aria-label="Mobile preview"
          >
            <Icon name="phone" size={17} />
          </button>
        </div>
        <button
          type="button"
          className="btn btn-secondary btn-sm builder-preview-close"
          onClick={onClose}
        >
          <Icon name="close" size={16} />
          Close preview
        </button>
      </header>

      <div className="builder-preview-stage">
        <div
          className={
            device === "mobile"
              ? "builder-preview-frame builder-preview-frame-mobile"
              : "builder-preview-frame"
          }
        >
          <div className="preview-filler" style={themeStyle}>
            <div className="preview-filler-topbar">
              <span className="preview-filler-brand">typeform</span>
              {stage === "question" ? (
                <span>
                  {index + 1} / {questions.length}
                </span>
              ) : null}
            </div>

            {stage === "welcome" ? (
              <div className="preview-filler-content preview-filler-center">
                <p className="preview-filler-kicker">Welcome</p>
                <h1>{form.title}</h1>
                {form.description ? <p>{form.description}</p> : null}
                <span className="preview-filler-meta">
                  {questions.length}{" "}
                  {questions.length === 1 ? "question" : "questions"}
                </span>
                <button
                  type="button"
                  className="preview-filler-button"
                  onClick={() => {
                    if (questions.length > 0) setStage("question");
                  }}
                >
                  Start
                  <Icon name="arrow-right" size={16} />
                </button>
              </div>
            ) : null}

            {stage === "question" && current ? (
              <>
                <div className="preview-filler-progress">
                  <span style={{ width: `${progress}%` }} />
                </div>
                <div className="preview-filler-content">
                  <p className="preview-filler-kicker">
                    {index + 1}
                    <Icon name="arrow-right" size={12} />
                  </p>
                  <h2>
                    {current.title || "Untitled question"}
                    {current.required ? (
                      <span className="preview-required">*</span>
                    ) : null}
                  </h2>
                  {current.description ? (
                    <p className="preview-filler-description">
                      {current.description}
                    </p>
                  ) : null}
                  <div className="preview-filler-field">
                    <QuestionField
                      question={current}
                      value={answers[current.id] || ""}
                      onChange={(value) => {
                        setAnswers((currentAnswers) => ({
                          ...currentAnswers,
                          [current.id]: value,
                        }));
                        setError("");
                      }}
                      mode="preview"
                    />
                    {error ? (
                      <p className="preview-filler-error">
                        <Icon name="warning" size={14} />
                        {error}
                      </p>
                    ) : null}
                  </div>
                  <div className="preview-filler-controls">
                    <button
                      type="button"
                      className="preview-filler-button"
                      onClick={next}
                    >
                      OK
                      <Icon name="check" size={15} />
                    </button>
                    <span className="preview-filler-hint">
                      press <span className="kbd">Enter ↵</span>
                    </span>
                  </div>
                  <button
                    type="button"
                    className="preview-filler-back"
                    onClick={back}
                  >
                    <Icon name="arrow-up" size={13} />
                    Back
                  </button>
                </div>
              </>
            ) : null}

            {stage === "ending" ? (
              <div className="preview-filler-content preview-filler-center">
                <span className="preview-filler-check">
                  <Icon name="check" size={26} />
                </span>
                <h1>{form.thank_you_title || "Thank you!"}</h1>
                <p>
                  {form.thank_you_message ||
                    "Your response has been recorded."}
                </p>
                <button
                  type="button"
                  className="preview-filler-button"
                  onClick={restart}
                >
                  Preview again
                </button>
              </div>
            ) : null}

            <div className="preview-filler-footer">
              Made with <strong>typeform</strong>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
