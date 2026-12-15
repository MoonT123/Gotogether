"""Shared helpers for the spec 002 acceptance tests (imported by the test files: `from support import ...`).

Every value here is FAKE (example.invalid URLs, FAKE_ ids, "Quán Thử" names). No scraped data is
ever copied into the repo (NFR-2). The raw scraper format is built with the csv module instead of
being typed by hand, because its cells contain JSON with quotes and commas.
"""
import csv
import json
from pathlib import Path

from catalogue.clean import clean_snapshot

FIXTURES = Path(__file__).parent / "fixtures"
# tests/catalogue/support.py -> parents: [0] catalogue, [1] tests, [2] ml
# The data dictionary is committed next to the code (C21), so a fresh clone can run this test.
DICTIONARY_PATH = Path(__file__).resolve().parents[2] / "catalogue" / "DATA_DICTIONARY.md"

# The 32 columns of a places snapshot: the scraper's 37 minus the 5 below (pilot P-1, plan D5).
PLACE_COLUMNS = [
    "input_id", "link", "title", "category", "address", "open_hours", "popular_times", "website",
    "phone", "plus_code", "review_count", "review_rating", "reviews_per_rating", "latitude",
    "longitude", "cid", "status", "descriptions", "reviews_link", "thumbnail", "timezone",
    "price_range", "data_id", "street_view_url", "place_id", "images", "reservations",
    "order_online", "menu", "complete_address", "credit_cards_accepted", "about",
]
RAW_ONLY_COLUMNS = ["user_reviews", "user_reviews_extended", "review_collection", "emails", "owner"]
SNAPSHOT_REVIEW_COLUMNS = ["place_id", "review_id", "reviewer_id", "rating", "text",
                           "posted_at_micros", "language"]

CATALOGUE_COLUMNS = [
    "place_key", "place_id", "cid", "data_id", "name", "category", "venue", "cuisine_tags",
    "dietary_tags", "tags_from_name", "zone", "latitude", "longitude", "rating", "review_count",
    "reviews_per_rating", "address", "complete_address", "phone", "website", "open_hours", "link",
    "source", "scraped_at",
]
REVIEWS_COLUMNS = ["place_id", "review_id", "reviewer_id", "rating", "text", "posted_at", "language"]

# Fake personal values. The tests check that none of them leaks into a snapshot, output or report.
FAKE_REVIEWER_NAME = "Người Viết Giả Mạo"
FAKE_PICTURE_URL = "https://example.invalid/fake-profile-picture.png"
FAKE_PHOTO_URL = "https://example.invalid/fake-review-photo.jpg"
FAKE_EMAIL = "fake.owner@example.invalid"
FAKE_OWNER = "Chủ Quán Giả Mạo"
FAKE_OWNER_REPLY = "Phản hồi giả của chủ quán"
FAKE_CONTRIB_ID = "100000000000000000001"
FAKE_REVIEW_TEXT = "Món ăn giả để kiểm thử, rất ngon"
FAKE_SECRETS = [FAKE_REVIEWER_NAME, FAKE_PICTURE_URL, FAKE_PHOTO_URL, FAKE_EMAIL, FAKE_OWNER,
                FAKE_OWNER_REPLY]

POSTED_2026_01_01 = "1767225600000000"  # 2026-01-01T00:00:00Z in microseconds


def place(n: int, **overrides) -> dict:
    """A valid fake place inside test zone ZA. Override any column with keyword arguments."""
    row = {c: "" for c in PLACE_COLUMNS}
    row.update(
        input_id="q1",
        link=f"https://example.invalid/maps/place/{n}",
        title=f"Quán Thử {n}",
        category="Nhà hàng",
        address=f"{n} Đường Thử, Phường Thử",
        open_hours='{"Thứ Hai": ["08:00–22:00"]}',
        phone="0900000000",
        review_count="100",
        review_rating="4.500000",
        reviews_per_rating='{"1": 1, "2": 2, "3": 3, "4": 4, "5": 90}',
        latitude="10.05",
        longitude="106.05",
        cid=f"{n}000",
        data_id=f"0x0:0x{n}",
        place_id=f"FAKE_PID_{n}",
        complete_address='{"borough": "Phường Thử", "street": "Đường Thử", "city": "Thành phố Thử", '
                         '"postal_code": "", "state": "", "country": "VN"}',
        timezone="Asia/Ho_Chi_Minh",
    )
    row.update(overrides)
    return row


def review(place_id: str, n: int, **overrides) -> dict:
    """A valid fake review row of a snapshot reviews.csv."""
    row = {"place_id": place_id, "review_id": f"FAKE_RID_{n}", "reviewer_id": f"9000{n}",
           "rating": "5", "text": f"Đánh giá giả số {n}", "posted_at_micros": POSTED_2026_01_01,
           "language": "vi"}
    row.update(overrides)
    return row


def raw_review_json(n: int) -> dict:
    """One review object in the scraper's own JSON shape (keys seen in pilot B, P-22)."""
    return {
        "Name": FAKE_REVIEWER_NAME,
        "ProfilePicture": FAKE_PICTURE_URL,
        "Rating": 5,
        "Description": FAKE_REVIEW_TEXT,
        "Images": [FAKE_PHOTO_URL],
        "When": "1 tháng trước",
        "review_id": f"FAKE_RAW_RID_{n}",
        "source": "Google",
        "rating_scale": 5,
        "rating_float": 5.0,
        "author_url": f"https://www.google.com/maps/contrib/{FAKE_CONTRIB_ID}/reviews?hl=vi",
        "posted_at_unix_micros": int(POSTED_2026_01_01),
        "updated_at_unix_micros": int(POSTED_2026_01_01),
        "language": "vi",
        "translated_lang": "",
        "text_original": FAKE_REVIEW_TEXT,
        "text_translated": "",
        "published_at": "2026-01-01",
        "reply_text_original": FAKE_OWNER_REPLY,
        "reply_language": "vi",
    }


def raw_row(n: int) -> dict:
    """A place row in the scraper's raw 37-column format, with fake personal data filled in."""
    row = place(n)
    row["user_reviews"] = json.dumps([raw_review_json(10 * n + 1), raw_review_json(10 * n + 2)],
                                     ensure_ascii=False)
    row["user_reviews_extended"] = ""
    row["review_collection"] = ""
    row["emails"] = json.dumps([FAKE_EMAIL])
    row["owner"] = json.dumps({"id": "FAKE_OWNER_ID", "name": FAKE_OWNER,
                               "link": "https://example.invalid/owner"}, ensure_ascii=False)
    return row


def write_csv(path: Path, columns: list[str], rows: list[dict]) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    with path.open("w", encoding="utf-8", newline="") as f:
        writer = csv.DictWriter(f, fieldnames=columns, extrasaction="ignore")
        writer.writeheader()
        writer.writerows(rows)


def write_raw(path: Path, rows: list[dict]) -> None:
    write_csv(path, PLACE_COLUMNS + RAW_ONLY_COLUMNS, rows)


def make_snapshot(root: Path, places: list[dict], reviews: list[dict], *, date: str = "2026-01-15",
                  zone: str = "ZA", place_columns: list[str] | None = None,
                  review_columns: list[str] | None = None) -> Path:
    """Write <root>/<date>/<zone>/places.csv and reviews.csv; return the snapshot dir <root>/<date>.
    Call it again with another zone to add a second zone folder to the same snapshot."""
    zone_dir = root / date / zone
    write_csv(zone_dir / "places.csv", place_columns or PLACE_COLUMNS, places)
    write_csv(zone_dir / "reviews.csv", review_columns or SNAPSHOT_REVIEW_COLUMNS, reviews)
    return root / date


def run_clean(snapshot_dir: Path, tmp_path: Path, out_name: str = "out") -> tuple[dict, Path, Path]:
    """Run the cleaner with the test zones and mappings. Returns (numbers, out_dir, report_path)."""
    out_dir = tmp_path / out_name
    report_path = tmp_path / f"{out_name}-report.md"
    numbers = clean_snapshot(
        snapshot_dir, out_dir,
        zones_path=FIXTURES / "zones_test.json",
        categories_path=FIXTURES / "categories_test.csv",
        keywords_path=FIXTURES / "name_keywords_test.csv",
        report_path=report_path,
    )
    return numbers, out_dir, report_path


def read_csv(path: Path) -> tuple[list[str], list[dict]]:
    with path.open(encoding="utf-8", newline="") as f:
        reader = csv.DictReader(f)
        rows = list(reader)
        return list(reader.fieldnames or []), rows


def all_text(folder: Path) -> str:
    """Every file under folder, as one string (for leak checks)."""
    return "\n".join(p.read_text(encoding="utf-8") for p in sorted(folder.rglob("*")) if p.is_file())


def dictionary_columns(markdown: str) -> dict[str, list[str]]:
    """Parse data-dictionary.md: for each '## <file>' section, the `names` in the first table column."""
    sections: dict[str, list[str]] = {}
    current = None
    for line in markdown.splitlines():
        if line.startswith("## "):
            current = line[3:].strip()
            sections[current] = []
        elif current and line.startswith("| `"):
            sections[current].append(line.split("`")[1])
    return sections
