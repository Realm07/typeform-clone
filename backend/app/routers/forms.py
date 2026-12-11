"""Form CRUD, publishing, and duplication."""

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import func, select
from sqlalchemy.orm import Session, selectinload

from ..database import get_db
from ..helpers import (
    DEFAULT_CREATOR_ID,
    get_owned_form,
    make_unique_slug,
    touch_form,
)
from ..models import Form, LogicJump, Question, Response, utc_now
from ..random_forms import build_random_form
from ..schemas import FormCreate, FormUpdate
from ..serializers import form_summary_to_dict, form_to_dict

router = APIRouter(prefix="/forms", tags=["forms"])

DEFAULT_QUESTION_TITLE = "What's your name?"


def _add_generated_questions(db: Session, form: Form, generated: dict) -> None:
    """Persist a generated question set and its logic jumps."""
    questions = []
    for position, generated_question in enumerate(generated["questions"]):
        question = Question(
            form_id=form.id,
            type=generated_question["type"],
            title=generated_question["title"],
            description=generated_question["description"],
            required=generated_question["required"],
            position=position,
            options=generated_question["options"],
            settings=generated_question["settings"],
        )
        db.add(question)
        db.flush()
        questions.append(question)

    for question, generated_question in zip(questions, generated["questions"]):
        if generated_question["jump_value"] is None:
            continue
        db.add(
            LogicJump(
                question_id=question.id,
                value=generated_question["jump_value"],
                target_question_id=None,
            )
        )


def _apply_generated_form(form: Form, generated: dict) -> None:
    form.title = generated["title"]
    form.description = generated["description"]
    form.theme_color = generated["theme_color"]
    form.background_color = generated["background_color"]
    form.background_color_2 = generated["background_color_2"]
    form.font_family = generated["font_family"]
    form.thank_you_title = generated["thank_you_title"]
    form.thank_you_message = generated["thank_you_message"]


@router.get("")
def list_forms(db: Session = Depends(get_db)):
    forms = db.scalars(
        select(Form)
        .where(Form.creator_id == DEFAULT_CREATOR_ID)
        .options(selectinload(Form.questions))
        .order_by(Form.updated_at.desc())
    ).all()

    form_ids = [form.id for form in forms]
    completed_counts: dict[int, int] = {}
    partial_counts: dict[int, int] = {}

    if form_ids:
        completed_counts = dict(
            db.execute(
                select(Response.form_id, func.count(Response.id))
                .where(
                    Response.form_id.in_(form_ids),
                    Response.status == "completed",
                )
                .group_by(Response.form_id)
            ).all()
        )
        partial_counts = dict(
            db.execute(
                select(Response.form_id, func.count(Response.id))
                .where(
                    Response.form_id.in_(form_ids),
                    Response.status == "partial",
                )
                .group_by(Response.form_id)
            ).all()
        )

    return [
        form_summary_to_dict(
            form,
            question_count=len(form.questions),
            response_count=completed_counts.get(form.id, 0),
            partial_count=partial_counts.get(form.id, 0),
        )
        for form in forms
    ]


@router.post("", status_code=201)
def create_form(payload: FormCreate, db: Session = Depends(get_db)):
    title = payload.title.strip()
    if not title:
        raise HTTPException(status_code=400, detail="Please enter a form name.")

    form = Form(
        creator_id=DEFAULT_CREATOR_ID,
        title=title,
        description=payload.description.strip(),
        slug=make_unique_slug(db, title),
        status="draft",
    )
    db.add(form)
    db.flush()

    # A new form starts with one question, just like Typeform.
    db.add(
        Question(
            form_id=form.id,
            type="short_text",
            title=DEFAULT_QUESTION_TITLE,
            description="",
            required=False,
            position=0,
            options=[],
            settings={},
        )
    )
    db.commit()

    return form_to_dict(get_owned_form(db, form.id))


@router.post("/randomise", status_code=201)
def randomise_form(db: Session = Depends(get_db)):
    """Create a complete draft with a curated-but-random set of questions."""
    generated = build_random_form()
    title = generated["title"]

    form = Form(
        creator_id=DEFAULT_CREATOR_ID,
        title=title,
        description=generated["description"],
        slug=make_unique_slug(db, title),
        status="draft",
        theme_color=generated["theme_color"],
        background_color=generated["background_color"],
        background_color_2=generated["background_color_2"],
        font_family=generated["font_family"],
        thank_you_title=generated["thank_you_title"],
        thank_you_message=generated["thank_you_message"],
    )
    db.add(form)
    db.flush()

    _add_generated_questions(db, form, generated)
    db.commit()
    return form_to_dict(get_owned_form(db, form.id))


@router.post("/{form_id}/randomise")
def replace_with_random_form(form_id: int, db: Session = Depends(get_db)):
    """Replace an existing form's content with a fresh random typeform.

    The form keeps its id, slug, status, and public link, but old questions and
    responses are removed because they belong to the previous content.
    """
    form = get_owned_form(db, form_id)
    generated = build_random_form()

    for response in list(form.responses):
        db.delete(response)
    for question in list(form.questions):
        db.delete(question)
    db.flush()

    _apply_generated_form(form, generated)
    _add_generated_questions(db, form, generated)
    touch_form(form)
    db.commit()
    db.expire(form, ["questions"])
    return form_to_dict(get_owned_form(db, form.id))


@router.get("/{form_id}")
def get_form(form_id: int, db: Session = Depends(get_db)):
    return form_to_dict(get_owned_form(db, form_id))


@router.patch("/{form_id}")
def update_form(form_id: int, payload: FormUpdate, db: Session = Depends(get_db)):
    form = get_owned_form(db, form_id)
    data = payload.model_dump(exclude_unset=True)

    if "title" in data:
        title = (data["title"] or "").strip()
        if not title:
            raise HTTPException(status_code=400, detail="The form name cannot be empty.")
        form.title = title

    if "description" in data:
        form.description = (data["description"] or "").strip()

    if "theme_color" in data and data["theme_color"]:
        form.theme_color = data["theme_color"]

    if "background_color" in data and data["background_color"]:
        form.background_color = data["background_color"]

    if "background_color_2" in data:
        form.background_color_2 = data["background_color_2"]

    if "font_family" in data and data["font_family"]:
        form.font_family = data["font_family"]

    if "thank_you_title" in data:
        form.thank_you_title = (
            data["thank_you_title"] or "Thanks for completing this typeform"
        ).strip()

    if "thank_you_message" in data:
        form.thank_you_message = (data["thank_you_message"] or "").strip()

    touch_form(form)
    db.commit()
    return form_to_dict(get_owned_form(db, form.id))


@router.delete("/{form_id}")
def delete_form(form_id: int, db: Session = Depends(get_db)):
    form = get_owned_form(db, form_id)
    db.delete(form)
    db.commit()
    return {"deleted": True}


@router.post("/{form_id}/duplicate", status_code=201)
def duplicate_form(form_id: int, db: Session = Depends(get_db)):
    source = get_owned_form(db, form_id)

    new_title = f"{source.title} (copy)"[:200]
    copy = Form(
        creator_id=DEFAULT_CREATOR_ID,
        title=new_title,
        description=source.description,
        slug=make_unique_slug(db, new_title),
        status="draft",
        theme_color=source.theme_color,
        background_color=source.background_color,
        background_color_2=source.background_color_2,
        font_family=source.font_family,
        thank_you_title=source.thank_you_title,
        thank_you_message=source.thank_you_message,
    )
    db.add(copy)
    db.flush()

    old_to_new_question_id: dict[int, int] = {}
    for old_question in source.questions:
        new_question = Question(
            form_id=copy.id,
            type=old_question.type,
            title=old_question.title,
            description=old_question.description,
            required=old_question.required,
            position=old_question.position,
            options=list(old_question.options or []),
            settings=dict(old_question.settings or {}),
        )
        db.add(new_question)
        db.flush()
        old_to_new_question_id[old_question.id] = new_question.id

    for old_question in source.questions:
        for old_jump in old_question.jumps:
            target_id = (
                old_to_new_question_id.get(old_jump.target_question_id)
                if old_jump.target_question_id is not None
                else None
            )
            db.add(
                LogicJump(
                    question_id=old_to_new_question_id[old_question.id],
                    value=old_jump.value,
                    target_question_id=target_id,
                )
            )

    db.commit()
    return form_to_dict(get_owned_form(db, copy.id))


@router.post("/{form_id}/publish")
def publish_form(form_id: int, db: Session = Depends(get_db)):
    form = get_owned_form(db, form_id)
    if len(form.questions) == 0:
        raise HTTPException(
            status_code=400,
            detail="Add at least one question before publishing.",
        )
    form.status = "published"
    if form.published_at is None:
        form.published_at = utc_now()
    touch_form(form)
    db.commit()
    return form_to_dict(get_owned_form(db, form.id))


@router.post("/{form_id}/unpublish")
def unpublish_form(form_id: int, db: Session = Depends(get_db)):
    form = get_owned_form(db, form_id)
    form.status = "draft"
    touch_form(form)
    db.commit()
    return form_to_dict(get_owned_form(db, form.id))
