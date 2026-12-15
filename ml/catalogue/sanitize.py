"""CSV thô của công cụ thu thập -> snapshot không còn dữ liệu cá nhân.

Chỉ giữ những gì có trong DANH SÁCH CHO PHÉP: mọi thứ khác bị bỏ, nên nếu sau này nguồn dữ liệu
thêm một trường cá nhân mới thì nó cũng không thể lọt qua.
"""
import csv
import hashlib
import json
import re
from pathlib import Path

# Các cột không bao giờ được có trong snapshot quán.
PERSONAL_PLACE_COLUMNS = ("emails", "owner")
REVIEW_COLUMNS = ("user_reviews", "user_reviews_extended", "review_collection")

# Các trường review duy nhất được giữ. Bước làm sạch đổi posted_at_micros thành posted_at.
SNAPSHOT_REVIEW_COLUMNS = ("place_id", "review_id", "reviewer_id", "rating", "text",
                           "posted_at_micros", "language")

# Khoá JSON của công cụ thu thập (chữ thường, bỏ "_") -> tên cột của mình.
REVIEW_KEY_MAP = {
    "reviewid": "review_id",
    "rating": "rating",
    "description": "text",
    "postedatunixmicros": "posted_at_micros",
    "language": "language",
}
AUTHOR_URL_KEY = "authorurl"
CONTRIB_ID = re.compile(r"/contrib/(\d+)")  # https://www.google.com/maps/contrib/<digits>/...

csv.field_size_limit(2**31 - 1)  # ô review có thể rất dài


def normalise_key(key: str) -> str:
    """'AuthorURL', 'author_url' và 'authorUrl' đều thành 'authorurl'."""
    return key.replace("_", "").lower()


def reviewer_id_from_url(url: str) -> str:
    """Dãy số sau /contrib/ trong URL người viết, hoặc '' nếu không có."""
    match = CONTRIB_ID.search(url or "")
    return match.group(1) if match else ""


def parse_review_list(cell: str) -> list[dict]:
    """Ô user_reviews là một danh sách JSON. Nếu không đúng dạng thì coi như không có review."""
    try:
        items = json.loads(cell) if cell and cell.strip() else []
    except json.JSONDecodeError:
        return []
    return [item for item in items if isinstance(item, dict)] if isinstance(items, list) else []


def review_row(place_id: str, item: dict) -> dict:
    """Chỉ giữ các trường được phép của một review."""
    row = {column: "" for column in SNAPSHOT_REVIEW_COLUMNS}
    row["place_id"] = place_id
    for key, value in item.items():
        normalised = normalise_key(key)
        if normalised in REVIEW_KEY_MAP and value is not None:
            row[REVIEW_KEY_MAP[normalised]] = str(value)
        elif normalised == AUTHOR_URL_KEY:
            row["reviewer_id"] = reviewer_id_from_url(str(value))
    return row


def same_text_share(items: list[dict]) -> float | None:
    """Tỷ lệ review có Description trùng với text_original."""
    pairs = [(i.get("Description"), i.get("text_original")) for i in items if "text_original" in i]
    if not pairs:
        return None
    return sum(1 for d, o in pairs if d == o) / len(pairs)


def sha256_of(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()


def write_csv(path: Path, columns, rows) -> None:
    # UTF-8 không BOM, xuống dòng "\n", giống các file do bước làm sạch tạo ra.
    with path.open("w", encoding="utf-8", newline="") as f:
        writer = csv.DictWriter(f, fieldnames=list(columns), lineterminator="\n")
        writer.writeheader()
        writer.writerows(rows)


def sanitize_file(raw_path: Path, out_dir: Path) -> dict:
    """Tách raw_path thành out_dir/places.csv và out_dir/reviews.csv, rồi xoá raw_path.

    Trả về {"raw_sha256", "raw_bytes", "places_sha256", "reviews_sha256", "places", "reviews",
            "description_equals_original"} (giá trị cuối là tỷ lệ 0..1, hoặc None nếu không có review).
    """
    raw_path, out_dir = Path(raw_path), Path(out_dir)
    raw_sha256, raw_bytes = sha256_of(raw_path), raw_path.stat().st_size  # tính trước khi xoá file

    with raw_path.open(encoding="utf-8", newline="") as f:
        reader = csv.DictReader(f)
        header = list(reader.fieldnames or [])
        raw_rows = list(reader)

    dropped = set(PERSONAL_PLACE_COLUMNS) | set(REVIEW_COLUMNS)
    place_columns = [c for c in header if c not in dropped]
    places = [{c: r.get(c, "") for c in place_columns} for r in raw_rows]

    reviews, all_items = [], []
    for r in raw_rows:
        for column in ("user_reviews", "user_reviews_extended"):
            items = parse_review_list(r.get(column, ""))
            all_items.extend(items)
            reviews.extend(review_row(r.get("place_id", ""), item) for item in items)

    out_dir.mkdir(parents=True, exist_ok=True)
    write_csv(out_dir / "places.csv", place_columns, places)
    write_csv(out_dir / "reviews.csv", SNAPSHOT_REVIEW_COLUMNS, reviews)
    raw_path.unlink()  # không giữ file thô (có tên và ảnh của người viết)

    return {
        "raw_sha256": raw_sha256,
        "raw_bytes": raw_bytes,
        "places_sha256": sha256_of(out_dir / "places.csv"),
        "reviews_sha256": sha256_of(out_dir / "reviews.csv"),
        "places": len(places),
        "reviews": len(reviews),
        "description_equals_original": same_text_share(all_items),
    }
