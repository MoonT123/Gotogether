"""Acceptance test for spec 004: AC-26 (unexpected error → 500 "internal error", no traceback, C14).

LOCKED after QA approval (step 7). Do not edit to make code pass.
"""
from fastapi.testclient import TestClient

from api_support import centre
from app.main import create_app
from recommender import rank


def test_ac26_unexpected_error_hides_the_details(monkeypatch, shippable_dir):
    def boom(*args, **kwargs):
        raise RuntimeError(r"secret detail C:\Users\someone\ml\recommender\rank.py")

    monkeypatch.setattr(rank, "recommend", boom)
    lat, lng = centre(shippable_dir)

    with TestClient(create_app(str(shippable_dir)), raise_server_exceptions=False) as client:
        response = client.post("/v1/recommendations", json={"lat": lat, "lng": lng})

    assert response.status_code == 500
    assert response.json() == {"detail": "internal error"}
    for word in ("Traceback", "secret detail", "rank.py", "C:\\"):
        assert word not in response.text
