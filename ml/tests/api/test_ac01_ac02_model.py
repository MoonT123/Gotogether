"""Acceptance tests for spec 004: AC-1 (model info) and AC-2 (no model → 503, /health still ok).

LOCKED after QA approval (step 7). Do not edit to make code pass.
"""
from fastapi.testclient import TestClient

from api_support import places_of
from app.main import create_app


def test_ac1_model_info_reports_the_loaded_version(client, shippable_dir):
    response = client.get("/v1/model")

    assert response.status_code == 200
    assert response.json() == {"model_version": shippable_dir.name, "strategy": "model",
                               "places": len(places_of(shippable_dir))}


def test_ac1_version_folder_is_read_from_the_environment(monkeypatch, shippable_dir):
    monkeypatch.setenv("GOTOGETHER_MODEL_DIR", str(shippable_dir))     # C1

    with TestClient(create_app()) as client:
        response = client.get("/v1/model")

    assert response.json()["model_version"] == shippable_dir.name


def _assert_no_model(client):
    assert client.get("/health").json() == {"status": "ok"}
    assert client.get("/v1/model").json() == {"model_version": None, "strategy": None, "places": 0}
    response = client.post("/v1/recommendations", json={"lat": 10.77, "lng": 106.70})
    assert response.status_code == 503
    assert response.json() == {"detail": "model not loaded"}


def test_ac2_no_version_configured_still_starts_and_answers_503(monkeypatch):
    monkeypatch.delenv("GOTOGETHER_MODEL_DIR", raising=False)

    with TestClient(create_app()) as client:
        _assert_no_model(client)


def test_ac2_broken_version_folder_still_starts_and_answers_503(tmp_path):
    (tmp_path / "places.json").write_text("not json", encoding="utf-8")

    with TestClient(create_app(str(tmp_path))) as client:
        _assert_no_model(client)


def test_ac2_every_v1_endpoint_answers_503_without_a_model(tmp_path):
    with TestClient(create_app(str(tmp_path / "missing"))) as client:
        for path in ("/v1/places/any/similar", "/v1/places/any", "/v1/vocabulary"):
            response = client.get(path)
            assert response.status_code == 503, path
            assert response.json() == {"detail": "model not loaded"}, path
