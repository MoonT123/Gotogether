"""Spec 002 AC-5 (de-duplication, CK-3) and AC-6 (name, coordinates, zones).

LOCKED after QA approval (step 7). Do not edit to make code pass.
"""
from support import make_snapshot, place, read_csv, run_clean


def catalogue_rows(out_dir):
    return read_csv(out_dir / "catalogue.csv")[1]


# ---------- AC-5 ----------

def test_ac5_each_place_once_and_duplicates_counted(tmp_path):
    places = [
        place(1),
        place(1, title="Quán Thử 1 bản sao"),       # same place_id -> duplicate
        place(2, place_id="", cid="2000"),          # no place_id -> key cid:2000
        place(5, place_id="", cid="2000"),          # same cid -> duplicate
        place(3, place_id="", cid="", data_id=""),  # no key at all -> no_key
        place(4),
    ]
    snap = make_snapshot(tmp_path / "snap", places, [])

    numbers, out_dir, _ = run_clean(snap, tmp_path)

    rows = catalogue_rows(out_dir)
    keys = [r["place_key"] for r in rows]
    assert sorted(keys) == ["FAKE_PID_1", "FAKE_PID_4", "cid:2000"]
    assert len(set(keys)) == len(keys)
    assert numbers["removed"]["duplicate"] == 2
    assert numbers["removed"]["no_key"] == 1
    first = next(r for r in rows if r["place_key"] == "FAKE_PID_1")
    assert first["name"] == "Quán Thử 1"  # the first row is kept (plan D11.3)


def test_ac5_data_id_is_the_last_fallback_key(tmp_path):
    snap = make_snapshot(tmp_path / "snap", [place(7, place_id="", cid="", data_id="0x0:0x7")], [])

    _, out_dir, _ = run_clean(snap, tmp_path)

    assert [r["place_key"] for r in catalogue_rows(out_dir)] == ["data_id:0x0:0x7"]


def test_ac5_same_place_in_two_zone_folders_is_kept_once(tmp_path):
    make_snapshot(tmp_path / "snap", [place(1)], [], zone="ZA")
    snap = make_snapshot(tmp_path / "snap", [place(1)], [], zone="ZB")

    numbers, out_dir, _ = run_clean(snap, tmp_path)

    assert [r["place_key"] for r in catalogue_rows(out_dir)] == ["FAKE_PID_1"]
    assert numbers["places_in"] == 2
    assert numbers["removed"]["duplicate"] == 1


# ---------- AC-6 ----------

def test_ac6_invalid_rows_excluded_and_counted_per_reason(tmp_path):
    places = [
        place(1),                                    # kept, zone ZA
        place(2, title=""),                          # no name
        place(3, title="   "),                       # blank name
        place(4, latitude="abc"),                    # bad coordinates
        place(5, longitude=""),                      # bad coordinates
        place(6, latitude="95"),                     # latitude outside -90..90
        place(7, latitude="10.25"),                  # kept, zone ZB
        place(8, latitude="11.0"),                   # valid but outside every zone
    ]
    snap = make_snapshot(tmp_path / "snap", places, [])

    numbers, out_dir, _ = run_clean(snap, tmp_path)

    rows = catalogue_rows(out_dir)
    assert {r["place_key"]: r["zone"] for r in rows} == {"FAKE_PID_1": "ZA", "FAKE_PID_7": "ZB"}
    assert numbers["removed"]["no_name"] == 2
    assert numbers["removed"]["bad_coordinates"] == 3
    assert numbers["removed"]["outside_zones"] == 1
    assert numbers["per_zone"] == {"ZA": 1, "ZB": 1}


def test_ac6_zone_border_is_inside(tmp_path):
    snap = make_snapshot(tmp_path / "snap", [place(1, latitude="10.1", longitude="106.1")], [])

    _, out_dir, _ = run_clean(snap, tmp_path)

    assert [r["zone"] for r in catalogue_rows(out_dir)] == ["ZA"]
