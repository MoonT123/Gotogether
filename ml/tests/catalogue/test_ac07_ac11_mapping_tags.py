"""Spec 002 AC-7 (category keep/drop/unmapped, CK-4) and AC-11 (tags, tags_from_name, CK-5).

Uses fixtures/categories_test.csv and fixtures/name_keywords_test.csv.
LOCKED after QA approval (step 7). Do not edit to make code pass.
"""
import unicodedata

from support import make_snapshot, place, read_csv, run_clean


def by_key(out_dir):
    return {r["place_key"]: r for r in read_csv(out_dir / "catalogue.csv")[1]}


# ---------- AC-7 ----------

def test_ac7_keep_drop_unmapped_and_empty_categories(tmp_path):
    places = [
        place(1, category="Nhà hàng"),          # keep
        place(2, category="Khách sạn"),         # drop (hotel)
        place(3, category="Tiệm Lạ Chưa Map"),  # unmapped
        place(4, category=""),                  # empty
    ]
    snap = make_snapshot(tmp_path / "snap", places, [])

    numbers, out_dir, report_path = run_clean(snap, tmp_path)

    assert list(by_key(out_dir)) == ["FAKE_PID_1"]
    assert numbers["removed"]["category_drop"] == 1
    assert numbers["removed"]["category_unmapped"] == 2
    assert numbers["unmapped_categories"] == {"Tiệm Lạ Chưa Map": 1, "": 1}
    assert "Tiệm Lạ Chưa Map" in report_path.read_text(encoding="utf-8")


# ---------- AC-11 ----------

def test_ac11_category_gives_cuisine_dietary_and_venue(tmp_path):
    places = [place(1, category="Nhà hàng phở"), place(2, category="Nhà hàng món chay")]
    snap = make_snapshot(tmp_path / "snap", places, [])

    _, out_dir, _ = run_clean(snap, tmp_path)

    rows = by_key(out_dir)
    assert (rows["FAKE_PID_1"]["cuisine_tags"], rows["FAKE_PID_1"]["dietary_tags"]) == ("phở", "")
    assert (rows["FAKE_PID_2"]["cuisine_tags"], rows["FAKE_PID_2"]["dietary_tags"]) == ("", "chay")
    assert rows["FAKE_PID_1"]["venue"] == rows["FAKE_PID_2"]["venue"] == "restaurant"


def test_ac11_tags_from_name_whole_words_only(tmp_path):
    places = [
        place(1, title="Phở Hòa"),
        place(2, title="Steak House Thử"),                         # must NOT match keyword "tea"
        place(3, title="PHỞ GÀ VÀ CƠM TẤM"),                       # upper case, two keywords
        place(4, title=unicodedata.normalize("NFD", "Phở Bò")),   # decomposed accents (NFD)
    ]
    snap = make_snapshot(tmp_path / "snap", places, [])

    _, out_dir, _ = run_clean(snap, tmp_path)

    rows = by_key(out_dir)
    assert rows["FAKE_PID_1"]["tags_from_name"] == "phở"
    assert rows["FAKE_PID_2"]["tags_from_name"] == ""
    assert rows["FAKE_PID_3"]["tags_from_name"] == "cơm tấm;phở"  # sorted, joined with ;
    assert rows["FAKE_PID_4"]["tags_from_name"] == "phở"


def test_ac11_name_tags_stay_separate_from_category_tags(tmp_path):  # C5
    snap = make_snapshot(tmp_path / "snap", [place(1, title="Phở Hòa", category="Nhà hàng")], [])

    _, out_dir, _ = run_clean(snap, tmp_path)

    row = by_key(out_dir)["FAKE_PID_1"]
    assert row["cuisine_tags"] == ""
    assert row["tags_from_name"] == "phở"


def test_ac11_report_gives_share_with_a_cuisine_tag(tmp_path):
    places = [place(1, category="Nhà hàng phở"), place(2, category="Nhà hàng")]
    snap = make_snapshot(tmp_path / "snap", places, [])

    numbers, _, _ = run_clean(snap, tmp_path)

    assert numbers["share_with_cuisine_tag"] == 0.5
