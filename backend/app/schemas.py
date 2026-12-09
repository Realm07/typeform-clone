"""Pydantic models for incoming API data.

Output data is built in serializers.py so the API response stays easy to read.
"""

from typing import Literal

from pydantic import BaseModel, Field

QuestionType = Literal[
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

FontFamily = Literal["sans", "serif", "mono"]

HEX_COLOR = r"^#[0-9a-fA-F]{6}$"


class FormCreate(BaseModel):
    title: str = Field(min_length=1, max_length=200)
    description: str = Field(default="", max_length=500)


class FormUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=1, max_length=200)
    description: str | None = Field(default=None, max_length=500)
    theme_color: str | None = Field(default=None, pattern=HEX_COLOR)
    background_color: str | None = Field(default=None, pattern=HEX_COLOR)
    background_color_2: str | None = Field(default=None, pattern=HEX_COLOR)
    font_family: FontFamily | None = None
    thank_you_title: str | None = Field(default=None, max_length=200)
    thank_you_message: str | None = Field(default=None, max_length=1000)


class JumpInput(BaseModel):
    value: str = Field(min_length=1, max_length=255)
    target_question_id: int | None = None


class QuestionCreate(BaseModel):
    type: QuestionType
    title: str | None = Field(default=None, max_length=1000)
    description: str = Field(default="", max_length=1000)
    required: bool = False
    options: list[str] = Field(default_factory=list)
    settings: dict = Field(default_factory=dict)


class QuestionUpdate(BaseModel):
    type: QuestionType | None = None
    title: str | None = Field(default=None, max_length=1000)
    description: str | None = Field(default=None, max_length=1000)
    required: bool | None = None
    options: list[str] | None = None
    settings: dict | None = None
    jumps: list[JumpInput] | None = None


class QuestionOrderUpdate(BaseModel):
    question_ids: list[int]


class AnswerInput(BaseModel):
    question_id: int
    value: str = Field(default="", max_length=5000)


class AnswersUpdate(BaseModel):
    answers: list[AnswerInput] = Field(default_factory=list)
