"""Public, no-login endpoints used by the respondent flow."""

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import delete, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session, selectinload

from ..database import get_db
from ..helpers import get_public_response, normalize_answers
from ..models import Answer, Form, Question, Response, utc_now
from ..schemas import AnswersUpdate
from ..serializers import form_to_dict, iso_time
from ..validation import first_validation_error, validate_value

router = APIRouter(prefix="/public", tags=["public"])


def _store_answers(db: Session, response: Response, values: dict[int, str]) -> None:
    """Insert or update answers for a partially completed response."""
    existing_answers = {
        answer.question_id: answer for answer in response.answers
    }
    for question_id, value in values.items():
        existing = existing_answers.get(question_id)
        if existing is None:
            db.add(
                Answer(
                    response_id=response.id,
                    question_id=question_id,
                    value=value,
                )
            )
        else:
            existing.value = value


def _validate_completion(form: Form, values: dict[int, str]) -> None:
    """Validate the submitted answer set against the form's logic path."""
    question_by_id = {question.id: question for question in form.questions}

    for question_id, value in values.items():
        question = question_by_id.get(question_id)
        if question is None:
            continue
        error = validate_value(question, value, enforce_required=True)
        if error:
            raise HTTPException(
                status_code=422,
                detail={"message": error, "question_id": question.id},
            )

    error = first_validation_error(form.questions, values)
    if error is not None:
        question, message = error
        raise HTTPException(
            status_code=422,
            detail={"message": message, "question_id": question.id},
        )


def _write_completed_answers(
    db: Session,
    response: Response,
    form: Form,
    values: dict[int, str],
) -> None:
    """Replace partial answers with the final, cleaned answer set."""
    db.execute(delete(Answer).where(Answer.response_id == response.id))
    for question in form.questions:
        value = values.get(question.id)
        if value:
            db.add(
                Answer(
                    response_id=response.id,
                    question_id=question.id,
                    value=value,
                )
            )


@router.get("/forms/{slug}")
def get_published_form(slug: str, db: Session = Depends(get_db)):
    form = db.scalar(
        select(Form)
        .where(Form.slug == slug, Form.status == "published")
        .options(selectinload(Form.questions).selectinload(Question.jumps))
    )
    if form is None:
        raise HTTPException(
            status_code=404,
            detail="This typeform is not published or does not exist.",
        )
    return form_to_dict(form)


@router.post("/forms/{slug}/responses", status_code=201)
def start_response(slug: str, db: Session = Depends(get_db)):
    form = db.scalar(
        select(Form).where(Form.slug == slug, Form.status == "published")
    )
    if form is None:
        raise HTTPException(
            status_code=404,
            detail="This typeform is not published or does not exist.",
        )

    response = Response(
        form_id=form.id,
        status="partial",
        started_at=utc_now(),
    )
    db.add(response)
    db.commit()
    db.refresh(response)
    return {
        "public_id": response.public_id,
        "started_at": iso_time(response.started_at),
    }


@router.patch("/responses/{public_id}/answers")
def save_partial_answers(
    public_id: str,
    payload: AnswersUpdate,
    db: Session = Depends(get_db),
):
    response = get_public_response(db, public_id)

    if response.status == "completed":
        raise HTTPException(
            status_code=409,
            detail="This response has already been submitted.",
        )
    if response.form.status != "published":
        raise HTTPException(
            status_code=409,
            detail="This typeform is no longer accepting responses.",
        )

    question_by_id = {question.id: question for question in response.form.questions}
    values = normalize_answers(payload.answers)

    for question_id, value in values.items():
        question = question_by_id.get(question_id)
        if question is None:
            continue
        error = validate_value(question, value, enforce_required=False)
        if error:
            raise HTTPException(
                status_code=422,
                detail={"message": error, "question_id": question.id},
            )

    try:
        _store_answers(db, response, values)
        db.commit()
    except IntegrityError:
        # A concurrent partial save inserted the same answer, or the response
        # was completed between the status check and this commit. Reload once
        # and either apply the update or report the completed response.
        db.rollback()
        response = get_public_response(db, public_id)
        if response.status == "completed":
            raise HTTPException(
                status_code=409,
                detail="This response has already been submitted.",
            )
        try:
            _store_answers(db, response, values)
            db.commit()
        except IntegrityError:
            db.rollback()
            raise HTTPException(
                status_code=409,
                detail="This response is being submitted. Please retry.",
            )

    return {"saved": len(values)}


@router.post("/responses/{public_id}/complete")
def complete_response(
    public_id: str,
    payload: AnswersUpdate,
    db: Session = Depends(get_db),
):
    response = get_public_response(db, public_id)

    if response.status == "completed":
        raise HTTPException(
            status_code=409,
            detail="This response has already been submitted.",
        )
    if response.form.status != "published":
        raise HTTPException(
            status_code=409,
            detail="This typeform is no longer accepting responses.",
        )

    form = response.form
    values = normalize_answers(payload.answers)
    _validate_completion(form, values)

    _write_completed_answers(db, response, form, values)

    response.status = "completed"
    response.submitted_at = utc_now()
    db.commit()
    db.refresh(response)

    return {
        "status": "completed",
        "submitted_at": iso_time(response.submitted_at),
        "thank_you_title": form.thank_you_title,
        "thank_you_message": form.thank_you_message,
    }


@router.post("/forms/{slug}/responses/complete")
def complete_response_without_session(
    slug: str,
    payload: AnswersUpdate,
    db: Session = Depends(get_db),
):
    """Record a completed response when the original session is gone.

    Vercel Functions are stateless and a submission can land on an instance
    that never saw the start request. The browser sends the full answer set,
    which is all that is needed to record the response.
    """
    form = db.scalar(
        select(Form)
        .where(Form.slug == slug, Form.status == "published")
        .options(selectinload(Form.questions).selectinload(Question.jumps))
    )
    if form is None:
        raise HTTPException(
            status_code=404,
            detail="This typeform is not published or does not exist.",
        )

    values = normalize_answers(payload.answers)
    _validate_completion(form, values)

    now = utc_now()
    response = Response(
        form=form,
        status="completed",
        started_at=now,
        submitted_at=now,
    )
    db.add(response)
    db.flush()
    _write_completed_answers(db, response, form, values)
    db.commit()
    db.refresh(response)

    return {
        "status": "completed",
        "submitted_at": iso_time(response.submitted_at),
        "thank_you_title": form.thank_you_title,
        "thank_you_message": form.thank_you_message,
    }
