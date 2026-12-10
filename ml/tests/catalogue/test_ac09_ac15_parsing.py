"""Spec 002 AC-9 (rating and review count parsing, FR-10) and AC-15 (garbage never crashes, NFR-4).

AC-15 is tested with one bad field per row (see tasks.md "AC-15 interpretation").
LOCKED after QA approval (step 7). Do not edit to make code pass.
"""
import pytest

from catalogue.rules import parse_rating, parse_review_count
from support import make_snapshot, place, read_csv, review, run_clean


# ---------- AC-9: exactly the values in the spec, plus the real format seen in pilot P-3 ----------

@pytest.mark.parametrize("text, expected", [
    ("4.6", 4.6),
    ("0", None),
    ("7", None),
    ("abc", None),
    ("4.700000", 4.7),  # the scraper's real format (pilot P-3)
    ("1", 1.0),         # lower edge
    ("5", 5.0),         # upper edge
    ("", None),
])
def test_ac9_parse_rating(text, expected):
    assert parse_rating(text) == expected


@pytest.mark.parametrize("text, expected", [
    ("120", 120),
    ("-3", None),
    ("", None),
    ("0", 0),       # "integer >= 0": zero is valid
    ("12.5", None),
    ("abc", None),
])
def test_ac9_parse_review_count(text, expected):
    assert parse_review_count(text) == expected


# ---------- AC-15: garbage values ----------

def test_ac15_garbage_values_never_crash_and_are_counted(tmp_path):
    places = [
        place(1, review_rating="xyz"),                  # parsed field -> missing, counted
        place(2, review_count="-7"),                    # parsed field -> missing, counted
        place(3, category="@@@###"),                    # identity field -> excluded (unmapped)
        place(4, latitude="NaN-ish"),                   # identity field -> excluded (coordinates)
        place(5, place_id="   ", cid="5000"),           # blank key falls back to cid
        place(6, reviews_per_rating="not json", phone="???", open_hours="{broken"),  # as-is fields
    ]
    reviews = [
        review("FAKE_PID_1", 1, rating="abc"),          # review rating -> missing, counted
        review("FAKE_PID_1", 2, posted_at_micros="never"),  # posted_at -> missing, counted
    ]
    snap = make_snapshot(tmp_path / "snap", places, reviews)

    numbers, out_dir, _ = run_clean(snap, tmp_path)

    rows = {r["place_key"]: r for r in read_csv(out_dir / "catalogue.csv")[1]}
    assert set(rows) == {"FAKE_PID_1", "FAKE_PID_2", "cid:5000", "FAKE_PID_6"}
    assert rows["FAKE_PID_1"]["rating"] == ""
    assert rows["FAKE_PID_2"]["review_count"] == ""
    assert numbers["invalid"] == {"rating": 1, "review_count": 1}
    assert numbers["removed"]["category_unmapped"] == 1
    assert numbers["removed"]["bad_coordinates"] == 1
    assert rows["FAKE_PID_6"]["phone"] == "???"  # FR-13: kept as-is
    assert rows["FAKE_PID_6"]["reviews_per_rating"] == "not json"

    out_reviews = {r["review_id"]: r for r in read_csv(out_dir / "reviews.csv")[1]}
    assert out_reviews["FAKE_RID_1"]["rating"] == ""
    assert out_reviews["FAKE_RID_2"]["posted_at"] == ""
    assert numbers["reviews_invalid"] == {"rating": 1, "posted_at": 1}


def test_ac15_valid_values_are_written_in_fixed_format(tmp_path):
    snap = make_snapshot(tmp_path / "snap", [place(1, review_rating="4.700000", review_count="15")],
                         [review("FAKE_PID_1", 1)])

    _, out_dir, _ = run_clean(snap, tmp_path)

    row = read_csv(out_dir / "catalogue.csv")[1][0]
    assert (row["rating"], row["review_count"]) == ("4.7", "15")
    out_review = read_csv(out_dir / "reviews.csv")[1][0]
    assert (out_review["rating"], out_review["posted_at"]) == ("5", "2026-01-01")
