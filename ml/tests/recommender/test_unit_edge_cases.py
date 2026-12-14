"""Các trường hợp biên của recommend/similar: không có quán trong bán kính, quán không tag, không điểm."""
import numpy as np

from rec_support import BASE_LAT, BASE_LNG, catalogue, keys, place
from recommender import rank


def test_nothing_in_radius_gives_an_empty_list():
    model = rank.from_places(catalogue([place("p-5km", km_north=5.0), place("p-9km", km_north=9.0)]))
    assert rank.recommend(model, BASE_LAT, BASE_LNG, radius_km=1.0) == []    # rỗng, không lỗi


def test_place_without_tags_or_rating_still_gets_a_finite_score():
    rows = [place("no-tags", km_north=0.2, category="", rating=None),          # không tag, không điểm
            place("with-tags", km_north=0.4, cuisine="phở")]
    model = rank.from_places(catalogue(rows))
    assert np.isfinite(model.features).all() and np.isfinite(model.quality).all()
    hits = rank.recommend(model, BASE_LAT, BASE_LNG, radius_km=1.0, preferences=["phở"])
    assert keys(hits) == ["with-tags", "no-tags"]                              # quán khớp lên đầu
    assert all(np.isfinite(h.score) for h in hits)
    assert [h.place_key for h in rank.similar(model, "no-tags")] == ["with-tags"]


def test_preference_no_nearby_place_has_keeps_the_cold_start_order():
    # Giống trường hợp "phở" gần Bến Thành: tag có trong danh mục nhưng ở xa, nên danh sách gần không đổi.
    rows = [place("a", km_north=0.3), place("b", km_north=0.6, rating=4.9, review_count=900),
            place("far-pho", km_north=8.0, cuisine="phở")]
    model = rank.from_places(catalogue(rows))
    cold = rank.recommend(model, BASE_LAT, BASE_LNG, radius_km=1.0)
    with_pref = rank.recommend(model, BASE_LAT, BASE_LNG, radius_km=1.0, preferences=["phở"])
    assert keys(with_pref) == keys(cold)
    assert [h.score for h in with_pref] == [h.score for h in cold]
