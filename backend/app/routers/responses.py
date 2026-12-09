"""Creator-facing responses, summaries, and CSV export."""

import csv
import io
import re

from fastapi import APIRouter, Depends, HTTPException, Response as FastAPIResponse
from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from ..database import get_db
from ..helpers import DEFAULT_CREATOR_ID
from ..models import Form, Response
from ..serializers import response_detail, response_list_item
from ..stats import build_results_summary

router = APIRouter(prefix="/forms/{form_id}", tags=["responses"])


def _get_results_form(db: Session, form_id: int) -> Form:
    form = db.scalar(
        select(Form)
        .where(Form.id == form_id, Form.creator_id == DEFAULT_CREATOR_ID)
        .options(
            selectinload(Form.questions),
            selectinload(Form.responses).selectinload(Response.answers),
        )
    )
    if form is None:
        raise HTTPException(status_code=404, detail="Form not found.")
    return form


@router.get("/summary")
def get_summary(form_id: int, db: Session = Depends(get_db)):
    form = _get_results_form(db, form_id)
    return build_results_summary(form)


@router.get("/responses")
def list_responses(form_id: int, db: Session = Depends(get_db)):
    form = _get_results_form(db, form_id)
    ordered = sorted(
        form.responses,
        key=lambda response: response.started_at,
        reverse=True,
    )
    return [response_list_item(response) for response in ordered]


@router.get("/responses/export")
def export_responses_csv(form_id: int, db: Session = Depends(get_db)):
    form = _get_results_form(db, form_id)
    ordered = sorted(
        form.responses,
        key=lambda response: response.started_at,
        reverse=True,
    )

    output = io.StringIO(newline="")
    writer = csv.writer(output)

    header = [
        "Response",
        "Status",
        "Started at",
        "Submitted at",
        "Duration (seconds)",
    ]
    for index, question in enumerate(form.questions):
        header.append(f"Q{index + 1}. {question.title}")
    writer.writerow(header)

    for response in ordered:
        values = {
            answer.question_id: answer.value for answer in response.answers
        }
        row = [
            response.id,
            response.status,
            response.started_at,
            response.submitted_at or "",
            _duration(response),
        ]
        for question in form.questions:
            row.append(_safe_csv_cell(values.get(question.id, "")))
        writer.writerow(row)

    filename_base = re.sub(r"[^a-z0-9]+", "-", form.title.lower()).strip("-")
    filename = f"{filename_base or 'form'}-responses.csv"
    csv_text = "\ufeff" + output.getvalue()  # BOM helps Excel detect UTF-8.

    return FastAPIResponse(
        content=csv_text.encode("utf-8"),
        media_type="text/csv; charset=utf-8",
        headers={
            "Content-Disposition": f'attachment; filename="{filename}"',
        },
    )


@router.get("/responses/{response_id}")
def get_response(
    form_id: int,
    response_id: int,
    db: Session = Depends(get_db),
):
    _get_results_form(db, form_id)
    response = db.scalar(
        select(Response)
        .where(Response.id == response_id, Response.form_id == form_id)
        .options(
            selectinload(Response.answers),
            selectinload(Response.form).selectinload(Form.questions),
        )
    )
    if response is None:
        raise HTTPException(status_code=404, detail="Response not found.")
    return response_detail(response)


def _duration(response: Response) -> int | str:
    if response.submitted_at is None:
        return ""
    seconds = int((response.submitted_at - response.started_at).total_seconds())
    return max(0, seconds)


def _safe_csv_cell(value: str) -> str:
    """Stop spreadsheets from running values as formulas."""
    if value and value[0] in ("=", "+", "-", "@"):
        return "'" + value
    return value
