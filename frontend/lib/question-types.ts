import type { IconName } from "@/components/shared/Icon";
import type { Question, QuestionType } from "./types";

export const RATING_SCALES = [5, 7, 10];

export interface QuestionTypeInfo {
  type: QuestionType;
  label: string;
  hint: string;
  icon: IconName;
}

export const QUESTION_TYPES: QuestionTypeInfo[] = [
  {
    type: "short_text",
    label: "Short text",
    hint: "Names, titles, and short answers",
    icon: "text",
  },
  {
    type: "long_text",
    label: "Long text",
    hint: "Open feedback and longer answers",
    icon: "paragraph",
  },
  {
    type: "multiple_choice",
    label: "Multiple choice",
    hint: "Pick one option from a list",
    icon: "choice",
  },
  {
    type: "dropdown",
    label: "Dropdown",
    hint: "A compact list of choices",
    icon: "dropdown",
  },
  {
    type: "email",
    label: "Email",
    hint: "Collect email addresses",
    icon: "email",
  },
  {
    type: "number",
    label: "Number",
    hint: "Numbers only",
    icon: "number",
  },
  {
    type: "yes_no",
    label: "Yes / No",
    hint: "A simple binary choice",
    icon: "yesno",
  },
  {
    type: "rating",
    label: "Rating",
    hint: "A scale from 1 to 10",
    icon: "star",
  },
  {
    type: "file_upload",
    label: "File upload",
    hint: "Images, PDFs, and documents up to 5 MB",
    icon: "upload",
  },
];

export function questionTypeInfo(type: QuestionType): QuestionTypeInfo {
  return (
    QUESTION_TYPES.find((item) => item.type === type) || QUESTION_TYPES[0]
  );
}

export function questionTypeLabel(type: QuestionType): string {
  return questionTypeInfo(type).label;
}

export function questionValues(question: Question): string[] {
  if (question.type === "yes_no") {
    return ["Yes", "No"];
  }
  return question.options;
}

export function supportsLogic(question: Question): boolean {
  return (
    question.type === "multiple_choice" ||
    question.type === "dropdown" ||
    question.type === "yes_no"
  );
}
