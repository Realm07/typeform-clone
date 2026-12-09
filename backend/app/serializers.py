"""Convert database rows into plain dictionaries for API responses."""

from datetime import datetime, timezone

from .models import Creator, Form, LogicJump, Question, Response


def iso_time(value: datetime | None) -> str | None:
    if value is None:
        return None
    if value.tzinfo is None:
        value = value.replace(tzinfo=timezone.utc)
    return value.isoformat().replace("+00:00", "Z")


def jump_to_dict(jump: LogicJump) -> dict:
    return {
        "id": jump.id,
        "value": jump.value,
        "target_question_id": jump.target_question_id,
    }


def question_to_dict(question: Question) -> dict:
    return {
        "id": question.id,
        "form_id": question.form_id,
        "type": question.type,
        "title": question.title,
        "description": question.description or "",
        "required": question.required,
        "position": question.position,
        "options": question.options or [],
        "settings": question.settings or {},
        "jumps": [jump_to_dict(jump) for jump in question.jumps],
    }


def form_to_dict(form: Form) -> dict:
    """The full form document used by the builder and respondent flow."""
    return {
        "id": form.id,
        "title": form.title,
        "description": form.description or "",
        "slug": form.slug,
        "status": form.status,
        "theme_color": form.theme_color,
        "background_color": form.background_color,
        "background_color_2": form.background_color_2,
        "font_family": form.font_family,
        "thank_you_title": form.thank_you_title,
        "thank_you_message": form.thank_you_message,
        "created_at": iso_time(form.created_at),
        "updated_at": iso_time(form.updated_at),
        "published_at": iso_time(form.published_at),
        "questions": [question_to_dict(question) for question in form.questions],
    }


def form_summary_to_dict(
    form: Form,
    question_count: int,
    response_count: int,
    partial_count: int,
) -> dict:
    """A lighter form shape for the dashboard cards."""
    return {
        "id": form.id,
        "title": form.title,
        "description": form.description or "",
        "slug": form.slug,
        "status": form.status,
        "theme_color": form.theme_color,
        "background_color": form.background_color,
        "background_color_2": form.background_color_2,
        "font_family": form.font_family,
        "question_count": question_count,
        "response_count": response_count,
        "partial_count": partial_count,
        "preview_questions": [
            question.title for question in form.questions[:2]
        ],
        "created_at": iso_time(form.created_at),
        "updated_at": iso_time(form.updated_at),
    }


def creator_to_dict(creator: Creator) -> dict:
    return {
        "id": creator.id,
        "name": creator.name,
        "email": creator.email,
        "created_at": iso_time(creator.created_at),
    }


def response_duration_seconds(response: Response) -> int | None:
    if response.submitted_at is None:
        return None
    started = response.started_at
    submitted = response.submitted_at
    if started.tzinfo is not None:
        started = started.replace(tzinfo=None)
    if submitted.tzinfo is not None:
        submitted = submitted.replace(tzinfo=None)
    return max(0, int((submitted - started).total_seconds()))


def response_list_item(response: Response) -> dict:
    return {
        "id": response.id,
        "public_id": response.public_id,
        "status": response.status,
        "started_at": iso_time(response.started_at),
        "submitted_at": iso_time(response.submitted_at),
        "duration_seconds": response_duration_seconds(response),
        "answer_count": len(
            [answer for answer in response.answers if (answer.value or "").strip()]
        ),
    }


def response_detail(response: Response) -> dict:
    """Every question in order, with the answer (or None) for this response."""
    values_by_question: dict[int, str] = {
        answer.question_id: answer.value for answer in response.answers
    }
    items = []
    for question in response.form.questions:
        value = values_by_question.get(question.id)
        items.append(
            {
                "question_id": question.id,
                "question_title": question.title,
                "question_type": question.type,
                "position": question.position,
                "options": question.options or [],
                "value": value if value not in (None, "") else None,
            }
        )

    return {
        "id": response.id,
        "form_id": response.form_id,
        "form_title": response.form.title,
        "status": response.status,
        "started_at": iso_time(response.started_at),
        "submitted_at": iso_time(response.submitted_at),
        "duration_seconds": response_duration_seconds(response),
        "answers": items,
    }
