export type QuestionType =
  | "short_text"
  | "long_text"
  | "multiple_choice"
  | "dropdown"
  | "email"
  | "number"
  | "yes_no"
  | "rating"
  | "file_upload";

export type FontFamily = "sans" | "serif" | "mono";

export type FormStatus = "draft" | "published";

export type ResponseStatus = "partial" | "completed";

export interface JumpRule {
  id: number;
  value: string;
  target_question_id: number | null;
}

export interface JumpInput {
  value: string;
  target_question_id: number | null;
}

export interface Question {
  id: number;
  form_id: number;
  type: QuestionType;
  title: string;
  description: string;
  required: boolean;
  position: number;
  options: string[];
  settings: { scale?: number; [key: string]: unknown };
  jumps: JumpRule[];
}

export interface Form {
  id: number;
  title: string;
  description: string;
  slug: string;
  status: FormStatus;
  theme_color: string;
  background_color: string;
  background_color_2: string | null;
  font_family: FontFamily;
  thank_you_title: string;
  thank_you_message: string;
  created_at: string;
  updated_at: string;
  published_at: string | null;
  questions: Question[];
}

export interface FormSummary {
  id: number;
  title: string;
  description: string;
  slug: string;
  status: FormStatus;
  theme_color: string;
  background_color: string;
  background_color_2: string | null;
  font_family: FontFamily;
  question_count: number;
  response_count: number;
  partial_count: number;
  preview_questions: string[];
  created_at: string;
  updated_at: string;
}

export interface Creator {
  id: number;
  name: string;
  email: string;
  created_at: string;
}

export interface ResponseListItem {
  id: number;
  public_id: string;
  status: ResponseStatus;
  started_at: string;
  submitted_at: string | null;
  duration_seconds: number | null;
  answer_count: number;
}

export interface ResponseAnswer {
  question_id: number;
  question_title: string;
  question_type: QuestionType;
  position: number;
  options: string[];
  value: string | null;
}

export interface ResponseDetail {
  id: number;
  form_id: number;
  form_title: string;
  status: ResponseStatus;
  started_at: string;
  submitted_at: string | null;
  duration_seconds: number | null;
  answers: ResponseAnswer[];
}

export interface SummaryChoice {
  label: string;
  count: number;
  percent: number;
}

export interface SummaryTextAnswer {
  value: string;
  submitted_at: string;
}

export interface QuestionSummary {
  question_id: number;
  title: string;
  description: string;
  type: QuestionType;
  required: boolean;
  answered_count: number;
  choices: SummaryChoice[];
  text_answers: SummaryTextAnswer[];
  average: number | null;
  scale: number | null;
}

export interface ResultsSummary {
  started_responses: number;
  total_responses: number;
  partial_responses: number;
  completion_rate: number;
  average_seconds: number;
  questions: QuestionSummary[];
}

export interface FormSettingsPatch {
  title?: string;
  description?: string;
  theme_color?: string;
  background_color?: string;
  background_color_2?: string | null;
  font_family?: FontFamily;
  thank_you_title?: string;
  thank_you_message?: string;
}

export interface QuestionPatch {
  type?: QuestionType;
  title?: string;
  description?: string;
  required?: boolean;
  options?: string[];
  settings?: Record<string, unknown>;
  jumps?: JumpInput[];
}

export interface StartResponseResult {
  public_id: string;
  started_at: string;
}

export interface CompleteResponseResult {
  status: "completed";
  submitted_at: string;
  thank_you_title: string;
  thank_you_message: string;
}

export interface UploadedFile {
  url: string;
  name: string;
  size: number;
}
