"""Shared helpers for the spec 003 tests (imported as `from rec_support import ...`).

Named rec_support (not support) because tests/catalogue/support.py exists and pytest puts both test
folders on sys.path: two modules called `support` would clash.

Every value here is FAKE. Distances are built by moving along a meridian (same longitude): there
the great-circle distance is exactly EARTH_RADIUS_KM * (latitude difference in radians), so a place
"0.5 km north" is 0.5 km away up to float rounding.
"""
import math
from pathlib import Path

import pandas as pd

from recommender.data import PLACE_COLUMNS

FIXTURES = Path(__file__).parent / "fixtures"
SNAPSHOT = FIXTURES / "snapshot"
ML_DIR = Path(__file__).resolve().parents[2]   # tests/recommender/rec_support.py -> ml/

EARTH_RADIUS_KM = 6371.0
BASE_LAT, BASE_LNG = 10.7700, 106.7000


def north_of(lat: float, km: float) -> float:
    """The latitude `km` kilometres north of `lat` on the same meridian."""
    return lat + math.degrees(km / EARTH_RADIUS_KM)


def place(key: str, *, km_north: float = 0.0, venue: str = "restaurant", category: str = "Nhà hàng",
          cuisine: str = "", dietary: str = "", from_name: str = "", name: str | None = None,
          rating: float | None = 4.5, review_count: int = 100) -> dict:
    """One fake catalogue row with the PLACE_COLUMNS of spec 003."""
    return {
        "place_key": key,
        "name": name if name is not None else f"Quán Giả {key}",
        "category": category,
        "venue": venue,
        "cuisine_tags": cuisine,
        "dietary_tags": dietary,
        "tags_from_name": from_name,
        "latitude": north_of(BASE_LAT, km_north),
        "longitude": BASE_LNG,
        "rating": rating if rating is not None else float("nan"),
        "review_count": review_count if rating is not None else 0,
        "address": f"{key} Đường Giả",
    }


def fillers(n: int, *, km_north: float = 30.0) -> list[dict]:
    """n far-away restaurants with no tags, so a small catalogue has realistic name-word frequencies.

    Their names share the words "lấp" and "chỗ", which are in more than 10% of names and are
    therefore dropped as too common (analysis A-4).
    """
    return [place(f"zz-filler-{i:02d}", km_north=km_north + i, name=f"Lấp Chỗ {i:02d}",
                  category="Chỗ trống giả") for i in range(n)]


def catalogue(rows: list[dict]) -> pd.DataFrame:
    """A DataFrame with exactly PLACE_COLUMNS, in that order."""
    return pd.DataFrame(rows, columns=list(PLACE_COLUMNS))


def keys(hits) -> list[str]:
    return [h.place_key for h in hits]
