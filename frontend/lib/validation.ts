import type { Question } from "./types";

const EMAIL_PATTERN = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

export function validateAnswer(
  question: Question,
  rawValue: string,
): string | null {
  const value = (rawValue || "").trim();

  if (!value) {
    return question.required ? "Please fill in this field." : null;
  }

  if (question.type === "email" && !EMAIL_PATTERN.test(value)) {
    return "Please enter a valid email address.";
  }

  if (question.type === "number" && !Number.isFinite(Number(value))) {
    return "Please enter a number.";
  }

  if (
    (question.type === "multiple_choice" ||
      question.type === "dropdown") &&
    !question.options.includes(value)
  ) {
    return "Please choose one of the options.";
  }

  if (question.type === "yes_no" && value !== "Yes" && value !== "No") {
    return "Please choose Yes or No.";
  }

  if (question.type === "rating") {
    const scale = Number(question.settings.scale || 5);
    const rating = Number(value);
    if (
      !Number.isInteger(rating) ||
      rating < 1 ||
      rating > scale
    ) {
      return `Please choose a rating from 1 to ${scale}.`;
    }
  }

  return null;
}
