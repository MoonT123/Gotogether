"""Offline evaluation (spec 003 FR-7, FR-8, FR-10, NFR-6, AC-11, AC-17; plan D7; analysis A-8).

Metrics at K (C1: K = 10, NDCG@10 decides):
  precision@K = hits in the top K / K
  recall@K    = hits in the top K / number of relevant places
  NDCG@K      = DCG / ideal DCG, DCG = sum over hits of 1 / log2(rank + 1), rank starting at 1
  coverage    = distinct places in all top-K lists / places in the catalogue
  diversity   = mean over lists of the mean pairwise (1 - cosine) inside the list
Systems: R random, B1 popularity, B2 popularity + distance, M model.

Protocol (plan D7): for each evaluated user, the query is built from their HISTORY only
(location = place of their latest history review, profile = their history places weighted by
rating); candidates = the whole catalogue minus the places they already reviewed; the top 10 is
compared with their held-out places. Weights are chosen on the validation split, never on test.
Reviewer IDs are only used as dictionary keys in memory: nothing here returns them (NFR-4).
"""
from __future__ import annotations

import math
from dataclasses import dataclass
from itertools import product

import numpy as np
import pandas as pd

from recommender import features, quality, rank
from recommender.split import Split, split

K = 10
N_RESAMPLES = 1000
SEED = 42
METRICS = ("precision@10", "recall@10", "ndcg@10", "coverage", "diversity")


# ---------------------------------------------------------------- metrics on one ranked list

def precision_at_k(ranked, relevant: set, k: int = K) -> float:
    hits = sum(1 for item in list(ranked)[:k] if item in relevant)
    return hits / k


def recall_at_k(ranked, relevant: set, k: int = K) -> float:
    if not relevant:
        return 0.0
    hits = sum(1 for item in list(ranked)[:k] if item in relevant)
    return hits / len(relevant)


def ndcg_at_k(ranked, relevant: set, k: int = K) -> float:
    # rank r (1-based) is worth 1 / log2(r + 1): rank 1 -> 1.0, rank 2 -> 0.63, rank 10 -> 0.29
    dcg = sum(1.0 / math.log2(r + 1) for r, item in enumerate(list(ranked)[:k], start=1)
              if item in relevant)
    # the best possible list puts all relevant places first
    ideal = sum(1.0 / math.log2(r + 1) for r in range(1, min(len(relevant), k) + 1))
    return dcg / ideal if ideal > 0 else 0.0


# ---------------------------------------------------------------- metrics over all lists

def coverage(lists, n_places: int) -> float:
    """lists: one sequence of place keys (or indices) per user."""
    distinct = {item for items in lists for item in items}
    return len(distinct) / n_places if n_places else 0.0


def _unit_rows(matrix: np.ndarray) -> np.ndarray:
    matrix = np.asarray(matrix, dtype=np.float64)
    norms = np.linalg.norm(matrix, axis=1, keepdims=True)
    return np.divide(matrix, norms, out=np.zeros_like(matrix), where=norms > 0)


def _list_diversity(items, unit: np.ndarray) -> float:
    """Mean of (1 - cosine) over all pairs in one list; nan if the list has fewer than 2 items."""
    items = list(items)
    if len(items) < 2:
        return float("nan")
    vectors = unit[items]
    cos = vectors @ vectors.T
    upper = np.triu_indices(len(items), k=1)          # each pair once, no item with itself
    return float(np.mean(1.0 - cos[upper]))


def diversity(lists, features: np.ndarray) -> float:
    """lists: one sequence of row indices into `features` per user."""
    unit = _unit_rows(features)
    values = [_list_diversity(items, unit) for items in lists]
    values = [v for v in values if not math.isnan(v)]
    return float(np.mean(values)) if values else 0.0


# ---------------------------------------------------------------- uncertainty and ship rule

def _resample_indices(n: int, n_resamples: int, seed: int) -> np.ndarray:
    """n_resamples rows of n user indices drawn with replacement (the bootstrap)."""
    return np.random.default_rng(seed).integers(0, n, size=(n_resamples, n))


def bootstrap_ci(values, n_resamples: int = N_RESAMPLES, seed: int = SEED) -> tuple[float, float]:
    """95% percentile interval of the mean, resampling the values with replacement."""
    values = np.asarray(values, dtype=np.float64)
    if len(values) == 0:
        return (0.0, 0.0)
    means = values[_resample_indices(len(values), n_resamples, seed)].mean(axis=1)
    lo, hi = np.percentile(means, [2.5, 97.5])
    return (float(lo), float(hi))


def paired_bootstrap_ci(a, b, n_resamples: int = N_RESAMPLES, seed: int = SEED) -> tuple[float, float]:
    """95% interval of mean(a - b); a[i] and b[i] belong to the same user, so users are resampled together."""
    return bootstrap_ci(np.asarray(a, dtype=np.float64) - np.asarray(b, dtype=np.float64),
                        n_resamples, seed)


def ship_decision(model_ndcg, baseline_ndcg, n_resamples: int = N_RESAMPLES, seed: int = SEED) -> dict:
    """FR-10: {"shippable": lower bound of the paired interval > 0, "delta": mean difference, "ci95": [lo, hi]}."""
    diff = np.asarray(model_ndcg, dtype=np.float64) - np.asarray(baseline_ndcg, dtype=np.float64)
    lo, hi = paired_bootstrap_ci(model_ndcg, baseline_ndcg, n_resamples, seed)
    return {"shippable": bool(lo > 0), "delta": float(np.mean(diff)) if len(diff) else 0.0,
            "ci95": [lo, hi]}


# ---------------------------------------------------------------- leakage-free quality (C2)

def history_quality(places: pd.DataFrame, history_reviews: pd.DataFrame) -> np.ndarray:
    """Sensitivity check (C2): Bayesian quality (scaled 0..1) from the history reviews only, aligned to `places`."""
    per_place = history_reviews.groupby("place_id")["rating"].agg(["mean", "count"])
    keys = places["place_key"].astype(str)
    ratings = keys.map(per_place["mean"]).to_numpy(dtype=np.float64)          # NaN: no history review
    counts = keys.map(per_place["count"]).fillna(0).to_numpy(dtype=np.float64)
    C, m = quality.prior(ratings, counts)
    return quality.scaled(quality.bayesian(ratings, counts, C, m))


# ---------------------------------------------------------------- the protocol

@dataclass
class _Query:
    """Everything needed to rank for one user, computed from their history only."""
    distance: np.ndarray     # km from the user's location to every place
    match: np.ndarray        # profile . place, 0..1, for every place
    candidates: np.ndarray   # place indices the user has NOT reviewed yet
    relevant: set            # held-out place indices rated >= 4
    relevant_any: set        # all held-out place indices


def _queries(model: rank.Recommender, s: Split) -> dict[str, _Query]:
    """One _Query per evaluated user (users with at least one held-out review), in sorted order."""
    position = {key: i for i, key in enumerate(model.keys)}
    history = s.history[s.history["place_id"].isin(position)]
    by_user = dict(tuple(history.groupby("reviewer_id")))
    queries = {}
    for user in sorted(s.relevant_any):
        rows = by_user.get(user)
        if rows is None or rows.empty:
            continue                                       # cannot build a query without history
        latest = rows[rows["posted_at"] == rows["posted_at"].max()]
        home = position[min(latest["place_id"])]           # tie on the date: smallest place_key
        seen = np.array(sorted({position[p] for p in rows["place_id"]}))
        profile = features.profile_from_history(model.features[[position[p] for p in rows["place_id"]]],
                                                rows["rating"].to_numpy(), model.vocab)
        allowed = np.ones(len(model.keys), dtype=bool)
        allowed[seen] = False
        queries[user] = _Query(
            distance=rank.haversine_km(model.lat[home], model.lng[home], model.lat, model.lng),
            match=(model.features @ profile).astype(np.float64),
            candidates=np.flatnonzero(allowed),
            relevant={position[p] for p in s.relevant.get(user, set()) if p in position},
            relevant_any={position[p] for p in s.relevant_any[user] if p in position},
        )
    return queries


def _weight_grid(step: float, model_system: bool, min_w_q: float = 0.0) -> list[dict]:
    """M: w_m in {0.25, 0.5, 0.75}, w_q >= min_w_q, w_q + w_d = 1 - w_m (9 sets; 6 with min_w_q = 0.25,
    C13, C18). B2: w_m = 0, w_q, w_d in {0.25, 0.5, 0.75} (3 sets)."""
    n = round(1 / step)
    grid = []
    for i, j in product(range(n + 1), repeat=2):
        w_m, w_q = i * step, j * step
        w_d = round(1 - w_m - w_q, 10)
        if w_d < -1e-9:
            continue
        if model_system and 0 < w_m < 1 and w_q >= min_w_q - 1e-9:
            grid.append({"w_m": w_m, "w_q": w_q, "w_d": w_d})
        if not model_system and w_m == 0 and 0 < w_q < 1 and 0 < w_d < 1:
            grid.append({"w_m": 0.0, "w_q": w_q, "w_d": w_d})
    return grid


def _ranked(model, q: _Query, weights: dict, quality_scores=None) -> np.ndarray:
    """Top K candidate indices for one user under one weight set."""
    q_scores = model.quality if quality_scores is None else quality_scores
    score = (weights["w_m"] * q.match + weights["w_q"] * q_scores
             + weights["w_d"] * rank.proximity(q.distance))
    return rank.top_k(q.candidates, K, -score)


def _lists(model, queries: dict, system: str, weights: dict | None, seed: int,
           quality_scores=None) -> dict[str, np.ndarray]:
    """The top K of every user for one system."""
    if system == "R":
        rng = np.random.default_rng(seed)                  # one generator, users in sorted order
        return {u: rng.permutation(q.candidates)[:K] for u, q in queries.items()}
    if system == "B1":
        popularity = {"w_m": 0.0, "w_q": 1.0, "w_d": 0.0}
        return {u: _ranked(model, q, popularity, quality_scores) for u, q in queries.items()}
    return {u: _ranked(model, q, weights, quality_scores) for u, q in queries.items()}


def _per_user(lists: dict, queries: dict, users: list, relevance: str) -> dict[str, np.ndarray]:
    out = {name: [] for name in ("precision@10", "recall@10", "ndcg@10")}
    for u in users:
        relevant = getattr(queries[u], relevance)
        out["precision@10"].append(precision_at_k(lists[u], relevant))
        out["recall@10"].append(recall_at_k(lists[u], relevant))
        out["ndcg@10"].append(ndcg_at_k(lists[u], relevant))
    return {name: np.array(values) for name, values in out.items()}


def _block(model, lists: dict, queries: dict, users: list, relevance: str, params: dict) -> tuple[dict, np.ndarray]:
    """The metrics block of one system (value + ci95 for each metric) and its per-user NDCG@10."""
    n_res, seed = params["n_resamples"], params["seed"]
    per_user = _per_user(lists, queries, users, relevance)
    block = {}
    for name, values in per_user.items():
        block[name] = {"value": _r(np.mean(values) if len(values) else 0.0),
                       "ci95": [_r(x) for x in bootstrap_ci(values, n_res, seed)]}
    user_lists = [lists[u] for u in users]
    # coverage is a property of ALL lists together: its interval comes from resampling users and
    # recomputing it on their lists (analysis A-8). A resample drawn with replacement holds only
    # ~63% distinct users, so its coverage is biased LOW (measured on real data: R 0.94 vs
    # resamples 0.82-0.84). The interval is therefore shifted by the measured bias
    # (mean of resamples - value) and clipped to 0..1 (implementation finding I-3).
    n_places = len(model.keys)
    value = coverage(user_lists, n_places)
    cover = np.array([coverage([user_lists[i] for i in row], n_places)
                      for row in _resample_indices(len(users), n_res, seed)] if users else [0.0])
    bias = float(cover.mean()) - value
    lo, hi = np.clip(np.percentile(cover, [2.5, 97.5]) - bias, 0.0, 1.0)
    # When almost every resample gives the same value (B1: the same 11 places for everyone), the
    # shift alone can move a zero-width interval just past the value: widen it to include the value.
    lo, hi = min(lo, value), max(hi, value)
    block["coverage"] = {"value": _r(value), "ci95": [_r(lo), _r(hi)]}
    unit = _unit_rows(model.features)
    div = np.array([_list_diversity(items, unit) for items in user_lists])
    div = div[~np.isnan(div)]
    block["diversity"] = {"value": _r(np.mean(div) if len(div) else 0.0),
                          "ci95": [_r(x) for x in bootstrap_ci(div, n_res, seed)]}
    venues = pd.Series(model.venues[np.concatenate(user_lists)] if user_lists else [], dtype=str)
    block["venue_share"] = {v: _r(s) for v, s in venues.value_counts(normalize=True).sort_index().items()}
    return block, per_user["ndcg@10"]


def _r(x) -> float:
    """Round for the JSON file: 6 decimals are plenty and keep the file readable."""
    return round(float(x), 6)


def _tune(model, queries: dict, grid: list[dict]) -> tuple[dict, list[dict]]:
    """Best weight set by mean NDCG@10 on the validation users; ties -> the first in grid order."""
    users = [u for u, q in queries.items() if q.relevant]
    results = []
    for weights in grid:
        ndcg = [ndcg_at_k(_ranked(model, queries[u], weights), queries[u].relevant) for u in users]
        results.append({**weights, "ndcg@10": _r(np.mean(ndcg) if ndcg else 0.0)})
    best = max(range(len(grid)), key=lambda i: (results[i]["ndcg@10"], -i))
    return grid[best], results


def run_evaluation(places: pd.DataFrame, reviews: pd.DataFrame, params: dict) -> dict:
    """Run the whole protocol of plan D7 and return the content of metrics.json (shape: tasks.md)."""
    if params["distance_scale_km"] != rank.DISTANCE_SCALE_KM:
        raise ValueError("distance_scale_km in params must match rank.DISTANCE_SCALE_KM")
    seed = params["seed"]
    places = places.sort_values("place_key", kind="stable").reset_index(drop=True)
    model = rank.from_places(places, min_name_df=params["min_name_df"],
                             max_name_df=params["max_name_df"])

    # 1. choose weights on VALIDATION (the test date is not even in this split)
    val_queries = _queries(model, split(reviews, "validation"))
    # C18: the PO keeps a minimum quality weight, so the model that is gated is the one served
    weights_m, tuning_m = _tune(model, val_queries,
                                _weight_grid(params["weight_step"], True, params["min_w_q"]))
    # shown in the report for transparency only (validation scores, never used to rank)
    free_m, _ = _tune(model, val_queries, _weight_grid(params["weight_step"], True))
    free_score = next(t["ndcg@10"] for t in _tune(model, val_queries, [free_m])[1])
    weights_b2, tuning_b2 = _tune(model, val_queries, _weight_grid(params["weight_step"], False))
    weights = {"R": None, "B1": None, "B2": weights_b2, "M": weights_m}

    # 2. evaluate every system once on TEST with the chosen weights
    test = split(reviews, "test")
    queries = _queries(model, test)
    users_any = sorted(queries)
    users = [u for u in users_any if queries[u].relevant]
    lists = {name: _lists(model, queries, name, w, seed) for name, w in weights.items()}

    systems, variant, ndcg = {}, {}, {}
    for name in weights:
        systems[name], ndcg[name] = _block(model, lists[name], queries, users, "relevant", params)
        variant[name], _ = _block(model, lists[name], queries, users_any, "relevant_any", params)
    ship = ship_decision(ndcg["M"], ndcg["B1"], params["n_resamples"], seed)

    # 3. sensitivity check (C2): quality from history reviews only, same weights
    hq = history_quality(places, test.history)
    sens_lists = {name: _lists(model, queries, name, weights[name], seed, hq) for name in ("B1", "M")}
    sensitivity, sens_ndcg = {}, {}
    for name, system_lists in sens_lists.items():
        sensitivity[name], sens_ndcg[name] = _block(model, system_lists, queries, users, "relevant", params)
    sens_ship = ship_decision(sens_ndcg["M"], sens_ndcg["B1"], params["n_resamples"], seed)

    return {
        "k": K,
        "users": {"test": len(users), "test_any": len(users_any),
                  "validation": sum(1 for q in val_queries.values() if q.relevant)},
        "weights": {"B2": weights_b2, "M": weights_m},
        "tuning": {"B2": tuning_b2, "M": tuning_m,
                   "M_unconstrained_best": {**free_m, "ndcg@10": free_score}},
        "systems": systems,
        "variant_any_rating": variant,
        "ship": {"shippable": ship["shippable"], "delta_ndcg@10": _r(ship["delta"]),
                 "ci95": [_r(x) for x in ship["ci95"]], "baseline": "B1"},
        "sensitivity": {**sensitivity,
                        "ship": {"shippable": sens_ship["shippable"],
                                 "delta_ndcg@10": _r(sens_ship["delta"]),
                                 "ci95": [_r(x) for x in sens_ship["ci95"]]}},
        # not the gate: does content add anything beyond popularity + distance? (plan D7)
        "m_vs_b2": _comparison(ship_decision(ndcg["M"], ndcg["B2"], params["n_resamples"], seed)),
    }


def _comparison(decision: dict) -> dict:
    return {"m_better": decision["shippable"], "delta_ndcg@10": _r(decision["delta"]),
            "ci95": [_r(x) for x in decision["ci95"]]}
