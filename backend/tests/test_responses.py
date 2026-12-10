"""Public respondent flow, results, and CSV tests."""


def build_published_form(client):
    created = client.post(
        "/api/forms",
        json={"title": "Feedback survey"},
    ).json()
    form_id = created["id"]
    starter = created["questions"][0]

    client.patch(
        f"/api/forms/{form_id}/questions/{starter['id']}",
        json={"title": "Your name", "required": True},
    )
    email = client.post(
        f"/api/forms/{form_id}/questions",
        json={"type": "email", "title": "Email address", "required": True},
    ).json()
    choice = client.post(
        f"/api/forms/{form_id}/questions",
        json={
            "type": "multiple_choice",
            "title": "Pick one",
            "required": True,
            "options": ["Alpha", "Beta"],
        },
    ).json()
    rating = client.post(
        f"/api/forms/{form_id}/questions",
        json={
            "type": "rating",
            "title": "Rating",
            "required": True,
            "settings": {"scale": 5},
        },
    ).json()

    published = client.post(f"/api/forms/{form_id}/publish").json()
    return published, {
        "starter": starter,
        "email": email,
        "choice": choice,
        "rating": rating,
    }


def test_full_public_response_flow(client):
    form, questions = build_published_form(client)
    slug = form["slug"]

    public_form = client.get(f"/api/public/forms/{slug}")
    assert public_form.status_code == 200
    assert len(public_form.json()["questions"]) == 4

    started = client.post(f"/api/public/forms/{slug}/responses")
    assert started.status_code == 201
    public_id = started.json()["public_id"]

    partial = client.patch(
        f"/api/public/responses/{public_id}/answers",
        json={"answers": [{"question_id": questions["starter"]["id"], "value": "Ada"}]},
    )
    assert partial.status_code == 200
    assert partial.json()["saved"] == 1

    repeated_partial = client.patch(
        f"/api/public/responses/{public_id}/answers",
        json={"answers": [{"question_id": questions["starter"]["id"], "value": "Ada"}]},
    )
    assert repeated_partial.status_code == 200
    assert repeated_partial.json()["saved"] == 1

    invalid_partial = client.patch(
        f"/api/public/responses/{public_id}/answers",
        json={"answers": [{"question_id": questions["email"]["id"], "value": "nope"}]},
    )
    assert invalid_partial.status_code == 422
    assert "email" in invalid_partial.json()["detail"]["message"].lower()

    answers = [
        {"question_id": questions["starter"]["id"], "value": "Ada"},
        {"question_id": questions["email"]["id"], "value": "not-an-email"},
        {"question_id": questions["choice"]["id"], "value": "Alpha"},
        {"question_id": questions["rating"]["id"], "value": "5"},
    ]
    invalid_complete = client.post(
        f"/api/public/responses/{public_id}/complete",
        json={"answers": answers},
    )
    assert invalid_complete.status_code == 422

    answers[1]["value"] = "ada@example.com"
    completed = client.post(
        f"/api/public/responses/{public_id}/complete",
        json={"answers": answers},
    )
    assert completed.status_code == 200
    assert completed.json()["status"] == "completed"

    duplicate_complete = client.post(
        f"/api/public/responses/{public_id}/complete",
        json={"answers": answers},
    )
    assert duplicate_complete.status_code == 409

    late_partial = client.patch(
        f"/api/public/responses/{public_id}/answers",
        json={"answers": [{"question_id": questions["starter"]["id"], "value": "Grace"}]},
    )
    assert late_partial.status_code == 409

    summary = client.get(f"/api/forms/{form['id']}/summary").json()
    assert summary["started_responses"] == 1
    assert summary["total_responses"] == 1
    assert summary["completion_rate"] == 100
    choice_stats = next(
        item
        for item in summary["questions"]
        if item["question_id"] == questions["choice"]["id"]
    )
    alpha = next(option for option in choice_stats["choices"] if option["label"] == "Alpha")
    assert alpha["count"] == 1
    assert alpha["percent"] == 100

    responses = client.get(f"/api/forms/{form['id']}/responses").json()
    assert len(responses) == 1
    assert responses[0]["status"] == "completed"
    assert responses[0]["answer_count"] == 4

    detail = client.get(
        f"/api/forms/{form['id']}/responses/{responses[0]['id']}"
    )
    assert detail.status_code == 200
    values = {
        answer["question_id"]: answer["value"] for answer in detail.json()["answers"]
    }
    assert values[questions["starter"]["id"]] == "Ada"
    assert values[questions["rating"]["id"]] == "5"

    exported = client.get(f"/api/forms/{form['id']}/responses/export")
    assert exported.status_code == 200
    assert exported.headers["content-type"].startswith("text/csv")
    assert "Ada" in exported.text
    assert "Email address" in exported.text


def test_required_answer_is_enforced(client):
    form, questions = build_published_form(client)
    started = client.post(f"/api/public/forms/{form['slug']}/responses").json()

    response = client.post(
        f"/api/public/responses/{started['public_id']}/complete",
        json={
            "answers": [
                {"question_id": questions["starter"]["id"], "value": "Ada"},
            ]
        },
    )
    assert response.status_code == 422
    assert response.json()["detail"]["question_id"] == questions["email"]["id"]


def test_unpublished_form_stops_accepting(client):
    form, _questions = build_published_form(client)
    started = client.post(f"/api/public/forms/{form['slug']}/responses").json()
    client.post(f"/api/forms/{form['id']}/unpublish")

    blocked = client.post(
        f"/api/public/responses/{started['public_id']}/complete",
        json={"answers": []},
    )
    assert blocked.status_code == 409


def test_required_questions_skipped_by_logic_are_not_required(client):
    created = client.post("/api/forms", json={"title": "Logic path"}).json()
    form_id = created["id"]

    choice = client.post(
        f"/api/forms/{form_id}/questions",
        json={
            "type": "multiple_choice",
            "title": "Pick a path",
            "required": True,
            "options": ["Skip", "Stay"],
        },
    ).json()
    skipped = client.post(
        f"/api/forms/{form_id}/questions",
        json={"type": "short_text", "title": "Skipped question", "required": True},
    ).json()
    final = client.post(
        f"/api/forms/{form_id}/questions",
        json={"type": "short_text", "title": "Last question", "required": True},
    ).json()

    client.patch(
        f"/api/forms/{form_id}/questions/{choice['id']}",
        json={
            "jumps": [
                {"value": "Skip", "target_question_id": final["id"]},
            ]
        },
    )
    form = client.post(f"/api/forms/{form_id}/publish").json()

    # The skipped question stays required only when the respondent takes that path.
    skipped_path = client.post(
        f"/api/public/forms/{form['slug']}/responses"
    ).json()
    completed = client.post(
        f"/api/public/responses/{skipped_path['public_id']}/complete",
        json={
            "answers": [
                {"question_id": choice["id"], "value": "Skip"},
                {"question_id": final["id"], "value": "Finished"},
            ]
        },
    )
    assert completed.status_code == 200

    stayed_path = client.post(
        f"/api/public/forms/{form['slug']}/responses"
    ).json()
    blocked = client.post(
        f"/api/public/responses/{stayed_path['public_id']}/complete",
        json={
            "answers": [
                {"question_id": choice["id"], "value": "Stay"},
                {"question_id": final["id"], "value": "Finished"},
            ]
        },
    )
    assert blocked.status_code == 422
    assert blocked.json()["detail"]["question_id"] == skipped["id"]


def test_completion_recovers_when_session_is_missing(client):
    form, questions = build_published_form(client)

    completed = client.post(
        f"/api/public/forms/{form['slug']}/responses/complete",
        json={
            "answers": [
                {"question_id": questions["starter"]["id"], "value": "Ada"},
                {"question_id": questions["email"]["id"], "value": "ada@example.com"},
                {"question_id": questions["choice"]["id"], "value": "Alpha"},
                {"question_id": questions["rating"]["id"], "value": "4"},
            ]
        },
    )
    assert completed.status_code == 200
    assert completed.json()["status"] == "completed"

    summary = client.get(f"/api/forms/{form['id']}/summary").json()
    assert summary["started_responses"] == 1
    assert summary["total_responses"] == 1
    assert summary["completion_rate"] == 100

    responses = client.get(f"/api/forms/{form['id']}/responses").json()
    assert len(responses) == 1
    assert responses[0]["status"] == "completed"


def test_completion_without_session_still_validates(client):
    form, questions = build_published_form(client)

    invalid = client.post(
        f"/api/public/forms/{form['slug']}/responses/complete",
        json={
            "answers": [
                {"question_id": questions["starter"]["id"], "value": "Ada"},
            ]
        },
    )
    assert invalid.status_code == 422
    assert invalid.json()["detail"]["question_id"] == questions["email"]["id"]


def test_completion_without_session_requires_published_form(client):
    form, questions = build_published_form(client)
    client.post(f"/api/forms/{form['id']}/unpublish")

    blocked = client.post(
        f"/api/public/forms/{form['slug']}/responses/complete",
        json={
            "answers": [
                {"question_id": questions["starter"]["id"], "value": "Ada"},
            ]
        },
    )
    assert blocked.status_code == 404
