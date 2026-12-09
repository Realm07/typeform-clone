"""Question rules and server-side answer validation.

The browser checks answers too, but the server always checks again.
Never trust the client.
"""

import math
import re

from .models import Question

QUESTION_TYPES = [
    "short_text",
    "long_text",
    "multiple_choice",
    "dropdown",
    "email",
    "number",
    "yes_no",
    "rating",
    "file_upload",
]

CHOICE_TYPES = ["multiple_choice", "dropdown"]

EMAIL_PATTERN = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")


def default_question_title(question_type: str) -> str:
    titles = {
        "short_text": "What's your name?",
        "long_text": "Tell us more",
        "multiple_choice": "Choose an option",
        "dropdown": "Select from the list",
        "email": "What's your email address?",
        "number": "Enter a number",
        "yes_no": "Yes or no?",
        "rating": "How would you rate this?",
        "file_upload": "Upload a file",
    }
    return titles.get(question_type, "Untitled question")


def clean_options(question_type: str, options: list[str]) -> list[str]:
    """Trim options, drop empty/duplicate values, and limit the list size."""
    if question_type not in CHOICE_TYPES:
        return []

    cleaned = []
    seen = set()
    for raw_option in options:
        option = str(raw_option).strip()
        if not option or option in seen:
            continue
        option = option[:255]
        seen.add(option)
        cleaned.append(option)
        if len(cleaned) == 50:
            break
    return cleaned


def default_options(question_type: str) -> list[str]:
    if question_type in CHOICE_TYPES:
        return ["Option 1", "Option 2"]
    return []


def clean_settings(question_type: str, settings: dict) -> dict:
    """Only keep the settings that this question type uses."""
    if question_type == "rating":
        try:
            scale = int(settings.get("scale", 5))
        except (TypeError, ValueError):
            scale = 5
        scale = max(1, min(scale, 10))
        return {"scale": scale}
    return {}


def choice_values_for(question: Question) -> list[str]:
    """The values a respondent can pick, including Yes/No shortcuts."""
    if question.type == "yes_no":
        return ["Yes", "No"]
    return list(question.options or [])


def validate_value(
    question: Question,
    raw_value: str,
    enforce_required: bool,
) -> str | None:
    """Return an error message, or None when the value is valid."""
    value = (raw_value or "").strip()

    if value == "":
        if enforce_required and question.required:
            return "Please fill in this field."
        return None

    if len(value) > 5000:
        return "This answer is too long."

    if question.type == "email":
        if not EMAIL_PATTERN.match(value):
            return "Please enter a valid email address."

    elif question.type == "number":
        try:
            number = float(value)
        except ValueError:
            return "Please enter a number."
        if not math.isfinite(number):
            return "Please enter a number."

    elif question.type in CHOICE_TYPES:
        if value not in (question.options or []):
            return "Please choose one of the options."

    elif question.type == "yes_no":
        if value not in ["Yes", "No"]:
            return "Please choose Yes or No."

    elif question.type == "rating":
        try:
            rating = int(value)
        except ValueError:
            return "Please choose a rating."
        scale = int((question.settings or {}).get("scale", 5))
        if rating < 1 or rating > scale:
            return f"Please choose a rating from 1 to {scale}."

    elif question.type == "file_upload":
        if not value.startswith("/uploads/"):
            return "Please upload a valid file."

    return None


def reached_questions(
    questions: list[Question],
    answers_by_question: dict[int, str],
):
    """Yield the questions a respondent actually sees, following logic jumps.

    A jump with ``target_question_id=None`` means "go straight to the end".
    Questions skipped by a jump are not required, even when marked required.
    """

    index_by_id = {question.id: index for index, question in enumerate(questions)}
    visited: set[int] = set()
    index = 0

    while 0 <= index < len(questions):
        question = questions[index]
        if question.id in visited:
            return
        visited.add(question.id)
        yield question

        next_index = index + 1
        value = (answers_by_question.get(question.id) or "").strip()
        if value:
            for jump in question.jumps or []:
                if jump.value != value:
                    continue
                if jump.target_question_id is None:
                    return
                target_index = index_by_id.get(jump.target_question_id)
                if target_index is not None:
                    next_index = target_index
                break

        index = next_index


def first_validation_error(
    questions: list[Question],
    answers_by_question: dict[int, str],
) -> tuple[Question, str] | None:
    """Check the questions on the respondent's path, in display order."""
    for question in reached_questions(questions, answers_by_question):
        error = validate_value(
            question,
            answers_by_question.get(question.id, ""),
            enforce_required=True,
        )
        if error:
            return question, error
    return None
