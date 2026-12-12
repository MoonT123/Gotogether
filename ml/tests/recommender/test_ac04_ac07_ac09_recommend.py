"""recommend() (FR-4, FR-6):
AC-4 radius, AC-5 preference wins a tie, AC-6 exclude + venue filter, AC-7 deterministic tie-break,
AC-9 no preferences = quality + distance ranking.
"""
import numpy as np
import pytest

from rec_support import BASE_LAT, BASE_LNG, catalogue, keys, north_of, place
from recommender import rank


def test_ac4_only_places_inside_the_radius_with_their_distance():
    places = catalogue([
        place("p-0.5km", km_north=0.5),
        place("p-1.5km", km_north=1.5),
        place("p-5km", km_north=5.0),
    ])
    model = rank.from_places(places)
    hits = rank.recommend(model, BASE_LAT, BASE_LNG, radius_km=2.0, k=10)
    assert sorted(keys(hits)) == ["p-0.5km", "p-1.5km"]
    distances = {h.place_key: h.distance_km for h in hits}
    assert distances["p-0.5km"] == pytest.approx(0.5, abs=1e-6)
    assert distances["p-1.5km"] == pytest.approx(1.5, abs=1e-6)
    assert all(h.distance_km <= 2.0 for h in hits)


def test_ac5_matching_preference_ranks_first():
    # same quality, same distance (1 km north and 1 km south); the NON-matching key sorts first
    # alphabetically, so only the preference can put the matching place on top
    south = place("b-chay", km_north=0.0, dietary="chay", from_name="chay")
    south["latitude"] = north_of(BASE_LAT, -1.0)
    places = catalogue([place("a-plain", km_north=1.0, cuisine="phở", from_name="phở"), south])
    model = rank.from_places(places)
    hits = rank.recommend(model, BASE_LAT, BASE_LNG, radius_km=3.0, k=10, preferences=["chay"])
    assert hits[0].distance_km == pytest.approx(hits[1].distance_km, abs=1e-9)
    assert keys(hits) == ["b-chay", "a-plain"]


def test_ac6_exclude_and_venue_filter():
    places = catalogue([
        place("cafe-1", km_north=0.2, venue="café", category="Quán cà phê"),
        place("cafe-2", km_north=0.4, venue="café", category="Quán cà phê"),
        place("rest-1", km_north=0.3),
        place("rest-2", km_north=0.5),
    ])
    model = rank.from_places(places)
    hits = rank.recommend(model, BASE_LAT, BASE_LNG, radius_km=3.0, k=10, venue="café",
                          exclude=["cafe-1"])
    assert keys(hits) == ["cafe-2"]


def test_ac7_equal_scores_give_the_same_order_every_time():
    # identical places at the identical spot -> identical scores
    rows = [place(k, km_north=1.0) for k in ("p-c", "p-a", "p-d", "p-b")]
    first = rank.from_places(catalogue(rows))
    second = rank.from_places(catalogue(list(reversed(rows))))   # input order must not matter
    a = keys(rank.recommend(first, BASE_LAT, BASE_LNG, k=10))
    b = keys(rank.recommend(first, BASE_LAT, BASE_LNG, k=10))
    c = keys(rank.recommend(second, BASE_LAT, BASE_LNG, k=10))
    assert a == b == c == ["p-a", "p-b", "p-c", "p-d"]   # tie-break by place_key (plan D5)


def test_ac9_no_preferences_ranks_by_quality_plus_distance():
    places = catalogue([
        place("q-high-far", km_north=2.5, rating=4.9, review_count=800, cuisine="phở"),
        place("q-mid-near", km_north=0.3, rating=4.3, review_count=200, dietary="chay"),
        place("q-low-near", km_north=0.1, rating=3.6, review_count=50, cuisine="lẩu"),
        place("q-none-mid", km_north=1.0, rating=None, venue="café", category="Quán cà phê"),
        place("q-high-mid", km_north=1.2, rating=4.8, review_count=40, cuisine="japanese"),
    ])
    model = rank.from_places(places)
    hits = rank.recommend(model, BASE_LAT, BASE_LNG, radius_km=5.0, k=10, preferences=[])

    w = model.weights
    d = rank.haversine_km(BASE_LAT, BASE_LNG, model.lat, model.lng)
    expected_score = w["w_q"] * model.quality + w["w_d"] * rank.proximity(d)
    expected = sorted(range(len(model.keys)), key=lambda i: (-expected_score[i], model.keys[i]))
    assert keys(hits) == [str(model.keys[i]) for i in expected]
    for h in hits:
        i = int(np.flatnonzero(model.keys == h.place_key)[0])
        assert h.score == pytest.approx(expected_score[i])
