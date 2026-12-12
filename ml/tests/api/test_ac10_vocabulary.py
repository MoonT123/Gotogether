"""Acceptance test for spec 004: AC-10 (GET /v1/vocabulary).

LOCKED after QA approval (step 7). Do not edit to make code pass.
"""
import json

from api_support import centre, places_of


def test_ac10_vocabulary_matches_the_version_and_is_accepted(client, shippable_dir):
    names = json.loads((shippable_dir / "vocabulary.json").read_text(encoding="utf-8"))["names"]
    # profile_from_preferences accepts p when "venue:p" or "tag:p" is a feature (features.py:168).
    expected_preferences = sorted({n.split(":", 1)[1] for n in names if n.startswith(("venue:", "tag:"))})
    expected_venues = sorted({p["venue"] for p in places_of(shippable_dir)})

    response = client.get("/v1/vocabulary")

    assert response.status_code == 200
    assert response.json() == {"venues": expected_venues, "preferences": expected_preferences}

    lat, lng = centre(shippable_dir)
    for preference in expected_preferences:
        r = client.post("/v1/recommendations", json={"lat": lat, "lng": lng, "preferences": [preference]})
        assert r.status_code == 200, preference
    for venue in expected_venues:
        r = client.post("/v1/recommendations", json={"lat": lat, "lng": lng, "venue": venue})
        assert r.status_code == 200, venue
