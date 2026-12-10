"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Icon } from "@/components/shared/Icon";
import { api, ApiError, getErrorMessage } from "@/lib/api";
import { formThemeStyle } from "@/lib/theme";
import type { CompleteResponseResult, Form, Question } from "@/lib/types";
import { validateAnswer } from "@/lib/validation";
import { QuestionField } from "./QuestionField";

type Stage = "welcome" | "question" | "ending";

interface FormFillerProps {
  form: Form;
}

export function FormFiller({ form }: FormFillerProps) {
  const questions = form.questions;
  const [stage, setStage] = useState<Stage>("welcome");
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [errors, setErrors] = useState<Record<number, string>>({});
  const [direction, setDirection] = useState<"forward" | "back">("forward");
  const [publicId, setPublicId] = useState<string | null>(null);
  const [starting, setStarting] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [startError, setStartError] = useState("");
  const [finished, setFinished] = useState<CompleteResponseResult | null>(null);
  const [history, setHistory] = useState<number[]>([]);
  const [leaving, setLeaving] = useState<"forward" | "back" | null>(null);
  const navigationLock = useRef(false);
  const startLock = useRef(false);
  const leaveTimer = useRef<number | null>(null);
  const fieldAreaRef = useRef<HTMLDivElement>(null);

  const current: Question | undefined = questions[index];
  const total = questions.length || 1;
  const progress = Math.min(100, Math.round(((index + 1) / total) * 100));
  const minutes = Math.max(1, Math.round(questions.length * 0.35));

  const themeStyle = useMemo(() => formThemeStyle(form), [form]);

  useEffect(() => {
    return () => {
      if (leaveTimer.current !== null) {
        window.clearTimeout(leaveTimer.current);
      }
    };
  }, []);

  const setAnswer = useCallback((questionId: number, value: string) => {
    setAnswers((currentAnswers) => ({ ...currentAnswers, [questionId]: value }));
    setErrors((currentErrors) => {
      if (!currentErrors[questionId]) return currentErrors;
      return { ...currentErrors, [questionId]: "" };
    });
  }, []);

  const transitionTo = useCallback(
    (
      target: number,
      nextDirection: "forward" | "back",
      updateHistory?: (entries: number[]) => number[],
    ) => {
      if (leaveTimer.current !== null) return;

      const reducedMotion =
        typeof window !== "undefined" &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;

      setLeaving(nextDirection);
      leaveTimer.current = window.setTimeout(
        () => {
          if (updateHistory) {
            setHistory(updateHistory);
          }
          setDirection(nextDirection);
          setIndex(target);
          setLeaving(null);
          leaveTimer.current = null;
          navigationLock.current = false;
        },
        reducedMotion ? 0 : 210,
      );
    },
    [],
  );

  const startForm = useCallback(async () => {
    if (startLock.current || questions.length === 0) return;

    // Returning to the welcome screen keeps the started response alive, so
    // pressing Start again resumes it instead of creating a duplicate draft.
    if (publicId) {
      setStage("question");
      setDirection("forward");
      setStartError("");
      return;
    }

    startLock.current = true;
    setStarting(true);
    setStartError("");
    try {
      const started = await api.startResponse(form.slug);
      setPublicId(started.public_id);
      setStage("question");
      setDirection("forward");
      setHistory([]);
      setIndex(0);
    } catch (problem) {
      setStartError(getErrorMessage(problem));
    } finally {
      startLock.current = false;
      setStarting(false);
    }
  }, [form.slug, publicId, questions.length]);

  const completeForm = useCallback(
    async (answersToSend: Record<number, string>) => {
      if (!publicId) return false;
      setSubmitting(true);
      try {
        const payload = Object.entries(answersToSend)
          .filter(([, value]) => value.trim())
          .map(([questionId, value]) => ({
            question_id: Number(questionId),
            value,
          }));

        let result: CompleteResponseResult;
        try {
          result = await api.completeResponse(publicId, payload);
        } catch (problem) {
          if (!(problem instanceof ApiError) || problem.status !== 404) {
            throw problem;
          }
          // The backend is stateless on Vercel. If the instance that created
          // this session is gone, submit the full answer set by form slug.
          result = await api.completeResponseWithoutSession(
            form.slug,
            payload,
          );
          setPublicId(null);
        }

        setFinished(result);
        setStage("ending");
        return true;
      } catch (problem) {
        if (
          problem instanceof ApiError &&
          problem.status === 409 &&
          /already been submitted/i.test(problem.message)
        ) {
          setFinished({
            status: "completed",
            submitted_at: new Date().toISOString(),
            thank_you_title: form.thank_you_title,
            thank_you_message: form.thank_you_message,
          });
          setStage("ending");
          return true;
        }

        const message = getErrorMessage(problem);
        if (problem instanceof ApiError && problem.questionId) {
          const targetIndex = questions.findIndex(
            (question) => question.id === problem.questionId,
          );
          if (targetIndex !== -1) {
            setIndex(targetIndex);
            setDirection("back");
            setErrors((currentErrors) => ({
              ...currentErrors,
              [problem.questionId as number]: message,
            }));
            return false;
          }
        }
        const question = current;
        if (question) {
          setErrors((currentErrors) => ({
            ...currentErrors,
            [question.id]: message,
          }));
        }
        return false;
      } finally {
        setSubmitting(false);
      }
    },
    [current, form.slug, form.thank_you_message, form.thank_you_title, publicId, questions],
  );

  const goNext = useCallback(async () => {
    if (!current || navigationLock.current || submitting || leaving) return;
    navigationLock.current = true;
    let handedOff = false;

    try {
      const value = answers[current.id] || "";
      const error = validateAnswer(current, value);
      if (error) {
        setErrors((currentErrors) => ({
          ...currentErrors,
          [current.id]: error,
        }));
        return;
      }

      let target: number | "end" =
        index + 1 >= questions.length ? "end" : index + 1;

      if (value) {
        const jump = current.jumps.find((rule) => rule.value === value);
        if (jump) {
          if (jump.target_question_id === null) {
            target = "end";
          } else {
            const jumpIndex = questions.findIndex(
              (question) => question.id === jump.target_question_id,
            );
            if (jumpIndex !== -1) {
              target = jumpIndex;
            }
          }
        }
      }

      // The final submit already sends every answer. Skipping the background
      // save here avoids racing a partial PATCH against completion.
      if (publicId && value && target !== "end") {
        api
          .savePartialAnswers(publicId, [
            { question_id: current.id, value },
          ])
          .catch(() => {
            // Losing a background save is fine; the final submit resends.
          });
      }

      if (target === "end") {
        await completeForm({ ...answers, [current.id]: value });
        return;
      }

      handedOff = true;
      transitionTo(target, target > index ? "forward" : "back", (entries) => [
        ...entries,
        index,
      ]);
    } finally {
      if (!handedOff) {
        navigationLock.current = false;
      }
    }
  }, [
    answers,
    completeForm,
    current,
    index,
    leaving,
    publicId,
    questions,
    submitting,
    transitionTo,
  ]);

  const goBack = useCallback(() => {
    if (submitting || leaving) return;

    // Follow the respondent's own path, not the raw question order. This
    // matters when logic jumps skipped one or more questions.
    if (history.length > 0) {
      const previous = history[history.length - 1];
      navigationLock.current = true;
      transitionTo(previous, previous > index ? "forward" : "back", (entries) =>
        entries.slice(0, -1),
      );
      return;
    }

    if (index === 0) {
      setHistory([]);
      setStage("welcome");
      return;
    }

    navigationLock.current = true;
    transitionTo(Math.max(0, index - 1), "back");
  }, [history, index, leaving, submitting, transitionTo]);

  const chooseOption = useCallback(
    (question: Question, choiceIndex: number) => {
      const values =
        question.type === "yes_no" ? ["Yes", "No"] : question.options;
      const choice = values[choiceIndex];
      if (choice !== undefined) {
        setAnswer(question.id, choice);
      }
    },
    [setAnswer],
  );

  // Enter starts the form from the welcome screen.
  useEffect(() => {
    if (stage !== "welcome") return;

    function handleWelcomeKey(event: KeyboardEvent) {
      if (event.defaultPrevented || event.key !== "Enter") return;

      const target = event.target as HTMLElement | null;
      const tag = target?.tagName?.toLowerCase();
      if (tag === "button" || tag === "a" || tag === "input" || tag === "select") {
        return;
      }

      event.preventDefault();
      void startForm();
    }

    window.addEventListener("keydown", handleWelcomeKey);
    return () => window.removeEventListener("keydown", handleWelcomeKey);
  }, [stage, startForm]);

  // Keyboard controls: Enter to continue, letters/numbers to pick answers.
  useEffect(() => {
    if (stage !== "question" || !current) return;
    const activeQuestion = current;

    function handleKeyDown(event: KeyboardEvent) {
      if (event.defaultPrevented || event.metaKey || event.ctrlKey) return;
      const target = event.target as HTMLElement | null;
      const tag = target?.tagName?.toLowerCase();
      const isTyping =
        tag === "input" || tag === "textarea" || tag === "select";

      if (event.key === "Escape") {
        event.preventDefault();
        goBack();
        return;
      }

      if (
        event.key === "Enter" &&
        !event.shiftKey &&
        tag !== "button" &&
        tag !== "select"
      ) {
        event.preventDefault();
        void goNext();
        return;
      }

      if (isTyping) return;

      if (event.key === "ArrowUp") {
        event.preventDefault();
        goBack();
        return;
      }

      if (event.key === "ArrowDown") {
        event.preventDefault();
        void goNext();
        return;
      }

      if (
        activeQuestion.type === "multiple_choice" ||
        activeQuestion.type === "dropdown" ||
        activeQuestion.type === "yes_no"
      ) {
        const key = event.key.toUpperCase();
        if (/^[A-Z]$/.test(key)) {
          if (activeQuestion.type === "yes_no") {
            if (key === "Y") chooseOption(activeQuestion, 0);
            if (key === "N") chooseOption(activeQuestion, 1);
            return;
          }
          const choiceIndex = key.charCodeAt(0) - 65;
          if (activeQuestion.options.length > choiceIndex) {
            chooseOption(activeQuestion, choiceIndex);
          }
          return;
        }
      }

      if (activeQuestion.type === "rating") {
        const numeric = Number(event.key);
        const scale = Number(activeQuestion.settings.scale || 5);
        if (
          Number.isInteger(numeric) &&
          numeric >= 1 &&
          numeric <= scale
        ) {
          setAnswer(activeQuestion.id, String(numeric));
        }
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [chooseOption, current, goBack, goNext, setAnswer, stage]);

  // Focus the input area after each question so typing works straight away.
  useEffect(() => {
    if (stage !== "question") return;
    const timer = window.setTimeout(() => {
      if (fieldAreaRef.current) {
        fieldAreaRef.current.scrollIntoView({
          behavior: "smooth",
          block: "center",
        });
      }
    }, 60);
    return () => window.clearTimeout(timer);
  }, [index, stage]);

  function restart() {
    setStage("welcome");
    setIndex(0);
    setAnswers({});
    setErrors({});
    setPublicId(null);
    setFinished(null);
    setHistory([]);
    setDirection("forward");
  }

  const footer = (
    <footer className="filler-footer">
      <span className="filler-footer-brand">
        Made with <strong>typeform</strong>
      </span>
    </footer>
  );

  if (stage === "welcome") {
    return (
      <div className="filler" style={themeStyle}>
        <div className="filler-backdrop" aria-hidden="true" />
        <div className="filler-topbar">
          <span className="filler-brand">typeform</span>
          <span className="filler-topbar-meta">
            {questions.length} {questions.length === 1 ? "question" : "questions"}
          </span>
        </div>

        <main className="filler-main filler-main-welcome">
          <div className="filler-welcome">
            <p className="filler-kicker">Welcome</p>
            <h1 className="filler-welcome-title">{form.title}</h1>
            {form.description ? (
              <p className="filler-welcome-description">{form.description}</p>
            ) : null}
            <p className="filler-welcome-meta">
              {questions.length > 0
                ? `${questions.length} ${questions.length === 1 ? "question" : "questions"} · Takes about ${minutes} ${minutes === 1 ? "minute" : "minutes"}`
                : "This form isn't quite ready yet."}
            </p>

            {startError ? (
              <p className="filler-inline-error" role="alert">
                <Icon name="warning" size={16} />
                {startError}
              </p>
            ) : null}

            <button
              type="button"
              className="filler-primary-button"
              onClick={startForm}
              disabled={starting || questions.length === 0}
            >
              {starting ? <span className="spinner" /> : null}
              {starting ? "Getting ready…" : questions.length === 0 ? "No questions yet" : "Start"}
              {!starting && questions.length > 0 ? (
                <Icon name="arrow-right" size={18} />
              ) : null}
            </button>

            <p className="filler-welcome-hint">
              Press <span className="kbd">Enter ↵</span> to begin
            </p>
          </div>
        </main>

        {footer}
      </div>
    );
  }

  if (stage === "ending" && finished) {
    return (
      <div className="filler" style={themeStyle}>
        <div className="filler-backdrop" aria-hidden="true" />
        <div className="filler-topbar">
          <span className="filler-brand">typeform</span>
        </div>

        <main className="filler-main filler-main-ending">
          <div className="filler-ending">
            <span className="filler-ending-icon">
              <Icon name="check" size={30} strokeWidth={2.2} />
            </span>
            <p className="filler-kicker">Response recorded</p>
            <h1 className="filler-ending-title">
              {finished.thank_you_title || "Thanks for completing this form!"}
            </h1>
            <p className="filler-ending-message">
              {finished.thank_you_message ||
                "Your response has been saved. We appreciate your time."}
            </p>
            <div className="filler-ending-actions">
              <button
                type="button"
                className="filler-primary-button"
                onClick={restart}
              >
                Submit another response
              </button>
              <Link href="/" className="filler-secondary-link">
                Create your own typeform
                <Icon name="arrow-right" size={15} />
              </Link>
            </div>
          </div>
        </main>

        {footer}
      </div>
    );
  }

  if (!current) {
    return null;
  }

  const currentError = errors[current.id];

  return (
    <div className="filler" style={themeStyle}>
      <div className="filler-backdrop" aria-hidden="true" />

      <div className="filler-progress-track">
        <div
          className="filler-progress-bar"
          style={{ width: `${progress}%` }}
        />
      </div>

      <div className="filler-topbar filler-topbar-question">
        <span className="filler-brand">typeform</span>
        <span className="filler-progress-label">
          {index + 1} / {questions.length}
        </span>
      </div>

      <main className="filler-main filler-main-question">
        <div
          key={`${current.id}-${direction}`}
          className={[
            "filler-question",
            leaving
              ? `filler-question-exit-${leaving}`
              : direction === "forward"
                ? "filler-question-forward"
                : "filler-question-back",
          ].join(" ")}
          aria-busy={leaving !== null}
        >
          <div className="filler-question-heading">
            <span className="filler-question-number">
              {index + 1}
              <Icon name="arrow-right" size={14} />
            </span>
            <h1 className="filler-question-title">
              {current.title || "Untitled question"}
              {current.required ? (
                <span className="filler-required" aria-label="required">
                  *
                </span>
              ) : null}
            </h1>
            <p className="sr-only" aria-live="polite">
              Question {index + 1} of {questions.length}
            </p>
            {current.description ? (
              <p className="filler-question-description">
                {current.description}
              </p>
            ) : null}
          </div>

          <div className="filler-field" ref={fieldAreaRef}>
            <QuestionField
              question={current}
              value={answers[current.id] || ""}
              onChange={(value) => setAnswer(current.id, value)}
              autoFocus
              mode="live"
            />
            {currentError ? (
              <p className="filler-error" role="alert">
                <Icon name="warning" size={15} />
                {currentError}
              </p>
            ) : null}
          </div>

          <div className="filler-controls">
            <button
              type="button"
              className="filler-primary-button filler-ok-button"
              onClick={() => void goNext()}
              disabled={submitting || leaving !== null}
            >
              {submitting ? <span className="spinner" /> : null}
              {submitting ? "Submitting…" : "OK"}
              {!submitting ? <Icon name="check" size={17} /> : null}
            </button>
            <span className="filler-enter-hint">
              press <span className="kbd">Enter ↵</span>
            </span>
          </div>

          <button
            type="button"
            className="filler-back"
            onClick={goBack}
            disabled={leaving !== null}
          >
            <Icon name="arrow-up" size={15} />
            Back
          </button>
        </div>
      </main>

      {footer}
    </div>
  );
}
