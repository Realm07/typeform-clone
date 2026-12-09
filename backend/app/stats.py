"""Basic result totals and per-question summary statistics."""

from collections import Counter, defaultdict

from .models import Form, Response
from .serializers import iso_time, response_duration_seconds
from .validation import CHOICE_TYPES


def build_results_summary(form: Form) -> dict:
    started_responses = form.responses
    completed = [
        response for response in started_responses if response.status == "completed"
    ]
    partial = [
        response for response in started_responses if response.status == "partial"
    ]

    durations = [
        response_duration_seconds(response) for response in completed
    ]
    durations = [duration for duration in durations if duration is not None]
    average_seconds = round(sum(durations) / len(durations)) if durations else 0
    completion_rate = (
        round(len(completed) / len(started_responses) * 100)
        if started_responses
        else 0
    )

    # Group answers by question, using completed responses only.
    rows_by_question: dict[int, list[tuple[str, Response]]] = defaultdict(list)
    for response in completed:
        for answer in response.answers:
            value = (answer.value or "").strip()
            if value:
                rows_by_question[answer.question_id].append((value, response))

    question_stats = []
    for question in form.questions:
        rows = rows_by_question.get(question.id, [])
        choices = []
        text_answers = []
        average = None
        scale = None

        if question.type in CHOICE_TYPES or question.type == "yes_no":
            if question.type == "yes_no":
                labels = ["Yes", "No"]
            else:
                labels = list(question.options or [])

            counts = Counter(value for value, _response in rows)
            for label in labels:
                count = counts.pop(label, 0)
                choices.append(_choice_row(label, count, len(rows)))
            for extra_label, extra_count in counts.items():
                choices.append(_choice_row(extra_label, extra_count, len(rows)))

        elif question.type == "rating":
            scale = int((question.settings or {}).get("scale", 5))
            counts = Counter(value for value, _response in rows)
            for number in range(1, scale + 1):
                label = str(number)
                choices.append(_choice_row(label, counts.get(label, 0), len(rows)))
            ratings = []
            for value, _response in rows:
                try:
                    ratings.append(int(value))
                except ValueError:
                    pass
            if ratings:
                average = round(sum(ratings) / len(ratings), 1)

        else:
            sorted_rows = sorted(
                rows,
                key=lambda row: row[1].submitted_at or row[1].started_at,
                reverse=True,
            )
            for value, response in sorted_rows[:12]:
                text_answers.append(
                    {
                        "value": value,
                        "submitted_at": iso_time(
                            response.submitted_at or response.started_at
                        ),
                    }
                )

        question_stats.append(
            {
                "question_id": question.id,
                "title": question.title,
                "description": question.description or "",
                "type": question.type,
                "required": question.required,
                "answered_count": len(rows),
                "choices": choices,
                "text_answers": text_answers,
                "average": average,
                "scale": scale,
            }
        )

    return {
        "started_responses": len(started_responses),
        "total_responses": len(completed),
        "partial_responses": len(partial),
        "completion_rate": completion_rate,
        "average_seconds": average_seconds,
        "questions": question_stats,
    }


def _choice_row(label: str, count: int, answered_total: int) -> dict:
    percent = round(count / answered_total * 100) if answered_total else 0
    return {"label": label, "count": count, "percent": percent}
