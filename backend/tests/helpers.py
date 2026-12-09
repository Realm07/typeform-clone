"""Helpers shared by API tests."""


def add_question(client, form_id, question_type, **extra):
    payload = {"type": question_type, **extra}
    response = client.post(f"/api/forms/{form_id}/questions", json=payload)
    assert response.status_code == 201, response.text
    return response.json()
