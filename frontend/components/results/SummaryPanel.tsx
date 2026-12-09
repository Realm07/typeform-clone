import Link from "next/link";
import { Icon } from "@/components/shared/Icon";
import { fileUrl } from "@/lib/api";
import { formatDate, formatDuration, pluralize } from "@/lib/format";
import { questionTypeInfo } from "@/lib/question-types";
import type { Form, QuestionSummary, ResultsSummary } from "@/lib/types";

interface SummaryPanelProps {
  form: Form;
  summary: ResultsSummary;
  onShare: () => void;
}

function CompletionRing({ percent }: { percent: number }) {
  return (
    <span
      className="summary-ring"
      style={{
        background: `conic-gradient(var(--text) ${percent}%, var(--surface-soft) 0)`,
      }}
      aria-hidden="true"
    >
      <span>{percent}%</span>
    </span>
  );
}

export function SummaryPanel({ form, summary, onShare }: SummaryPanelProps) {
  if (summary.started_responses === 0) {
    return (
      <div className="results-empty">
        <div className="results-empty-icon">
          <Icon name="chart" size={26} />
        </div>
        <p className="eyebrow">No responses yet</p>
        <h2>Your results will show up here.</h2>
        <p>
          {form.status === "published"
            ? "Share your typeform link and the first completed response will appear here with question breakdowns."
            : "This typeform is still a draft. Publish it, share the link, and responses will start appearing here."}
        </p>
        <div className="results-empty-actions">
          <button type="button" className="btn btn-primary" onClick={onShare}>
            <Icon name="share" size={16} />
            Share typeform
          </button>
          <Link href={`/forms/${form.id}`} className="btn btn-secondary">
            <Icon name="edit" size={16} />
            Edit form
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="summary">
      <section className="summary-stats" aria-label="Response overview">
        <article className="stat-card">
          <div className="stat-card-top">
            <span className="stat-icon">
              <Icon name="check-circle" size={18} />
            </span>
            <span className="stat-label">Completed</span>
          </div>
          <strong className="stat-value">{summary.total_responses}</strong>
          <p className="stat-caption">
            {pluralize(summary.total_responses, "completed response")}
          </p>
        </article>

        <article className="stat-card">
          <div className="stat-card-top">
            <span className="stat-icon">
              <Icon name="clock" size={18} />
            </span>
            <span className="stat-label">Partial</span>
          </div>
          <strong className="stat-value">{summary.partial_responses}</strong>
          <p className="stat-caption">
            Started but {summary.partial_responses === 1 ? "hasn't" : "haven't"}{" "}
            finished
          </p>
        </article>

        <article className="stat-card">
          <div className="stat-card-top">
            <span className="stat-label">Completion rate</span>
          </div>
          <CompletionRing percent={summary.completion_rate} />
          <p className="stat-caption">
            {summary.total_responses} of {summary.started_responses} started
          </p>
        </article>

        <article className="stat-card">
          <div className="stat-card-top">
            <span className="stat-icon">
              <Icon name="clock" size={18} />
            </span>
            <span className="stat-label">Avg. time</span>
          </div>
          <strong className="stat-value stat-value-small">
            {formatDuration(summary.average_seconds)}
          </strong>
          <p className="stat-caption">Time to complete</p>
        </article>
      </section>

      <section className="summary-questions">
        <div className="summary-section-head">
          <div>
            <h2>Question breakdown</h2>
            <p>Based on {summary.total_responses} completed responses.</p>
          </div>
          <span className="summary-section-count">
            {summary.questions.length}{" "}
            {pluralize(summary.questions.length, "question")}
          </span>
        </div>

        <div className="summary-question-list">
          {summary.questions.map((question, index) => (
            <QuestionBreakdown
              key={question.question_id}
              question={question}
              index={index}
            />
          ))}
        </div>
      </section>
    </div>
  );
}

function QuestionBreakdown({
  question,
  index,
}: {
  question: QuestionSummary;
  index: number;
}) {
  const typeInfo = questionTypeInfo(question.type);
  const isChoice =
    question.type === "multiple_choice" ||
    question.type === "dropdown" ||
    question.type === "yes_no";

  return (
    <article className="summary-question-card">
      <header className="summary-question-head">
        <span className="summary-question-index">{index + 1}</span>
        <div className="summary-question-copy">
          <h3>{question.title || "Untitled question"}</h3>
          <span className="summary-question-meta">
            <Icon name={typeInfo.icon} size={13} />
            {typeInfo.label}
            {question.required ? <span>Required</span> : null}
          </span>
        </div>
        <span className="summary-answered">
          {question.answered_count}{" "}
          {pluralize(question.answered_count, "answer")}
        </span>
      </header>

      <div className="summary-question-body">
        {isChoice ? (
          <div className="summary-bars">
            {question.choices.map((choice) => (
              <div key={choice.label} className="summary-bar-row">
                <span className="summary-bar-label">{choice.label}</span>
                <span className="summary-bar-track">
                  <span
                    className="summary-bar-fill"
                    style={{ width: `${choice.percent}%` }}
                  />
                </span>
                <span className="summary-bar-value">
                  {choice.count}
                  <span>{choice.percent}%</span>
                </span>
              </div>
            ))}
            {question.answered_count === 0 ? (
              <p className="summary-no-answers">No answers yet.</p>
            ) : null}
          </div>
        ) : null}

        {question.type === "rating" ? (
          <div className="summary-rating">
            <div className="summary-rating-average">
              <strong>{question.average ?? "—"}</strong>
              <span>average rating</span>
              <span className="summary-rating-scale">
                out of {question.scale || 5}
              </span>
            </div>
            <div className="summary-bars summary-bars-compact">
              {question.choices.map((choice) => (
                <div key={choice.label} className="summary-bar-row">
                  <span className="summary-bar-label summary-bar-number">
                    {choice.label}
                  </span>
                  <span className="summary-bar-track">
                    <span
                      className="summary-bar-fill"
                      style={{ width: `${choice.percent}%` }}
                    />
                  </span>
                  <span className="summary-bar-value">
                    {choice.count}
                    <span>{choice.percent}%</span>
                  </span>
                </div>
              ))}
            </div>
          </div>
        ) : null}

        {!isChoice && question.type !== "rating" ? (
          <div className="summary-text-answers">
            {question.text_answers.length > 0 ? (
              question.text_answers.map((answer, answerIndex) => (
                <div
                  key={`${answerIndex}-${answer.submitted_at}`}
                  className="summary-text-answer"
                >
                  {question.type === "file_upload" ? (
                    <a
                      href={fileUrl(answer.value)}
                      target="_blank"
                      rel="noreferrer"
                      className="summary-file-answer"
                    >
                      <Icon name="file" size={17} />
                      <span>{answer.value.split("/").pop()}</span>
                      <Icon name="external" size={14} />
                    </a>
                  ) : (
                    <p>{answer.value}</p>
                  )}
                  <span className="summary-text-time">
                    {formatDate(answer.submitted_at)}
                  </span>
                </div>
              ))
            ) : (
              <p className="summary-no-answers">No answers yet.</p>
            )}
          </div>
        ) : null}
      </div>
    </article>
  );
}
