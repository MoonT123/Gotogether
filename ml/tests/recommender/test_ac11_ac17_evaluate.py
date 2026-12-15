"""AC-11 (FR-7, NFR-6): metrics for the model and the baselines, with user counts and an uncertainty
range per metric.  AC-17 (FR-10, C15): the paired-bootstrap ship rule.

The metric values are checked on hand-computed examples first, so the definitions are pinned down.
"""
import math

import numpy as np
import pytest

from rec_support import SNAPSHOT
from recommender import evaluate
from recommender.data import load_snapshot
from recommender.train import DEFAULT_PARAMS

METRICS = ("precision@10", "recall@10", "ndcg@10", "coverage", "diversity")
SYSTEMS = ("R", "B1", "B2", "M")


def test_ac11_metric_definitions_on_hand_computed_lists():
    ranked = ["a", "b", "c"]
    assert evaluate.precision_at_k(ranked, {"b"}, k=10) == pytest.approx(1 / 10)
    assert evaluate.recall_at_k(ranked, {"b", "z"}, k=10) == pytest.approx(1 / 2)
    assert evaluate.ndcg_at_k(ranked, {"b"}, k=10) == pytest.approx(1 / math.log2(3))
    # two hits at ranks 1 and 3: DCG = 1 + 1/log2(4); ideal = 1 + 1/log2(3)
    assert evaluate.ndcg_at_k(ranked, {"a", "c"}, k=10) == pytest.approx(1.5 / (1 + 1 / math.log2(3)))
    assert evaluate.ndcg_at_k(ranked, {"z"}, k=10) == 0.0
    assert evaluate.coverage([["a", "b"], ["b", "c"]], n_places=4) == pytest.approx(0.75)
    unit = np.eye(3, dtype=np.float32)
    assert evaluate.diversity([[0, 1]], unit) == pytest.approx(1.0)            # orthogonal
    assert evaluate.diversity([[0, 0]], unit) == pytest.approx(0.0)            # identical


def test_ac11_bootstrap_is_seeded_and_brackets_constant_values():
    assert evaluate.bootstrap_ci([0.5] * 20) == pytest.approx((0.5, 0.5))
    values = np.linspace(0, 1, 50)
    assert evaluate.bootstrap_ci(values) == evaluate.bootstrap_ci(values)   # same seed, same answer


def test_ac11_metrics_file_shape_on_the_fixture():
    snap = load_snapshot(SNAPSHOT)
    metrics = evaluate.run_evaluation(snap.places, snap.reviews, DEFAULT_PARAMS)
    assert metrics["k"] == 10
    for split_name in ("test", "test_any", "validation"):
        assert isinstance(metrics["users"][split_name], int) and metrics["users"][split_name] > 0
    for block in (metrics["systems"], metrics["variant_any_rating"]):
        assert set(SYSTEMS) <= set(block)
        for system in SYSTEMS:
            for name in METRICS:
                entry = block[system][name]
                lo, hi = entry["ci95"]
                assert 0.0 <= lo <= hi <= 1.0
                assert 0.0 <= entry["value"] <= 1.0
            assert "venue_share" in block[system]
    assert {"w_m", "w_q", "w_d"} <= set(metrics["weights"]["M"])
    assert metrics["weights"]["M"]["w_m"] >= 0.25                      # C13
    assert metrics["weights"]["B2"]["w_m"] == 0.0
    assert set(metrics["ship"]) >= {"shippable", "delta_ndcg@10", "ci95"}
    assert set(metrics["sensitivity"]) >= {"B1", "M"}


def test_ac17_interval_above_zero_is_shippable():
    rng = np.random.default_rng(1)
    baseline = rng.uniform(0, 0.5, size=60)
    model = baseline + 0.2 + rng.uniform(-0.05, 0.05, size=60)        # clearly better for everyone
    decision = evaluate.ship_decision(model, baseline)
    assert decision["shippable"] is True
    assert decision["ci95"][0] > 0
    assert decision["delta"] == pytest.approx(float(np.mean(model - baseline)))


def test_ac17_interval_including_zero_is_not_shippable():
    baseline = np.full(60, 0.3)
    model = baseline + np.tile([0.1, -0.1], 30)                         # better for half, worse for half
    decision = evaluate.ship_decision(model, baseline)
    assert decision["shippable"] is False
    lo, hi = decision["ci95"]
    assert lo <= 0 <= hi
