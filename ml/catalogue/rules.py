"""Mỗi quy tắc làm sạch là một hàm nhỏ."""
import csv
import json
import re
import unicodedata
from collections import Counter
from collections.abc import Iterable
from datetime import datetime, timedelta, timezone
from pathlib import Path

import pandas as pd

from catalogue.sanitize import PERSONAL_PLACE_COLUMNS, REVIEW_COLUMNS, SNAPSHOT_REVIEW_COLUMNS


class SnapshotError(ValueError):
    """Snapshot sai cấu trúc hoặc vẫn còn cột cá nhân.
    Bước làm sạch dừng lại và không ghi gì."""


# Mọi cột của places.csv mà bước làm sạch cần đọc. Thiếu một cột thì phải dừng ngay từ đầu,
# không để lỗi KeyError giữa chừng. (Các cột không dùng tới có thể có hoặc không.)
REQUIRED_PLACE_COLUMNS = (
    "place_id", "cid", "data_id", "title", "category", "latitude", "longitude",
    "review_rating", "review_count", "reviews_per_rating",
    "address", "complete_address", "phone", "website", "open_hours", "link",
)
# reviews.csv phải có đúng các trường được phép, và bước làm sạch đọc tất cả các trường đó.
REQUIRED_REVIEW_COLUMNS = SNAPSHOT_REVIEW_COLUMNS


def refuse_personal_columns(where: str, place_columns: Iterable[str],
                            review_columns: Iterable[str]) -> None:
    """Lớp bảo vệ thứ hai: từ chối snapshot chưa qua bước loại dữ liệu cá nhân.

    places.csv: danh sách cấm (các cột chỉ có trong file thô). reviews.csv: danh sách cho phép
    (mọi cột ngoài 7 trường được giữ, ví dụ tên hay ảnh người viết, đều bị từ chối).
    """
    forbidden_in_places = set(PERSONAL_PLACE_COLUMNS) | set(REVIEW_COLUMNS)
    bad = [c for c in place_columns if c in forbidden_in_places]
    bad += [c for c in review_columns if c not in REQUIRED_REVIEW_COLUMNS]
    if bad:
        raise SnapshotError(f"{where}: personal or unexpected columns, run the sanitizer first: "
                            + ", ".join(bad))


def check_structure(where: str, place_columns: Iterable[str],
                    review_columns: Iterable[str]) -> None:
    """Dừng với thông báo lỗi nêu tên mọi cột bắt buộc bị thiếu."""
    place_columns, review_columns = set(place_columns), set(review_columns)
    missing = [f"places.csv:{c}" for c in REQUIRED_PLACE_COLUMNS if c not in place_columns]
    missing += [f"reviews.csv:{c}" for c in REQUIRED_REVIEW_COLUMNS if c not in review_columns]
    if missing:
        raise SnapshotError(f"{where}: missing required columns: " + ", ".join(missing))


MIN_RATING, MAX_RATING = 1.0, 5.0  # điểm Google Maps từ 1 tới 5 sao


def parse_rating(value: str) -> float | None:
    """Chữ -> số trong khoảng 1.0..5.0, hoặc None (thiếu) với mọi giá trị khác.

    "4.700000" -> 4.7 (định dạng của công cụ thu thập); "0", "7", "abc", "" -> None.
    """
    try:
        number = float(value)  # "4.700000" -> 4.7; báo ValueError với "abc" hoặc ""
    except (TypeError, ValueError):  # TypeError: giá trị là None thay vì chữ
        return None
    if MIN_RATING <= number <= MAX_RATING:  # cũng False với nan, nên "nan" -> None
        return number
    return None


def parse_review_count(value: str) -> int | None:
    """Chữ -> số nguyên >= 0, hoặc None (thiếu) với mọi giá trị khác.

    "120" -> 120; "0" -> 0; "-3", "12.5", "abc", "" -> None.
    """
    try:
        number = int(value)  # int("12.5") báo ValueError: số lượng không có phần thập phân
    except (TypeError, ValueError):
        return None
    return number if number >= 0 else None


# ---------- loại trùng ----------

def text(value) -> str:
    """Một ô dưới dạng chữ sạch: None hoặc NaN (giá trị thiếu của pandas) -> "", còn lại thì bỏ khoảng trắng hai đầu."""
    return "" if pd.isna(value) else str(value).strip()


def place_key(place_id, cid, data_id) -> str:
    """place_id, nếu không có thì "cid:<cid>", rồi "data_id:<data_id>", cuối cùng "" (= không có khoá).

    Tiền tố giúp tách ba loại ID, nên một cid không bao giờ trùng với một place_id.
    """
    place_id, cid, data_id = text(place_id), text(cid), text(data_id)
    if place_id:
        return place_id
    if cid:
        return f"cid:{cid}"
    if data_id:
        return f"data_id:{data_id}"
    return ""


def dedupe(places: pd.DataFrame) -> tuple[pd.DataFrame, dict[str, int]]:
    """Mỗi quán một dòng. Trả về (các dòng giữ lại, có thêm cột place_key; số lượng bị bỏ).

    Giữ dòng ĐẦU TIÊN của mỗi khoá theo thứ tự đầu vào. clean.py đã sắp các dòng theo nội dung
    trước, nên bản được giữ không phụ thuộc thứ tự dòng của công cụ thu thập, và lần chạy nào
    cũng ra cùng kết quả.
    counts = {"no_key": dòng không có ID nào, "duplicate": các bản lặp của khoá đã gặp}.
    """
    keys = pd.Series(
        [place_key(p, c, d) for p, c, d in zip(places["place_id"], places["cid"], places["data_id"])],
        index=places.index, dtype=object,
    )
    has_key = keys != ""                                    # mask True/False, mỗi dòng một giá trị
    with_key = places.loc[has_key].assign(place_key=keys[has_key])
    is_copy = with_key.duplicated(subset="place_key", keep="first")
    counts = {"no_key": int((~has_key).sum()), "duplicate": int(is_copy.sum())}
    return with_key.loc[~is_copy], counts


# ---------- tên, toạ độ, khu vực ----------

def load_zones(path: Path) -> list[dict]:
    """Đọc các khu vực trong zones.json: [{"id", "bbox": [nam, tây, bắc, đông]}, ...] theo thứ tự file.

    Báo lỗi ngay nếu khung toạ độ hỏng; nếu không, mọi dòng sẽ âm thầm thành "outside_zones".
    """
    zones = json.loads(Path(path).read_text(encoding="utf-8"))["zones"]
    for zone in zones:
        south, west, north, east = zone["bbox"]
        if not (-90 <= south < north <= 90 and -180 <= west < east <= 180):
            raise ValueError(f"zones file {path}: bad bbox for zone {zone['id']}: {zone['bbox']}")
    return zones


def parse_coordinate(value, limit: float) -> float | None:
    """Chữ -> số thực trong [-limit, limit] (90 cho vĩ độ, 180 cho kinh độ), nếu không thì None."""
    try:
        number = float(value)
    except (TypeError, ValueError):
        return None
    return number if -limit <= number <= limit else None  # False với nan; inf nằm ngoài khoảng


def zone_of(lat: float, lon: float, zones: list[dict]) -> str:
    """ID của khu vực đầu tiên chứa điểm này (nằm trên biên cũng tính là bên trong), nếu không thì "".

    "Đầu tiên" quan trọng ở chỗ hai khung chạm nhau: Z1 và Z3 chung vĩ độ 10.90; thứ tự trong
    zones.json quyết định.
    """
    for zone in zones:
        south, west, north, east = zone["bbox"]
        if south <= lat <= north and west <= lon <= east:
            return zone["id"]
    return ""


def filter_area(places: pd.DataFrame, zones: list[dict]) -> tuple[pd.DataFrame, dict[str, int]]:
    """Giữ các dòng có tên và toạ độ hợp lệ nằm trong một khu vực.

    Mỗi dòng bị bỏ chỉ được đếm một lần, ở lần kiểm tra đầu tiên nó không qua, theo thứ tự:
    no_name -> bad_coordinates -> outside_zones. Dòng được giữ có thêm cột `zone`, và vĩ độ /
    kinh độ thành số thực (clean.py ghi với 7 chữ số thập phân).
    """
    has_name = places["title"].map(text) != ""
    lat = places["latitude"].map(lambda v: parse_coordinate(v, 90))
    lon = places["longitude"].map(lambda v: parse_coordinate(v, 180))
    good_coordinates = lat.notna() & lon.notna()

    zone = pd.Series(
        [zone_of(la, lo, zones) if ok else "" for la, lo, ok in zip(lat, lon, good_coordinates)],
        index=places.index, dtype=object,
    )
    in_zone = zone != ""

    counts = {
        "no_name": int((~has_name).sum()),
        "bad_coordinates": int((has_name & ~good_coordinates).sum()),
        "outside_zones": int((has_name & good_coordinates & ~in_zone).sum()),
    }
    keep = has_name & good_coordinates & in_zone
    kept = places.loc[keep].assign(latitude=lat[keep].astype(float),
                                   longitude=lon[keep].astype(float), zone=zone[keep])
    return kept, counts


# ---------- ánh xạ loại quán và gắn tag ----------

CATEGORY_FILE_COLUMNS = ["category", "keep", "venue", "cuisine", "dietary"]
KEYWORD_FILE_COLUMNS = ["keyword", "group", "tag"]
TAG_GROUPS = ("cuisine", "dietary", "venue")


def normalise(value) -> str:
    """Chữ để so khớp: Unicode NFC, chữ thường, một khoảng trắng. "  PHỞ   Bò" -> "phở bò".

    NFC quan trọng với tiếng Việt: "ở" có thể lưu thành 1 ký tự hoặc "o" + 2 dấu ghép (NFD).
    Hai cách trông giống nhau trên màn hình nhưng là hai chuỗi khác nhau cho tới khi chuẩn hoá.
    """
    return " ".join(unicodedata.normalize("NFC", text(value)).lower().split())


def split_tags(cell) -> list[str]:
    """Ô ánh xạ "a;b" -> ["a", "b"] (đã chuẩn hoá, sắp xếp, bỏ giá trị rỗng)."""
    return sorted({normalise(t) for t in text(cell).split(";")} - {""})


def read_mapping_csv(path: Path, columns: list[str]) -> list[dict]:
    """Đọc file ánh xạ do người sửa tay. utf-8-sig chấp nhận BOM mà Excel thêm vào khi lưu."""
    with Path(path).open(encoding="utf-8-sig", newline="") as f:
        reader = csv.DictReader(f)
        if reader.fieldnames != columns:
            raise ValueError(f"{path}: columns must be {columns}, got {reader.fieldnames}")
        return list(reader)


def load_categories(path: Path) -> dict[str, dict]:
    """categories.csv -> {loại quán đã chuẩn hoá: {"keep", "venue", "cuisine", "dietary"}}.

    Báo lỗi ngay nếu file không đáng tin: keep không phải yes/no, loại được giữ mà thiếu venue,
    loại quán rỗng hoặc bị lặp.
    """
    mapping = {}
    for line, row in enumerate(read_mapping_csv(path, CATEGORY_FILE_COLUMNS), start=2):
        key, keep = normalise(row["category"]), normalise(row["keep"])
        if not key or key in mapping:
            raise ValueError(f"{path} line {line}: empty or repeated category {row['category']!r}")
        if keep not in ("yes", "no"):
            raise ValueError(f"{path} line {line}: keep must be yes or no, got {row['keep']!r}")
        if keep == "yes" and not normalise(row["venue"]):
            raise ValueError(f"{path} line {line}: a kept category needs a venue")
        mapping[key] = {"keep": keep == "yes", "venue": normalise(row["venue"]),
                        "cuisine": split_tags(row["cuisine"]), "dietary": split_tags(row["dietary"])}
    return mapping


def map_category(places: pd.DataFrame, mapping: dict[str, dict]
                 ) -> tuple[pd.DataFrame, dict[str, int], dict[str, int]]:
    """Giữ, bỏ, hoặc loại ra (vì chưa ánh xạ) từng dòng theo loại quán.

    Trả về (dòng giữ lại có venue / cuisine_tags / dietary_tags, counts, unmapped) với
    counts = {"category_drop", "category_unmapped"} và unmapped = {loại quán như được viết: số dòng},
    đã sắp xếp, để báo cáo liệt kê mọi loại chưa ánh xạ (hoặc rỗng): không bỏ gì một cách âm thầm.
    """
    entries = [mapping.get(normalise(c)) for c in places["category"]]  # None = không có trong file
    mapped = pd.Series([e is not None for e in entries], index=places.index, dtype=bool)
    keep = pd.Series([e is not None and e["keep"] for e in entries], index=places.index, dtype=bool)

    unmapped = Counter(text(c) for c, ok in zip(places["category"], mapped) if not ok)
    counts = {"category_drop": int((mapped & ~keep).sum()), "category_unmapped": int((~mapped).sum())}

    kept_entries = [e for e, k in zip(entries, keep) if k]
    kept = places.loc[keep].assign(
        venue=[e["venue"] for e in kept_entries],
        cuisine_tags=[";".join(e["cuisine"]) for e in kept_entries],
        dietary_tags=[";".join(e["dietary"]) for e in kept_entries],
    )
    return kept, counts, dict(sorted(unmapped.items()))


def load_keywords(path: Path) -> list[tuple[re.Pattern, str]]:
    """name_keywords.csv -> [(mẫu khớp nguyên từ, tag), ...] theo thứ tự file.

    Nguyên từ = trước và sau không phải chữ cái hay chữ số, nên "tea" không bao giờ khớp bên trong
    "steak", còn "cơm tấm" khớp như một cụm từ.
    """
    keywords, seen = [], set()
    for line, row in enumerate(read_mapping_csv(path, KEYWORD_FILE_COLUMNS), start=2):
        word, group, tag = normalise(row["keyword"]), normalise(row["group"]), normalise(row["tag"])
        if not word or not tag or word in seen:
            raise ValueError(f"{path} line {line}: empty or repeated keyword {row['keyword']!r}")
        if group not in TAG_GROUPS:
            raise ValueError(f"{path} line {line}: group must be one of {TAG_GROUPS}, got {group!r}")
        seen.add(word)
        keywords.append((re.compile(r"(?<!\w)" + re.escape(word) + r"(?!\w)"), tag))
    return keywords


def tags_from_name(name, keywords: list[tuple[re.Pattern, str]]) -> str:
    """Tag của mọi từ khoá tìm thấy trong tên quán, sắp xếp và nối bằng ";".

    "PHỞ GÀ VÀ CƠM TẤM" -> "cơm tấm;phở". Để ở cột riêng, không bao giờ trộn vào cuisine_tags.
    """
    name = normalise(name)
    return ";".join(sorted({tag for pattern, tag in keywords if pattern.search(name)}))


# ---------- bảng review ----------

OUTPUT_REVIEW_COLUMNS = ["place_id", "review_id", "reviewer_id", "rating", "text", "posted_at",
                         "language"]
UNIX_EPOCH = datetime(1970, 1, 1, tzinfo=timezone.utc)


def parse_review_rating(value) -> int | None:
    """Số sao của review -> số nguyên 1..5, nếu không thì None (thiếu). "5" -> 5; "0", "4.5" -> None."""
    try:
        number = int(value)
    except (TypeError, ValueError):
        return None
    return number if 1 <= number <= 5 else None


def parse_posted_at(value) -> str | None:
    """Số micro giây kể từ 1970-01-01 UTC -> "YYYY-MM-DD" (ngày UTC), nếu không thì None.

    Tính bằng số nguyên (timedelta) thay vì số giây kiểu float, nên không bị làm tròn lúc nửa đêm.
    "1767225600000000" -> "2026-01-01"; "never", "-5", "0", số quá lớn -> None.
    """
    try:
        micros = int(value)
        if micros <= 0:
            return None
        return (UNIX_EPOCH + timedelta(microseconds=micros)).date().isoformat()
    except (TypeError, ValueError, OverflowError):  # OverflowError: vượt quá năm 9999
        return None


def count_invalid(raw: Iterable, parsed: Iterable) -> int:
    """Số giá trị có mặt (chữ không rỗng) nhưng không đọc được."""
    return sum(1 for r, p in zip(raw, parsed) if p is None and text(r) != "")


def clean_reviews(reviews: pd.DataFrame, catalogue_place_ids: Iterable[str]
                  ) -> tuple[pd.DataFrame, dict[str, int], dict[str, int]]:
    """Bảng review. Trả về (các dòng, số bị bỏ, số giá trị không hợp lệ).

    Mỗi review bị bỏ chỉ được đếm một lần, ở quy tắc đầu tiên nó không qua, theo thứ tự:
      no_review_id -> place_not_in_catalogue -> duplicate (giữ bản đầu tiên theo thứ tự đầu vào).
    Giá trị sai không làm mất review: rating / posted_at thành thiếu. `invalid` đếm các giá trị CÓ
    mặt nhưng không dùng được ("abc", "0"); giá trị rỗng chỉ là thiếu, không tính là không hợp lệ.
    Cột đầu ra: OUTPUT_REVIEW_COLUMNS; rating là int hoặc None, posted_at là "YYYY-MM-DD" hoặc None.
    """
    review_id = reviews["review_id"].map(text)
    has_id = review_id != ""
    in_catalogue = reviews["place_id"].map(text).isin(set(catalogue_place_ids))
    candidate = has_id & in_catalogue
    is_copy = candidate & review_id.where(candidate).duplicated(keep="first")
    removed = {
        "no_review_id": int((~has_id).sum()),
        "place_not_in_catalogue": int((has_id & ~in_catalogue).sum()),
        "duplicate": int(is_copy.sum()),
    }

    kept = reviews.loc[candidate & ~is_copy]
    # dtype=object giữ 5 là số nguyên 5 và None là None. (.map() sẽ tự đổi thành float: 5.0 và NaN.)
    rating = pd.Series([parse_review_rating(v) for v in kept["rating"]],
                       index=kept.index, dtype=object)
    posted_at = pd.Series([parse_posted_at(v) for v in kept["posted_at_micros"]],
                          index=kept.index, dtype=object)
    invalid = {"rating": count_invalid(kept["rating"], rating),
               "posted_at": count_invalid(kept["posted_at_micros"], posted_at)}

    out = kept.assign(review_id=review_id[kept.index], rating=rating, posted_at=posted_at)
    return out[OUTPUT_REVIEW_COLUMNS], removed, invalid


def reviewer_stats(reviews: pd.DataFrame) -> dict[str, int]:
    """Số liệu cho báo cáo (chỉ tổng hợp, không bao giờ có ID): số người review, và số người đã
    review từ 2 quán khác nhau trở lên (mức trùng lặp mà lọc cộng tác có thể dùng)."""
    known = reviews.loc[reviews["reviewer_id"].map(text) != ""]
    places_per_reviewer = known.groupby("reviewer_id")["place_id"].nunique()
    return {"reviewers": int(len(places_per_reviewer)),
            "reviewers_2plus": int((places_per_reviewer >= 2).sum())}
