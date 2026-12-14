"""AC-1 (FR-1): a snapshot missing reviews.csv or a required column stops training with an error that
names what is missing, and no version folder is written."""
import shutil

import pandas as pd
import pytest

from rec_support import SNAPSHOT
from recommender import train
from recommender.data import SnapshotError, load_snapshot


@pytest.fixture
def snapshot_copy(tmp_path):
    folder = tmp_path / "snapshot"
    shutil.copytree(SNAPSHOT, folder)
    return folder


def test_ac1_missing_reviews_file_names_it(snapshot_copy):
    (snapshot_copy / "reviews.csv").unlink()
    with pytest.raises(SnapshotError, match="reviews.csv"):
        load_snapshot(snapshot_copy)


def test_ac1_missing_column_names_it(snapshot_copy):
    path = snapshot_copy / "catalogue.csv"
    pd.read_csv(path).drop(columns=["latitude"]).to_csv(path, index=False)
    with pytest.raises(SnapshotError, match="latitude"):
        load_snapshot(snapshot_copy)


def test_ac1_missing_review_column_names_it(snapshot_copy):
    path = snapshot_copy / "reviews.csv"
    pd.read_csv(path).drop(columns=["posted_at"]).to_csv(path, index=False)
    with pytest.raises(SnapshotError, match="posted_at"):
        load_snapshot(snapshot_copy)


def test_ac1_cli_stops_with_exit_2_and_writes_nothing(snapshot_copy, tmp_path, capsys):
    (snapshot_copy / "reviews.csv").unlink()
    models_dir = tmp_path / "models"
    code = train.main([str(snapshot_copy), "--models-dir", str(models_dir)])
    assert code == 2
    assert "reviews.csv" in capsys.readouterr().err
    # no version folder: the models folder is absent or empty
    assert not models_dir.exists() or not any(models_dir.iterdir())
