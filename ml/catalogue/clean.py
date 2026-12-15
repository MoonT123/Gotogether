"""Làm sạch một snapshot thành bảng danh mục quán và bảng review.

Dòng lệnh, chạy từ ml/:
    python -m catalogue.clean data/external/gmaps/<YYYY-MM-DD>
    python -m catalogue.clean <snapshot_dir> --out-dir <dir> --report <file.md>

Mọi thứ được kiểm tra và tính trong bộ nhớ trước; file chỉ được ghi ở bước cuối cùng, nên một
snapshot không qua kiểm tra sẽ không để lại file nào.
"""
import argparse
import sys
from collections import Counter
from datetime import date
from pathlib import Path

import pandas as pd

from catalogue import rules
from catalogue.report import render_report
from catalogue.sanitize import write_csv

CATALOGUE_DIR = Path(__file__).resolve().parent
ML_DIR = CATALOGUE_DIR.parent
SOURCE = "google_maps_scrape"  # nguồn dữ liệu, ghi vào mỗi dòng

CATALOGUE_COLUMNS = [
    "place_key", "place_id", "cid", "data_id", "name", "category", "venue", "cuisine_tags",
    "dietary_tags", "tags_from_name", "zone", "latitude", "longitude", "rating", "review_count",
    "reviews_per_rating", "address", "complete_address", "phone", "website", "open_hours", "link",
    "source", "scraped_at",
]
AS_IS_COLUMNS = ["reviews_per_rating", "address", "complete_address", "phone", "website",
                 "open_hours", "link"]  # giữ nguyên, không có quy tắc kiểm tra


# ---------- đọc dữ liệu ----------

def snapshot_date(name: str) -> str:
    """Thư mục snapshot tên YYYY-MM-DD, trở thành scraped_at. Tên khác thì dừng."""
    try:
        return date.fromisoformat(name).isoformat()
    except ValueError:
        raise rules.SnapshotError(f"snapshot folder must be named YYYY-MM-DD, got {name!r}") from None


def read_table(path: Path) -> pd.DataFrame:
    """Đọc mọi ô dưới dạng chữ. keep_default_na=False: "", "NaN", "null" giữ là chữ, không thành NaN."""
    try:
        return pd.read_csv(path, dtype=str, keep_default_na=False, encoding="utf-8")
    except pd.errors.EmptyDataError:
        raise rules.SnapshotError(f"{path}: empty file (not even a header)") from None


def read_snapshot(snapshot_dir: Path) -> tuple[str, pd.DataFrame, pd.DataFrame]:
    """Kiểm tra và đọc mọi <zone>/places.csv và reviews.csv. Trả về (scraped_at, places, reviews).

    Kiểm tra MỌI khu vực trước khi trả về: cột cá nhân trước, rồi tới cấu trúc.
    Chỉ giữ các cột mà bước làm sạch cần đọc.
    """
    scraped_at = snapshot_date(snapshot_dir.name)
    zone_dirs = sorted(p for p in snapshot_dir.iterdir() if p.is_dir() and not p.name.startswith("."))
    if not zone_dirs:
        raise rules.SnapshotError(f"{snapshot_dir}: no zone folders")

    places, reviews = [], []
    for zone_dir in zone_dirs:
        where = f"{snapshot_dir.name}/{zone_dir.name}"
        for name in ("places.csv", "reviews.csv"):
            if not (zone_dir / name).is_file():
                raise rules.SnapshotError(f"{where}: missing {name}")
        zone_places = read_table(zone_dir / "places.csv")
        zone_reviews = read_table(zone_dir / "reviews.csv")
        rules.refuse_personal_columns(where, zone_places.columns, zone_reviews.columns)
        rules.check_structure(where, zone_places.columns, zone_reviews.columns)
        places.append(zone_places[list(rules.REQUIRED_PLACE_COLUMNS)])
        reviews.append(zone_reviews[list(rules.REQUIRED_REVIEW_COLUMNS)])
    return scraped_at, pd.concat(places, ignore_index=True), pd.concat(reviews, ignore_index=True)


def sort_by_content(table: pd.DataFrame) -> pd.DataFrame:
    """Sắp xếp các dòng theo mọi cột. Kết quả không phụ thuộc thứ tự dòng của công cụ thu thập hay
    thư mục khu vực nào đọc trước: khi loại trùng, lần chạy nào cũng giữ cùng một bản."""
    return table.sort_values(list(table.columns), kind="stable", ignore_index=True)


# ---------- định dạng (định dạng cố định, giá trị thiếu = ô trống) ----------

def fmt(value, spec: str = "") -> str:
    return "" if value is None else format(value, spec)


def catalogue_row(r: dict, rating, count, name_tags: str, scraped_at: str) -> dict:
    row = {
        "place_key": r["place_key"],
        "place_id": rules.text(r["place_id"]), "cid": rules.text(r["cid"]),
        "data_id": rules.text(r["data_id"]),
        "name": rules.text(r["title"]), "category": rules.text(r["category"]),
        "venue": r["venue"], "cuisine_tags": r["cuisine_tags"], "dietary_tags": r["dietary_tags"],
        "tags_from_name": name_tags, "zone": r["zone"],
        "latitude": fmt(r["latitude"], ".7f"), "longitude": fmt(r["longitude"], ".7f"),
        "rating": fmt(rating, ".1f"), "review_count": fmt(count, "d"),
        "source": SOURCE, "scraped_at": scraped_at,
    }
    row.update({column: r[column] for column in AS_IS_COLUMNS})
    return {column: row[column] for column in CATALOGUE_COLUMNS}  # thứ tự cột cố định


def review_row(r: dict) -> dict:
    return {"place_id": rules.text(r["place_id"]), "review_id": r["review_id"],
            "reviewer_id": rules.text(r["reviewer_id"]), "rating": fmt(r["rating"], "d"),
            "text": r["text"], "posted_at": fmt(r["posted_at"]), "language": rules.text(r["language"])}


# ---------- số liệu báo cáo không thuộc riêng một quy tắc ----------

def tag_counts(cells) -> dict[str, int]:
    """Ô "a;b" -> {tag: số quán}, nhiều nhất trước, hoà thì theo bảng chữ cái (luôn cùng thứ tự)."""
    counts = Counter(tag for cell in cells for tag in cell.split(";") if tag)
    return dict(sorted(counts.items(), key=lambda item: (-item[1], item[0])))


def five_numbers(values: list) -> dict | None:
    """min, 25%, trung vị, 75%, max của các giá trị không thiếu (None nếu không có giá trị nào)."""
    present = pd.Series([v for v in values if v is not None], dtype=float)
    if present.empty:
        return None
    q = present.quantile([0, 0.25, 0.5, 0.75, 1]).round(2).tolist()
    return dict(zip(["min", "p25", "median", "p75", "max"], q))


RATING_BANDS = [("1.0-2.9", 1.0, 3.0), ("3.0-3.9", 3.0, 4.0), ("4.0-4.4", 4.0, 4.5),
                ("4.5-5.0", 4.5, 5.01)]


def rating_bands(ratings: list) -> dict[str, int]:
    bands = {label: sum(1 for r in ratings if r is not None and low <= r < high)
             for label, low, high in RATING_BANDS}
    bands["missing"] = sum(1 for r in ratings if r is None)
    return bands


# ---------- quy trình chính ----------

def clean_snapshot(snapshot_dir: Path, out_dir: Path, *, zones_path: Path, categories_path: Path,
                   keywords_path: Path, report_path: Path) -> dict:
    """Đọc mọi <snapshot_dir>/<zone>/places.csv và reviews.csv; ghi out_dir/catalogue.csv,
    out_dir/reviews.csv và báo cáo Markdown ở report_path; trả về số liệu của báo cáo.

    Tên snapshot_dir phải là ngày YYYY-MM-DD: nó trở thành scraped_at.
    Báo rules.SnapshotError (và không ghi gì) nếu sai cấu trúc hoặc có cột cá nhân.
    """
    snapshot_dir, out_dir, report_path = Path(snapshot_dir), Path(out_dir), Path(report_path)

    # 0. Đọc file cấu hình trước: file hỏng sẽ báo lỗi ngay, trước khi làm gì khác.
    zones = rules.load_zones(zones_path)
    categories = rules.load_categories(categories_path)
    keywords = rules.load_keywords(keywords_path)

    # 1-2. Kiểm tra và đọc dữ liệu.
    scraped_at, places, reviews = read_snapshot(snapshot_dir)
    places, reviews = sort_by_content(places), sort_by_content(reviews)

    # 3-5. Lọc dòng theo thứ tự. Mỗi bước trả về (dòng giữ lại, {lý do: số dòng bị bỏ}).
    removed = {}
    kept, counts = rules.dedupe(places)
    removed |= counts                       # gộp dict: thêm no_key, duplicate
    kept, counts = rules.filter_area(kept, zones)
    removed |= counts                       # no_name, bad_coordinates, outside_zones
    kept, counts, unmapped = rules.map_category(kept, categories)
    removed |= counts                       # category_drop, category_unmapped

    # 6-7. Giá trị: đọc rating / số review (sai -> thiếu, có đếm), tag từ tên quán.
    ratings = [rules.parse_rating(v) for v in kept["review_rating"]]
    review_counts = [rules.parse_review_count(v) for v in kept["review_count"]]
    name_tags = [rules.tags_from_name(n, keywords) for n in kept["title"]]

    # 8. Dòng đầu ra kèm cột nguồn gốc, sắp theo place_key (duy nhất).
    rows = [catalogue_row(r, rating, count, tags, scraped_at)
            for r, rating, count, tags in zip(kept.to_dict("records"), ratings, review_counts, name_tags)]
    rows.sort(key=lambda row: row["place_key"])

    # 9. Chỉ giữ review của các quán được giữ.
    kept_place_ids = {row["place_id"] for row in rows if row["place_id"]}
    out_reviews, reviews_removed, reviews_invalid = rules.clean_reviews(reviews, kept_place_ids)
    review_rows = sorted((review_row(r) for r in out_reviews.to_dict("records")),
                         key=lambda row: (row["place_id"], row["review_id"]))
    per_place = Counter(row["place_id"] for row in review_rows)

    numbers = {
        "scraped_at": scraped_at,
        "places_in": len(places),
        "places_out": len(rows),
        "removed": removed,
        "per_zone": dict(sorted(Counter(row["zone"] for row in rows).items())),
        "unmapped_categories": unmapped,
        "invalid": {"rating": rules.count_invalid(kept["review_rating"], ratings),
                    "review_count": rules.count_invalid(kept["review_count"], review_counts)},
        "missing": {c: sum(1 for row in rows if row[c] == "") for c in CATALOGUE_COLUMNS},
        "share_with_cuisine_tag": (round(sum(1 for row in rows if row["cuisine_tags"]) / len(rows), 4)
                                   if rows else None),
        "distributions": {
            "rating": rating_bands(ratings),
            "review_count": five_numbers(review_counts),
            "venue": tag_counts(row["venue"] for row in rows),
            "cuisine_tags": tag_counts(row["cuisine_tags"] for row in rows),
            "dietary_tags": tag_counts(row["dietary_tags"] for row in rows),
            "tags_from_name": tag_counts(row["tags_from_name"] for row in rows),
        },
        "reviews_in": len(reviews),
        "reviews_out": len(review_rows),
        "reviews_removed": reviews_removed,
        "reviews_invalid": reviews_invalid,
        **rules.reviewer_stats(out_reviews),   # reviewers, reviewers_2plus
        "reviews_per_place": five_numbers([per_place.get(row["place_id"], 0) for row in rows]),
    }
    report = render_report(numbers)

    # Chỉ ghi file lúc này: mọi bước ở trên đã thành công.
    out_dir.mkdir(parents=True, exist_ok=True)
    write_csv(out_dir / "catalogue.csv", CATALOGUE_COLUMNS, rows)
    write_csv(out_dir / "reviews.csv", rules.OUTPUT_REVIEW_COLUMNS, review_rows)
    report_path.parent.mkdir(parents=True, exist_ok=True)
    report_path.write_text(report, encoding="utf-8", newline="\n")
    return numbers


# ---------- dòng lệnh ----------

def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(
        prog="python -m catalogue.clean",
        description="Clean a Google Maps snapshot into catalogue.csv + reviews.csv + a report.")
    parser.add_argument("snapshot_dir", type=Path, help="the dated folder, e.g. data/external/gmaps/2026-12-10")
    parser.add_argument("--out-dir", type=Path, help="default: ml/data/processed/<snapshot date>")
    parser.add_argument("--report", type=Path, help="default: <out-dir>/data-quality-report.md")
    parser.add_argument("--zones", type=Path, default=CATALOGUE_DIR / "zones.json")
    parser.add_argument("--categories", type=Path, default=CATALOGUE_DIR / "mappings" / "categories.csv")
    parser.add_argument("--keywords", type=Path, default=CATALOGUE_DIR / "mappings" / "name_keywords.csv")
    args = parser.parse_args(argv)

    out_dir = args.out_dir or ML_DIR / "data" / "processed" / args.snapshot_dir.name
    report_path = args.report or out_dir / "data-quality-report.md"
    try:
        numbers = clean_snapshot(args.snapshot_dir, out_dir, zones_path=args.zones,
                                 categories_path=args.categories, keywords_path=args.keywords,
                                 report_path=report_path)
    except (ValueError, OSError) as error:  # SnapshotError là một ValueError; chưa ghi file nào
        print(f"error: {error}", file=sys.stderr)
        return 2
    print(f"places {numbers['places_in']} -> {numbers['places_out']}, "
          f"reviews {numbers['reviews_in']} -> {numbers['reviews_out']}")
    print(f"wrote {out_dir / 'catalogue.csv'}, {out_dir / 'reviews.csv'}, {report_path}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
