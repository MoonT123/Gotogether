"""Bayesian quality score (spec 003 FR-2, AC-2; plan D2; C8).

quality = (v * R + m * C) / (v + m)
  R = the place's rating, v = its review count,
  C = mean rating of the rated places (the "prior"), m = median review count of the rated places.
A place with few reviews is pulled toward C; a place with many reviews keeps its own rating.
A place without a rating gets exactly C.
"""
from __future__ import annotations

import numpy as np


def prior(ratings: np.ndarray, counts: np.ndarray) -> tuple[float, float]:
    """Return (C, m) computed from the RATED places only (rating not NaN)."""
    ratings = np.asarray(ratings, dtype=np.float64)
    counts = np.asarray(counts, dtype=np.float64)
    rated = ~np.isnan(ratings)            # True where the place has a rating
    if not rated.any():
        raise ValueError("no rated place: the prior cannot be computed")
    C = float(np.mean(ratings[rated]))    # the "average place"
    m = float(np.median(counts[rated]))   # how many reviews a "typical" rated place has
    return C, m


def bayesian(ratings: np.ndarray, counts: np.ndarray, C: float, m: float) -> np.ndarray:
    """Quality on the 1-5 scale for every place; a missing rating gives exactly C."""
    ratings = np.asarray(ratings, dtype=np.float64)
    counts = np.asarray(counts, dtype=np.float64)
    # No rating: count it as 0 reviews. Its value R is then multiplied by 0, but NaN * 0 is still
    # NaN in floating point, so R is replaced by C first (any number would do; C is the honest one).
    R = np.where(np.isnan(ratings), C, ratings)
    v = np.where(np.isnan(ratings), 0.0, counts)
    # A weighted average of the place's own rating (weight v) and the prior C (weight m).
    return (v * R + m * C) / (v + m)


def scaled(quality: np.ndarray) -> np.ndarray:
    """Map the 1-5 scale to 0-1: (q - 1) / 4."""
    return (np.asarray(quality, dtype=np.float64) - 1.0) / 4.0
