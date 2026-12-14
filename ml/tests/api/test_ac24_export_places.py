"""Acceptance tests for spec 004: AC-24 (export of places for the backend, FR-18, C5, C8, C11).

LOCKED after QA approval (step 7). Do not edit to make code pass.

The fixture snapshot is copied and some addresses / weekly hours are replaced with known values
(formats taken from the real catalogue, 2026-12-12: 7 days or empty; "Mở cửa cả ngày", "Đóng cửa",
and days with two time ranges exist). A version is trained from that copy, so `area` (from the
version's address) and `opening_hours` (from the snapshot) can both be checked.
"""
import json
import shutil

import pandas as pd
import pytest

from api_support import DETAIL_FIELDS, SNAPSHOT, places_of
from recommender import export_places, train

WEEK = ("Thứ Hai", "Thứ Ba", "Thứ Tư", "Thứ Năm", "Thứ Sáu", "Thứ Bảy", "Chủ Nhật")


def _hours(**by_day) -> str:
    return json.dumps(by_day, ensure_ascii=False)


SAME_EVERY_DAY = _hours(**{d: ["09:00–02:00"] for d in WEEK})
DIFFERENT = _hours(**{d: ["10:00–14:00", "16:00–22:00"] for d in WEEK[:5]},
                   **{"Thứ Bảy": ["Mở cửa cả ngày"], "Chủ Nhật": ["Đóng cửa"]})

# place_key -> (address, open_hours, expected area, expected opening_hours)
CASES = {
    "fake-place-01": ("468 Đ. Phan Văn Trị, Hạnh Thông, Hồ Chí Minh 700000, Việt Nam", SAME_EVERY_DAY,
                      "Hạnh Thông", "Hằng ngày 09:00–02:00"),
    "fake-place-02": ("12 Nguyễn Văn Hưởng, Quận 2, Hồ Chí Minh, Việt Nam", DIFFERENT,
                      "Quận 2",
                      "T2 10:00–14:00, 16:00–22:00; T3 10:00–14:00, 16:00–22:00; "
                      "T4 10:00–14:00, 16:00–22:00; T5 10:00–14:00, 16:00–22:00; "
                      "T6 10:00–14:00, 16:00–22:00; T7 Mở cửa cả ngày; CN Đóng cửa"),
    "fake-place-03": ("Số 5, Hồ Chí Minh 70000, Việt Nam", "{}", "Ho Chi Minh City", None),
    "fake-place-04": ("23 Hồng Đức, Thủ Đức, Hồ Chí Minh, Việt Nam", "", "Thủ Đức", None),
    # C24: a place across the river in Đồng Nai province, and one in former Bình Dương (HCMC since 07/2025).
    "fake-place-05": ("175 Lý Thái Tổ, Đại Phước, Đồng Nai 76000, Việt Nam", "{}", "Đại Phước", None),
    "fake-place-06": ("1 Đại lộ Bình Dương, Phú Lợi, Bình Dương, Việt Nam", "{}", "Phú Lợi", None),
}

# C24: place_key -> expected city; every other place is in Ho Chi Minh City.
CITIES = {"fake-place-05": "Đồng Nai"}


@pytest.fixture(scope="module")
def setup(tmp_path_factory):
    root = tmp_path_factory.mktemp("export")
    snapshot = root / "snapshot"
    shutil.copytree(SNAPSHOT, snapshot)
    catalogue = pd.read_csv(snapshot / "catalogue.csv", dtype=str, keep_default_na=False)
    for key, (address, hours, _, _) in CASES.items():
        catalogue.loc[catalogue["place_key"] == key, ["address", "open_hours"]] = [address, hours]
    catalogue.to_csv(snapshot / "catalogue.csv", index=False)
    version = train.train(snapshot, root / "models")
    return version, snapshot, root


def test_ac24_every_version_place_appears_once_with_its_fields(setup):
    version, snapshot, _ = setup
    places = places_of(version)

    records = export_places.export_places(version, snapshot)

    assert [r["place_key"] for r in records] == [p["place_key"] for p in places]
    for record, place in zip(records, places):
        assert set(record) == DETAIL_FIELDS | {"area", "city", "opening_hours"}
        assert {k: record[k] for k in DETAIL_FIELDS} == {k: place[k] for k in DETAIL_FIELDS}


@pytest.mark.parametrize("key", sorted(CASES))
def test_ac24_area_and_opening_hours_follow_c5_and_c8(setup, key):
    version, snapshot, _ = setup
    _, _, area, hours = CASES[key]

    record = {r["place_key"]: r for r in export_places.export_places(version, snapshot)}[key]

    assert record["area"] == area
    assert record["opening_hours"] == hours


def test_ac24_city_follows_c24(setup):
    version, snapshot, _ = setup

    records = export_places.export_places(version, snapshot)

    assert {r["place_key"]: r["city"] for r in records} == {
        r["place_key"]: CITIES.get(r["place_key"], "Ho Chi Minh City") for r in records}


def test_ac24_command_writes_the_file(setup):
    version, snapshot, root = setup
    out = root / "out" / "places.json"

    assert export_places.main([str(version), str(snapshot), str(out)]) == 0

    written = json.loads(out.read_text(encoding="utf-8"))
    assert written == export_places.export_places(version, snapshot)


def test_ac24_a_key_missing_from_the_snapshot_fails_without_a_file(setup, tmp_path, capsys):
    version, snapshot, _ = setup
    broken = tmp_path / "snapshot"
    shutil.copytree(snapshot, broken)
    catalogue = pd.read_csv(broken / "catalogue.csv", dtype=str, keep_default_na=False)
    catalogue[catalogue["place_key"] != "fake-place-07"].to_csv(broken / "catalogue.csv", index=False)
    out = tmp_path / "places.json"

    code = export_places.main([str(version), str(broken), str(out)])

    assert code == 2
    assert "fake-place-07" in capsys.readouterr().err
    assert not out.exists()
