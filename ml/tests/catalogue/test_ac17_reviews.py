"""Spec 002 AC-17: the reviews table (FR-17, CK-6).

LOCKED after QA approval (step 7). Do not edit to make code pass.
"""
from support import REVIEWS_COLUMNS, make_snapshot, place, read_csv, review, run_clean


def test_ac17_reviews_cleaned_and_counted(tmp_path):
    places = [place(1), place(2, category="Khách sạn")]  # place 2 is excluded (hotel)
    reviews = [
        review("FAKE_PID_1", 1),
        review("FAKE_PID_1", 1),                  # duplicate review_id
        review("FAKE_PID_1", 2, review_id=""),    # empty review_id
        review("FAKE_PID_1", 3, rating="0"),      # rating outside 1..5 -> missing, counted
        review("FAKE_PID_2", 4),                  # its place is not in the catalogue
        review("FAKE_PID_1", 5),
    ]
    snap = make_snapshot(tmp_path / "snap", places, reviews)

    numbers, out_dir, _ = run_clean(snap, tmp_path)

    header, rows = read_csv(out_dir / "reviews.csv")
    assert header == REVIEWS_COLUMNS
    assert sorted(r["review_id"] for r in rows) == ["FAKE_RID_1", "FAKE_RID_3", "FAKE_RID_5"]
    assert next(r for r in rows if r["review_id"] == "FAKE_RID_3")["rating"] == ""
    assert numbers["reviews_removed"] == {"no_review_id": 1, "duplicate": 1,
                                          "place_not_in_catalogue": 1}
    assert numbers["reviews_invalid"]["rating"] == 1
    assert numbers["reviews_in"] == 6
    assert numbers["reviews_out"] == len(rows) == 6 - 3
    assert {r["posted_at"] for r in rows} == {"2026-01-01"}  # UTC date from microseconds


def test_ac17_reviewer_aggregates(tmp_path):
    places = [place(1), place(2), place(3)]
    reviews = [
        review("FAKE_PID_1", 1, reviewer_id="777"),
        review("FAKE_PID_2", 2, reviewer_id="777"),   # same reviewer, second place
        review("FAKE_PID_3", 3, reviewer_id="888"),
    ]
    snap = make_snapshot(tmp_path / "snap", places, reviews)

    numbers, _, _ = run_clean(snap, tmp_path)

    assert numbers["reviewers"] == 2
    assert numbers["reviewers_2plus"] == 1
