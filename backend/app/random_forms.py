"""Generate ready-to-edit random typeforms for the builder.

The content is curated so a generated form reads like something a person would
actually send, then the theme, length, rating scale, required flags, and logic
are varied on every run.
"""

import random
from dataclasses import dataclass

from .validation import QUESTION_TYPES


@dataclass(frozen=True)
class QuestionTemplate:
    type: str
    title: str
    description: str = ""
    required: bool = False
    options: tuple[str, ...] = ()
    rating_scale: int = 5


@dataclass(frozen=True)
class FormTemplate:
    title: str
    description: str
    thank_you_title: str
    thank_you_message: str
    questions: tuple[QuestionTemplate, ...]


@dataclass(frozen=True)
class ThemeTemplate:
    theme_color: str
    background_color: str
    background_color_2: str
    font_family: str


THEMES: tuple[ThemeTemplate, ...] = (
    ThemeTemplate("#191919", "#fff7ed", "#ffedd5", "sans"),
    ThemeTemplate("#0f766e", "#ecfdf5", "#d1fae5", "sans"),
    ThemeTemplate("#6d28d9", "#f5f3ff", "#ede9fe", "serif"),
    ThemeTemplate("#be123c", "#fff1f2", "#ffe4e6", "serif"),
    ThemeTemplate("#0e7490", "#ecfeff", "#cffafe", "sans"),
    ThemeTemplate("#4d7c0f", "#f7fee7", "#ecfccb", "sans"),
    ThemeTemplate("#c2410c", "#fff7ed", "#fed7aa", "sans"),
    ThemeTemplate("#1d4ed8", "#eff6ff", "#dbeafe", "sans"),
    ThemeTemplate("#7c2d12", "#fefce8", "#fef08a", "serif"),
    ThemeTemplate("#831843", "#fdf2f8", "#fce7f3", "serif"),
)

FORM_TEMPLATES: tuple[FormTemplate, ...] = (
    FormTemplate(
        title="Customer Pulse Check",
        description=(
            "A few quick questions about your latest visit. Your honest take "
            "helps us make the next one better."
        ),
        thank_you_title="Thanks for the honest feedback",
        thank_you_message=(
            "We read every response and share it with the whole team. See you "
            "next time."
        ),
        questions=(
            QuestionTemplate(
                "rating",
                "How would you rate your experience with us?",
                required=True,
                rating_scale=5,
            ),
            QuestionTemplate(
                "long_text",
                "What made today's visit stand out?",
                description="Share as much or as little as you like.",
            ),
            QuestionTemplate(
                "multiple_choice",
                "How did you hear about us?",
                required=True,
                options=(
                    "A friend or colleague",
                    "Social media",
                    "Search engine",
                    "Walked by",
                ),
            ),
            QuestionTemplate(
                "yes_no",
                "Would you come back?",
                required=True,
            ),
            QuestionTemplate(
                "email",
                "Can we follow up about your feedback?",
                description="We'll only use your email to reply to this response.",
            ),
            QuestionTemplate(
                "short_text",
                "What's one small thing we could improve?",
            ),
        ),
    ),
    FormTemplate(
        title="Studio Night RSVP",
        description=(
            "A small evening of ideas, snacks, and good company. Let us know if "
            "you can make it."
        ),
        thank_you_title="You're on the guest list",
        thank_you_message="We'll email the address and timing a couple of days before.",
        questions=(
            QuestionTemplate("short_text", "What's your name?", required=True),
            QuestionTemplate(
                "email",
                "Where should we send the details?",
                required=True,
            ),
            QuestionTemplate(
                "multiple_choice",
                "Which part of the evening sounds best?",
                required=True,
                options=("The talks", "The people", "The food", "All of it"),
            ),
            QuestionTemplate(
                "dropdown",
                "How did you hear about studio night?",
                options=("A friend", "Newsletter", "Social", "Walked past"),
            ),
            QuestionTemplate(
                "yes_no",
                "Will you need a parking spot?",
            ),
            QuestionTemplate(
                "long_text",
                "Anything else we should know before you arrive?",
            ),
        ),
    ),
    FormTemplate(
        title="Early Access Waitlist",
        description=(
            "Be first through the door when the new workspace opens. No spam, "
            "just your invite."
        ),
        thank_you_title="You're on the list!",
        thank_you_message="Keep an eye on your inbox. Invites go out in small batches.",
        questions=(
            QuestionTemplate("short_text", "What's your name?", required=True),
            QuestionTemplate(
                "email",
                "Where should we send your invite?",
                required=True,
            ),
            QuestionTemplate(
                "dropdown",
                "What best describes your role?",
                required=True,
                options=(
                    "Founder",
                    "Product",
                    "Design",
                    "Engineering",
                    "Marketing",
                ),
            ),
            QuestionTemplate(
                "multiple_choice",
                "Which feature are you most curious about?",
                required=True,
                options=("Automations", "Analytics", "Integrations", "Mobile"),
            ),
            QuestionTemplate(
                "yes_no",
                "Want early access to beta features?",
            ),
            QuestionTemplate(
                "rating",
                "How excited are you to try it?",
                rating_scale=5,
            ),
        ),
    ),
    FormTemplate(
        title="Friday Team Pulse",
        description=(
            "A two-minute temperature check. Answers are anonymous and help "
            "shape next week."
        ),
        thank_you_title="Thanks for checking in",
        thank_you_message="Your answers are in. We'll share the themes on Monday.",
        questions=(
            QuestionTemplate(
                "rating",
                "How is your week going?",
                required=True,
                rating_scale=5,
            ),
            QuestionTemplate(
                "multiple_choice",
                "What's taking up most of your time?",
                required=True,
                options=("Deep work", "Meetings", "Firefighting", "Planning"),
            ),
            QuestionTemplate(
                "yes_no",
                "Do you have what you need to do your best work?",
                required=True,
            ),
            QuestionTemplate(
                "long_text",
                "What's one thing we should keep doing?",
            ),
            QuestionTemplate(
                "long_text",
                "What's one thing we should change?",
            ),
            QuestionTemplate(
                "dropdown",
                "How full is your plate right now?",
                options=("Just right", "A little full", "Very full", "Overflowing"),
            ),
        ),
    ),
    FormTemplate(
        title="Clarity Session Intake",
        description=(
            "A few details so our first conversation starts in the right place."
        ),
        thank_you_title="Your intake is in",
        thank_you_message="I'll read this before we meet and come with a few questions.",
        questions=(
            QuestionTemplate("short_text", "What should I call you?", required=True),
            QuestionTemplate(
                "email",
                "Best email for session notes?",
                required=True,
            ),
            QuestionTemplate(
                "dropdown",
                "What would you like to focus on?",
                required=True,
                options=(
                    "Career direction",
                    "Building a habit",
                    "A big decision",
                    "Creative momentum",
                ),
            ),
            QuestionTemplate(
                "long_text",
                "What does a useful session look like for you?",
            ),
            QuestionTemplate(
                "number",
                "How many hours a week can you commit?",
            ),
            QuestionTemplate(
                "yes_no",
                "Is now a good time to start?",
                required=True,
            ),
        ),
    ),
    FormTemplate(
        title="Supper Club RSVP",
        description=(
            "A long table, seasonal plates, and no small talk required. Save "
            "your seat."
        ),
        thank_you_title="Seat saved",
        thank_you_message="We'll send the menu and the address a few days before.",
        questions=(
            QuestionTemplate("short_text", "What's your name?", required=True),
            QuestionTemplate(
                "email",
                "Where should we send the menu?",
                required=True,
            ),
            QuestionTemplate(
                "multiple_choice",
                "Which night works best?",
                required=True,
                options=("Thursday", "Friday", "Saturday"),
            ),
            QuestionTemplate(
                "number",
                "How many seats should we save?",
            ),
            QuestionTemplate(
                "dropdown",
                "What's your appetite like?",
                options=(
                    "Adventurous",
                    "Mostly vegetarian",
                    "Gluten-free",
                    "Just here for dessert",
                ),
            ),
            QuestionTemplate(
                "yes_no",
                "Should we plan a seat outside?",
            ),
        ),
    ),
    FormTemplate(
        title="Product Bug Report",
        description=(
            "Tell us what went sideways. Clear steps help us reproduce and fix "
            "it faster."
        ),
        thank_you_title="Bug report received",
        thank_you_message="Thanks for the detail. We'll take a look and follow up if needed.",
        questions=(
            QuestionTemplate(
                "short_text",
                "What went wrong?",
                required=True,
            ),
            QuestionTemplate(
                "long_text",
                "What were you doing when it happened?",
                description="A short list of steps is perfect.",
                required=True,
            ),
            QuestionTemplate(
                "dropdown",
                "How often does it happen?",
                required=True,
                options=("Every time", "Often", "Once in a while", "Only once"),
            ),
            QuestionTemplate(
                "rating",
                "How much is this blocking you?",
                required=True,
                rating_scale=5,
            ),
            QuestionTemplate(
                "file_upload",
                "Attach a screenshot or file",
                description="Optional, but very helpful. Files must be 4 MB or smaller.",
            ),
            QuestionTemplate(
                "email",
                "Can we contact you about this?",
            ),
        ),
    ),
    FormTemplate(
        title="Workshop Signup",
        description=(
            "A hands-on session for curious people. Pick your spot and tell us "
            "a little about you."
        ),
        thank_you_title="Your spot is reserved",
        thank_you_message="We'll send the joining details and a short prep note soon.",
        questions=(
            QuestionTemplate("short_text", "What's your name?", required=True),
            QuestionTemplate(
                "email",
                "Where should we send the joining details?",
                required=True,
            ),
            QuestionTemplate(
                "multiple_choice",
                "Which session fits your schedule?",
                required=True,
                options=("Morning", "Afternoon", "Evening"),
            ),
            QuestionTemplate(
                "dropdown",
                "What's your experience level?",
                required=True,
                options=("Brand new", "Some practice", "Confident", "Here to teach"),
            ),
            QuestionTemplate(
                "yes_no",
                "Would you like the pre-work?",
            ),
            QuestionTemplate(
                "long_text",
                "What do you hope to leave with?",
            ),
        ),
    ),
    FormTemplate(
        title="Guest Pitch Form",
        description=(
            "Pitch yourself or someone you love listening to. We read every "
            "note, even when it takes us a while."
        ),
        thank_you_title="Pitch received",
        thank_you_message="If it's a fit, we'll reply with a few possible recording dates.",
        questions=(
            QuestionTemplate(
                "short_text",
                "Who are you pitching?",
                required=True,
            ),
            QuestionTemplate(
                "email",
                "Best email to reach you?",
                required=True,
            ),
            QuestionTemplate(
                "long_text",
                "What's the story we'd explore?",
                required=True,
            ),
            QuestionTemplate(
                "dropdown",
                "What's the format?",
                required=True,
                options=("Solo interview", "Two guests", "Panel", "Live recording"),
            ),
            QuestionTemplate(
                "yes_no",
                "Have you been on a podcast before?",
            ),
            QuestionTemplate(
                "rating",
                "How ready are you to record?",
                rating_scale=5,
            ),
        ),
    ),
)


def build_random_form(rng: random.Random | None = None) -> dict:
    """Return a complete form document that can be persisted in one transaction."""
    source = rng or random.SystemRandom()
    template = source.choice(FORM_TEMPLATES)
    theme = source.choice(THEMES)

    # Keep at least four questions. Dropping up to two optional questions makes
    # repeat runs feel different without breaking the story of the form.
    question_templates = list(template.questions)
    for _ in range(source.choice((0, 0, 1, 1, 2))):
        removable = [
            index
            for index, question in enumerate(question_templates)
            if index > 0 and not question.required
        ]
        if len(question_templates) <= 4 or not removable:
            break
        question_templates.pop(source.choice(removable))

    questions = []
    jumpable_yes_no: int | None = None
    for index, question_template in enumerate(question_templates):
        if question_template.type not in QUESTION_TYPES:
            continue

        options = list(question_template.options)
        settings = {}
        if question_template.type == "rating":
            settings = {
                "scale": source.choice((question_template.rating_scale, 10))
            }

        question = {
            "type": question_template.type,
            "title": question_template.title,
            "description": question_template.description,
            "required": question_template.required
            or (not question_template.required and source.random() < 0.15),
            "options": options,
            "settings": settings,
            "jump_value": None,
        }

        if (
            question_template.type == "yes_no"
            and index < len(question_templates) - 1
        ):
            jumpable_yes_no = index

        questions.append(question)

    # One optional shortcut keeps generated forms interesting to explore. A
    # "No" jump ends the form, so every following question stays valid.
    if jumpable_yes_no is not None and source.random() < 0.65:
        questions[jumpable_yes_no]["jump_value"] = "No"

    return {
        "title": template.title,
        "description": template.description,
        "theme_color": theme.theme_color,
        "background_color": theme.background_color,
        "background_color_2": theme.background_color_2,
        "font_family": source.choice(("sans", "serif")),
        "thank_you_title": template.thank_you_title,
        "thank_you_message": template.thank_you_message,
        "questions": questions,
    }
