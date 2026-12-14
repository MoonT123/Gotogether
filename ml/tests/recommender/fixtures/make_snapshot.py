"""Generate the FAKE snapshot used by the spec 003 tests: fixtures/snapshot/{catalogue,reviews}.csv.

Run from ml/:  python tests/recommender/fixtures/make_snapshot.py
Every value is invented (fake-place-NN keys, rv-fake-NNN reviewers, example.invalid links). The
columns are the real spec 002 columns, so the loader is tested on the real format. A fixed seed
makes the output identical on every run; the CSVs are committed next to this script.

What the data contains, on purpose:
- 40 places (20 cafes, 20 restaurants) within ~3 km; 4 cafes named "Highlands ..." (a name word);
  3 places without rating (review_count 0); some places with empty tags; multi-tag cells ("a;b").
- 12 fake reviewers with 2-4 review dates each, one reviewer whose latest date has two reviews
  (rated 5 and 2), one reviewer with a single date, one review with an empty reviewer ID and one
  review with no rating. A reviewer never reviews the same place twice (one review per place).
"""
import csv
from pathlib import Path

import numpy as np

OUT = Path(__file__).parent / "snapshot"
RNG = np.random.default_rng(20261210)

CATALOGUE_COLUMNS = [
    "place_key", "place_id", "cid", "data_id", "name", "category", "venue", "cuisine_tags",
    "dietary_tags", "tags_from_name", "zone", "latitude", "longitude", "rating", "review_count",
    "reviews_per_rating", "address", "complete_address", "phone", "website", "open_hours", "link",
    "source", "scraped_at",
]
REVIEW_COLUMNS = ["place_id", "review_id", "reviewer_id", "rating", "text", "posted_at", "language"]

# (name, venue, category, cuisine_tags, dietary_tags, tags_from_name)
CAFES = [
    ("Highlands Thử Một", "café", "Quán cà phê", "", "", ""),
    ("Highlands Thử Hai", "café", "Quán cà phê", "", "", ""),
    ("Highlands Thử Ba", "café", "Quán cà phê", "", "", ""),
    ("Highlands Thử Bốn", "café", "Quán cà phê", "", "", ""),
    ("Mây Giả Cà Phê Sáng", "café", "Quán cà phê", "", "", ""),
    ("Mây Giả Cà Phê Chiều", "café", "Quán cà phê", "", "", ""),
    ("Mây Giả Cà Phê Tối", "café", "Quán cà phê", "", "", ""),
    ("Trà Sữa Giả Mộc", "café", "Quán trà sữa", "", "", "trà sữa"),
    ("Trà Sữa Giả Lá", "café", "Quán trà sữa", "", "", "trà sữa"),
    ("Cà Phê Chay Giả", "café", "Quán cà phê", "", "chay", "chay"),
]
CAFES += [(f"Góc Giả Số {i}", "café", "Quán cà phê", "", "", "") for i in range(11, 21)]
RESTAURANTS = [
    ("Phở Giả Gió", "restaurant", "Nhà hàng phở", "phở", "", "phở"),
    ("Phở Giả Mưa", "restaurant", "Nhà hàng phở", "phở", "", "phở"),
    ("Phở Giả Nắng", "restaurant", "Nhà hàng phở", "phở", "", "phở"),
    ("Lẩu Nướng Giả Đỏ", "restaurant", "Quán lẩu", "lẩu;nướng", "", "lẩu;nướng"),
    ("Lẩu Giả Xanh", "restaurant", "Quán lẩu", "lẩu", "", "lẩu"),
    ("Sushi Giả Kaze", "restaurant", "Nhà hàng Nhật Bản", "japanese", "", ""),
    ("Sushi Giả Yuki", "restaurant", "Nhà hàng Nhật Bản", "japanese", "", ""),
    ("BBQ Giả Seoul", "restaurant", "Nhà hàng Hàn Quốc", "korean;nướng", "", "nướng"),
    ("Cơm Chay Giả An", "restaurant", "Nhà hàng chay", "", "chay", "chay;cơm"),
    ("Cơm Chay Giả Lạc", "restaurant", "Nhà hàng chay", "", "chay", "chay;cơm"),
    ("Hải Sản Giả Biển", "restaurant", "Nhà hàng hải sản", "hải sản", "", "hải sản"),
    ("Hải Sản Giả Sóng", "restaurant", "Nhà hàng hải sản", "hải sản", "", "hải sản"),
    ("Bún Giả Huế", "restaurant", "Nhà hàng", "bún", "", "bún"),
    ("Bún Giả Chả", "restaurant", "Nhà hàng", "bún", "", "bún"),
]
RESTAURANTS += [(f"Nhà Hàng Giả Số {i}", "restaurant", "Nhà hàng", "", "", "") for i in range(35, 41)]


def make_places() -> list[dict]:
    rows = []
    for i, (name, venue, category, cuisine, dietary, from_name) in enumerate(CAFES + RESTAURANTS, start=1):
        key = f"fake-place-{i:02d}"
        unrated = i in (12, 17, 38)   # three places without rating (C8)
        rows.append({
            "place_key": key, "place_id": key, "cid": str(9000000000000000000 + i),
            "data_id": f"0xfake{i:02d}:0xfake", "name": name, "category": category, "venue": venue,
            "cuisine_tags": cuisine, "dietary_tags": dietary, "tags_from_name": from_name, "zone": "Z1",
            # ~3 km x 3 km around a fake centre
            "latitude": f"{10.7600 + RNG.uniform(0, 0.027):.7f}",
            "longitude": f"{106.6900 + RNG.uniform(0, 0.027):.7f}",
            "rating": "" if unrated else f"{RNG.choice([3.6, 4.0, 4.2, 4.4, 4.5, 4.6, 4.8, 5.0]):.1f}",
            "review_count": "0" if unrated else str(int(RNG.integers(1, 900))),
            "reviews_per_rating": "{}", "address": f"{i} Đường Giả, Quận Thử",
            "complete_address": "{}", "phone": "", "website": "https://example.invalid",
            "open_hours": "{}", "link": f"https://example.invalid/{key}", "source": "fixture",
            "scraped_at": "2026-12-09",
        })
    return rows


def make_reviews(n_places: int) -> list[dict]:
    rows = []
    keys = [f"fake-place-{i:02d}" for i in range(1, n_places + 1)]
    dates = ["2025-01-10", "2025-03-15", "2025-06-20", "2025-09-25", "2025-12-30"]

    def add(reviewer, place, rating, date):
        n = len(rows) + 1
        rows.append({"place_id": place, "review_id": f"fake-review-{n:03d}", "reviewer_id": reviewer,
                     "rating": rating, "text": f"fake review text {n:03d}", "posted_at": date,
                     "language": "vi"})

    # rv-fake-001..010: 2-4 dates, 1-2 places per date, mostly good ratings
    for r in range(1, 11):
        reviewer = f"rv-fake-{r:03d}"
        n_dates = 2 + r % 3                                  # 2, 3 or 4 dates
        chosen_dates = sorted(RNG.choice(dates, size=n_dates, replace=False))
        places = iter(RNG.permutation(keys))                 # never the same place twice
        for d in chosen_dates:
            for _ in range(1 + int(RNG.integers(0, 2))):
                add(reviewer, next(places), str(int(RNG.choice([2, 3, 4, 5, 5, 5]))), d)
    # rv-fake-011: everything on one date -> not evaluated (C6)
    add("rv-fake-011", keys[0], "5", "2025-05-05")
    add("rv-fake-011", keys[1], "4", "2025-05-05")
    # rv-fake-012: latest date has a 5 and a 2 -> both held out, only the 5 is relevant (AC-10)
    add("rv-fake-012", keys[2], "4", "2025-02-02")
    add("rv-fake-012", keys[3], "5", "2025-04-04")
    add("rv-fake-012", keys[4], "5", "2025-08-08")
    add("rv-fake-012", keys[5], "2", "2025-08-08")
    # dropped before splitting (analysis A-5)
    add("", keys[6], "5", "2025-07-07")
    add("rv-fake-013", keys[7], "", "2025-07-07")
    add("rv-fake-013", keys[8], "4", "2025-01-01")
    return rows


def write(path: Path, columns: list[str], rows: list[dict]) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    # newline="" + lineterminator="\n": the same bytes on Windows and Linux
    with path.open("w", encoding="utf-8", newline="") as f:
        writer = csv.DictWriter(f, fieldnames=columns, lineterminator="\n")
        writer.writeheader()
        writer.writerows(rows)


if __name__ == "__main__":
    places = make_places()
    write(OUT / "catalogue.csv", CATALOGUE_COLUMNS, places)
    write(OUT / "reviews.csv", REVIEW_COLUMNS, make_reviews(len(places)))
    print("wrote", OUT)
