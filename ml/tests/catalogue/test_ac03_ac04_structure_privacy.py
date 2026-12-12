"""Spec 002 AC-3 (structure check) and AC-4 (personal data never kept; CK-2 defence in depth).

LOCKED after QA approval (step 7). Do not edit to make code pass.
"""
import hashlib

import pytest

from catalogue.rules import SnapshotError
from catalogue.sanitize import sanitize_file
from support import (FAKE_CONTRIB_ID, FAKE_REVIEW_TEXT, FAKE_SECRETS, PLACE_COLUMNS,
                     RAW_ONLY_COLUMNS, SNAPSHOT_REVIEW_COLUMNS, all_text, make_snapshot, place,
                     raw_row, read_csv, review, run_clean, write_raw)


def assert_nothing_written(tmp_path):
    out_dir = tmp_path / "out"
    assert not out_dir.exists() or not any(out_dir.iterdir()), "the cleaner wrote output"
    assert not (tmp_path / "out-report.md").exists(), "the cleaner wrote a report"


# ---------- AC-3: a missing required column stops the run and writes nothing ----------

@pytest.mark.parametrize("missing", ["place_id", "title", "category", "latitude", "longitude",
                                     "review_rating", "review_count"])
def test_ac3_missing_place_column_stops_and_writes_nothing(tmp_path, missing):
    columns = [c for c in PLACE_COLUMNS if c != missing]
    snap = make_snapshot(tmp_path / "snap", [place(1)], [review("FAKE_PID_1", 1)],
                         place_columns=columns)

    with pytest.raises(SnapshotError, match=missing):
        run_clean(snap, tmp_path)
    assert_nothing_written(tmp_path)


@pytest.mark.parametrize("missing", ["review_id", "reviewer_id", "rating", "posted_at_micros"])
def test_ac3_missing_review_column_stops_and_writes_nothing(tmp_path, missing):
    columns = [c for c in SNAPSHOT_REVIEW_COLUMNS if c != missing]
    snap = make_snapshot(tmp_path / "snap", [place(1)], [review("FAKE_PID_1", 1)],
                         review_columns=columns)

    with pytest.raises(SnapshotError, match=missing):
        run_clean(snap, tmp_path)
    assert_nothing_written(tmp_path)


# ---------- AC-4: the sanitizer removes personal data ----------

def sanitized(tmp_path):
    raw = tmp_path / "raw.csv"
    write_raw(raw, [raw_row(1), raw_row(2)])
    raw_bytes = raw.read_bytes()
    zone_dir = tmp_path / "snap" / "2026-01-15" / "ZA"
    info = sanitize_file(raw, zone_dir)
    return raw, raw_bytes, zone_dir, info


def test_ac4_sanitizer_writes_only_allowed_columns_and_deletes_raw(tmp_path):
    raw, _, zone_dir, _ = sanitized(tmp_path)

    places_header, places = read_csv(zone_dir / "places.csv")
    reviews_header, reviews = read_csv(zone_dir / "reviews.csv")

    assert not raw.exists(), "the raw file must be deleted (plan D5)"
    assert not set(RAW_ONLY_COLUMNS) & set(places_header)
    assert places_header == PLACE_COLUMNS
    assert reviews_header == SNAPSHOT_REVIEW_COLUMNS
    assert len(places) == 2 and len(reviews) == 4


def test_ac4_sanitizer_leaks_no_personal_value(tmp_path):
    _, _, zone_dir, _ = sanitized(tmp_path)

    text = all_text(zone_dir)

    for secret in FAKE_SECRETS:  # reviewer name, picture, photo, email, owner, owner reply
        assert secret not in text, f"leaked: {secret}"


def test_ac4_sanitizer_keeps_the_c8_review_fields(tmp_path):
    _, _, zone_dir, _ = sanitized(tmp_path)

    _, reviews = read_csv(zone_dir / "reviews.csv")

    assert {r["reviewer_id"] for r in reviews} == {FAKE_CONTRIB_ID}  # unhashed, from /contrib/<id>
    assert {r["text"] for r in reviews} == {FAKE_REVIEW_TEXT}
    assert {r["place_id"] for r in reviews} == {"FAKE_PID_1", "FAKE_PID_2"}
    assert {r["rating"] for r in reviews} == {"5"}


def test_ac4_sanitizer_returns_provenance_hashes(tmp_path):  # CK-8
    _, raw_bytes, zone_dir, info = sanitized(tmp_path)

    assert info["raw_sha256"].lower() == hashlib.sha256(raw_bytes).hexdigest()
    assert info["raw_bytes"] == len(raw_bytes)
    for name in ("places", "reviews"):
        file_hash = hashlib.sha256((zone_dir / f"{name}.csv").read_bytes()).hexdigest()
        assert info[f"{name}_sha256"].lower() == file_hash
    assert info["places"] == 2 and info["reviews"] == 4


def test_ac4_after_cleaning_no_personal_data_anywhere(tmp_path):
    _, _, zone_dir, _ = sanitized(tmp_path)

    _, out_dir, report_path = run_clean(zone_dir.parent, tmp_path)

    catalogue_header, _ = read_csv(out_dir / "catalogue.csv")
    assert not set(RAW_ONLY_COLUMNS) & set(catalogue_header)
    outputs = all_text(out_dir) + report_path.read_text(encoding="utf-8")
    for secret in FAKE_SECRETS:
        assert secret not in outputs, f"leaked: {secret}"
    report = report_path.read_text(encoding="utf-8")
    assert FAKE_CONTRIB_ID not in report, "the report must not show reviewer IDs"
    assert FAKE_REVIEW_TEXT not in report, "the report must not show review text"


# ---------- AC-4 / CK-2: the cleaner refuses a snapshot that still has personal columns ----------

@pytest.mark.parametrize("personal", RAW_ONLY_COLUMNS)
def test_ac4_cleaner_refuses_personal_columns(tmp_path, personal):
    snap = make_snapshot(tmp_path / "snap", [place(1)], [review("FAKE_PID_1", 1)],
                         place_columns=PLACE_COLUMNS + [personal])

    with pytest.raises(SnapshotError, match=personal):
        run_clean(snap, tmp_path)
    assert_nothing_written(tmp_path)
