"""Unit tests for artifacts.py (T-20). Not locked: free to extend."""
import json

import numpy as np
import pytest

from rec_support import BASE_LAT, BASE_LNG, catalogue, keys, place
from recommender import artifacts, rank


@pytest.fixture
def small():
    places = catalogue([
        place("p-1", km_north=0.2, cuisine="phở", from_name="phở"),
        place("p-2", km_north=0.8, dietary="chay", from_name="chay", rating=None),
        place("p-3", km_north=1.5, venue="café", category="Quán cà phê"),
    ])
    return places, rank.from_places(places, {"w_m": 0.25, "w_q": 0.25, "w_d": 0.5})


def write(tmp_path, small, version="v1-000000000000"):
    places, model = small
    return artifacts.write_version(
        tmp_path, version, model=model, places=places,
        params={"weights": model.weights}, metrics={"k": 10}, report="# report\n",
        manifest={"version": version})


def test_version_id_is_deterministic_and_changes_with_any_input():
    base = artifacts.version_id({"a.csv": "1"}, {"k": 10}, "src")
    assert base == artifacts.version_id({"a.csv": "1"}, {"k": 10}, "src")
    assert base.startswith("v1-") and len(base) == 15
    assert base != artifacts.version_id({"a.csv": "2"}, {"k": 10}, "src")
    assert base != artifacts.version_id({"a.csv": "1"}, {"k": 11}, "src")
    assert base != artifacts.version_id({"a.csv": "1"}, {"k": 10}, "src2")


def test_source_hash_ignores_line_endings(tmp_path):
    (tmp_path / "lf").mkdir()
    (tmp_path / "crlf").mkdir()
    (tmp_path / "lf" / "m.py").write_bytes(b"a = 1\nb = 2\n")
    (tmp_path / "crlf" / "m.py").write_bytes(b"a = 1\r\nb = 2\r\n")
    assert artifacts.source_hash(tmp_path / "lf") == artifacts.source_hash(tmp_path / "crlf")


def test_write_creates_every_file_and_refuses_to_overwrite(tmp_path, small):
    folder = write(tmp_path, small)
    assert sorted(p.name for p in folder.iterdir()) == sorted(artifacts.VERSION_FILES)
    assert not list(tmp_path.glob(".tmp-*"))                   # the temporary folder is gone
    with pytest.raises(FileExistsError):
        write(tmp_path, small)


def test_places_json_has_null_for_a_missing_rating(tmp_path, small):
    records = json.loads((write(tmp_path, small) / "places.json").read_text(encoding="utf-8"))
    by_key = {r["place_key"]: r for r in records}
    assert by_key["p-2"]["rating"] is None and by_key["p-2"]["review_count"] == 0
    assert by_key["p-2"]["tags"] == ["chay"]


def test_load_gives_the_same_recommendations(tmp_path, small):
    _, model = small
    loaded = artifacts.load_version(write(tmp_path, small))
    assert loaded.weights == model.weights
    np.testing.assert_array_equal(loaded.features, model.features)
    for prefs in ([], ["chay"], ["phở"]):
        assert (rank.recommend(loaded, BASE_LAT, BASE_LNG, preferences=prefs)
                == rank.recommend(model, BASE_LAT, BASE_LNG, preferences=prefs))
    assert keys(rank.similar(loaded, "p-1")) == keys(rank.similar(model, "p-1"))


def test_load_refuses_an_incomplete_folder(tmp_path, small):
    folder = write(tmp_path, small)
    (folder / "features.npy").unlink()
    with pytest.raises(FileNotFoundError, match="features.npy"):
        artifacts.load_version(folder)
