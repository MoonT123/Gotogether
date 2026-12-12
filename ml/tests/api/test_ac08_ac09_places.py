"""Acceptance tests for spec 004: AC-8 (similar places) and AC-9 (place details).

LOCKED after QA approval (step 7). Do not edit to make code pass.
"""
from urllib.parse import quote

from api_support import DETAIL_FIELDS, ITEM_FIELDS, places_of
from recommender import artifacts, rank


def test_ac8_similar_follows_rank_similar_and_excludes_the_place(client, shippable_dir):
    key = places_of(shippable_dir)[0]["place_key"]
    expected = rank.similar(artifacts.load_version(shippable_dir), key, k=3)

    response = client.get(f"/v1/places/{quote(key)}/similar", params={"k": 3})

    assert response.status_code == 200
    items = response.json()["items"]
    assert len(items) <= 3
    assert key not in {i["place_key"] for i in items}
    assert [i["place_key"] for i in items] == [h.place_key for h in expected]
    assert all(set(i) == ITEM_FIELDS for i in items)


def test_ac8_similar_respects_radius(client, shippable_dir):
    key = places_of(shippable_dir)[0]["place_key"]

    items = client.get(f"/v1/places/{quote(key)}/similar", params={"k": 50, "radius_km": 1}).json()["items"]

    assert all(i["distance_km"] <= 1 for i in items)


def test_ac8_similar_of_an_unknown_key_is_404(client):
    response = client.get("/v1/places/no-such-key/similar", params={"k": 3})

    assert response.status_code == 404
    assert response.json() == {"detail": "unknown place_key"}


def test_ac8_similar_rejects_bad_query_values(client, shippable_dir):
    key = places_of(shippable_dir)[0]["place_key"]

    for params in ({"k": 0}, {"k": 51}, {"radius_km": 25}):
        assert client.get(f"/v1/places/{quote(key)}/similar", params=params).status_code == 422, params


def test_ac9_place_details(client, shippable_dir):
    place = places_of(shippable_dir)[0]

    response = client.get(f"/v1/places/{quote(place['place_key'])}")

    assert response.status_code == 200
    body = response.json()
    assert set(body) == DETAIL_FIELDS                  # no distance_km
    assert {k: body[k] for k in DETAIL_FIELDS} == {k: place[k] for k in DETAIL_FIELDS}


def test_ac9_unknown_place_is_404(client):
    response = client.get("/v1/places/no-such-key")

    assert response.status_code == 404
    assert response.json() == {"detail": "unknown place_key"}
