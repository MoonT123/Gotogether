"""AC-3 (FR-3): a place's venue, cuisine, dietary and name tags are all in its representation, and no
other tag is.

AC-16 (FR-3, C11): cafes that share a name word (*highlands*) are more similar to each other than to
a cafe without it, when tags and category are the same.
"""
from rec_support import catalogue, fillers, keys, place
from recommender import features, rank


def test_ac3_exactly_the_four_tags():
    rows = [
        place("p-target", venue="café", category="Quán cà phê", cuisine="japanese", dietary="chay",
              from_name="lẩu", name="Quán Giả Mục Tiêu"),
        place("p-other-1", cuisine="korean;nướng", from_name="nướng"),
        place("p-other-2", cuisine="phở", dietary="", from_name="phở"),
    ]
    places = catalogue(rows)
    vocab = features.build_vocabulary(places)
    vectors = features.place_vectors(places, vocab)
    names = features.feature_names(vectors[0], vocab)
    tag_features = {n for n in names if n.startswith(("venue:", "tag:"))}
    assert tag_features == {"venue:café", "tag:japanese", "tag:chay", "tag:lẩu"}


def test_ac16_shared_name_word_ranks_above_a_same_tag_cafe():
    cafe = {"venue": "café", "category": "Quán cà phê"}
    rows = [
        place("c-highlands-1", name="Highlands Một", km_north=0.0, **cafe),
        place("c-highlands-2", name="Highlands Hai", km_north=2.0, **cafe),
        place("c-highlands-3", name="Highlands Ba", km_north=2.5, **cafe),
        # the fourth cafe is CLOSER to the source, so only the name word can put it last
        place("c-plain", name="Bình Minh", km_north=0.1, **cafe),
    ]
    # 30 fillers: "highlands" is then in 3 of 34 names (>= 3 and <= 10%), so it is a feature
    places = catalogue(rows + fillers(30))
    model = rank.from_places(places)
    ranked = keys(rank.similar(model, "c-highlands-1", k=10))
    assert ranked.index("c-highlands-2") < ranked.index("c-plain")
    assert ranked.index("c-highlands-3") < ranked.index("c-plain")
