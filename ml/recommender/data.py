"""Load and validate a cleaned snapshot (spec 003 FR-1, AC-1; NFR-4).

A snapshot folder is the output of spec 002: `catalogue.csv` (one row per place) and
`reviews.csv` (one row per review). Training must stop with a clear message if either file or a
needed column is missing, before anything is written.
"""
from __future__ import annotations

import hashlib
from dataclasses import dataclass
from pathlib import Path

import pandas as pd

# The columns the recommender reads. Other columns may exist; they are ignored.
PLACE_COLUMNS = (
    "place_key", "name", "category", "venue", "cuisine_tags", "dietary_tags", "tags_from_name",
    "latitude", "longitude", "rating", "review_count", "address",
)
# `text` and `language` are deliberately NOT here: review text never enters the model (NFR-4).
REVIEW_COLUMNS = ("place_id", "review_id", "reviewer_id", "rating", "posted_at")

CATALOGUE_FILE = "catalogue.csv"
REVIEWS_FILE = "reviews.csv"


class SnapshotError(ValueError):
    """The snapshot folder cannot be used (missing file or column). The message names what is wrong."""


@dataclass(frozen=True)
class Snapshot:
    places: pd.DataFrame    # PLACE_COLUMNS only, sorted by place_key
    reviews: pd.DataFrame   # REVIEW_COLUMNS only, sorted by review_id
    hashes: dict[str, str]  # {"catalogue.csv": sha256 hex, "reviews.csv": sha256 hex}


def sha256_file(path: Path) -> str:
    """SHA-256 of a file's bytes, as 64 hex characters."""
    digest = hashlib.sha256()
    with Path(path).open("rb") as f:
        # read in 1 MB blocks so a big file never has to fit in memory at once
        for block in iter(lambda: f.read(1 << 20), b""):
            digest.update(block)
    return digest.hexdigest()


def _read(folder: Path, file_name: str, columns: tuple[str, ...], dtypes: dict) -> pd.DataFrame:
    """Read one CSV, check its columns, keep only the ones we need."""
    path = folder / file_name
    if not path.is_file():
        raise SnapshotError(f"{file_name} is missing in {folder}")
    # Read only the header first: a missing column is reported without reading the whole file.
    header = pd.read_csv(path, nrows=0).columns
    missing = [c for c in columns if c not in header]
    if missing:
        raise SnapshotError(f"{file_name} is missing column(s): {', '.join(missing)}")
    # usecols: `text` and `language` of reviews.csv are never even loaded (NFR-4).
    # keep_default_na=False + na_values=[""]: only an empty cell is "missing"; a tag called "NA"
    # or "null" stays text.
    return pd.read_csv(path, usecols=list(columns), dtype=dtypes, keep_default_na=False,
                       na_values=[""])


def load_snapshot(folder: Path) -> Snapshot:
    """Read and validate both files; raise SnapshotError naming the missing file or column."""
    folder = Path(folder)
    if not folder.is_dir():
        raise SnapshotError(f"snapshot folder not found: {folder}")
    text_columns = ("place_key", "name", "category", "venue", "cuisine_tags", "dietary_tags",
                    "tags_from_name", "address")
    places = _read(folder, CATALOGUE_FILE, PLACE_COLUMNS, {c: str for c in text_columns})
    reviews = _read(folder, REVIEWS_FILE, REVIEW_COLUMNS,
                    {"place_id": str, "review_id": str, "reviewer_id": str, "posted_at": str})
    # Empty tag cells mean "no tags": use "" instead of NaN so later code can always .split(";").
    for column in ("cuisine_tags", "dietary_tags", "tags_from_name", "category", "address"):
        places[column] = places[column].fillna("")
    if places["place_key"].isna().any() or not places["place_key"].is_unique:
        raise SnapshotError(f"{CATALOGUE_FILE}: place_key must be present and unique")
    # Sorting makes every later step independent of the row order in the files (NFR-1).
    places = places.sort_values("place_key", kind="stable").reset_index(drop=True)
    reviews = reviews.sort_values("review_id", kind="stable").reset_index(drop=True)
    hashes = {name: sha256_file(folder / name) for name in (CATALOGUE_FILE, REVIEWS_FILE)}
    return Snapshot(places=places, reviews=reviews, hashes=hashes)
