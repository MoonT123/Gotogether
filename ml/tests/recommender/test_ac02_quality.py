"""AC-2 (FR-2, C8, C12): Bayesian quality.

Given C = 4.5 and m = 50: place A (5.0 from 2 reviews) scores below place B (4.6 from 500 reviews);
a place without rating scores exactly C; and C, m are the mean rating and the median review count
of the RATED places of a catalogue.
"""
import math

import numpy as np
import pytest

from recommender import quality


def test_ac2_many_reviews_beat_few_reviews():
    q = quality.bayesian(np.array([5.0, 4.6]), np.array([2, 500]), C=4.5, m=50)
    a, b = q
    assert b > a
    # the formula itself: (v*R + m*C) / (v + m)
    assert a == pytest.approx((2 * 5.0 + 50 * 4.5) / 52)
    assert b == pytest.approx((500 * 4.6 + 50 * 4.5) / 550)


def test_ac2_no_rating_gets_exactly_the_prior():
    q = quality.bayesian(np.array([math.nan]), np.array([0]), C=4.5, m=50)
    assert not np.isnan(q[0])
    assert q[0] == pytest.approx(4.5)


def test_ac2_prior_comes_from_rated_places_only():
    ratings = np.array([4.0, 5.0, math.nan, 4.5])
    counts = np.array([10, 100, 0, 20])
    C, m = quality.prior(ratings, counts)
    assert C == pytest.approx(4.5)    # mean of 4.0, 5.0, 4.5
    assert m == pytest.approx(20.0)   # median of 10, 100, 20 (the mean would be 43.3; the unrated 0 is ignored)
