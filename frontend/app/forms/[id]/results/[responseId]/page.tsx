import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { Icon } from "@/components/shared/Icon";
import { LocalTime } from "@/components/shared/LocalTime";
import { Logo } from "@/components/shared/Logo";
import { ApiError, api, fileUrl } from "@/lib/api";
import { formatDuration } from "@/lib/format";
import { questionTypeInfo } from "@/lib/question-types";
import type { Form, ResponseDetail, ResponseListItem } from "@/lib/types";

export const dynamic = "force-dynamic";

interface ResponseDetailPageProps {
  params: Promise<{ id: string; responseId: string }>;
}

const loadResponseDetail = cache(async (id: string, responseId: string) => {
  const formId = Number(id);
  const numericResponseId = Number(responseId);
  if (
    !Number.isInteger(formId) ||
    formId <= 0 ||
    !Number.isInteger(numericResponseId) ||
    numericResponseId <= 0
  ) {
    return null;
  }

  try {
    const [form, response, responses] = await Promise.all([
      api.getForm(formId),
      api.getResponse(formId, numericResponseId),
      api.listResponses(formId),
    ]);
    return { form, response, responses };
  } catch (problem) {
    if (problem instanceof ApiError && problem.status === 404) {
      return null;
    }
    throw problem;
  }
});

export async function generateMetadata({
  params,
}: ResponseDetailPageProps): Promise<Metadata> {
  const { id, responseId } = await params;
  const data = await loadResponseDetail(id, responseId);
  return {
    title: data
      ? `Response #${data.response.id} · ${data.form.title}`
      : "Response",
  };
}

export default async function ResponseDetailPage({
  params,
}: ResponseDetailPageProps) {
  const { id, responseId } = await params;
  const data = await loadResponseDetail(id, responseId);

  if (!data) {
    notFound();
  }

  const { form, response, responses } = data;
  const currentIndex = responses.findIndex(
    (item: ResponseListItem) => item.id === response.id,
  );
  const newerResponse =
    currentIndex > 0 ? responses[currentIndex - 1] : null;
  const olderResponse =
    currentIndex >= 0 && currentIndex < responses.length - 1
      ? responses[currentIndex + 1]
      : null;

  return (
    <div className="results-page">
      <header className="results-header">
        <div className="results-header-main">
          <Link href="/" className="results-logo" aria-label="typeform home">
            <Logo small />
          </Link>
          <span className="results-divider" />
          <div className="results-heading">
            <p className="eyebrow">Response #{response.id}</p>
            <h1>{form.title}</h1>
          </div>
          <div className="results-actions">
            <Link
              href={`/forms/${form.id}/results?tab=responses`}
              className="btn btn-secondary btn-sm"
            >
              <Icon name="arrow-left" size={15} />
              All responses
            </Link>
            <Link
              href={`/forms/${form.id}`}
              className="btn btn-primary btn-sm"
            >
              <Icon name="edit" size={15} />
              Edit form
            </Link>
          </div>
        </div>
      </header>

      <main className="results-main response-detail-main">
        <div className="response-detail-toolbar">
          <span
            className={
              response.status === "completed"
                ? "response-status response-status-completed"
                : "response-status response-status-partial"
            }
          >
            <span />
            {response.status === "completed" ? "Completed" : "Partial"}
          </span>

          <div className="response-detail-nav">
            {newerResponse ? (
              <Link
                href={`/forms/${form.id}/results/${newerResponse.id}`}
                className="btn btn-secondary btn-sm"
                title="Newer response"
              >
                <Icon name="arrow-left" size={14} />
                Newer
              </Link>
            ) : (
              <span className="btn btn-secondary btn-sm" aria-disabled="true">
                <Icon name="arrow-left" size={14} />
                Newer
              </span>
            )}
            {olderResponse ? (
              <Link
                href={`/forms/${form.id}/results/${olderResponse.id}`}
                className="btn btn-secondary btn-sm"
                title="Older response"
              >
                Older
                <Icon name="arrow-right" size={14} />
              </Link>
            ) : (
              <span className="btn btn-secondary btn-sm" aria-disabled="true">
                Older
                <Icon name="arrow-right" size={14} />
              </span>
            )}
          </div>
        </div>

        <section className="response-detail-meta">
          <div>
            <span className="response-meta-label">Started</span>
            <LocalTime isoDate={response.started_at} />
          </div>
          <div>
            <span className="response-meta-label">Submitted</span>
            <LocalTime isoDate={response.submitted_at} />
          </div>
          <div>
            <span className="response-meta-label">Duration</span>
            <span>{formatDuration(response.duration_seconds)}</span>
          </div>
          <div>
            <span className="response-meta-label">Answers</span>
            <span>
              {
                response.answers.filter((answer) => answer.value !== null)
                  .length
              }{" "}
              of {response.answers.length}
            </span>
          </div>
        </section>

        <section className="response-answers">
          <div className="summary-section-head">
            <div>
              <h2>Answers</h2>
              <p>Every question in the order respondents saw it.</p>
            </div>
          </div>

          <div className="response-answer-list">
            {response.answers.map((answer, index) => {
              const typeInfo = questionTypeInfo(answer.question_type);
              return (
                <article
                  key={answer.question_id}
                  className={
                    answer.value === null
                      ? "response-answer response-answer-empty"
                      : "response-answer"
                  }
                >
                  <header>
                    <span className="summary-question-index">{index + 1}</span>
                    <div>
                      <h3>{answer.question_title}</h3>
                      <span className="summary-question-meta">
                        <Icon name={typeInfo.icon} size={13} />
                        {typeInfo.label}
                      </span>
                    </div>
                  </header>
                  <div className="response-answer-value">
                    {answer.value === null ? (
                      <span className="response-answer-skipped">
                        No answer
                      </span>
                    ) : answer.question_type === "file_upload" ? (
                      <a
                        href={fileUrl(answer.value)}
                        target="_blank"
                        rel="noreferrer"
                        className="summary-file-answer"
                      >
                        <Icon name="file" size={16} />
                        {answer.value.split("/").pop()}
                        <Icon name="external" size={14} />
                      </a>
                    ) : (
                      <p>{answer.value}</p>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      </main>
    </div>
  );
}
