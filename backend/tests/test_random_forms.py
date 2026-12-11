"""Tests for the random typeform generator and creation endpoint."""

import random
import re

from app.random_forms import FORM_TEMPLATES, THEMES, build_random_form
from app.validation import QUESTION_TYPES

HEX_COLOR = re.compile(r"^#[0-9a-fA-F]{6}$")


def test_curated_library_has_broad_variety():
    titles = [template.title for template in FORM_TEMPLATES]

    assert len(FORM_TEMPLATES) >= 36
    assert len(set(titles)) == len(titles)
    assert len(THEMES) >= 20
    assert len({theme.theme_color for theme in THEMES}) == len(THEMES)

    for template in FORM_TEMPLATES:
        assert 5 <= len(template.questions) <= 6
        assert all(question.title for question in template.questions)
        assert len({question.title for question in template.questions}) == len(
            template.questions
        )


def test_random_form_generator_stays_valid():
    titles = set()
    themes = set()
    seen_types = set()
    jump_count = 0

    for seed in range(80):
        generated = build_random_form(random.Random(seed))
        questions = generated["questions"]

        assert generated["title"]
        assert generated["description"]
        assert generated["thank_you_title"]
        assert generated["thank_you_message"]
        assert HEX_COLOR.match(generated["theme_color"])
        assert HEX_COLOR.match(generated["background_color"])
        assert HEX_COLOR.match(generated["background_color_2"])
        assert generated["font_family"] in {"sans", "serif"}

        titles.add(generated["title"])
        themes.add(generated["theme_color"])
        seen_types.update(question["type"] for question in questions)

        assert 4 <= len(questions) <= 6
        assert len({question["title"] for question in questions}) == len(questions)

        for index, question in enumerate(questions):
            assert question["type"] in QUESTION_TYPES
            assert question["title"]
            assert isinstance(question["required"], bool)

            if question["type"] in {"multiple_choice", "dropdown"}:
                assert len(question["options"]) >= 2
                assert len(question["options"]) == len(set(question["options"]))
            else:
                assert question["options"] == []

            if question["type"] == "rating":
                assert question["settings"]["scale"] in {5, 10}
            else:
                assert question["settings"] == {}

            jump_value = question["jump_value"]
            if jump_value is not None:
                jump_count += 1
                assert jump_value == "No"
                assert question["type"] == "yes_no"
                assert index < len(questions) - 1

    assert len(titles) > 1
    assert len(themes) > 1
    assert seen_types == set(QUESTION_TYPES)
    assert jump_count > 0


def test_randomise_creates_a_complete_editable_draft(client):
    response = client.post("/api/forms/randomise")
    assert response.status_code == 201, response.text
    created = response.json()

    assert created["status"] == "draft"
    assert created["title"]
    assert created["slug"]
    assert 4 <= len(created["questions"]) <= 6
    assert [question["position"] for question in created["questions"]] == list(
        range(len(created["questions"]))
    )

    fetched = client.get(f"/api/forms/{created['id']}")
    assert fetched.status_code == 200
    assert fetched.json()["questions"] == created["questions"]

    listed = client.get("/api/forms").json()
    assert created["id"] in {form["id"] for form in listed}

    # Generated forms are normal drafts: the builder can rename them and edit
    # their questions straight away.
    renamed = client.patch(
        f"/api/forms/{created['id']}", json={"title": "My random form"}
    )
    assert renamed.status_code == 200
    assert renamed.json()["title"] == "My random form"

    question = created["questions"][0]
    edited = client.patch(
        f"/api/forms/{created['id']}/questions/{question['id']}",
        json={"title": "Edited generated question"},
    )
    assert edited.status_code == 200
    assert edited.json()["title"] == "Edited generated question"

    public = client.get(f"/api/public/forms/{created['slug']}")
    assert public.status_code == 404

    assert client.delete(f"/api/forms/{created['id']}").status_code == 200


def test_replace_randomises_in_place_and_clears_old_responses(client):
    created = client.post("/api/forms/randomise").json()
    form_id = created["id"]

    published = client.post(f"/api/forms/{form_id}/publish")
    assert published.status_code == 200, published.text
    assert published.json()["slug"] == created["slug"]

    started = client.post(f"/api/public/forms/{created['slug']}/responses")
    assert started.status_code == 201, started.text

    replaced = client.post(f"/api/forms/{form_id}/randomise")
    assert replaced.status_code == 200, replaced.text
    updated = replaced.json()

    assert updated["id"] == form_id
    assert updated["slug"] == created["slug"]
    assert updated["status"] == "published"
    assert 4 <= len(updated["questions"]) <= 6
    assert [question["position"] for question in updated["questions"]] == list(
        range(len(updated["questions"]))
    )
    assert len({question["id"] for question in updated["questions"]}) == len(
        updated["questions"]
    )

    # Old responses described the old questions, so replacing the content
    # clears them along with the questions.
    responses = client.get(f"/api/forms/{form_id}/responses")
    assert responses.status_code == 200
    assert responses.json() == []

    public = client.get(f"/api/public/forms/{created['slug']}")
    assert public.status_code == 200
    assert public.json()["id"] == form_id

    assert client.delete(f"/api/forms/{form_id}").status_code == 200
