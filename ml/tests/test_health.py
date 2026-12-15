"""Acceptance tests for spec 001: AC-5 (ML service health) and AC-6 (tests run and pass).

LOCKED after QA approval (step 7). Do not edit to make code pass.
"""

from fastapi.testclient import TestClient

from app.main import app

# TestClient calls the FastAPI app in-process, without starting a real server.
client = TestClient(app)


def test_ac5_health_returns_200_and_status_ok():
    response = client.get("/health")

    assert response.status_code == 200
    assert response.json() == {"status": "ok"}
