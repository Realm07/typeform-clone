import type {
  CompleteResponseResult,
  Creator,
  Form,
  FormSettingsPatch,
  FormSummary,
  Question,
  QuestionPatch,
  QuestionType,
  ResponseDetail,
  ResponseListItem,
  ResultsSummary,
  StartResponseResult,
  UploadedFile,
} from "./types";

const publicUrlSetting = process.env.NEXT_PUBLIC_API_URL;

// In the browser an empty base means "same origin". Vercel uses that: the
// public /api and /uploads rewrites send those paths to the backend service.
// Local development falls back to the separate FastAPI port.
const publicBaseUrl =
  publicUrlSetting !== undefined
    ? publicUrlSetting.replace(/\/+$/, "")
    : process.env.NODE_ENV === "development"
      ? "http://127.0.0.1:8000"
      : "";

export const API_URL = publicBaseUrl;

function serverBaseUrl(): string {
  // Vercel injects this through the frontend service's backend binding.
  // Bindings resolve in server-side functions only, not during builds or in
  // middleware.
  const boundUrl = process.env.BACKEND_URL;
  if (boundUrl) {
    return boundUrl.replace(/\/+$/, "");
  }
  if (
    publicBaseUrl.startsWith("http://") ||
    publicBaseUrl.startsWith("https://")
  ) {
    return publicBaseUrl;
  }
  return "http://127.0.0.1:8000";
}

function apiBaseUrl(): string {
  return typeof window === "undefined" ? serverBaseUrl() : publicBaseUrl;
}

export class ApiError extends Error {
  status: number;
  questionId?: number;

  constructor(message: string, status: number, questionId?: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.questionId = questionId;
  }
}

interface ErrorDetails {
  message: string;
  questionId?: number;
}

function readErrorDetails(detail: unknown): ErrorDetails {
  if (typeof detail === "string") {
    return { message: detail };
  }

  if (Array.isArray(detail) && detail.length > 0) {
    const first = detail[0] as { msg?: string };
    return { message: first.msg || "Please check your input." };
  }

  if (detail && typeof detail === "object") {
    const object = detail as { message?: string; question_id?: number };
    if (object.message) {
      return { message: object.message, questionId: object.question_id };
    }
  }

  return { message: "Something went wrong. Please try again." };
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  let response: Response;

  try {
    response = await fetch(`${apiBaseUrl()}${path}`, {
      cache: "no-store",
      ...options,
    });
  } catch {
    throw new ApiError(
      "Cannot reach the server. Is the API running?",
      0,
    );
  }

  if (!response.ok) {
    let data: { detail?: unknown } | null = null;
    try {
      data = await response.json();
    } catch {
      data = null;
    }
    const details = readErrorDetails(data?.detail);
    throw new ApiError(details.message, response.status, details.questionId);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return response.json() as Promise<T>;
}

function sendJson<T>(
  method: string,
  path: string,
  body: unknown,
): Promise<T> {
  return request<T>(path, {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

interface AnswerPayload {
  question_id: number;
  value: string;
}

interface CreateQuestionPayload {
  type: QuestionType;
  title?: string;
  description?: string;
  required?: boolean;
  options?: string[];
  settings?: Record<string, unknown>;
}

export const api = {
  // Creator
  getCreator: () => request<Creator>("/api/creator"),

  // Forms
  listForms: () => request<FormSummary[]>("/api/forms"),

  getForm: (formId: number) => request<Form>(`/api/forms/${formId}`),

  createForm: (title: string) =>
    sendJson<Form>("POST", "/api/forms", { title }),

  randomiseForm: () =>
    request<Form>("/api/forms/randomise", { method: "POST" }),

  replaceWithRandomForm: (formId: number) =>
    request<Form>(`/api/forms/${formId}/randomise`, { method: "POST" }),

  updateForm: (formId: number, changes: FormSettingsPatch) =>
    sendJson<Form>("PATCH", `/api/forms/${formId}`, changes),

  deleteForm: (formId: number) =>
    request<{ deleted: boolean }>(`/api/forms/${formId}`, {
      method: "DELETE",
    }),

  duplicateForm: (formId: number) =>
    request<Form>(`/api/forms/${formId}/duplicate`, { method: "POST" }),

  publishForm: (formId: number) =>
    request<Form>(`/api/forms/${formId}/publish`, { method: "POST" }),

  unpublishForm: (formId: number) =>
    request<Form>(`/api/forms/${formId}/unpublish`, { method: "POST" }),

  // Questions
  createQuestion: (formId: number, payload: CreateQuestionPayload) =>
    sendJson<Question>(
      "POST",
      `/api/forms/${formId}/questions`,
      payload,
    ),

  updateQuestion: (
    formId: number,
    questionId: number,
    changes: QuestionPatch,
  ) =>
    sendJson<Question>(
      "PATCH",
      `/api/forms/${formId}/questions/${questionId}`,
      changes,
    ),

  deleteQuestion: (formId: number, questionId: number) =>
    request<{ deleted: boolean }>(
      `/api/forms/${formId}/questions/${questionId}`,
      { method: "DELETE" },
    ),

  reorderQuestions: (formId: number, questionIds: number[]) =>
    sendJson<{ reordered: boolean }>(
      "PUT",
      `/api/forms/${formId}/questions/order`,
      { question_ids: questionIds },
    ),

  // Public respondent flow
  getPublicForm: (slug: string) =>
    request<Form>(`/api/public/forms/${encodeURIComponent(slug)}`),

  startResponse: (slug: string) =>
    request<StartResponseResult>(
      `/api/public/forms/${encodeURIComponent(slug)}/responses`,
      { method: "POST" },
    ),

  savePartialAnswers: (publicId: string, answers: AnswerPayload[]) =>
    sendJson<{ saved: number }>(
      "PATCH",
      `/api/public/responses/${publicId}/answers`,
      { answers },
    ),

  completeResponse: (publicId: string, answers: AnswerPayload[]) =>
    sendJson<CompleteResponseResult>(
      "POST",
      `/api/public/responses/${publicId}/complete`,
      { answers },
    ),

  completeResponseWithoutSession: (slug: string, answers: AnswerPayload[]) =>
    sendJson<CompleteResponseResult>(
      "POST",
      `/api/public/forms/${encodeURIComponent(slug)}/responses/complete`,
      { answers },
    ),

  uploadFile: async (file: File): Promise<UploadedFile> => {
    const formData = new FormData();
    formData.append("file", file);
    return request<UploadedFile>("/api/public/uploads", {
      method: "POST",
      body: formData,
    });
  },

  // Results
  getSummary: (formId: number) =>
    request<ResultsSummary>(`/api/forms/${formId}/summary`),

  listResponses: (formId: number) =>
    request<ResponseListItem[]>(`/api/forms/${formId}/responses`),

  getResponse: (formId: number, responseId: number) =>
    request<ResponseDetail>(
      `/api/forms/${formId}/responses/${responseId}`,
    ),
};

export function exportResponsesUrl(formId: number): string {
  return `${publicBaseUrl}/api/forms/${formId}/responses/export`;
}

export function fileUrl(path: string | null): string {
  if (!path) {
    return "";
  }
  if (path.startsWith("http://") || path.startsWith("https://")) {
    return path;
  }
  return `${publicBaseUrl}${path.startsWith("/") ? path : `/${path}`}`;
}

export function getErrorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    return error.message;
  }
  if (error instanceof Error) {
    return error.message;
  }
  return "Something went wrong. Please try again.";
}
