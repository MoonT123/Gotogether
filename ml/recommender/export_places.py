"""Xuất danh sách quán của một phiên bản cho backend (spec 004 FR-18, plan D-A8).

Chạy (từ thư mục ml/):
    .venv\\Scripts\\python.exe -m recommender.export_places ^
        models\\recommender\\v1-998036697e66 data\\processed\\2026-12-09 data\\exports\\places-v1.json

Vì sao ML xuất file chứ không để Node đọc CSV: ML đã có pandas và đã hiểu dữ liệu (cột open_hours là
JSON nằm trong CSV); Node chỉ cần nhận một file JSON sạch (plan §1: "ML lo việc định hình dữ liệu").

Riêng tư (NFR-2, AN-7): chỉ đọc catalogue.csv, KHÔNG BAO GIỜ đọc reviews.csv.
File kết quả nằm trong ml/data/ (gitignore): không commit vì là dữ liệu scrape, repo công khai.
"""
import argparse
import json
import os
import re
import sys
from pathlib import Path

import pandas as pd

# Các trường FR-7 lấy nguyên từ places.json của phiên bản.
FIELDS = ("place_key", "name", "venue", "category", "tags", "lat", "lng", "rating", "review_count", "address")
DEFAULT_AREA = "Ho Chi Minh City"

# Phần địa chỉ là tên tỉnh/thành hoặc quốc gia: bỏ đi, vì không phải phường/quận (C5).
# Bình Dương và Bà Rịa - Vũng Tàu nhập vào TP.HCM từ 7/2025, Google vẫn có khi ghi tên cũ.
# Đồng Nai, Tiền Giang là tỉnh khác (quán giáp ranh mà scraper lấy được, đo 2026-12-12).
CITY_OR_COUNTRY = {"hồ chí minh", "thành phố hồ chí minh", "tp. hồ chí minh", "tp hồ chí minh",
                   "hồ chí minh province", "bình dương", "bình dương province", "bà rịa - vũng tàu",
                   "đồng nai", "tiền giang", "việt nam", "vietnam", "viet nam"}
# C24: tỉnh khác TP.HCM có trong danh mục. Một phần địa chỉ đúng bằng tên này → city là tỉnh đó.
OTHER_PROVINCES = {"đồng nai": "Đồng Nai", "tiền giang": "Tiền Giang"}
POSTAL_CODE = re.compile(r"\s+\d{5,6}$")                       # "Hồ Chí Minh 700000" -> "Hồ Chí Minh"
DISTRICT = re.compile(r"(Quận|Huyện)\s+\S.*", re.IGNORECASE)   # "Quận 2" có chữ số nhưng vẫn là khu vực
# Từ đứng một mình, không phải tên khu vực (dữ liệu thiếu hoặc địa chỉ tiếng Anh bị cắt).
BARE_WORDS = {"phường", "quận", "huyện", "xã", "p", "ward", "street", "thành phố"}

# Thứ tự trong tuần và tên viết tắt (C8). Google ghi tên ngày đầy đủ bằng tiếng Việt.
WEEK = (("Thứ Hai", "T2"), ("Thứ Ba", "T3"), ("Thứ Tư", "T4"), ("Thứ Năm", "T5"),
        ("Thứ Sáu", "T6"), ("Thứ Bảy", "T7"), ("Chủ Nhật", "CN"))


class ExportError(ValueError):
    """Không xuất được (vd quán của phiên bản không có trong snapshot). Thông báo nêu rõ lý do."""


def area_from_address(address: str) -> str:
    """Phường/quận từ địa chỉ Google, nếu không có thì "Ho Chi Minh City" (C5, plan E-7).

    Địa chỉ Google có dạng "số nhà + đường, phường, thành phố mã bưu chính, quốc gia".
    Đi từ CUỐI lên: bỏ quốc gia và thành phố, phần đầu tiên còn lại mà không chứa chữ số
    (số nhà, tên đường "Đ. Số 2" đều có số) chính là khu vực. Ngoại lệ: "Quận 2", "Huyện X".
    """
    parts = [POSTAL_CODE.sub("", part.strip()) for part in (address or "").split(",")]
    parts = [p for p in parts if p and p.lower() not in CITY_OR_COUNTRY]
    for part in reversed(parts):
        if part.lower() in BARE_WORDS:
            continue
        if DISTRICT.fullmatch(part) or not any(ch.isdigit() for ch in part):
            return part
    return DEFAULT_AREA


def city_from_address(address: str) -> str:
    """ "Đồng Nai" / "Tiền Giang" khi địa chỉ có phần đúng bằng tên tỉnh đó, ngược lại TP.HCM (C24).

    So khớp NGUYÊN một phần địa chỉ (không tìm chuỗi con), để "123 Đường Đồng Nai, Quận 10" không bị
    nhầm thành tỉnh Đồng Nai.
    """
    for part in (address or "").split(","):
        province = OTHER_PROVINCES.get(POSTAL_CODE.sub("", part.strip()).lower())
        if province:
            return province
    return DEFAULT_AREA


def hours_line(open_hours: str) -> str | None:
    """Giờ mở cửa cả tuần thành một dòng dễ đọc (C8), hoặc None khi không có dữ liệu.

    Vào:  '{"Thứ Hai": ["10:00–14:00", "16:00–22:00"], ..., "Chủ Nhật": ["Đóng cửa"]}'
    Ra:   "Hằng ngày 09:00–02:00"                       nếu cả 7 ngày giống nhau
          "T2 10:00–14:00, 16:00–22:00; ...; CN Đóng cửa" nếu khác nhau
          None                                          nếu chuỗi rỗng hoặc "{}"
    """
    if not open_hours or not open_hours.strip():
        return None
    week = json.loads(open_hours)                 # chuỗi JSON -> dict {tên ngày: [khung giờ, ...]}
    # Mỗi ngày: nối các khung giờ bằng ", ". Ngày không có trong dict -> chuỗi rỗng.
    days = [(short, ", ".join(week.get(full, []))) for full, short in WEEK]
    texts = [text for _, text in days]
    if not any(texts):
        return None                               # "{}": không biết giờ mở cửa -> NULL trong DB
    if all(text == texts[0] for text in texts):   # cả 7 ngày giống nhau -> viết gọn
        return f"Hằng ngày {texts[0]}"
    return "; ".join(f"{short} {text}" for short, text in days if text)


def export_places(version_dir: Path, snapshot_dir: Path) -> list[dict]:
    """Mỗi quán của phiên bản đúng một lần: trường FR-7 + area + opening_hours (FR-18)."""
    places = json.loads((Path(version_dir) / "places.json").read_text(encoding="utf-8"))
    # Chỉ đọc 2 cột cần thiết của catalogue.csv. keep_default_na=False: ô rỗng giữ là "" thay vì NaN.
    catalogue = pd.read_csv(Path(snapshot_dir) / "catalogue.csv", dtype=str, keep_default_na=False,
                            usecols=["place_key", "open_hours"])
    hours = dict(zip(catalogue["place_key"], catalogue["open_hours"]))

    # Phiên bản và snapshot phải khớp nhau: thiếu quán là lỗi, không lặng lẽ bỏ qua (C11).
    missing = [p["place_key"] for p in places if p["place_key"] not in hours]
    if missing:
        shown = ", ".join(missing[:10]) + (" …" if len(missing) > 10 else "")
        raise ExportError(f"{len(missing)} place(s) of the version are missing from the snapshot: {shown}")

    return [{**{field: place[field] for field in FIELDS},
             "area": area_from_address(place["address"]),
             "city": city_from_address(place["address"]),
             "opening_hours": hours_line(hours[place["place_key"]])}
            for place in places]


def write_export(records: list[dict], out: Path) -> None:
    """Ghi file kiểu "nguyên tử": ghi ra file tạm rồi đổi tên, để không bao giờ có file ghi dở."""
    out = Path(out)
    out.parent.mkdir(parents=True, exist_ok=True)
    tmp = out.with_name(out.name + ".tmp")
    tmp.write_text(json.dumps(records, ensure_ascii=False, indent=1) + "\n", encoding="utf-8", newline="\n")
    os.replace(tmp, out)                          # đổi tên trong cùng thư mục: một bước, không dở dang


def main(argv=None) -> int:
    parser = argparse.ArgumentParser(prog="python -m recommender.export_places",
                                     description="Export a version's places for the backend import.")
    parser.add_argument("version_dir", type=Path, help="e.g. models/recommender/v1-998036697e66")
    parser.add_argument("snapshot_dir", type=Path, help="the snapshot the version was trained on")
    parser.add_argument("out", type=Path, help="output JSON file, e.g. data/exports/places-v1.json")
    args = parser.parse_args(argv)
    try:
        records = export_places(args.version_dir, args.snapshot_dir)
        write_export(records, args.out)
    except (ExportError, OSError, ValueError, KeyError) as error:
        print(f"error: {error}", file=sys.stderr)
        return 2
    areas = sum(r["area"] != DEFAULT_AREA for r in records)
    hours = sum(r["opening_hours"] is not None for r in records)
    print(f"wrote {len(records):,} places from {args.version_dir.name} to {args.out} "
          f"(area parsed {areas:,}, opening hours {hours:,})")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
