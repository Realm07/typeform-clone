import os
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

# Point the app at a separate test database BEFORE importing it.
TEST_DB_PATH = Path(__file__).resolve().parent / "test_app.db"
if TEST_DB_PATH.exists():
    TEST_DB_PATH.unlink()
os.environ["DATABASE_URL"] = f"sqlite:///{TEST_DB_PATH}"

from app.main import app  # noqa: E402


@pytest.fixture(scope="session")
def client():
    with TestClient(app) as test_client:
        yield test_client


@pytest.fixture()
def form(client):
    response = client.post("/api/forms", json={"title": "Test form"})
    assert response.status_code == 201
    return response.json()
