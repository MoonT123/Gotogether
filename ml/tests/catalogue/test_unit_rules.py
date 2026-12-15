"""Unit tests for single cleaning rules in catalogue.rules (spec 002 step 8).

These are NOT the locked acceptance tests (test_ac*.py). They call one rule function directly, so a
rule can be checked before clean.py (T-21) wires the rules together. They may be extended freely.
"""
import json
import unicodedata
from pathlib import Path

import pandas as pd
import pytest

from catalogue.rules import (OUTPUT_REVIEW_COLUMNS, REQUIRED_PLACE_COLUMNS, SnapshotError,
                             check_structure, clean_reviews, dedupe, filter_area, load_categories,
                             load_keywords, load_zones, map_category, normalise, parse_coordinate,
                             parse_posted_at, parse_review_rating, place_key,
                             refuse_personal_columns, reviewer_stats, tags_from_name, zone_of)
from support import (FIXTURES, PLACE_COLUMNS, RAW_ONLY_COLUMNS, REVIEWS_COLUMNS,
                     SNAPSHOT_REVIEW_COLUMNS, place, review)

ZONES = load_zones(FIXTURES / "zones_test.json")  # ZA lat 10.0-10.1, ZB lat 10.2-10.3; lon 106.0-106.1
MAPPINGS = Path(__file__).resolve().parents[2] / "catalogue" / "mappings"  # the real, PO-reviewed files


def frame(*rows: dict) -> pd.DataFrame:
    """A places table as clean.py will read it: every cell is text (dtype str, no NaN)."""
    return pd.DataFrame(list(rows), columns=PLACE_COLUMNS, dtype=str)


# ---------- T-15: check_structure (FR-4) ----------

def test_structure_ok_for_a_sanitized_snapshot():
    check_structure("ZA", PLACE_COLUMNS, SNAPSHOT_REVIEW_COLUMNS)  # no exception = pass


def test_structure_names_every_missing_column_with_its_file():
    places = [c for c in PLACE_COLUMNS if c not in ("cid", "title")]
    reviews = [c for c in SNAPSHOT_REVIEW_COLUMNS if c != "language"]

    with pytest.raises(SnapshotError) as error:
        check_structure("ZA", places, reviews)

    message = str(error.value)
    assert "places.csv:cid" in message and "places.csv:title" in message
    assert "reviews.csv:language" in message
    assert message.startswith("ZA:")


def test_structure_ignores_extra_place_columns():
    # Google may add a harmless column later; the cleaner never reads it, so it is not an error.
    check_structure("ZA", PLACE_COLUMNS + ["new_google_column"], SNAPSHOT_REVIEW_COLUMNS)


def test_every_required_place_column_exists_in_a_sanitized_snapshot():
    assert set(REQUIRED_PLACE_COLUMNS) <= set(PLACE_COLUMNS)


# ---------- T-15: refuse_personal_columns (FR-5, CK-2) ----------

def test_personal_ok_for_a_sanitized_snapshot():
    refuse_personal_columns("ZA", PLACE_COLUMNS, SNAPSHOT_REVIEW_COLUMNS)


@pytest.mark.parametrize("personal", RAW_ONLY_COLUMNS)
def test_personal_place_column_is_refused(personal):
    with pytest.raises(SnapshotError, match=personal):
        refuse_personal_columns("ZA", PLACE_COLUMNS + [personal], SNAPSHOT_REVIEW_COLUMNS)


@pytest.mark.parametrize("extra", ["reviewer_name", "profile_picture", "images"])
def test_any_review_column_outside_the_allow_list_is_refused(extra):
    with pytest.raises(SnapshotError, match=extra):
        refuse_personal_columns("ZA", PLACE_COLUMNS, SNAPSHOT_REVIEW_COLUMNS + [extra])


# ---------- T-17: place_key and dedupe (FR-6, CK-3) ----------

@pytest.mark.parametrize("ids, expected", [
    (("PID", "123", "0x1"), "PID"),
    (("", "123", "0x1"), "cid:123"),
    (("", "", "0x1"), "data_id:0x1"),
    (("", "", ""), ""),
    (("  ", " 123 ", ""), "cid:123"),       # spaces only count as empty
    ((None, float("nan"), "0x1"), "data_id:0x1"),  # pandas' missing values count as empty
])
def test_place_key_fallback_order(ids, expected):
    assert place_key(*ids) == expected


def test_dedupe_keeps_the_first_copy_and_counts():
    places = frame(place(1), place(1, title="copy"), place(2, place_id="", cid="2000"),
                   place(5, place_id="", cid="2000"), place(3, place_id="", cid="", data_id=""))

    kept, counts = dedupe(places)

    assert list(kept["place_key"]) == ["FAKE_PID_1", "cid:2000"]
    assert list(kept["title"]) == ["Quán Thử 1", "Quán Thử 2"]  # the first copy of each
    assert counts == {"no_key": 1, "duplicate": 2}


def test_dedupe_does_not_change_its_input():
    places = frame(place(1), place(1))
    dedupe(places)
    assert len(places) == 2 and "place_key" not in places.columns


def test_dedupe_of_an_empty_table():
    kept, counts = dedupe(frame())
    assert kept.empty and counts == {"no_key": 0, "duplicate": 0}


# ---------- T-17: coordinates, zones, filter_area (FR-7) ----------

@pytest.mark.parametrize("value, limit, expected", [
    ("10.05", 90, 10.05), (" 10.05 ", 90, 10.05), ("-90", 90, -90.0), ("180", 180, 180.0),
    ("95", 90, None), ("abc", 90, None), ("", 90, None), ("nan", 90, None), ("inf", 180, None),
    (None, 90, None),
])
def test_parse_coordinate(value, limit, expected):
    assert parse_coordinate(value, limit) == expected


def test_zone_border_is_inside_and_first_zone_wins_on_overlap():
    assert zone_of(10.1, 106.1, ZONES) == "ZA"  # corner of ZA
    assert zone_of(10.15, 106.05, ZONES) == ""  # the gap between ZA and ZB
    overlapping = [{"id": "Z1", "bbox": [10.7, 106.6, 10.9, 106.82]},
                   {"id": "Z3", "bbox": [10.9, 106.63, 11.0, 106.8]}]
    assert zone_of(10.9, 106.7, overlapping) == "Z1"  # on the shared border: listed first wins


def test_load_zones_rejects_a_bad_box(tmp_path):
    bad = tmp_path / "zones.json"
    bad.write_text(json.dumps({"zones": [{"id": "ZX", "bbox": [10.3, 106.0, 10.2, 106.1]}]}))
    with pytest.raises(ValueError, match="ZX"):
        load_zones(bad)


def test_filter_area_counts_each_row_once_in_rule_order():
    places = frame(
        place(1),                              # kept, ZA
        place(2, title="  "),                  # no_name
        place(3, title="", latitude="abc"),    # no name AND bad coordinates -> no_name only
        place(4, latitude="abc"),              # bad_coordinates
        place(5, longitude="200"),             # bad_coordinates (outside +-180)
        place(6, latitude="10.25"),            # kept, ZB
        place(7, latitude="11.0"),             # outside_zones
    )

    kept, counts = filter_area(places, ZONES)

    assert counts == {"no_name": 2, "bad_coordinates": 2, "outside_zones": 1}
    assert dict(zip(kept["place_id"], kept["zone"])) == {"FAKE_PID_1": "ZA", "FAKE_PID_6": "ZB"}
    assert kept["latitude"].tolist() == [10.05, 10.25]  # now floats, not text
    assert len(kept) + sum(counts.values()) == len(places)  # nothing lost, nothing counted twice


def test_filter_area_of_an_empty_table():
    kept, counts = filter_area(frame(), ZONES)
    assert kept.empty and counts == {"no_name": 0, "bad_coordinates": 0, "outside_zones": 0}


# ---------- T-18: normalise ----------

def test_normalise_nfc_lower_case_single_spaces():
    nfd = unicodedata.normalize("NFD", "PHỞ   Bò ")
    assert nfd != "PHỞ   Bò "                  # same on screen, different characters
    assert normalise(nfd) == "phở bò"
    assert normalise(None) == normalise(float("nan")) == ""


# ---------- T-18: load_categories + map_category (FR-8, FR-12) ----------

CATEGORIES = load_categories(FIXTURES / "categories_test.csv")


def write_mapping(tmp_path, body: str, bom: bool = False) -> Path:
    path = tmp_path / "categories.csv"
    path.write_text(("﻿" if bom else "") + "category,keep,venue,cuisine,dietary\n" + body,
                    encoding="utf-8")
    return path


def test_load_categories_accepts_an_excel_bom(tmp_path):
    mapping = load_categories(write_mapping(tmp_path, "Nhà hàng,yes,restaurant,,\n", bom=True))
    assert mapping["nhà hàng"]["keep"] is True


@pytest.mark.parametrize("body, problem", [
    ("Nhà hàng,maybe,restaurant,,\n", "keep must be yes or no"),
    ("Nhà hàng,yes,,,\n", "needs a venue"),
    ("Nhà hàng,yes,restaurant,,\nNHÀ HÀNG,no,,,\n", "repeated"),
    (",no,,,\n", "empty"),
])
def test_load_categories_rejects_a_broken_file(tmp_path, body, problem):
    with pytest.raises(ValueError, match=problem):
        load_categories(write_mapping(tmp_path, body))


def test_map_category_keep_drop_unmapped_empty_and_tags():
    places = frame(place(1, category="Nhà hàng phở"), place(2, category="Khách sạn"),
                   place(3, category="Tiệm Lạ"), place(4, category=""),
                   place(5, category="  nhà hàng MÓN chay "), place(6, category="Tiệm Lạ"))

    kept, counts, unmapped = map_category(places, CATEGORIES)

    assert counts == {"category_drop": 1, "category_unmapped": 3}
    assert unmapped == {"": 1, "Tiệm Lạ": 2}  # as written, so the PO can copy it into the file
    assert kept["place_id"].tolist() == ["FAKE_PID_1", "FAKE_PID_5"]  # case and spaces don't matter
    assert kept["venue"].tolist() == ["restaurant", "restaurant"]
    assert kept["cuisine_tags"].tolist() == ["phở", ""]
    assert kept["dietary_tags"].tolist() == ["", "chay"]
    assert len(kept) + sum(counts.values()) == len(places)


def test_map_category_of_an_empty_table():
    kept, counts, unmapped = map_category(frame(), CATEGORIES)
    assert kept.empty and counts == {"category_drop": 0, "category_unmapped": 0} and unmapped == {}


# ---------- T-18: load_keywords + tags_from_name (FR-12, C5, CK-5) ----------

KEYWORDS = load_keywords(FIXTURES / "name_keywords_test.csv")  # phở, cơm tấm, tea


@pytest.mark.parametrize("name, expected", [
    ("Phở Hòa", "phở"),
    ("Steak House", ""),                         # "tea" inside "steak" is not a word
    ("Green Tea House", "tea"),
    ("PHỞ GÀ VÀ CƠM TẤM", "cơm tấm;phở"),       # sorted, joined with ;
    (unicodedata.normalize("NFD", "Phở Bò"), "phở"),
    ("Phở-Bò 24", "phở"),                        # punctuation is a word boundary
    ("Cơm   Tấm Cali", "cơm tấm"),               # extra spaces inside a phrase
    ("Phởbò", ""),                               # glued to another word: no match
    ("", ""),
])
def test_tags_from_name_whole_words(name, expected):
    assert tags_from_name(name, KEYWORDS) == expected


def test_load_keywords_rejects_an_unknown_group(tmp_path):
    path = tmp_path / "kw.csv"
    path.write_text("keyword,group,tag\nphở,món,phở\n", encoding="utf-8")
    with pytest.raises(ValueError, match="group"):
        load_keywords(path)


# ---------- T-18: the real mapping files (seeded from pilots A-C, decisions C14) ----------

def test_real_mapping_files_load():
    assert len(load_categories(MAPPINGS / "categories.csv")) > 0
    assert len(load_keywords(MAPPINGS / "name_keywords.csv")) > 0


@pytest.mark.parametrize("category, keep", [
    ("Quán bia", False), ("Quán bar", False), ("Quán bar ca nhạc trực tiếp", False),
    ("Phòng trà", False), ("Cửa hàng", False),                        # C14: drop only these
    ("Quán ăn nhỏ", True), ("Trà trân châu", True), ("Quán cà phê internet", True),
    ("Cửa hàng cà phê", True), ("Quán cà phê", True), ("Nhà hàng", True),  # C14: keep
])
def test_real_categories_follow_c14(category, keep):
    assert load_categories(MAPPINGS / "categories.csv")[normalise(category)]["keep"] is keep


def test_real_categories_drop_only_the_c14_c23_and_c26_lists():
    dropped = {c for c, m in load_categories(MAPPINGS / "categories.csv").items() if not m["keep"]}
    c14 = {"quán bia", "quán bar", "quán bar ca nhạc trực tiếp", "phòng trà", "cửa hàng"}
    c23 = {"quán bar cocktail", "quán bia sân vườn", "khu vực phục vụ bia", "cửa hàng kem",
           "nơi tổ chức sự kiện", "trung tâm hội nghị", "địa điểm tổ chức lễ cưới",
           "điểm thu hút khách du lịch", "chợ hải sản", "giao đồ ăn",
           "cửa hàng bán thực phẩm đặc sản", "cửa hàng hoa", "công ty kiểm toán"}
    c26 = {"tiệm bánh", "cơ sở rang cà phê", "nhà bán buôn cà phê", "nhà bán buôn hải sản", "nhà rượu",
           "câu lạc bộ bi da lỗ", "câu lạc bộ trò chơi cờ bàn", "trung tâm vui chơi giải trí", "hồ bơi",
           "khách sạn", "nhà trọ", "cửa hàng quà tặng", "thủ công mỹ nghệ", "dịch vụ lắp đặt gas",
           "dịch vụ vận tải", "nhà thiết kế kiến trúc", "trường dạy tiếng anh", "văn phòng công ty"}
    assert dropped == c14 | c23 | c26


# ---------- T-20: review fields, clean_reviews, reviewer_stats (FR-17, CK-6) ----------

def reviews_frame(*rows: dict) -> pd.DataFrame:
    return pd.DataFrame(list(rows), columns=SNAPSHOT_REVIEW_COLUMNS, dtype=str)


@pytest.mark.parametrize("value, expected", [
    ("5", 5), ("1", 1), (" 3 ", 3), ("0", None), ("6", None), ("4.5", None), ("abc", None),
    ("", None), (None, None),
])
def test_parse_review_rating(value, expected):
    assert parse_review_rating(value) == expected


@pytest.mark.parametrize("value, expected", [
    ("1767225600000000", "2026-01-01"),   # 2026-01-01 00:00:00 UTC exactly
    ("1767225599999999", "2025-12-31"),   # 1 microsecond before midnight: no float rounding
    ("never", None), ("", None), ("0", None), ("-5", None), ("12.5", None),
    ("9" * 20, None),                     # past year 9999 -> OverflowError, caught
    (None, None),
])
def test_parse_posted_at_utc_date(value, expected):
    assert parse_posted_at(value) == expected


def test_clean_reviews_like_ac17():
    reviews = reviews_frame(
        review("P1", 1), review("P1", 1),                 # duplicate review_id
        review("P1", 2, review_id="  "),                  # empty review_id
        review("P1", 3, rating="0"),                      # bad rating: kept, missing, counted
        review("P2", 4),                                  # place not in the catalogue
        review("P1", 5, posted_at_micros="never"),        # bad date: kept, missing, counted
    )

    out, removed, invalid = clean_reviews(reviews, {"P1"})

    assert list(out.columns) == OUTPUT_REVIEW_COLUMNS == REVIEWS_COLUMNS
    assert out["review_id"].tolist() == ["FAKE_RID_1", "FAKE_RID_3", "FAKE_RID_5"]
    assert removed == {"no_review_id": 1, "place_not_in_catalogue": 1, "duplicate": 1}
    assert invalid == {"rating": 1, "posted_at": 1}
    assert out["rating"].tolist() == [5, None, 5]            # ints, not 5.0 / NaN
    assert out["posted_at"].tolist() == ["2026-01-01", "2026-01-01", None]
    assert len(out) + sum(removed.values()) == len(reviews)  # nothing lost, nothing counted twice


def test_clean_reviews_counts_each_review_once_in_rule_order():
    reviews = reviews_frame(
        review("P2", 1, review_id=""),   # no id AND excluded place -> no_review_id only
        review("P2", 2),                 # excluded place (first copy of RID_2)
        review("P1", 2),                 # same id at a kept place -> kept, not a duplicate
    )

    out, removed, _ = clean_reviews(reviews, ["P1"])

    assert removed == {"no_review_id": 1, "place_not_in_catalogue": 1, "duplicate": 0}
    assert out["place_id"].tolist() == ["P1"]


def test_clean_reviews_of_an_empty_table():
    out, removed, invalid = clean_reviews(reviews_frame(), set())
    assert out.empty and list(out.columns) == OUTPUT_REVIEW_COLUMNS
    assert sum(removed.values()) == 0 and invalid == {"rating": 0, "posted_at": 0}


def test_reviewer_stats_counts_distinct_places_and_ignores_empty_ids():
    reviews = reviews_frame(
        review("P1", 1, reviewer_id="777"), review("P2", 2, reviewer_id="777"),
        review("P3", 3, reviewer_id="888"), review("P3", 4, reviewer_id="888"),  # same place twice
        review("P4", 5, reviewer_id=""),
    )
    assert reviewer_stats(reviews) == {"reviewers": 2, "reviewers_2plus": 1}
