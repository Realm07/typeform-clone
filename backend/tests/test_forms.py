"""Form CRUD, publishing, and dashboard tests."""

from .helpers import add_question


def test_health_and_seed_data(client):
    assert client.get("/api/health").json() == {
        "status": "ok",
        "database": "sqlite",
    }

    forms = client.get("/api/forms").json()
    titles = {form["title"] for form in forms}
    assert "Customer Feedback" in titles
    assert "Product Launch Waitlist" in titles
    assert "Event Registration" in titles

    feedback = next(form for form in forms if form["title"] == "Customer Feedback")
    assert feedback["status"] == "published"
    assert feedback["question_count"] == 6
    assert feedback["response_count"] == 4
    assert feedback["partial_count"] == 2


def test_public_form_only_when_published(client):
    published = client.get("/api/public/forms/customer-feedback")
    assert published.status_code == 200
    assert len(published.json()["questions"]) == 6

    draft = client.get("/api/public/forms/event-registration")
    assert draft.status_code == 404


def test_create_rename_duplicate_and_delete_form(client):
    created = client.post("/api/forms", json={"title": "My new form"}).json()
    assert created["status"] == "draft"
    assert len(created["questions"]) == 1

    renamed = client.patch(
        f"/api/forms/{created['id']}",
        json={"title": "Renamed form"},
    )
    assert renamed.status_code == 200
    assert renamed.json()["title"] == "Renamed form"

    duplicate = client.post(f"/api/forms/{created['id']}/duplicate")
    assert duplicate.status_code == 201
    copy = duplicate.json()
    assert copy["id"] != created["id"]
    assert copy["title"] == "Renamed form (copy)"
    assert copy["status"] == "draft"
    assert len(copy["questions"]) == 1

    deleted = client.delete(f"/api/forms/{created['id']}")
    assert deleted.status_code == 200
    assert deleted.json()["deleted"] is True

    missing = client.get(f"/api/forms/{created['id']}")
    assert missing.status_code == 404

    client.delete(f"/api/forms/{copy['id']}")


def test_publish_and_unpublish(client, form):
    question = add_question(
        client,
        form["id"],
        "short_text",
        title="Your name",
        required=True,
    )
    assert question["position"] == 1

    published = client.post(f"/api/forms/{form['id']}/publish")
    assert published.status_code == 200
    assert published.json()["status"] == "published"
    assert published.json()["published_at"] is not None

    public = client.get(f"/api/public/forms/{published.json()['slug']}")
    assert public.status_code == 200

    unpublished = client.post(f"/api/forms/{form['id']}/unpublish")
    assert unpublished.json()["status"] == "draft"

    public = client.get(f"/api/public/forms/{published.json()['slug']}")
    assert public.status_code == 404


def test_form_update_validation(client, form):
    empty_title = client.patch(f"/api/forms/{form['id']}", json={"title": "   "})
    assert empty_title.status_code == 400

    ended = client.patch(
        f"/api/forms/{form['id']}",
        json={
            "thank_you_title": "All done",
            "thank_you_message": "Thanks!",
            "background_color_2": None,
        },
    )
    assert ended.status_code == 200
    assert ended.json()["thank_you_title"] == "All done"
    assert ended.json()["background_color_2"] is None
