"""Add, edit, reorder, and delete questions inside a form."""

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session

from ..database import get_db
from ..helpers import (
    delete_jumps_targeting,
    get_form_question,
    get_owned_form,
    touch_form,
)
from ..models import LogicJump, Question
from ..schemas import QuestionCreate, QuestionOrderUpdate, QuestionUpdate
from ..serializers import question_to_dict
from ..validation import (
    CHOICE_TYPES,
    clean_options,
    clean_settings,
    default_options,
    default_question_title,
)

router = APIRouter(prefix="/forms/{form_id}/questions", tags=["questions"])


@router.post("", status_code=201)
def create_question(
    form_id: int,
    payload: QuestionCreate,
    db: Session = Depends(get_db),
):
    form = get_owned_form(db, form_id)

    title = (payload.title or "").strip() or default_question_title(payload.type)
    options = clean_options(payload.type, payload.options)
    if payload.type in CHOICE_TYPES and not options:
        options = default_options(payload.type)
    settings = clean_settings(payload.type, payload.settings)
    position = len(form.questions)

    question = Question(
        form_id=form.id,
        type=payload.type,
        title=title,
        description=payload.description.strip(),
        required=payload.required,
        position=position,
        options=options,
        settings=settings,
    )
    db.add(question)
    touch_form(form)
    db.commit()
    db.refresh(question)
    return question_to_dict(question)


@router.put("/order")
def reorder_questions(
    form_id: int,
    payload: QuestionOrderUpdate,
    db: Session = Depends(get_db),
):
    form = get_owned_form(db, form_id)
    existing_ids = {question.id for question in form.questions}
    new_ids = payload.question_ids

    if len(new_ids) != len(set(new_ids)) or set(new_ids) != existing_ids:
        raise HTTPException(
            status_code=400,
            detail="The question list is out of date. Refresh and try again.",
        )

    questions_by_id = {question.id: question for question in form.questions}
    for index, question_id in enumerate(new_ids):
        questions_by_id[question_id].position = index

    touch_form(form)
    db.commit()
    return {"reordered": True}


@router.patch("/{question_id}")
def update_question(
    form_id: int,
    question_id: int,
    payload: QuestionUpdate,
    db: Session = Depends(get_db),
):
    question = get_form_question(db, form_id, question_id)
    data = payload.model_dump(exclude_unset=True)

    old_type = question.type
    new_type = data.get("type", old_type)
    question.type = new_type

    if "title" in data:
        question.title = (
            (data["title"] or "").strip() or default_question_title(new_type)
        )

    if "description" in data:
        question.description = (data["description"] or "").strip()

    if "required" in data:
        question.required = bool(data["required"])

    type_changed = new_type != old_type
    options_changed = "options" in data or type_changed
    if options_changed:
        candidate_options = (
            data.get("options") if "options" in data else question.options
        )
        question.options = clean_options(new_type, candidate_options or [])
        if new_type in CHOICE_TYPES and not question.options:
            question.options = default_options(new_type)

    if "settings" in data or type_changed:
        candidate_settings = (
            data.get("settings") if "settings" in data else question.settings
        )
        question.settings = clean_settings(new_type, candidate_settings or {})

    # Logic jumps are rebuilt when the jump list, type, or options change.
    if "jumps" in data or options_changed:
        if new_type in CHOICE_TYPES:
            allowed_values = list(question.options)
        elif new_type == "yes_no":
            allowed_values = ["Yes", "No"]
        else:
            allowed_values = []

        requested_jumps = data.get("jumps")
        if requested_jumps is None:
            requested_jumps = [
                {
                    "value": jump.value,
                    "target_question_id": jump.target_question_id,
                }
                for jump in question.jumps
            ]
        other_question_ids = set(
            db.scalars(
                select(Question.id).where(
                    Question.form_id == form_id,
                    Question.id != question.id,
                )
            ).all()
        )

        cleaned_jumps = []
        seen_values = set()
        for jump in requested_jumps:
            value = (jump.get("value") or "").strip()
            target_id = jump.get("target_question_id")
            if value not in allowed_values or value in seen_values:
                continue
            if target_id is not None and target_id not in other_question_ids:
                raise HTTPException(
                    status_code=400,
                    detail="A logic jump points to an unknown question.",
                )
            seen_values.add(value)
            cleaned_jumps.append({"value": value, "target": target_id})

        question.jumps.clear()
        db.flush()
        for jump_data in cleaned_jumps:
            question.jumps.append(
                LogicJump(
                    question_id=question.id,
                    value=jump_data["value"],
                    target_question_id=jump_data["target"],
                )
            )

    touch_form(question.form)
    db.commit()
    db.expire_all()
    return question_to_dict(get_form_question(db, form_id, question_id))


@router.delete("/{question_id}")
def delete_question(
    form_id: int,
    question_id: int,
    db: Session = Depends(get_db),
):
    form = get_owned_form(db, form_id)
    question = next(
        (item for item in form.questions if item.id == question_id),
        None,
    )
    if question is None:
        raise HTTPException(status_code=404, detail="Question not found.")

    delete_jumps_targeting(db, question.id)
    db.delete(question)
    db.flush()

    remaining = db.scalars(
        select(Question)
        .where(Question.form_id == form_id)
        .order_by(Question.position, Question.id)
    ).all()
    for index, remaining_question in enumerate(remaining):
        remaining_question.position = index

    touch_form(form)
    db.commit()
    return {"deleted": True}
