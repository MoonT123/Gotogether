"""Acceptance test for spec 004: AC-11 (B2 is served when the version is not shippable, C3).

LOCKED after QA approval (step 7). Do not edit to make code pass.
"""
import dataclasses
import json

from fastapi.testclient import TestClient

from api_support import centre
from app.main import create_app
from recommender import artifacts, rank

QUERY = {"radius_km": 5.0, "k": 10, "preferences": ["café"]}


def _keys(hits):
    return [h.place_key for h in hits]


def test_ac11_not_shippable_serves_the_b2_ranking(baseline_dir):
    lat, lng = centre(baseline_dir)
    model = artifacts.load_version(baseline_dir)
    b2 = json.loads((baseline_dir / "metrics.json").read_text(encoding="utf-8"))["weights"]["B2"]
    expected_b2 = rank.recommend(dataclasses.replace(model, weights=b2), lat, lng, **QUERY)
    expected_m = rank.recommend(model, lat, lng, **QUERY)
    assert _keys(expected_b2) != _keys(expected_m)     # otherwise this test could not tell them apart

    with TestClient(create_app(str(baseline_dir))) as client:
        assert client.get("/v1/model").json()["strategy"] == "popularity_distance"
        body = client.post("/v1/recommendations", json={"lat": lat, "lng": lng, **QUERY}).json()

    assert body["strategy"] == "popularity_distance"
    assert [i["place_key"] for i in body["items"]] == _keys(expected_b2)


def test_ac11_shippable_serves_the_model(client, shippable_dir):
    lat, lng = centre(shippable_dir)
    expected = rank.recommend(artifacts.load_version(shippable_dir), lat, lng, **QUERY)

    body = client.post("/v1/recommendations", json={"lat": lat, "lng": lng, **QUERY}).json()

    assert body["strategy"] == "model"
    assert [i["place_key"] for i in body["items"]] == _keys(expected)
