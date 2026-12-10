"""Database tables.

Relationships:
    Creator  1 --- many Form
    Form     1 --- many Question
    Form     1 --- many Response
    Question 1 --- many LogicJump
    Response 1 --- many Answer
    Question 1 --- many Answer
"""

import uuid
from datetime import datetime, timezone

from sqlalchemy import (
    JSON,
    Boolean,
    DateTime,
    ForeignKey,
    Integer,
    LargeBinary,
    String,
    Text,
    UniqueConstraint,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from .database import Base


def utc_now() -> datetime:
    """Return a timezone-naive UTC timestamp for SQLite."""
    return datetime.now(timezone.utc).replace(tzinfo=None)


def new_public_id() -> str:
    """A random, unguessable id for public response editing."""
    return str(uuid.uuid4())


class Creator(Base):
    __tablename__ = "creators"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    name: Mapped[str] = mapped_column(String(120), nullable=False)
    email: Mapped[str] = mapped_column(String(255), nullable=False, unique=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=utc_now)

    forms: Mapped[list["Form"]] = relationship(
        back_populates="creator",
        cascade="all, delete-orphan",
    )


class Form(Base):
    __tablename__ = "forms"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    creator_id: Mapped[int] = mapped_column(
        ForeignKey("creators.id", ondelete="CASCADE"),
        index=True,
        nullable=False,
    )
    title: Mapped[str] = mapped_column(String(200), nullable=False)
    description: Mapped[str] = mapped_column(Text, default="")
    slug: Mapped[str] = mapped_column(String(220), unique=True, index=True)
    status: Mapped[str] = mapped_column(String(20), default="draft", index=True)

    # Public form appearance.
    theme_color: Mapped[str] = mapped_column(String(20), default="#191919")
    background_color: Mapped[str] = mapped_column(String(20), default="#ffffff")
    background_color_2: Mapped[str | None] = mapped_column(String(20), nullable=True)
    font_family: Mapped[str] = mapped_column(String(20), default="sans")

    # Ending screen.
    thank_you_title: Mapped[str] = mapped_column(
        String(200), default="Thanks for completing this typeform"
    )
    thank_you_message: Mapped[str] = mapped_column(
        Text, default="Your response has been recorded."
    )

    created_at: Mapped[datetime] = mapped_column(DateTime, default=utc_now)
    updated_at: Mapped[datetime] = mapped_column(DateTime, default=utc_now)
    published_at: Mapped[datetime | None] = mapped_column(DateTime, nullable=True)

    creator: Mapped["Creator"] = relationship(back_populates="forms")
    questions: Mapped[list["Question"]] = relationship(
        back_populates="form",
        cascade="all, delete-orphan",
        order_by="Question.position",
    )
    responses: Mapped[list["Response"]] = relationship(
        back_populates="form",
        cascade="all, delete-orphan",
    )


class Question(Base):
    __tablename__ = "questions"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    form_id: Mapped[int] = mapped_column(
        ForeignKey("forms.id", ondelete="CASCADE"),
        index=True,
        nullable=False,
    )
    type: Mapped[str] = mapped_column(String(30), nullable=False)
    title: Mapped[str] = mapped_column(Text, nullable=False)
    description: Mapped[str] = mapped_column(Text, default="")
    required: Mapped[bool] = mapped_column(Boolean, default=False)
    position: Mapped[int] = mapped_column(Integer, default=0, index=True)
    options: Mapped[list] = mapped_column(JSON, default=list)
    settings: Mapped[dict] = mapped_column(JSON, default=dict)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=utc_now)

    form: Mapped["Form"] = relationship(back_populates="questions")
    jumps: Mapped[list["LogicJump"]] = relationship(
        back_populates="question",
        cascade="all, delete-orphan",
        foreign_keys="LogicJump.question_id",
        order_by="LogicJump.id",
    )
    answers: Mapped[list["Answer"]] = relationship(
        back_populates="question",
        cascade="all, delete-orphan",
    )


class LogicJump(Base):
    """One condition: if the answer equals `value`, go to a question.

    A `target_question_id` of None means "finish the form here".
    """

    __tablename__ = "logic_jumps"
    __table_args__ = (
        UniqueConstraint("question_id", "value", name="uq_jump_per_value"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    question_id: Mapped[int] = mapped_column(
        ForeignKey("questions.id", ondelete="CASCADE"),
        index=True,
        nullable=False,
    )
    value: Mapped[str] = mapped_column(String(255), nullable=False)
    target_question_id: Mapped[int | None] = mapped_column(
        ForeignKey("questions.id", ondelete="SET NULL"),
        nullable=True,
    )

    question: Mapped["Question"] = relationship(
        back_populates="jumps",
        foreign_keys=[question_id],
    )


class Response(Base):
    __tablename__ = "responses"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    form_id: Mapped[int] = mapped_column(
        ForeignKey("forms.id", ondelete="CASCADE"),
        index=True,
        nullable=False,
    )
    public_id: Mapped[str] = mapped_column(
        String(36), unique=True, index=True, default=new_public_id
    )
    status: Mapped[str] = mapped_column(String(20), default="partial", index=True)
    started_at: Mapped[datetime] = mapped_column(DateTime, default=utc_now)
    submitted_at: Mapped[datetime | None] = mapped_column(DateTime, nullable=True)

    form: Mapped["Form"] = relationship(back_populates="responses")
    answers: Mapped[list["Answer"]] = relationship(
        back_populates="response",
        cascade="all, delete-orphan",
        order_by="Answer.id",
    )


class Answer(Base):
    __tablename__ = "answers"
    __table_args__ = (
        UniqueConstraint("response_id", "question_id", name="uq_answer_per_question"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    response_id: Mapped[int] = mapped_column(
        ForeignKey("responses.id", ondelete="CASCADE"),
        index=True,
        nullable=False,
    )
    question_id: Mapped[int] = mapped_column(
        ForeignKey("questions.id", ondelete="CASCADE"),
        index=True,
        nullable=False,
    )
    value: Mapped[str] = mapped_column(Text, default="")
    updated_at: Mapped[datetime] = mapped_column(
        DateTime, default=utc_now, onupdate=utc_now
    )

    response: Mapped["Response"] = relationship(back_populates="answers")
    question: Mapped["Question"] = relationship(back_populates="answers")


class StoredFile(Base):
    """An uploaded file kept with the responses.

    Vercel function instances do not share a disk, so storing file bytes in the
    same database as the response makes download links work on whichever
    instance serves them. The 4 MB upload cap keeps rows comfortably small.
    """

    __tablename__ = "stored_files"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    name: Mapped[str] = mapped_column(String(120), unique=True, index=True)
    original_name: Mapped[str] = mapped_column(String(255))
    content_type: Mapped[str] = mapped_column(
        String(120), default="application/octet-stream"
    )
    size: Mapped[int] = mapped_column(Integer)
    data: Mapped[bytes] = mapped_column(LargeBinary)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=utc_now)
