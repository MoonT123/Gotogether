"""AC-14 (NFR-2, C9, C17): p95 of 100 recommend calls <= 50 ms on a catalogue of the full size.

The real catalogue is local only (the repo is public), so this test builds a SYNTHETIC catalogue of
the same size (5,173 places), inside the real bounding box, with at least as many features as the
real one (36 tags + 120 categories + 1,005 name words = 1,161, measured 2026-12-10; analysis A-6).
The real version is timed again in task T-24. One warm-up call is not counted.
"""
import time

import numpy as np
import pandas as pd

from recommender import rank
from recommender.data import PLACE_COLUMNS

N_PLACES = 5173
REAL_FEATURE_COUNT = 1161
LAT_RANGE = (10.322893, 11.0)        # bounding box of the 2026-12-09 catalogue
LNG_RANGE = (106.600103, 107.106508)
TAGS = ["phở", "bún", "cơm", "lẩu", "nướng", "japanese", "korean", "hải sản", "chay", "café",
        "trà sữa", "bánh mì", "pizza", "steak", "dimsum", "thai", "ốc", "gà", "bò", "dê"]


def letters(i: int) -> str:
    """0 -> "aaa", 1 -> "aab", ...: name words must be letters only (digits are dropped from names)."""
    return "".join(chr(ord("a") + (i // 26 ** p) % 26) for p in (2, 1, 0))


def synthetic_catalogue(seed: int = 42) -> pd.DataFrame:
    rng = np.random.default_rng(seed)
    words = [f"w{letters(i)}" for i in range(1300)]              # ~12 names each: kept as features
    categories = [f"Loại giả {i:03d}" for i in range(120)]
    rows = []
    for i in range(N_PLACES):
        tag_list = list(rng.choice(TAGS, size=int(rng.integers(0, 3)), replace=False))
        rated = rng.random() > 0.185                             # ~18.5% unrated, like the real data
        rows.append({
            "place_key": f"syn-{i:05d}",
            "name": " ".join(rng.choice(words, size=3, replace=False)),
            "category": categories[int(rng.integers(0, 120))],
            "venue": "café" if rng.random() < 0.54 else "restaurant",
            "cuisine_tags": ";".join(tag_list),
            "dietary_tags": "",
            "tags_from_name": "",
            "latitude": rng.uniform(*LAT_RANGE),
            "longitude": rng.uniform(*LNG_RANGE),
            "rating": round(float(rng.uniform(3.0, 5.0)), 1) if rated else float("nan"),
            "review_count": int(rng.integers(1, 3000)) if rated else 0,
            "address": f"{i} Đường Giả",
        })
    return pd.DataFrame(rows, columns=list(PLACE_COLUMNS))


def test_ac14_p95_recommend_latency_is_at_most_50_ms():
    model = rank.from_places(synthetic_catalogue())
    assert len(model.keys) == N_PLACES
    assert model.features.shape[1] >= REAL_FEATURE_COUNT        # not easier than the real catalogue

    rng = np.random.default_rng(42)
    calls = [dict(lat=float(rng.uniform(*LAT_RANGE)), lng=float(rng.uniform(*LNG_RANGE)),
                  radius_km=float(rng.uniform(0.5, 20.0)), k=int(rng.integers(1, 51)),
                  preferences=list(rng.choice(TAGS, size=int(rng.integers(0, 4)), replace=False)))
             for _ in range(100)]

    rank.recommend(model, **calls[0])                            # warm-up, not timed
    timings = []
    for call in calls:
        start = time.perf_counter()
        rank.recommend(model, **call)
        timings.append(time.perf_counter() - start)
    p95 = float(np.percentile(timings, 95))
    print(f"p95 = {p95 * 1000:.2f} ms over {len(timings)} calls")
    assert p95 <= 0.050
