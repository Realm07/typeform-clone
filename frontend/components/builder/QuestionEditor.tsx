"use client";

import { Icon } from "@/components/shared/Icon";
import {
  QUESTION_TYPES,
  questionTypeInfo,
} from "@/lib/question-types";
import type { Question, QuestionPatch, QuestionType } from "@/lib/types";

interface QuestionEditorProps {
  question: Question;
  index: number;
  total: number;
  onPatch: (questionId: number, patch: QuestionPatch) => void;
  onMove: (questionId: number, direction: -1 | 1) => void;
  onDelete: (question: Question) => void;
}

const LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";

const TYPE_NOTES: Partial<Record<QuestionType, string>> = {
  short_text: "Respondents see a single line for short answers like names.",
  long_text: "A larger text box for feedback, stories, and open comments.",
  email: "Answers are checked for a valid email format on both sides.",
  number: "Respondents can type numbers, including decimals and negatives.",
  yes_no: "A quick binary choice. Logic jumps work with Yes and No.",
  file_upload: "Respondents can upload one file up to 5 MB.",
};

export function QuestionEditor({
  question,
  index,
  total,
  onPatch,
  onMove,
  onDelete,
}: QuestionEditorProps) {
  const typeInfo = questionTypeInfo(question.type);
  const isChoice =
    question.type === "multiple_choice" || question.type === "dropdown";
  const scale = Number(question.settings.scale || 5);

  function changeType(nextType: QuestionType) {
    if (nextType === question.type) return;

    const patch: QuestionPatch = {
      type: nextType,
      options:
        nextType === "multiple_choice" || nextType === "dropdown"
          ? question.options.length >= 2
            ? question.options
            : ["Option 1", "Option 2"]
          : [],
      settings: nextType === "rating" ? { scale } : {},
      jumps: [],
    };
    onPatch(question.id, patch);
  }

  function changeOption(optionIndex: number, value: string) {
    const nextOptions = question.options.map((option, currentIndex) =>
      currentIndex === optionIndex ? value : option,
    );
    onPatch(question.id, { options: nextOptions });
  }

  function addOption() {
    const nextOptions = [
      ...question.options,
      `Option ${question.options.length + 1}`,
    ];
    onPatch(question.id, { options: nextOptions });
  }

  function removeOption(optionIndex: number) {
    if (question.options.length <= 1) return;
    const nextOptions = question.options.filter(
      (_option, currentIndex) => currentIndex !== optionIndex,
    );
    onPatch(question.id, { options: nextOptions });
  }

  return (
    <section className="builder-editor">
      <div className="builder-editor-head">
        <div className="builder-editor-type">
          <span className="builder-type-icon">
            <Icon name={typeInfo.icon} size={17} />
          </span>
          <div>
            <p className="builder-panel-label">
              Question {index + 1} of {total}
            </p>
            <span className="builder-type-name">{typeInfo.label}</span>
          </div>
        </div>

        <label className="builder-type-select">
          <span className="sr-only">Question type</span>
          <select
            value={question.type}
            onChange={(event) =>
              changeType(event.target.value as QuestionType)
            }
          >
            {QUESTION_TYPES.map((option) => (
              <option key={option.type} value={option.type}>
                {option.label}
              </option>
            ))}
          </select>
          <Icon name="chevron-down" size={14} />
        </label>
      </div>

      <div className="builder-editor-body">
        <div className="builder-field">
          <label className="builder-field-label" htmlFor={`question-title-${question.id}`}>
            Question
          </label>
          <textarea
            id={`question-title-${question.id}`}
            className="builder-title-input"
            value={question.title}
            onChange={(event) =>
              onPatch(question.id, { title: event.target.value })
            }
            placeholder="Ask your question…"
            rows={2}
            maxLength={500}
          />
        </div>

        <div className="builder-field">
          <label
            className="builder-field-label"
            htmlFor={`question-description-${question.id}`}
          >
            Description <span className="builder-optional">Optional</span>
          </label>
          <textarea
            id={`question-description-${question.id}`}
            className="textarea builder-description-input"
            value={question.description}
            onChange={(event) =>
              onPatch(question.id, { description: event.target.value })
            }
            placeholder="Add a little more context for this question"
            rows={2}
            maxLength={1000}
          />
        </div>

        {isChoice ? (
          <div className="builder-field">
            <span className="builder-field-label">Choices</span>
            <div className="builder-options">
              {question.options.map((option, optionIndex) => (
                <div key={optionIndex} className="builder-option-row">
                  <span className="builder-option-key">
                    {LETTERS[optionIndex] || optionIndex + 1}
                  </span>
                  <input
                    className="input builder-option-input"
                    value={option}
                    onChange={(event) =>
                      changeOption(optionIndex, event.target.value)
                    }
                    placeholder={`Option ${optionIndex + 1}`}
                    maxLength={255}
                    aria-label={`Option ${optionIndex + 1}`}
                  />
                  <button
                    type="button"
                    className="icon-button icon-button-sm"
                    onClick={() => removeOption(optionIndex)}
                    disabled={question.options.length <= 1}
                    aria-label={`Remove option ${optionIndex + 1}`}
                  >
                    <Icon name="close" size={16} />
                  </button>
                </div>
              ))}
              <button
                type="button"
                className="builder-add-option"
                onClick={addOption}
                disabled={question.options.length >= 50}
              >
                <Icon name="plus" size={15} />
                Add choice
              </button>
            </div>
            <p className="field-hint">
              Respondents pick one choice. Each choice can power a logic jump.
            </p>
          </div>
        ) : null}

        {question.type === "yes_no" ? (
          <div className="builder-field">
            <span className="builder-field-label">Choices</span>
            <div className="builder-static-choices">
              <span className="builder-static-choice">
                <span className="builder-option-key">Y</span>
                Yes
              </span>
              <span className="builder-static-choice">
                <span className="builder-option-key">N</span>
                No
              </span>
            </div>
            <p className="field-hint">
              Yes and No are added automatically and can be used for logic.
            </p>
          </div>
        ) : null}

        {question.type === "rating" ? (
          <div className="builder-field">
            <span className="builder-field-label">Scale</span>
            <div className="builder-segmented">
              {[5, 7, 10].map((option) => (
                <button
                  key={option}
                  type="button"
                  className={
                    scale === option
                      ? "builder-segment builder-segment-active"
                      : "builder-segment"
                  }
                  onClick={() =>
                    onPatch(question.id, { settings: { scale: option } })
                  }
                >
                  1 – {option}
                </button>
              ))}
            </div>
            <p className="field-hint">
              Respondents click a number from 1 to {scale}.
            </p>
          </div>
        ) : null}

        {TYPE_NOTES[question.type] ? (
          <div className="builder-type-note">
            <Icon name="help" size={15} />
            <span>{TYPE_NOTES[question.type]}</span>
          </div>
        ) : null}

        <div className="builder-switch-row">
          <div>
            <strong>Required</strong>
            <p>Respondents must answer this question to continue.</p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={question.required}
            aria-label="Required question"
            className={
              question.required
                ? "builder-switch builder-switch-on"
                : "builder-switch"
            }
            onClick={() =>
              onPatch(question.id, { required: !question.required })
            }
          >
            <span />
          </button>
        </div>
      </div>

      <div className="builder-editor-footer">
        <div className="builder-editor-tools">
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => onMove(question.id, -1)}
            disabled={index === 0}
          >
            <Icon name="arrow-up" size={15} />
            Move up
          </button>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => onMove(question.id, 1)}
            disabled={index === total - 1}
          >
            <Icon name="arrow-down" size={15} />
            Move down
          </button>
        </div>
        <button
          type="button"
          className="btn btn-ghost btn-sm builder-delete-question"
          onClick={() => onDelete(question)}
        >
          <Icon name="trash" size={15} />
          Delete
        </button>
      </div>
    </section>
  );
}
