"""Question editing, ordering, and logic jump tests."""

from .helpers import add_question


def test_question_crud_and_defaults(client, form):
    form_id = form["id"]

    choice = add_question(
        client,
        form_id,
        "multiple_choice",
        title="Pick a color",
        options=["Red", "Blue"],
        required=True,
    )
    assert choice["options"] == ["Red", "Blue"]
    assert choice["required"] is True

    email = add_question(
        client,
        form_id,
        "email",
        title="Your email",
    )
    rating = add_question(client, form_id, "rating", title="Rate us")
    assert rating["settings"] == {"scale": 5}

    updated = client.patch(
        f"/api/forms/{form_id}/questions/{rating['id']}",
        json={"settings": {"scale": 10}, "description": "One to ten"},
    )
    assert updated.status_code == 200
    assert updated.json()["settings"] == {"scale": 10}
    assert updated.json()["description"] == "One to ten"

    deleted = client.delete(f"/api/forms/{form_id}/questions/{email['id']}")
    assert deleted.status_code == 200

    after = client.get(f"/api/forms/{form_id}").json()
    assert len(after["questions"]) == 3
    assert [question["position"] for question in after["questions"]] == [0, 1, 2]


def test_reorder_questions(client, form):
    form_id = form["id"]
    second = add_question(client, form_id, "short_text", title="Second")
    third = add_question(client, form_id, "short_text", title="Third")

    ids = [third["id"], second["id"], form["questions"][0]["id"]]
    response = client.put(
        f"/api/forms/{form_id}/questions/order",
        json={"question_ids": ids},
    )
    assert response.status_code == 200

    questions = client.get(f"/api/forms/{form_id}").json()["questions"]
    assert [question["id"] for question in questions] == ids
    assert [question["position"] for question in questions] == [0, 1, 2]

    bad = client.put(
        f"/api/forms/{form_id}/questions/order",
        json={"question_ids": ids[:-1]},
    )
    assert bad.status_code == 400


def test_logic_jumps(client, form):
    form_id = form["id"]
    choice = add_question(
        client,
        form_id,
        "multiple_choice",
        title="Where next?",
        options=["Skip ahead", "Stay here"],
    )
    target = add_question(
        client,
        form_id,
        "long_text",
        title="Target question",
    )

    updated = client.patch(
        f"/api/forms/{form_id}/questions/{choice['id']}",
        json={
            "jumps": [
                {"value": "Skip ahead", "target_question_id": target["id"]},
                {"value": "Stay here", "target_question_id": None},
            ]
        },
    )
    assert updated.status_code == 200
    jumps = updated.json()["jumps"]
    assert len(jumps) == 2
    assert {jump["value"] for jump in jumps} == {"Skip ahead", "Stay here"}
    end_jump = next(jump for jump in jumps if jump["value"] == "Stay here")
    assert end_jump["target_question_id"] is None

    # Removing an option also removes its jump.
    updated = client.patch(
        f"/api/forms/{form_id}/questions/{choice['id']}",
        json={"options": ["Skip ahead"]},
    )
    assert len(updated.json()["jumps"]) == 1
    assert updated.json()["jumps"][0]["value"] == "Skip ahead"

    # Switching to a text type clears all jumps.
    updated = client.patch(
        f"/api/forms/{form_id}/questions/{choice['id']}",
        json={"type": "short_text"},
    )
    assert updated.json()["jumps"] == []


def test_question_validation_errors(client, form):
    form_id = form["id"]
    unknown_type = client.post(
        f"/api/forms/{form_id}/questions",
        json={"type": "not_a_type"},
    )
    assert unknown_type.status_code == 422

    jump_to_self = client.patch(
        f"/api/forms/{form_id}/questions/{form['questions'][0]['id']}",
        json={
            "jumps": [
                {
                    "value": "Yes",
                    "target_question_id": form["questions"][0]["id"],
                }
            ]
        },
    )
    # A short_text question cannot have jumps, so they are simply ignored.
    assert jump_to_self.status_code == 200
    assert jump_to_self.json()["jumps"] == []
