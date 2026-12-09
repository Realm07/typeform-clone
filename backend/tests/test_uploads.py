"""File upload endpoint tests."""


def test_upload_allowed_file_and_serve_it(client):
    response = client.post(
        "/api/public/uploads",
        files={"file": ("notes.txt", b"hello typeform", "text/plain")},
    )
    assert response.status_code == 201
    data = response.json()
    assert data["url"].startswith("/uploads/")
    assert data["name"] == "notes.txt"
    assert data["size"] == 14

    served = client.get(data["url"])
    assert served.status_code == 200
    assert served.content == b"hello typeform"


def test_upload_rejects_bad_extension(client):
    response = client.post(
        "/api/public/uploads",
        files={"file": ("virus.exe", b"nope", "application/octet-stream")},
    )
    assert response.status_code == 400


def test_upload_rejects_empty_file(client):
    response = client.post(
        "/api/public/uploads",
        files={"file": ("empty.txt", b"", "text/plain")},
    )
    assert response.status_code == 400
