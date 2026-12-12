"""AC-10 (FR-7, FR-8, C3, C6, C16): leave-last-date-out split.

A reviewer with reviews on 3 dates, two on the latest date (rated 5 and 2): both latest reviews are
held out, only the 5-star one is relevant, the earlier ones are history. A reviewer with every
review on one date is not evaluated. No held-out review feeds a score used to rank.
"""
import numpy as np
import pandas as pd

from rec_support import catalogue, place
from recommender import evaluate
from recommender.split import split

COLUMNS = ["place_id", "review_id", "reviewer_id", "rating", "posted_at"]


def reviews(rows):
    return pd.DataFrame(rows, columns=COLUMNS)


AC10_REVIEWS = reviews([
    ("p1", "r1", "rv-fake-a", 5.0, "2025-01-01"),
    ("p2", "r2", "rv-fake-a", 4.0, "2025-03-01"),
    ("p3", "r3", "rv-fake-a", 5.0, "2025-06-01"),   # latest date, 5 stars -> held out, relevant
    ("p4", "r4", "rv-fake-a", 2.0, "2025-06-01"),   # latest date, 2 stars -> held out, not relevant
    ("p1", "r5", "rv-fake-b", 5.0, "2025-05-05"),   # reviewer b: one date only
    ("p2", "r6", "rv-fake-b", 4.0, "2025-05-05"),
])


def test_ac10_latest_date_is_held_out_and_only_good_ratings_are_relevant():
    s = split(AC10_REVIEWS, target="test")
    a_held = s.heldout[s.heldout.reviewer_id == "rv-fake-a"]
    assert set(a_held.place_id) == {"p3", "p4"}
    assert s.relevant["rv-fake-a"] == {"p3"}
    assert s.relevant_any["rv-fake-a"] == {"p3", "p4"}
    a_hist = s.history[s.history.reviewer_id == "rv-fake-a"]
    assert set(a_hist.place_id) == {"p1", "p2"}


def test_ac10_single_date_reviewer_is_not_evaluated():
    s = split(AC10_REVIEWS, target="test")
    assert "rv-fake-b" not in s.relevant_any
    assert "rv-fake-b" not in s.relevant
    assert "rv-fake-b" not in set(s.heldout.reviewer_id)


def test_ac10_history_and_heldout_are_disjoint_and_history_is_earlier():
    s = split(AC10_REVIEWS, target="test")
    assert set(s.history.review_id).isdisjoint(set(s.heldout.review_id))
    for reviewer, held in s.heldout.groupby("reviewer_id"):
        hist = s.history[s.history.reviewer_id == reviewer]
        assert (hist.posted_at < held.posted_at.min()).all()


def test_ac10_heldout_ratings_do_not_change_the_history_quality():
    places = catalogue([place(k, rating=None) for k in ("p1", "p2", "p3", "p4")])
    before = evaluate.history_quality(places, split(AC10_REVIEWS, "test").history)
    changed = AC10_REVIEWS.copy()
    changed.loc[changed.review_id == "r3", "rating"] = 1.0     # a held-out rating changes ...
    after = evaluate.history_quality(places, split(changed, "test").history)
    np.testing.assert_array_equal(before, after)                # ... and nothing used to rank moves
