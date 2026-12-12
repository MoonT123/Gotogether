"""Acceptance test for spec 004: AC-15 (no reviewer IDs, review text or scores in any response).

LOCKED after QA approval (step 7). Do not edit to make code pass.
"""
from urllib.parse import quote

from api_support import centre, places_of

# The fixture reviews use reviewer IDs "rv-fake-…" and texts "fake review text …".
FORBIDDEN = ("rv-fake", "fake review text", '"score"', "reviewer")


def test_ac15_no_response_leaks_review_data_or_scores(client, shippable_dir):
    lat, lng = centre(shippable_dir)
    key = quote(places_of(shippable_dir)[0]["place_key"])
    responses = [
        client.get("/v1/model"),
        client.get("/v1/vocabulary"),
        client.post("/v1/recommendations", json={"lat": lat, "lng": lng, "radius_km": 20, "k": 50}),
        client.get(f"/v1/places/{key}/similar", params={"k": 50}),
        client.get(f"/v1/places/{key}"),
    ]

    for response in responses:
        assert response.status_code == 200, response.url
        for word in FORBIDDEN:
            assert word not in response.text, (response.url, word)
