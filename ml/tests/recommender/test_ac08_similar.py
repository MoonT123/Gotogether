"""AC-8 (FR-5, C14): similar() never returns the source place, is ordered by similarity, respects the
radius around the source place, and raises an error for an unknown key."""
import pytest

from rec_support import catalogue, keys, place
from recommender import rank


@pytest.fixture
def model():
    return rank.from_places(catalogue([
        place("src", km_north=0.0, cuisine="lẩu;nướng", from_name="lẩu"),
        place("same-tags-far", km_north=4.0, cuisine="lẩu;nướng", from_name="lẩu"),
        place("same-tags-near", km_north=0.5, cuisine="lẩu;nướng", from_name="lẩu"),
        place("half-match", km_north=0.3, cuisine="lẩu"),
        place("no-match", km_north=0.2, cuisine="japanese"),
        place("cafe", km_north=0.1, venue="café", category="Quán cà phê"),
    ]))


def test_ac8_source_not_in_list_and_ordered_by_similarity(model):
    hits = rank.similar(model, "src", k=10)
    assert "src" not in keys(hits)
    scores = [h.score for h in hits]
    assert scores == sorted(scores, reverse=True)
    assert keys(hits)[:2] == ["same-tags-near", "same-tags-far"]   # equal similarity -> closer first


def test_ac8_radius_is_respected(model):
    hits = rank.similar(model, "src", k=10, radius_km=1.0)
    assert "same-tags-far" not in keys(hits)                       # 4 km away
    assert hits and all(h.distance_km <= 1.0 for h in hits)


def test_ac8_unknown_key_is_an_error(model):
    with pytest.raises(KeyError):
        rank.similar(model, "no-such-place", k=10)
