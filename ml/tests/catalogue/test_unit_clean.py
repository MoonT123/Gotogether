"""Unit tests for clean.py decisions that the locked acceptance tests do not cover (spec 002 T-21).

Not locked: they may be extended freely.
"""
import random

import pytest

from catalogue.clean import main
from catalogue.rules import SnapshotError
from support import FIXTURES, make_snapshot, place, read_csv, review, run_clean


def test_output_does_not_depend_on_row_order_even_with_duplicates(tmp_path):
    # Two copies of place 1 that differ (a later scrape saw more reviews). Whatever the row order,
    # the same copy must win, so the catalogue is byte-identical (D11.3 "first in sorted order").
    places = [place(1, review_count="100"), place(1, review_count="101"), place(2), place(3)]
    reviews = [review("FAKE_PID_1", 1), review("FAKE_PID_1", 1, text="copy"), review("FAKE_PID_2", 2)]
    shuffled_places, shuffled_reviews = places[::-1], reviews[:]
    random.Random(7).shuffle(shuffled_reviews)

    run_clean(make_snapshot(tmp_path / "a", places, reviews), tmp_path, "out1")
    run_clean(make_snapshot(tmp_path / "b", shuffled_places, shuffled_reviews), tmp_path, "out2")

    for name in ("catalogue.csv", "reviews.csv"):
        assert (tmp_path / "out1" / name).read_bytes() == (tmp_path / "out2" / name).read_bytes()


def test_duplicate_across_zone_folders_does_not_depend_on_folder_names(tmp_path):
    # The kept copy must not depend on which zone folder sorts first.
    make_snapshot(tmp_path / "a", [place(1, review_count="100")], [], zone="ZA")
    snap_a = make_snapshot(tmp_path / "a", [place(1, review_count="101")], [], zone="ZB")
    make_snapshot(tmp_path / "b", [place(1, review_count="101")], [], zone="ZA")
    snap_b = make_snapshot(tmp_path / "b", [place(1, review_count="100")], [], zone="ZB")

    run_clean(snap_a, tmp_path, "out1")
    run_clean(snap_b, tmp_path, "out2")

    assert (tmp_path / "out1" / "catalogue.csv").read_bytes() == \
           (tmp_path / "out2" / "catalogue.csv").read_bytes()


def test_empty_value_is_missing_but_not_invalid(tmp_path):
    snap = make_snapshot(tmp_path / "snap", [place(1, review_rating="", review_count="")],
                         [review("FAKE_PID_1", 1, rating="", posted_at_micros="")])

    numbers, out_dir, _ = run_clean(snap, tmp_path)

    assert numbers["invalid"] == {"rating": 0, "review_count": 0}
    assert numbers["reviews_invalid"] == {"rating": 0, "posted_at": 0}
    assert numbers["missing"]["rating"] == numbers["missing"]["review_count"] == 1


def test_reviews_of_a_place_keyed_by_cid_are_not_matched_by_an_empty_place_id(tmp_path):
    # Place 1 has no place_id (key cid:1000). A review with an empty place_id must not attach to it.
    snap = make_snapshot(tmp_path / "snap", [place(1, place_id="")], [review("", 1)])

    numbers, out_dir, _ = run_clean(snap, tmp_path)

    assert read_csv(out_dir / "reviews.csv")[1] == []
    assert numbers["reviews_removed"]["place_not_in_catalogue"] == 1


def test_rows_are_sorted_by_place_key_and_reviews_by_place_and_review_id(tmp_path):
    # A place without place_id (key "cid:...") sorts FIRST by content (empty place_id) but must
    # come where its place_key puts it: "cid:..." > "FAKE_PID_..." because "c" > "F".
    places = [place(2), place(5, place_id="", cid="5000"), place(1)]
    reviews = [review("FAKE_PID_2", 9), review("FAKE_PID_1", 3), review("FAKE_PID_1", 1)]
    snap = make_snapshot(tmp_path / "snap", places, reviews)

    _, out_dir, _ = run_clean(snap, tmp_path)

    keys = [r["place_key"] for r in read_csv(out_dir / "catalogue.csv")[1]]
    assert keys == ["FAKE_PID_1", "FAKE_PID_2", "cid:5000"] == sorted(keys)
    pairs = [(r["place_id"], r["review_id"]) for r in read_csv(out_dir / "reviews.csv")[1]]
    assert pairs == [("FAKE_PID_1", "FAKE_RID_1"), ("FAKE_PID_1", "FAKE_RID_3"),
                     ("FAKE_PID_2", "FAKE_RID_9")]


def test_coordinates_have_7_decimals(tmp_path):
    snap = make_snapshot(tmp_path / "snap", [place(1, latitude="10.05", longitude="106.0500001")], [])

    _, out_dir, _ = run_clean(snap, tmp_path)

    row = read_csv(out_dir / "catalogue.csv")[1][0]
    assert (row["latitude"], row["longitude"]) == ("10.0500000", "106.0500001")


@pytest.mark.parametrize("name", ["latest", "2026-13-01", "2026-1-5"])
def test_snapshot_folder_must_be_a_date(tmp_path, name):
    snap = make_snapshot(tmp_path / "snap", [place(1)], [], date=name)
    with pytest.raises(SnapshotError, match="YYYY-MM-DD"):
        run_clean(snap, tmp_path)


def test_snapshot_without_zone_folders_is_refused(tmp_path):
    empty = tmp_path / "2026-01-15"
    empty.mkdir()
    with pytest.raises(SnapshotError, match="no zone folders"):
        run_clean(empty, tmp_path)


def cli_args(snap, tmp_path):
    return [str(snap), "--out-dir", str(tmp_path / "out"), "--report", str(tmp_path / "report.md"),
            "--zones", str(FIXTURES / "zones_test.json"),
            "--categories", str(FIXTURES / "categories_test.csv"),
            "--keywords", str(FIXTURES / "name_keywords_test.csv")]


def test_cli_writes_the_outputs_and_exits_0(tmp_path, capsys):
    snap = make_snapshot(tmp_path / "snap", [place(1), place(2)], [review("FAKE_PID_1", 1)])

    assert main(cli_args(snap, tmp_path)) == 0

    assert "places 2 -> 2, reviews 1 -> 1" in capsys.readouterr().out
    assert len(read_csv(tmp_path / "out" / "catalogue.csv")[1]) == 2
    assert (tmp_path / "report.md").exists()


def test_cli_reports_a_bad_snapshot_and_exits_2_without_writing(tmp_path, capsys):
    snap = make_snapshot(tmp_path / "snap", [place(1)], [], place_columns=["place_id", "title"])

    assert main(cli_args(snap, tmp_path)) == 2

    assert "missing required columns" in capsys.readouterr().err
    assert not (tmp_path / "out").exists() and not (tmp_path / "report.md").exists()
