"""Recommend and similar (spec 003 FR-4, FR-5, FR-6; plan D5, D6, D10).

score = w_m * match + w_q * quality + w_d * proximity
  match     = cosine(profile, place vector), 0..1 (0 when there are no preferences: cold start)
  quality   = Bayesian quality scaled to 0..1
  proximity = exp(-distance_km / DISTANCE_SCALE_KM), 1 at the user, smaller further away
Ties are broken by place_key, so the same call always gives the same order.
"""
from __future__ import annotations

from dataclasses import dataclass
from typing import NamedTuple

import numpy as np
import pandas as pd

from recommender import features, quality
from recommender.features import Vocabulary

EARTH_RADIUS_KM = 6371.0
DISTANCE_SCALE_KM = 2.0
DEFAULT_WEIGHTS = {"w_m": 0.5, "w_q": 0.25, "w_d": 0.25}
DEFAULT_RADIUS_KM = 3.0   # C7
DEFAULT_K = 10            # C7


class Hit(NamedTuple):
    place_key: str
    score: float          # recommend: the ranking score; similar: the cosine similarity
    distance_km: float    # recommend: from the query point; similar: from the source place


@dataclass(frozen=True)
class Recommender:
    keys: np.ndarray       # place keys, sorted
    venues: np.ndarray     # venue of each place
    lat: np.ndarray
    lng: np.ndarray
    quality: np.ndarray    # scaled 0..1
    features: np.ndarray   # float32 n x d, unit rows (or zero rows)
    vocab: Vocabulary
    weights: dict          # {"w_m", "w_q", "w_d"}


def haversine_km(lat: float, lng: float, lats: np.ndarray, lngs: np.ndarray) -> np.ndarray:
    """Great-circle distance in km from one point to many points."""
    phi1 = np.radians(lat)
    phi2 = np.radians(np.asarray(lats, dtype=np.float64))
    d_phi = phi2 - phi1
    d_lambda = np.radians(np.asarray(lngs, dtype=np.float64) - lng)
    # haversine formula: a = sin²(Δφ/2) + cos φ1 · cos φ2 · sin²(Δλ/2);  d = 2R · asin(√a)
    a = np.sin(d_phi / 2) ** 2 + np.cos(phi1) * np.cos(phi2) * np.sin(d_lambda / 2) ** 2
    return 2 * EARTH_RADIUS_KM * np.arcsin(np.sqrt(np.clip(a, 0.0, 1.0)))


def proximity(distance_km: np.ndarray) -> np.ndarray:
    """exp(-d / DISTANCE_SCALE_KM)."""
    return np.exp(-np.asarray(distance_km, dtype=np.float64) / DISTANCE_SCALE_KM)


def from_places(places: pd.DataFrame, weights: dict | None = None, *,
                min_name_df: int = features.MIN_NAME_DF,
                max_name_df: float = features.MAX_NAME_DF) -> Recommender:
    """Build a Recommender from a catalogue DataFrame (data.PLACE_COLUMNS); quality prior from the same places."""
    # Sort by key: the row order of the input never changes a result (AC-7, NFR-1), and an index
    # tie-break is then the same as a place_key tie-break.
    places = places.sort_values("place_key", kind="stable").reset_index(drop=True)
    ratings = pd.to_numeric(places["rating"], errors="coerce").to_numpy(dtype=np.float64)
    counts = pd.to_numeric(places["review_count"], errors="coerce").fillna(0).to_numpy(dtype=np.float64)
    C, m = quality.prior(ratings, counts)
    vocab = features.build_vocabulary(places, min_name_df=min_name_df, max_name_df=max_name_df)
    return Recommender(
        keys=places["place_key"].astype(str).to_numpy(),
        venues=places["venue"].fillna("").astype(str).to_numpy(),
        lat=places["latitude"].to_numpy(dtype=np.float64),
        lng=places["longitude"].to_numpy(dtype=np.float64),
        quality=quality.scaled(quality.bayesian(ratings, counts, C, m)),
        features=features.place_vectors(places, vocab),
        vocab=vocab,
        weights=dict(weights or DEFAULT_WEIGHTS),
    )


def score_all(model: Recommender, lat: float, lng: float, profile: np.ndarray | None,
              weights: dict | None = None, quality_scores: np.ndarray | None = None
              ) -> tuple[np.ndarray, np.ndarray]:
    """(score, distance_km) for EVERY place. Shared by recommend() and the evaluation (one formula).

    profile None or all zeros -> match = 0 (cold start, FR-6). quality_scores lets the sensitivity
    check (C2) swap in a quality computed from history reviews only.
    """
    w = weights or model.weights
    distance = haversine_km(lat, lng, model.lat, model.lng)
    if profile is None or not np.any(profile):
        match = np.zeros(len(model.keys))
    else:
        # mean cosine over the profile's groups, 0..1 (see features.as_profile)
        match = (model.features @ profile).astype(np.float64)
    q = model.quality if quality_scores is None else quality_scores
    score = w["w_m"] * match + w["w_q"] * q + w["w_d"] * proximity(distance)
    return score, distance


def top_k(candidates: np.ndarray, k: int, *sort_keys: np.ndarray) -> np.ndarray:
    """The first k candidate indices, sorted by sort_keys (first key = most important), then by index.

    np.lexsort treats its LAST key as the primary one, hence the reversed tuple. The index is the
    final key; since keys are sorted, that is the place_key tie-break (plan D5, AC-7).
    """
    order = np.lexsort((candidates,) + tuple(key[candidates] for key in reversed(sort_keys)))
    return candidates[order[:k]]


def recommend(model: Recommender, lat: float, lng: float, *, radius_km: float = DEFAULT_RADIUS_KM,
              k: int = DEFAULT_K, preferences=(), venue: str | None = None, exclude=()) -> list[Hit]:
    """Up to k places inside the radius, best first (FR-4)."""
    profile = features.profile_from_preferences(list(preferences), model.vocab)
    score, distance = score_all(model, lat, lng, profile)
    allowed = distance <= radius_km
    if venue is not None:
        allowed &= model.venues == venue
    if len(exclude):
        allowed &= ~np.isin(model.keys, list(exclude))
    best = top_k(np.flatnonzero(allowed), k, -score)          # -score: highest score first
    return [Hit(str(model.keys[i]), float(score[i]), float(distance[i])) for i in best]


def index_of(model: Recommender, place_key: str) -> int:
    """Row of a place; KeyError if unknown. Keys are sorted, so a binary search finds it."""
    i = int(np.searchsorted(model.keys, place_key))
    if i >= len(model.keys) or model.keys[i] != place_key:
        raise KeyError(place_key)
    return i


def similar(model: Recommender, place_key: str, *, k: int = DEFAULT_K,
            radius_km: float | None = None) -> list[Hit]:
    """Up to k other places, most similar first; then closer, then better, then place_key (plan D6).

    An unknown place_key raises KeyError.
    """
    source = index_of(model, place_key)
    # the source place as a profile: an identical place scores 1.0 (feature finding I-1)
    profile = features.as_profile(model.features[source], model.vocab)
    similarity = (model.features @ profile).astype(np.float64)
    distance = haversine_km(model.lat[source], model.lng[source], model.lat, model.lng)
    allowed = np.ones(len(model.keys), dtype=bool)
    allowed[source] = False                                   # never the place itself
    if radius_km is not None:
        allowed &= distance <= radius_km
    best = top_k(np.flatnonzero(allowed), k, -similarity, distance, -model.quality)
    return [Hit(str(model.keys[i]), float(similarity[i]), float(distance[i])) for i in best]
