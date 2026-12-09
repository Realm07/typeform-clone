"""Small shared helpers used by several routers."""

import re
import secrets

from fastapi import HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from .models import Answer, Form, Question, Response, utc_now

# One creator is assumed for this project. No login is required.
DEFAULT_CREATOR_ID = 1


def get_owned_form(db: Session, form_id: int) -> Form:
    form = db.scalar(
        select(Form)
        .where(Form.id == form_id, Form.creator_id == DEFAULT_CREATOR_ID)
        .options(selectinload(Form.questions).selectinload(Question.jumps))
    )
    if form is None:
        raise HTTPException(status_code=404, detail="Form not found.")
    return form


def get_form_question(db: Session, form_id: int, question_id: int) -> Question:
    form = get_owned_form(db, form_id)
    for question in form.questions:
        if question.id == question_id:
            return question
    raise HTTPException(status_code=404, detail="Question not found.")


def get_public_response(db: Session, public_id: str) -> Response:
    response = db.scalar(
        select(Response)
        .where(Response.public_id == public_id)
        .options(
            selectinload(Response.answers),
            selectinload(Response.form),
        )
    )
    if response is None:
        raise HTTPException(status_code=404, detail="Response session not found.")
    return response


def save_answer(db: Session, response: Response, question: Question, value: str):
    """Insert or update a single answer."""
    existing = db.scalar(
        select(Answer).where(
            Answer.response_id == response.id,
            Answer.question_id == question.id,
        )
    )
    if existing is None:
        db.add(
            Answer(
                response_id=response.id,
                question_id=question.id,
                value=value,
            )
        )
    else:
        existing.value = value


def make_unique_slug(db: Session, title: str) -> str:
    base = re.sub(r"[^a-z0-9]+", "-", title.lower()).strip("-")
    base = base[:40] or "form"
    while True:
        candidate = f"{base}-{secrets.token_hex(3)}"
        exists = db.scalar(select(Form.id).where(Form.slug == candidate))
        if exists is None:
            return candidate


def touch_form(form: Form):
    form.updated_at = utc_now()


def normalize_answers(payload_answers) -> dict[int, str]:
    """Turn a list of answer inputs into {question_id: value}."""
    result: dict[int, str] = {}
    for item in payload_answers:
        value = (item.value or "").strip()
        if value:
            result[item.question_id] = value
    return result


def delete_jumps_targeting(db: Session, question_id: int):
    from .models import LogicJump  # Local import keeps the top of the file short.

    jumps = db.scalars(
        select(LogicJump).where(LogicJump.target_question_id == question_id)
    ).all()
    for jump in jumps:
        db.delete(jump)
