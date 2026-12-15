"""AC-12 (FR-9, FR-10, NFR-4): a run writes a complete version folder with both input hashes, the code
commit and the shippable flag; no file holds a reviewer ID or review text; nothing under ml/models
is tracked by git.  AC-13 (NFR-1): two runs give identical metrics and identical model files.
"""
import hashlib
import json
import subprocess

import pandas as pd
import pytest

from rec_support import ML_DIR, SNAPSHOT
from recommender import train
from recommender.artifacts import MODEL_FILES, VERSION_FILES


def sha256(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


@pytest.fixture(scope="module")
def two_runs(tmp_path_factory):
    first = train.train(SNAPSHOT, tmp_path_factory.mktemp("run1"))
    second = train.train(SNAPSHOT, tmp_path_factory.mktemp("run2"))
    return first, second


def test_ac12_version_folder_is_complete(two_runs):
    version = two_runs[0]
    assert version.name.startswith("v1-") and len(version.name) == len("v1-") + 12
    assert sorted(p.name for p in version.iterdir()) == sorted(VERSION_FILES)
    manifest = json.loads((version / "manifest.json").read_text(encoding="utf-8"))
    assert manifest["version"] == version.name
    assert manifest["input_hashes"] == {
        "catalogue.csv": sha256(SNAPSHOT / "catalogue.csv"),
        "reviews.csv": sha256(SNAPSHOT / "reviews.csv"),
    }
    assert len(manifest["git_commit"]) == 40 and isinstance(manifest["git_dirty"], bool)
    assert isinstance(manifest["shippable"], bool)
    metrics = json.loads((version / "metrics.json").read_text(encoding="utf-8"))
    assert manifest["shippable"] == metrics["ship"]["shippable"]


def test_ac12_no_reviewer_id_or_review_text_in_any_file(two_runs):
    reviews = pd.read_csv(SNAPSHOT / "reviews.csv", dtype=str, keep_default_na=False)
    secrets = [s for s in set(reviews.reviewer_id) | set(reviews.text) if s]
    assert secrets   # the check is meaningful only if there is something to look for
    for path in two_runs[0].iterdir():
        content = path.read_bytes()
        leaked = [s for s in secrets if s.encode("utf-8") in content]
        assert not leaked, f"{path.name} contains {leaked[:3]}"


# Model duy nhất được công khai trong repo; model khác bị commit nhầm sẽ làm test này fail.
PUBLISHED_MODEL = "models/recommender/v1-998036697e66/"


def test_ac12_only_the_published_model_is_tracked_by_git():
    out = subprocess.run(["git", "ls-files", "models"], cwd=ML_DIR, capture_output=True, text=True,
                         check=True)
    unexpected = [f for f in out.stdout.splitlines() if not f.startswith(PUBLISHED_MODEL)]
    assert unexpected == []


def test_ac13_two_runs_are_identical(two_runs):
    first, second = two_runs
    assert first.name == second.name
    assert (first / "metrics.json").read_bytes() == (second / "metrics.json").read_bytes()
    for name in MODEL_FILES:
        assert sha256(first / name) == sha256(second / name), name
