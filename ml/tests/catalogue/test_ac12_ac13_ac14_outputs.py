"""Spec 002 AC-12 (columns = data dictionary; provenance columns; CK-7), AC-13 (report numbers agree
with the catalogue, incl. per-zone counts, AN-2; no place names, C7) and AC-14 (byte-identical runs).

LOCKED after QA approval (step 7). Do not edit to make code pass.
"""
import codecs
import random

from support import (CATALOGUE_COLUMNS, DICTIONARY_PATH, REVIEWS_COLUMNS, dictionary_columns,
                     make_snapshot, place, read_csv, review, run_clean)


def mixed_snapshot(root):
    """Valid places in both zones plus one place removed by each rule."""
    places = [
        place(1), place(2, latitude="10.25"), place(3, review_rating="bad"),
        place(4, category="Quán cà phê", review_count=""),
        place(1, title="Quán Thử 1 bản sao"),       # duplicate
        place(5, place_id="", cid="", data_id=""),  # no_key
        place(6, title=""),                         # no_name
        place(7, longitude="x"),                    # bad_coordinates
        place(8, latitude="12.0"),                  # outside_zones
        place(9, category="Khách sạn"),             # category_drop
        place(10, category="Chưa Map"),             # category_unmapped
    ]
    reviews = [review("FAKE_PID_1", 1), review("FAKE_PID_2", 2), review("FAKE_PID_9", 3)]
    return make_snapshot(root, places, reviews)


# ---------- AC-12 ----------

def test_ac12_output_columns_are_exactly_the_contract(tmp_path):
    _, out_dir, _ = run_clean(mixed_snapshot(tmp_path / "snap"), tmp_path)

    assert read_csv(out_dir / "catalogue.csv")[0] == CATALOGUE_COLUMNS
    assert read_csv(out_dir / "reviews.csv")[0] == REVIEWS_COLUMNS


def test_ac12_data_dictionary_documents_every_column_and_nothing_else():
    sections = dictionary_columns(DICTIONARY_PATH.read_text(encoding="utf-8"))

    assert sorted(sections.get("catalogue.csv", [])) == sorted(CATALOGUE_COLUMNS)
    assert sorted(sections.get("reviews.csv", [])) == sorted(REVIEWS_COLUMNS)


def test_ac12_every_row_has_source_scraped_at_and_a_unique_key(tmp_path):
    _, out_dir, _ = run_clean(mixed_snapshot(tmp_path / "snap"), tmp_path)

    rows = read_csv(out_dir / "catalogue.csv")[1]
    assert rows, "expected some rows"
    assert {r["source"] for r in rows} == {"google_maps_scrape"}
    assert {r["scraped_at"] for r in rows} == {"2026-01-15"}  # from the snapshot folder name
    keys = [r["place_key"] for r in rows]
    assert all(keys) and len(set(keys)) == len(keys)


# ---------- AC-13 ----------

def test_ac13_report_numbers_agree_with_the_catalogue(tmp_path):
    numbers, out_dir, report_path = run_clean(mixed_snapshot(tmp_path / "snap"), tmp_path)

    rows = read_csv(out_dir / "catalogue.csv")[1]
    assert numbers["places_in"] == 11
    assert numbers["places_out"] == len(rows) == 4
    assert numbers["places_out"] == numbers["places_in"] - sum(numbers["removed"].values())
    assert all(v == 1 for v in numbers["removed"].values()), numbers["removed"]
    zones = {}
    for r in rows:
        zones[r["zone"]] = zones.get(r["zone"], 0) + 1
    assert numbers["per_zone"] == zones == {"ZA": 3, "ZB": 1}
    for column in CATALOGUE_COLUMNS:
        empty = sum(1 for r in rows if r[column] == "")
        assert numbers["missing"][column] == empty, column
    assert numbers["reviews_in"] == 3
    assert numbers["reviews_out"] == len(read_csv(out_dir / "reviews.csv")[1]) == 2
    assert report_path.exists()


def test_ac13_report_shows_the_main_numbers(tmp_path):
    numbers, _, report_path = run_clean(mixed_snapshot(tmp_path / "snap"), tmp_path)

    report = report_path.read_text(encoding="utf-8")
    for key in ("places_in", "places_out", "reviews_in", "reviews_out"):
        assert str(numbers[key]) in report


def test_ac13_report_has_no_place_names(tmp_path):  # C7: aggregate numbers only
    _, _, report_path = run_clean(mixed_snapshot(tmp_path / "snap"), tmp_path)

    assert "Quán Thử" not in report_path.read_text(encoding="utf-8")


# ---------- AC-14 ----------

def test_ac14_two_runs_are_byte_identical(tmp_path):
    snap = mixed_snapshot(tmp_path / "snap")

    run_clean(snap, tmp_path, "out1")
    run_clean(snap, tmp_path, "out2")

    for name in ("catalogue.csv", "reviews.csv"):
        assert (tmp_path / "out1" / name).read_bytes() == (tmp_path / "out2" / name).read_bytes()


def test_ac14_input_row_order_does_not_change_the_output(tmp_path):
    places = [place(n) for n in range(1, 8)]
    reviews = [review(f"FAKE_PID_{n}", n) for n in range(1, 8)]
    shuffled_places, shuffled_reviews = places[:], reviews[:]
    random.Random(42).shuffle(shuffled_places)
    random.Random(42).shuffle(shuffled_reviews)

    run_clean(make_snapshot(tmp_path / "a", places, reviews), tmp_path, "out1")
    run_clean(make_snapshot(tmp_path / "b", shuffled_places, shuffled_reviews), tmp_path, "out2")

    for name in ("catalogue.csv", "reviews.csv"):
        assert (tmp_path / "out1" / name).read_bytes() == (tmp_path / "out2" / name).read_bytes()


def test_ac14_files_are_utf8_without_bom_and_use_lf(tmp_path):  # plan D7
    _, out_dir, _ = run_clean(mixed_snapshot(tmp_path / "snap"), tmp_path)

    for name in ("catalogue.csv", "reviews.csv"):
        data = (out_dir / name).read_bytes()
        assert not data.startswith(codecs.BOM_UTF8)
        assert b"\r\n" not in data
