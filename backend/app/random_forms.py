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


def Q(
    type_: str,
    title: str,
    description: str = "",
    *,
    required: bool = False,
    options: tuple[str, ...] = (),
    rating_scale: int = 5,
) -> QuestionTemplate:
    """Short constructor so the curated library stays easy to browse."""
    return QuestionTemplate(
        type=type_,
        title=title,
        description=description,
        required=required,
        options=options,
        rating_scale=rating_scale,
    )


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
    ThemeTemplate("#111827", "#f9fafb", "#e5e7eb", "sans"),
    ThemeTemplate("#3f6212", "#f7fee7", "#d9f99d", "serif"),
    ThemeTemplate("#9d174d", "#fdf2f8", "#fbcfe8", "sans"),
    ThemeTemplate("#075985", "#f0f9ff", "#e0f2fe", "serif"),
    ThemeTemplate("#78350f", "#fffbeb", "#fde68a", "sans"),
    ThemeTemplate("#312e81", "#eef2ff", "#e0e7ff", "serif"),
    ThemeTemplate("#134e4a", "#f0fdfa", "#ccfbf1", "sans"),
    ThemeTemplate("#7f1d1d", "#fef2f2", "#fecaca", "serif"),
    ThemeTemplate("#365314", "#fefce8", "#ecfccb", "sans"),
    ThemeTemplate("#164e63", "#ecfeff", "#a5f3fc", "serif"),
    ThemeTemplate("#4a044e", "#faf5ff", "#f3e8ff", "sans"),
    ThemeTemplate("#854d0e", "#fefce8", "#fef9c3", "serif"),
    ThemeTemplate("#1e3a8a", "#eff6ff", "#bfdbfe", "sans"),
    ThemeTemplate("#701a75", "#fdf4ff", "#fae8ff", "serif"),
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
            Q(
                "rating",
                "How would you rate your experience with us?",
                required=True,
            ),
            Q(
                "long_text",
                "What made today's visit stand out?",
                "Share as much or as little as you like.",
            ),
            Q(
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
            Q("yes_no", "Would you come back?", required=True),
            Q(
                "email",
                "Can we follow up about your feedback?",
                "We'll only use your email to reply to this response.",
            ),
            Q("short_text", "What's one small thing we could improve?"),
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
            Q("short_text", "What's your name?", required=True),
            Q("email", "Where should we send the details?", required=True),
            Q(
                "multiple_choice",
                "Which part of the evening sounds best?",
                required=True,
                options=("The talks", "The people", "The food", "All of it"),
            ),
            Q(
                "dropdown",
                "How did you hear about studio night?",
                options=("A friend", "Newsletter", "Social", "Walked past"),
            ),
            Q("yes_no", "Will you need a parking spot?"),
            Q("long_text", "Anything else we should know before you arrive?"),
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
            Q("short_text", "What's your name?", required=True),
            Q("email", "Where should we send your invite?", required=True),
            Q(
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
            Q(
                "multiple_choice",
                "Which feature are you most curious about?",
                required=True,
                options=("Automations", "Analytics", "Integrations", "Mobile"),
            ),
            Q("yes_no", "Want early access to beta features?"),
            Q("rating", "How excited are you to try it?"),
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
            Q("rating", "How is your week going?", required=True),
            Q(
                "multiple_choice",
                "What's taking up most of your time?",
                required=True,
                options=("Deep work", "Meetings", "Firefighting", "Planning"),
            ),
            Q(
                "yes_no",
                "Do you have what you need to do your best work?",
                required=True,
            ),
            Q("long_text", "What's one thing we should keep doing?"),
            Q("long_text", "What's one thing we should change?"),
            Q(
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
            Q("short_text", "What should I call you?", required=True),
            Q("email", "Best email for session notes?", required=True),
            Q(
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
            Q("long_text", "What does a useful session look like for you?"),
            Q("number", "How many hours a week can you commit?"),
            Q("yes_no", "Is now a good time to start?", required=True),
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
            Q("short_text", "What's your name?", required=True),
            Q("email", "Where should we send the menu?", required=True),
            Q(
                "multiple_choice",
                "Which night works best?",
                required=True,
                options=("Thursday", "Friday", "Saturday"),
            ),
            Q("number", "How many seats should we save?"),
            Q(
                "dropdown",
                "What's your appetite like?",
                options=(
                    "Adventurous",
                    "Mostly vegetarian",
                    "Gluten-free",
                    "Just here for dessert",
                ),
            ),
            Q("yes_no", "Should we plan a seat outside?"),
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
            Q("short_text", "What went wrong?", required=True),
            Q(
                "long_text",
                "What were you doing when it happened?",
                "A short list of steps is perfect.",
                required=True,
            ),
            Q(
                "dropdown",
                "How often does it happen?",
                required=True,
                options=("Every time", "Often", "Once in a while", "Only once"),
            ),
            Q("rating", "How much is this blocking you?", required=True),
            Q(
                "file_upload",
                "Attach a screenshot or file",
                "Optional, but very helpful. Files must be 4 MB or smaller.",
            ),
            Q("email", "Can we contact you about this?"),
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
            Q("short_text", "What's your name?", required=True),
            Q("email", "Where should we send the joining details?", required=True),
            Q(
                "multiple_choice",
                "Which session fits your schedule?",
                required=True,
                options=("Morning", "Afternoon", "Evening"),
            ),
            Q(
                "dropdown",
                "What's your experience level?",
                required=True,
                options=("Brand new", "Some practice", "Confident", "Here to teach"),
            ),
            Q("yes_no", "Would you like the pre-work?"),
            Q("long_text", "What do you hope to leave with?"),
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
            Q("short_text", "Who are you pitching?", required=True),
            Q("email", "Best email to reach you?", required=True),
            Q("long_text", "What's the story we'd explore?", required=True),
            Q(
                "dropdown",
                "What's the format?",
                required=True,
                options=("Solo interview", "Two guests", "Panel", "Live recording"),
            ),
            Q("yes_no", "Have you been on a podcast before?"),
            Q("rating", "How ready are you to record?"),
        ),
    ),
    FormTemplate(
        title="Wedding RSVP",
        description=(
            "We can't wait to celebrate with you. A few details will help us "
            "save your seat and plan the menu."
        ),
        thank_you_title="You're on the wedding list",
        thank_you_message="We'll send the final timings and travel notes closer to the day.",
        questions=(
            Q("short_text", "What's your name?", required=True),
            Q("email", "Where should we send the details?", required=True),
            Q("yes_no", "Will you be joining us?", required=True),
            Q("number", "How many guests are in your party?"),
            Q(
                "dropdown",
                "What would you like to eat?",
                options=("Chicken", "Fish", "Vegetarian", "Vegan"),
            ),
            Q("long_text", "What song would get you on the dance floor?"),
        ),
    ),
    FormTemplate(
        title="Book Club Application",
        description=(
            "A small group, one book a month, and a long table of opinions. "
            "Tell us a little about what you like to read."
        ),
        thank_you_title="Welcome to the reading list",
        thank_you_message="We'll send the next book and meeting date in the newsletter.",
        questions=(
            Q("short_text", "What's your name?", required=True),
            Q("email", "Best email for meeting notes?", required=True),
            Q(
                "dropdown",
                "What do you like to read?",
                required=True,
                options=(
                    "Literary fiction",
                    "Mystery",
                    "Science fiction",
                    "Memoir",
                    "A bit of everything",
                ),
            ),
            Q("number", "How many books do you read a month?"),
            Q("long_text", "Why do you want to join this book club?"),
            Q("yes_no", "Would you like to bring a friend?"),
        ),
    ),
    FormTemplate(
        title="Podcast Listener Survey",
        description=(
            "Help us make the next season better. It takes about two minutes, "
            "and every answer gets read."
        ),
        thank_you_title="Thanks for listening",
        thank_you_message="We'll share what we learned in an upcoming episode.",
        questions=(
            Q("rating", "How much do you enjoy the show?", required=True),
            Q(
                "dropdown",
                "How often do you listen?",
                required=True,
                options=("Every episode", "Most weeks", "Now and then", "Just found it"),
            ),
            Q(
                "multiple_choice",
                "Which part do you like most?",
                options=("The interviews", "The stories", "The quick tips", "The banter"),
            ),
            Q("long_text", "What should we cover next?"),
            Q("email", "Want occasional episode notes?"),
            Q("yes_no", "Would you recommend the show to a friend?"),
        ),
    ),
    FormTemplate(
        title="Coffee Shop Feedback",
        description=(
            "Tell us how your visit went. The good, the lukewarm, and the "
            "missing oat milk."
        ),
        thank_you_title="Thanks for stopping by",
        thank_you_message="Your feedback goes straight to the counter team.",
        questions=(
            Q("rating", "How was your visit today?", required=True),
            Q(
                "dropdown",
                "How often do you stop by?",
                required=True,
                options=("First time", "Once a month", "Most weeks", "Most days"),
            ),
            Q("short_text", "What did you order?"),
            Q("long_text", "What could we do better?"),
            Q("yes_no", "Would you recommend us to a friend?"),
            Q("email", "Can we reply to your feedback?"),
        ),
    ),
    FormTemplate(
        title="Gym Trial Signup",
        description=(
            "A free week, a friendly coach, and no pressure to commit. Tell us "
            "what you're working towards."
        ),
        thank_you_title="Your trial pass is ready",
        thank_you_message="We'll email your pass and a coach will say hello on your first visit.",
        questions=(
            Q("short_text", "What's your name?", required=True),
            Q("email", "Where should we send your trial pass?", required=True),
            Q(
                "multiple_choice",
                "What's your main goal?",
                required=True,
                options=(
                    "Get stronger",
                    "Move more",
                    "Build a habit",
                    "Train for an event",
                ),
            ),
            Q(
                "dropdown",
                "How much gym experience do you have?",
                options=("Brand new", "Some experience", "Regular", "Very experienced"),
            ),
            Q("number", "How many days a week would you like to train?"),
            Q("yes_no", "Any injuries we should know about?"),
        ),
    ),
    FormTemplate(
        title="Volunteer Application",
        description=(
            "We'd love your help. Tell us when you're free and what you enjoy "
            "doing."
        ),
        thank_you_title="Thanks for raising your hand",
        thank_you_message="Our volunteer coordinator will be in touch with the next steps.",
        questions=(
            Q("short_text", "What's your name?", required=True),
            Q("email", "Best email to reach you?", required=True),
            Q(
                "dropdown",
                "When are you available?",
                required=True,
                options=(
                    "Weekday mornings",
                    "Weekday afternoons",
                    "Weekday evenings",
                    "Weekends",
                ),
            ),
            Q("long_text", "Why would you like to volunteer with us?"),
            Q("short_text", "What skills would you like to share?"),
            Q("yes_no", "Are you over 18?"),
        ),
    ),
    FormTemplate(
        title="Freelance Project Brief",
        description=(
            "A few details about the work so the first reply can be useful "
            "instead of a guessing game."
        ),
        thank_you_title="Brief received",
        thank_you_message="I'll read it properly and send a proposal within two working days.",
        questions=(
            Q("short_text", "What's your name?", required=True),
            Q("email", "Where should we send the proposal?", required=True),
            Q(
                "dropdown",
                "What kind of project is it?",
                required=True,
                options=(
                    "Website",
                    "Brand identity",
                    "Product design",
                    "Content",
                    "Something else",
                ),
            ),
            Q(
                "multiple_choice",
                "What's your budget range?",
                required=True,
                options=("Under $2k", "$2k–$5k", "$5k–$10k", "$10k+"),
            ),
            Q("number", "How many weeks until your deadline?"),
            Q("long_text", "What does success look like for this project?"),
        ),
    ),
    FormTemplate(
        title="Job Application Screener",
        description=(
            "A short first step. Tell us who you are, what you do, and where "
            "we can read more."
        ),
        thank_you_title="Application received",
        thank_you_message="We review every application and reply within a week.",
        questions=(
            Q("short_text", "What's your name?", required=True),
            Q("email", "Best email for updates?", required=True),
            Q(
                "dropdown",
                "Which role are you applying for?",
                required=True,
                options=(
                    "Design",
                    "Engineering",
                    "Marketing",
                    "Operations",
                    "Customer support",
                ),
            ),
            Q("number", "How many years of experience do you have?"),
            Q("short_text", "Link to your portfolio or profile"),
            Q(
                "file_upload",
                "Attach your CV",
                "PDF or Word, up to 4 MB.",
            ),
        ),
    ),
    FormTemplate(
        title="Conference Talk Proposal",
        description=(
            "Pitch a talk for this year's programme. We're looking for clear "
            "ideas, useful stories, and first-time speakers."
        ),
        thank_you_title="Proposal received",
        thank_you_message="The programme team will reply after the review window closes.",
        questions=(
            Q("short_text", "What's your name?", required=True),
            Q("email", "Best email for the programme team?", required=True),
            Q("short_text", "What's the title of your talk?", required=True),
            Q("long_text", "What will you cover?", required=True),
            Q(
                "dropdown",
                "What format suits you best?",
                required=True,
                options=("Lightning talk", "Full session", "Panel", "Workshop"),
            ),
            Q("yes_no", "Have you spoken at an event before?"),
        ),
    ),
    FormTemplate(
        title="Newsletter Reader Survey",
        description=(
            "A short check-in with the people who read this thing. It helps us "
            "write fewer emails you skip."
        ),
        thank_you_title="Thanks for reading",
        thank_you_message="We'll use your notes to shape the next few issues.",
        questions=(
            Q("rating", "How useful is the newsletter?", required=True),
            Q(
                "dropdown",
                "How often do you open it?",
                required=True,
                options=("Every issue", "Most issues", "Occasionally", "Rarely"),
            ),
            Q(
                "multiple_choice",
                "Which section do you read first?",
                required=True,
                options=(
                    "The lead story",
                    "Tool of the week",
                    "Reader questions",
                    "The roundup",
                ),
            ),
            Q("long_text", "What would you like to see more of?"),
            Q("yes_no", "Do you forward it to anyone?"),
            Q("email", "Would you like to be a reader case study?"),
        ),
    ),
    FormTemplate(
        title="Product Beta Feedback",
        description=(
            "You're one of the first people using this. Tell us what's working "
            "and what still feels rough."
        ),
        thank_you_title="Feedback noted",
        thank_you_message="The product team reads every note. Thank you for being early.",
        questions=(
            Q("rating", "How is the beta treating you?", required=True),
            Q(
                "dropdown",
                "Which feature do you use most?",
                required=True,
                options=("Dashboard", "Automations", "Reports", "Integrations", "Mobile"),
            ),
            Q("yes_no", "Have you run into any bugs?"),
            Q("long_text", "What's the most confusing part of the product?"),
            Q(
                "rating",
                "How likely are you to recommend it?",
                rating_scale=10,
            ),
            Q("email", "Can we follow up on your feedback?"),
        ),
    ),
    FormTemplate(
        title="Event Feedback",
        description=(
            "You were there, so you know best. A few quick notes will help us "
            "make the next one better."
        ),
        thank_you_title="Thanks for coming",
        thank_you_message="We'll share the highlights and the changes we're making soon.",
        questions=(
            Q("rating", "How was the event overall?", required=True),
            Q(
                "multiple_choice",
                "What was the highlight?",
                required=True,
                options=(
                    "The speakers",
                    "The workshops",
                    "The people",
                    "The venue",
                    "The food",
                ),
            ),
            Q("rating", "How well was it organised?", required=True),
            Q("long_text", "What should we do differently next time?"),
            Q("yes_no", "Would you come to another event?"),
            Q("email", "Can we stay in touch?"),
        ),
    ),
    FormTemplate(
        title="Restaurant Reservation Request",
        description=(
            "Tell us when you'd like to visit and how many seats to save. "
            "We'll confirm by email."
        ),
        thank_you_title="Request received",
        thank_you_message="We'll check the diary and confirm your table by email.",
        questions=(
            Q("short_text", "What's your name?", required=True),
            Q("email", "Where should we confirm your booking?", required=True),
            Q("short_text", "What date are you thinking?", required=True),
            Q("number", "How many people are in your party?"),
            Q(
                "dropdown",
                "What time works best?",
                required=True,
                options=("Early evening", "Dinner", "Late evening"),
            ),
            Q("yes_no", "Do you need a highchair?"),
        ),
    ),
    FormTemplate(
        title="Dog Walking Client Intake",
        description=(
            "A few details about your dog so every walk starts with the right "
            "energy and the right treats."
        ),
        thank_you_title="Your dog is on the list",
        thank_you_message="We'll email a first-walk plan and a few available times.",
        questions=(
            Q("short_text", "What's your name?", required=True),
            Q("email", "Best email for walk updates?", required=True),
            Q("short_text", "What's your dog's name?", required=True),
            Q(
                "dropdown",
                "What's their energy like?",
                required=True,
                options=("Gentle strolls", "Brisk walks", "Big adventures", "Zoomies"),
            ),
            Q("yes_no", "Are they comfortable around other dogs?"),
            Q("long_text", "Anything else we should know?"),
        ),
    ),
    FormTemplate(
        title="Photography Session Inquiry",
        description=(
            "Tell us what you'd like to capture. We'll reply with availability "
            "and a few ideas."
        ),
        thank_you_title="Let's make something",
        thank_you_message="We'll send availability and a short guide to preparing for the shoot.",
        questions=(
            Q("short_text", "What's your name?", required=True),
            Q("email", "Where should we send availability?", required=True),
            Q(
                "dropdown",
                "What kind of session are you after?",
                required=True,
                options=("Portrait", "Family", "Couples", "Brand", "Event"),
            ),
            Q("long_text", "What feeling do you want the photos to have?"),
            Q(
                "file_upload",
                "Upload a few inspiration images",
                "Optional. Up to 4 MB per file.",
            ),
            Q("yes_no", "Have you had a professional shoot before?"),
        ),
    ),
    FormTemplate(
        title="Tutoring Request",
        description=(
            "Tell us where you're stuck and what would help. We'll match you "
            "with the right tutor."
        ),
        thank_you_title="Request received",
        thank_you_message="We'll email a tutor match and a few possible lesson times.",
        questions=(
            Q("short_text", "What's your name?", required=True),
            Q("email", "Best email for lesson plans?", required=True),
            Q(
                "dropdown",
                "Which subject do you need help with?",
                required=True,
                options=("Maths", "Science", "English", "History", "Study skills"),
            ),
            Q("short_text", "What year or level are you studying?"),
            Q("number", "How many sessions a week would help?"),
            Q("long_text", "What would you like to achieve?"),
        ),
    ),
    FormTemplate(
        title="Community Garden Signup",
        description=(
            "A bed of your own, a shared shed, and neighbours who trade tomatoes. "
            "Tell us what you'd like to grow."
        ),
        thank_you_title="Welcome to the garden",
        thank_you_message="We'll send plot availability and the next work day.",
        questions=(
            Q("short_text", "What's your name?", required=True),
            Q("email", "Best email for plot updates?", required=True),
            Q(
                "dropdown",
                "What size plot are you after?",
                required=True,
                options=("Small bed", "Medium bed", "Large bed", "Not sure yet"),
            ),
            Q(
                "multiple_choice",
                "How much gardening experience do you have?",
                required=True,
                options=("Brand new", "A little", "Confident", "Very experienced"),
            ),
            Q("number", "How many hours a week can you help?"),
            Q("yes_no", "Do you have your own tools?"),
        ),
    ),
    FormTemplate(
        title="Pet Adoption Application",
        description=(
            "Tell us about your home and routine so we can find the right "
            "companion for you."
        ),
        thank_you_title="Application received",
        thank_you_message="Our adoption team will review your details and call you for a chat.",
        questions=(
            Q("short_text", "What's your name?", required=True),
            Q("email", "Best email to reach you?", required=True),
            Q("short_text", "Which pet are you interested in?", required=True),
            Q(
                "dropdown",
                "What's your home like?",
                required=True,
                options=("Apartment", "House with a yard", "House without a yard", "Farm"),
            ),
            Q("number", "How many hours a day would the pet be alone?"),
            Q("yes_no", "Does everyone in your home agree to the adoption?"),
        ),
    ),
    FormTemplate(
        title="Travel Habits Survey",
        description=(
            "A quick look at how people plan, book, and enjoy their trips. "
            "No passport required."
        ),
        thank_you_title="Thanks for sharing",
        thank_you_message="We'll use these answers to build a better travel guide.",
        questions=(
            Q("rating", "How often do you travel for fun?", required=True),
            Q("number", "How many trips did you take last year?"),
            Q(
                "dropdown",
                "How do you usually book?",
                required=True,
                options=(
                    "Direct with the airline",
                    "A booking site",
                    "A travel agent",
                    "I don't plan",
                ),
            ),
            Q("long_text", "What's your favourite place you've visited?"),
            Q("yes_no", "Have you ever travelled alone?"),
            Q("email", "Would you like travel tips in your inbox?"),
        ),
    ),
    FormTemplate(
        title="Course Feedback",
        description=(
            "You made it to the end. Tell us what clicked, what didn't, and "
            "what we should teach next."
        ),
        thank_you_title="Thanks for the feedback",
        thank_you_message="We'll use your notes to improve the next run of the course.",
        questions=(
            Q("rating", "How was the course overall?", required=True),
            Q(
                "multiple_choice",
                "How did the pace feel?",
                required=True,
                options=("Too slow", "Just right", "A little fast", "Too fast"),
            ),
            Q("long_text", "What was the most useful part?"),
            Q("rating", "How would you rate the instructor?", required=True),
            Q("yes_no", "Would you recommend this course?"),
            Q("email", "Can we quote your feedback?"),
        ),
    ),
    FormTemplate(
        title="Hackathon Registration",
        description=(
            "One weekend, too much coffee, and something new at the end. "
            "Tell us what you're bringing."
        ),
        thank_you_title="You're registered",
        thank_you_message="We'll email the schedule, team notes, and what to bring.",
        questions=(
            Q("short_text", "What's your name?", required=True),
            Q("email", "Where should we send the schedule?", required=True),
            Q(
                "dropdown",
                "What's your main skill?",
                required=True,
                options=("Design", "Frontend", "Backend", "Data", "Product", "Something else"),
            ),
            Q("yes_no", "Do you already have a team?"),
            Q("long_text", "What idea would you love to build?"),
            Q("short_text", "Any dietary requirements?"),
        ),
    ),
    FormTemplate(
        title="Board Game Night RSVP",
        description=(
            "A table, a pile of games, and snacks within reach. Let us know "
            "you're coming."
        ),
        thank_you_title="Seat saved",
        thank_you_message="We'll send the address and the shortlist of games.",
        questions=(
            Q("short_text", "What's your name?", required=True),
            Q("email", "Where should we send the details?", required=True),
            Q("short_text", "What's your favourite board game?"),
            Q(
                "dropdown",
                "What snacks should we stock?",
                required=True,
                options=("Crisps", "Popcorn", "Something sweet", "Fruit", "All of it"),
            ),
            Q("number", "How many people are coming with you?"),
            Q("yes_no", "Should we save you a seat near the table?"),
        ),
    ),
    FormTemplate(
        title="Personal Trainer Intake",
        description=(
            "A short intake so your first session starts with a plan instead "
            "of a generic circuit."
        ),
        thank_you_title="Intake received",
        thank_you_message="Your trainer will read this and bring a first-session plan.",
        questions=(
            Q("short_text", "What's your name?", required=True),
            Q("email", "Best email for your plan?", required=True),
            Q(
                "multiple_choice",
                "What's your main goal?",
                required=True,
                options=(
                    "Lose weight",
                    "Build strength",
                    "Improve stamina",
                    "Recover from injury",
                    "Feel better",
                ),
            ),
            Q(
                "dropdown",
                "How active are you right now?",
                required=True,
                options=("Mostly sitting", "Light movement", "Regular exercise", "Very active"),
            ),
            Q("number", "How many days a week can you train?"),
            Q("long_text", "Any injuries or limitations we should know about?"),
        ),
    ),
    FormTemplate(
        title="Roommate Interview",
        description=(
            "A few practical questions before we show you the room. No "
            "right answers, just a good fit."
        ),
        thank_you_title="Thanks for the introduction",
        thank_you_message="We'll read this and get back to you about a viewing.",
        questions=(
            Q("short_text", "What's your name?", required=True),
            Q("email", "Best email to reach you?", required=True),
            Q("short_text", "When would you like to move in?", required=True),
            Q("number", "What's your monthly budget?"),
            Q("rating", "How tidy are you?", required=True),
            Q(
                "dropdown",
                "What's your usual schedule?",
                options=("Early riser", "Nine to five", "Night owl", "Different every day"),
            ),
        ),
    ),
    FormTemplate(
        title="Customer Support Follow-up",
        description=(
            "Your ticket is closed, but we'd like to know how it went. A few "
            "quick questions help us improve."
        ),
        thank_you_title="Thanks for the follow-up",
        thank_you_message="Your notes go straight to the support team.",
        questions=(
            Q("short_text", "What's your name?", required=True),
            Q("email", "Best email to follow up?", required=True),
            Q(
                "dropdown",
                "What was your issue about?",
                required=True,
                options=("Billing", "Account access", "A bug", "A feature question", "Something else"),
            ),
            Q("yes_no", "Was your issue resolved?", required=True),
            Q("rating", "How was the support you received?", required=True),
            Q("long_text", "Anything we could do better?"),
        ),
    ),
    FormTemplate(
        title="Design Portfolio Review",
        description=(
            "Send us your work and tell us where you want to grow. We'll come "
            "with honest, useful notes."
        ),
        thank_you_title="Portfolio received",
        thank_you_message="We'll review your work and send a few thoughts within a week.",
        questions=(
            Q("short_text", "What's your name?", required=True),
            Q("email", "Where should we send the review?", required=True),
            Q("short_text", "Link to your portfolio", required=True),
            Q(
                "dropdown",
                "Which discipline best describes you?",
                required=True,
                options=("Product design", "Brand design", "Illustration", "Motion", "Something else"),
            ),
            Q(
                "multiple_choice",
                "What would you like feedback on most?",
                required=True,
                options=("Case studies", "Visual craft", "Storytelling", "Career direction"),
            ),
            Q("number", "How many years have you been designing?"),
        ),
    ),
    FormTemplate(
        title="Charity Donation Pledge",
        description=(
            "Every pledge helps. Tell us what you'd like to give and which "
            "cause matters most to you."
        ),
        thank_you_title="Thank you for pledging",
        thank_you_message="We'll email your receipt and a short note about where the money goes.",
        questions=(
            Q("short_text", "What's your name?", required=True),
            Q("email", "Where should we send your receipt?", required=True),
            Q("number", "How much would you like to pledge?"),
            Q(
                "dropdown",
                "How often?",
                required=True,
                options=("One-off", "Monthly", "Quarterly", "Yearly"),
            ),
            Q(
                "multiple_choice",
                "Which cause should it support?",
                required=True,
                options=(
                    "Food security",
                    "Education",
                    "Animal welfare",
                    "Climate",
                    "Where it's needed most",
                ),
            ),
            Q("yes_no", "Would you like to stay anonymous?"),
        ),
    ),
    FormTemplate(
        title="Fitness Challenge Signup",
        description=(
            "Pick a challenge, set a pace, and we'll cheer you on. All levels "
            "welcome."
        ),
        thank_you_title="You're in the challenge",
        thank_you_message="We'll send your tracker and the first week's plan.",
        questions=(
            Q("short_text", "What's your name?", required=True),
            Q("email", "Where should we send the challenge details?", required=True),
            Q(
                "dropdown",
                "Which challenge are you joining?",
                required=True,
                options=(
                    "30 days of walking",
                    "Strength starter",
                    "Mindful movement",
                    "Cycling month",
                ),
            ),
            Q(
                "multiple_choice",
                "Where are you starting from?",
                required=True,
                options=("Brand new", "Getting back into it", "Fairly active", "Very active"),
            ),
            Q("number", "How many days a week can you commit?"),
            Q("yes_no", "Would you like an accountability buddy?"),
        ),
    ),
    FormTemplate(
        title="Music Lesson Inquiry",
        description=(
            "Tell us what you'd like to play and how much time you can give "
            "it. We'll find the right teacher."
        ),
        thank_you_title="Let's make some noise",
        thank_you_message="We'll email teacher availability and a few lesson options.",
        questions=(
            Q("short_text", "What's your name?", required=True),
            Q("email", "Best email for lesson times?", required=True),
            Q(
                "dropdown",
                "Which instrument?",
                required=True,
                options=("Piano", "Guitar", "Drums", "Voice", "Violin", "Something else"),
            ),
            Q(
                "multiple_choice",
                "How much experience do you have?",
                required=True,
                options=("Complete beginner", "Some basics", "Can play a little", "Experienced"),
            ),
            Q("number", "How many lessons a month would you like?"),
            Q("long_text", "What would you love to be able to play?"),
        ),
    ),
    FormTemplate(
        title="SaaS Onboarding Survey",
        description=(
            "You're in. Tell us what you're hoping to do so your first week "
            "is useful instead of overwhelming."
        ),
        thank_you_title="Thanks for the context",
        thank_you_message="We'll send a short setup guide based on your answers.",
        questions=(
            Q("short_text", "What's your name?", required=True),
            Q("email", "Best email for onboarding tips?", required=True),
            Q(
                "dropdown",
                "How big is your team?",
                required=True,
                options=("Just me", "2–10", "11–50", "51–200", "200+"),
            ),
            Q(
                "multiple_choice",
                "What will you use the product for?",
                required=True,
                options=(
                    "Project planning",
                    "Reporting",
                    "Client work",
                    "Team communication",
                    "Something else",
                ),
            ),
            Q("rating", "How easy was it to get started?", required=True),
            Q("long_text", "What would make your first week easier?"),
        ),
    ),
    FormTemplate(
        title="Weekend Market Vendor Application",
        description=(
            "A stall at the Saturday market, weather permitting and good "
            "company guaranteed. Tell us what you'd bring."
        ),
        thank_you_title="Application received",
        thank_you_message="We'll email stall availability and the next market dates.",
        questions=(
            Q("short_text", "What's your name?", required=True),
            Q("email", "Best email for market updates?", required=True),
            Q(
                "dropdown",
                "What kind of stall are you planning?",
                required=True,
                options=("Food", "Crafts", "Vintage", "Plants", "Art", "Other"),
            ),
            Q("long_text", "What will you be selling?"),
            Q("yes_no", "Do you need access to power?"),
            Q("short_text", "Link to your website or social page"),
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
