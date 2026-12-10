"""Sample data so the app is useful the moment it starts.

Seed only runs when the creators table is empty.
"""

import time
from datetime import timedelta

from sqlalchemy import select
from sqlalchemy.exc import IntegrityError

from .database import SessionLocal
from .models import (
    Answer,
    Creator,
    Form,
    LogicJump,
    Question,
    Response,
    utc_now,
)


def seed_if_empty():
    with SessionLocal() as db:
        first_creator = db.scalar(select(Creator.id).limit(1))
        if first_creator is not None:
            return
        try:
            seed_demo_data(db)
            db.commit()
        except IntegrityError:
            # Two function instances can boot against a fresh shared database
            # at the same time. One wins the unique creator email; the other
            # should treat that as a normal "already seeded" outcome. Give the
            # winner a moment to commit before deciding it was a real error.
            db.rollback()
            for _ in range(5):
                if db.scalar(select(Creator.id).limit(1)) is not None:
                    return
                time.sleep(0.2)
            raise
        except Exception:
            db.rollback()
            raise


def seed_demo_data(db):
    now = utc_now()

    creator = Creator(
        name="Maya Chen",
        email="maya@formstudio.co",
        created_at=now - timedelta(days=60),
    )
    db.add(creator)
    db.flush()

    # ------------------------------------------------------------------
    # Form 1: Customer Feedback (published)
    # ------------------------------------------------------------------
    feedback = Form(
        creator_id=creator.id,
        title="Customer Feedback",
        description="A few quick questions to help us make your next visit even better.",
        slug="customer-feedback",
        status="published",
        theme_color="#191919",
        background_color="#fff1e6",
        background_color_2="#ffd9c0",
        font_family="sans",
        thank_you_title="Thanks for your feedback!",
        thank_you_message="We read every response and use it to improve. See you next time.",
        created_at=now - timedelta(days=30),
        updated_at=now - timedelta(days=2),
        published_at=now - timedelta(days=28),
    )
    db.add(feedback)
    db.flush()

    feedback_questions = []
    feedback_questions.append(
        _add_question(
            db,
            feedback,
            0,
            "rating",
            "How would you rate your experience with us?",
            required=True,
            settings={"scale": 5},
        )
    )
    feedback_questions.append(
        _add_question(
            db,
            feedback,
            1,
            "long_text",
            "What did you like most about your visit?",
            description="Share as much or as little as you like.",
        )
    )
    feedback_questions.append(
        _add_question(
            db,
            feedback,
            2,
            "multiple_choice",
            "How did you hear about us?",
            required=True,
            options=[
                "Instagram",
                "A friend or colleague",
                "Google search",
                "Somewhere else",
            ],
        )
    )
    feedback_questions.append(
        _add_question(
            db,
            feedback,
            3,
            "yes_no",
            "Would you recommend us to a friend?",
            required=True,
        )
    )
    feedback_questions.append(
        _add_question(
            db,
            feedback,
            4,
            "email",
            "Can we follow up with you?",
            description="We'll only use your email to reply to your feedback.",
        )
    )
    feedback_questions.append(
        _add_question(
            db,
            feedback,
            5,
            "long_text",
            "What could we do better?",
        )
    )
    db.flush()

    # If the answer is No, skip the email question and go to "better?".
    db.add(
        LogicJump(
            question_id=feedback_questions[3].id,
            value="No",
            target_question_id=feedback_questions[5].id,
        )
    )

    _add_response(
        db,
        feedback,
        feedback_questions,
        {
            "How would you rate your experience with us?": "5",
            "What did you like most about your visit?": "The team was so friendly and the space felt calm.",
            "How did you hear about us?": "A friend or colleague",
            "Would you recommend us to a friend?": "Yes",
            "Can we follow up with you?": "sam@example.com",
        },
        status="completed",
        started_at=now - timedelta(days=5, hours=2),
        duration_seconds=150,
    )
    _add_response(
        db,
        feedback,
        feedback_questions,
        {
            "How would you rate your experience with us?": "4",
            "What did you like most about your visit?": "Loved the coffee and the playlist.",
            "How did you hear about us?": "Instagram",
            "Would you recommend us to a friend?": "Yes",
            "Can we follow up with you?": "jules@example.com",
        },
        status="completed",
        started_at=now - timedelta(days=4, hours=5),
        duration_seconds=240,
    )
    _add_response(
        db,
        feedback,
        feedback_questions,
        {
            "How would you rate your experience with us?": "2",
            "What did you like most about your visit?": "It was okay.",
            "How did you hear about us?": "Google search",
            "Would you recommend us to a friend?": "No",
            "What could we do better?": "The wait was a little long.",
        },
        status="completed",
        started_at=now - timedelta(days=3, hours=1),
        duration_seconds=190,
    )
    _add_response(
        db,
        feedback,
        feedback_questions,
        {
            "How would you rate your experience with us?": "5",
            "What did you like most about your visit?": "Everything, especially the music.",
            "How did you hear about us?": "Somewhere else",
            "Would you recommend us to a friend?": "Yes",
            "Can we follow up with you?": "noor@example.com",
        },
        status="completed",
        started_at=now - timedelta(days=2, hours=7),
        duration_seconds=300,
    )
    _add_response(
        db,
        feedback,
        feedback_questions,
        {
            "How would you rate your experience with us?": "3",
        },
        status="partial",
        started_at=now - timedelta(days=1, hours=2),
    )
    _add_response(
        db,
        feedback,
        feedback_questions,
        {},
        status="partial",
        started_at=now - timedelta(hours=8),
    )

    # ------------------------------------------------------------------
    # Form 2: Product Launch Waitlist (published)
    # ------------------------------------------------------------------
    waitlist = Form(
        creator_id=creator.id,
        title="Product Launch Waitlist",
        description="Be the first to try our new workspace. We'll send your invite soon.",
        slug="launch-waitlist",
        status="published",
        theme_color="#6d28d9",
        background_color="#f3e8ff",
        background_color_2="#ddd6fe",
        font_family="serif",
        thank_you_title="You're on the list!",
        thank_you_message="Keep an eye on your inbox. We'll send your invite very soon.",
        created_at=now - timedelta(days=14),
        updated_at=now - timedelta(days=1),
        published_at=now - timedelta(days=12),
    )
    db.add(waitlist)
    db.flush()

    waitlist_questions = []
    waitlist_questions.append(
        _add_question(
            db, waitlist, 0, "short_text", "What's your name?", required=True
        )
    )
    waitlist_questions.append(
        _add_question(
            db,
            waitlist,
            1,
            "email",
            "Where should we send your invite?",
            required=True,
        )
    )
    waitlist_questions.append(
        _add_question(
            db,
            waitlist,
            2,
            "dropdown",
            "What best describes your role?",
            required=True,
            options=[
                "Founder",
                "Product manager",
                "Designer",
                "Engineer",
                "Marketer",
            ],
        )
    )
    waitlist_questions.append(
        _add_question(
            db,
            waitlist,
            3,
            "multiple_choice",
            "Which feature excites you most?",
            required=True,
            options=["Automations", "Analytics", "Integrations", "Mobile app"],
        )
    )
    waitlist_questions.append(
        _add_question(
            db,
            waitlist,
            4,
            "yes_no",
            "Would you like early access to beta features?",
        )
    )
    db.flush()

    _add_response(
        db,
        waitlist,
        waitlist_questions,
        {
            "What's your name?": "Aisha Khan",
            "Where should we send your invite?": "aisha@example.com",
            "What best describes your role?": "Product manager",
            "Which feature excites you most?": "Automations",
            "Would you like early access to beta features?": "Yes",
        },
        status="completed",
        started_at=now - timedelta(days=3, hours=4),
        duration_seconds=90,
    )
    _add_response(
        db,
        waitlist,
        waitlist_questions,
        {
            "What's your name?": "Leo Martins",
            "Where should we send your invite?": "leo@example.com",
            "What best describes your role?": "Designer",
            "Which feature excites you most?": "Mobile app",
            "Would you like early access to beta features?": "No",
        },
        status="completed",
        started_at=now - timedelta(days=2, hours=3),
        duration_seconds=120,
    )
    _add_response(
        db,
        waitlist,
        waitlist_questions,
        {
            "What's your name?": "Priya Shah",
            "Where should we send your invite?": "priya@example.com",
            "What best describes your role?": "Founder",
            "Which feature excites you most?": "Analytics",
            "Would you like early access to beta features?": "Yes",
        },
        status="completed",
        started_at=now - timedelta(days=1, hours=6),
        duration_seconds=75,
    )
    _add_response(
        db,
        waitlist,
        waitlist_questions,
        {"What's your name?": "Tom Alvarez"},
        status="partial",
        started_at=now - timedelta(hours=4),
    )

    # ------------------------------------------------------------------
    # Form 3: Event Registration (draft)
    # ------------------------------------------------------------------
    event = Form(
        creator_id=creator.id,
        title="Event Registration",
        description="Join our small studio session. We'll send the details by email.",
        slug="event-registration",
        status="draft",
        theme_color="#0e7490",
        background_color="#ecfeff",
        background_color_2="#cffafe",
        font_family="sans",
        thank_you_title="See you there!",
        thank_you_message="Your spot is saved. We'll email you everything you need.",
        created_at=now - timedelta(days=5),
        updated_at=now - timedelta(hours=5),
    )
    db.add(event)
    db.flush()

    _add_question(
        db, event, 0, "short_text", "Full name", required=True
    )
    _add_question(
        db, event, 1, "email", "Email address", required=True
    )
    _add_question(
        db,
        event,
        2,
        "multiple_choice",
        "Which session works for you?",
        required=True,
        options=["Morning (10:00)", "Afternoon (14:00)", "Evening (18:00)"],
    )
    _add_question(
        db,
        event,
        3,
        "number",
        "How many guests are you bringing?",
    )
    _add_question(
        db,
        event,
        4,
        "rating",
        "How excited are you about the session?",
        settings={"scale": 5},
    )


def _add_question(
    db,
    form,
    position,
    question_type,
    title,
    description="",
    required=False,
    options=None,
    settings=None,
):
    question = Question(
        form_id=form.id,
        type=question_type,
        title=title,
        description=description,
        required=required,
        position=position,
        options=options or [],
        settings=settings or {},
    )
    db.add(question)
    db.flush()
    return question


def _add_response(
    db,
    form,
    questions,
    answers_by_title,
    status,
    started_at,
    duration_seconds=None,
):
    submitted_at = None
    if status == "completed" and duration_seconds is not None:
        submitted_at = started_at + timedelta(seconds=duration_seconds)

    response = Response(
        form_id=form.id,
        status=status,
        started_at=started_at,
        submitted_at=submitted_at,
    )
    db.add(response)
    db.flush()

    for question in questions:
        value = answers_by_title.get(question.title)
        if value is None:
            continue
        db.add(
            Answer(
                response_id=response.id,
                question_id=question.id,
                value=value,
                updated_at=submitted_at or started_at,
            )
        )
    return response
