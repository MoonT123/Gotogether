"""Acceptance tests for spec 004: AC-3..AC-7 (POST /v1/recommendations).

LOCKED after QA approval (step 7). Do not edit to make code pass.
"""
import pytest

from api_support import ITEM_FIELDS, centre
from recommender import artifacts, rank


def _post(client, **body):
    return client.post("/v1/recommendations", json=body)


def test_ac3_items_follow_rank_recommend_inside_the_radius(client, shippable_dir):
    lat, lng = centre(shippable_dir)
    model = artifacts.load_version(shippable_dir)
    expected = rank.recommend(model, lat, lng, radius_km=2.0, k=5, preferences=["café"])

    response = _post(client, lat=lat, lng=lng, radius_km=2.0, k=5, preferences=["café"])

    assert response.status_code == 200
    body = response.json()
    assert body["model_version"] == shippable_dir.name
    assert body["strategy"] == "model"
    items = body["items"]
    assert 0 < len(items) <= 5
    assert [i["place_key"] for i in items] == [h.place_key for h in expected]
    for item, hit in zip(items, expected):
        assert set(item) == ITEM_FIELDS            # FR-7: no score
        assert item["distance_km"] <= 2.0
        assert item["distance_km"] == pytest.approx(hit.distance_km, abs=1e-3)


def test_ac3_defaults_are_radius_3_and_k_10(client, shippable_dir):
    lat, lng = centre(shippable_dir)
    model = artifacts.load_version(shippable_dir)
    expected = rank.recommend(model, lat, lng, radius_km=3.0, k=10)

    items = _post(client, lat=lat, lng=lng).json()["items"]

    assert [i["place_key"] for i in items] == [h.place_key for h in expected]


def test_ac4_nothing_in_the_radius_gives_an_empty_list(client):
    response = _post(client, lat=21.03, lng=105.85)               # Hà Nội: no fixture place nearby

    assert response.status_code == 200
    assert response.json()["items"] == []


@pytest.mark.parametrize("body, field", [
    ({"lng": 106.70}, "lat"),
    ({"lat": 10.77, "lng": 106.70, "k": 0}, "k"),
    ({"lat": 10.77, "lng": 106.70, "radius_km": 25}, "radius_km"),
    ({"lat": 200, "lng": 106.70}, "lat"),
    ({"lat": 10.77, "lng": 106.70, "preferences": ["café"] * 51}, "preferences"),
    ({"lat": 10.77, "lng": 106.70, "exclude": [f"k{i}" for i in range(51)]}, "exclude"),
])
def test_ac5_invalid_bodies_answer_422_naming_the_field(client, body, field):
    response = _post(client, **body)

    assert response.status_code == 422
    detail = response.json()["detail"]
    assert any(field in error["loc"] for error in detail), detail
    assert "Traceback" not in response.text


def test_ac6_unknown_preference_is_named_in_the_422(client, shippable_dir):
    lat, lng = centre(shippable_dir)

    response = _post(client, lat=lat, lng=lng, preferences=["café", "món-không-có-xyz"])

    assert response.status_code == 422
    assert "món-không-có-xyz" in response.text


def test_ac6_unknown_venue_is_named_in_the_422(client, shippable_dir):
    lat, lng = centre(shippable_dir)

    response = _post(client, lat=lat, lng=lng, venue="tiệm-không-có-xyz")       # C21

    assert response.status_code == 422
    assert "tiệm-không-có-xyz" in response.text


def test_ac6_venue_is_normalised_before_matching(client, shippable_dir):
    lat, lng = centre(shippable_dir)

    response = _post(client, lat=lat, lng=lng, radius_km=5, k=50, venue=" Café ")  # C21

    assert response.status_code == 200
    items = response.json()["items"]
    assert items
    assert {i["venue"] for i in items} == {"café"}


def test_ac7_venue_and_exclude_are_respected(client, shippable_dir):
    lat, lng = centre(shippable_dir)
    first = _post(client, lat=lat, lng=lng, radius_km=5, k=50, venue="restaurant").json()["items"]
    excluded = [i["place_key"] for i in first[:2]]

    items = _post(client, lat=lat, lng=lng, radius_km=5, k=50, venue="restaurant",
                  exclude=excluded).json()["items"]

    assert len(first) >= 3
    assert {i["venue"] for i in items} == {"restaurant"}
    assert not set(excluded) & {i["place_key"] for i in items}
    assert len(items) == len(first) - 2
