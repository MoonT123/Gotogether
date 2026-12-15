"""Versioned model folders (spec 003 FR-9, NFR-1, NFR-3, NFR-4; plan D8).

version = "v1-" + first 12 hex of SHA-256 over (input hashes + params + source hash). The same
inputs, parameters and code always give the same version name (content-addressed). An existing
version folder is never overwritten.

Folder content (plan D8):
  features.npy     float32 n x d   place vectors (rows in place_key order)
  quality.npy      float64 n       quality scaled 0..1
  coords.npy       float64 n x 2   latitude, longitude
  places.json      what spec 004 returns for a place (no review data)
  vocabulary.json  feature names, IDF, group boundaries
  params.json      every parameter, the served weights and the quality prior
  metrics.json     the evaluation (aggregates only, NFR-4)
  report.md        the same, readable
  manifest.json    version, input hashes, git commit, creation time, shippable
"""
from __future__ import annotations

import hashlib
import json
import math
import shutil
from pathlib import Path

import numpy as np
import pandas as pd

from recommender.features import Vocabulary, _split_tags
from recommender.rank import Recommender

MODEL_FILES = ("features.npy", "quality.npy", "coords.npy", "places.json", "vocabulary.json", "params.json")
VERSION_FILES = MODEL_FILES + ("metrics.json", "report.md", "manifest.json")
MIN_FREE_DISK_GB = 10.0   # CLAUDE.md stop line for C:


def source_hash(package_dir: Path) -> str:
    """SHA-256 over the .py files of the package (sorted by name, bytes only)."""
    digest = hashlib.sha256()
    for path in sorted(Path(package_dir).glob("*.py")):
        # CRLF -> LF: a Windows checkout (core.autocrlf) and a Linux checkout give the same hash
        digest.update(path.name.encode("utf-8") + b"\0")
        digest.update(path.read_bytes().replace(b"\r\n", b"\n") + b"\0")
    return digest.hexdigest()


def _json_bytes(data) -> bytes:
    """Deterministic JSON: sorted keys, UTF-8 (Vietnamese stays readable), LF, final newline."""
    return (json.dumps(data, ensure_ascii=False, sort_keys=True, indent=1) + "\n").encode("utf-8")


def version_id(input_hashes: dict, params: dict, source: str) -> str:
    payload = _json_bytes({"inputs": input_hashes, "params": params, "source": source})
    return "v1-" + hashlib.sha256(payload).hexdigest()[:12]


def _clean(value):
    """NaN -> None (JSON null); numpy numbers -> plain Python numbers."""
    if isinstance(value, (float, np.floating)):
        return None if math.isnan(value) else float(value)
    if isinstance(value, np.integer):
        return int(value)
    return value


def _places_records(places: pd.DataFrame) -> list[dict]:
    """One record per place, in place_key order: only catalogue data, never review data (NFR-4)."""
    places = places.sort_values("place_key", kind="stable")
    records = []
    for row in places.itertuples(index=False):
        tags = sorted(set(_split_tags(row.cuisine_tags)) | set(_split_tags(row.dietary_tags))
                      | set(_split_tags(row.tags_from_name)))
        records.append({
            "place_key": str(row.place_key), "name": str(row.name), "venue": str(row.venue),
            "category": str(row.category or ""), "tags": tags,
            "lat": _clean(row.latitude), "lng": _clean(row.longitude),
            "rating": _clean(row.rating), "review_count": int(row.review_count),
            "address": str(row.address or ""),
        })
    return records


def _check_disk(folder: Path) -> None:
    """Refuse to write when the drive would go below the 10 GB stop line (NFR-3)."""
    anchor = Path(folder).resolve().anchor or "."
    free_gb = shutil.disk_usage(anchor).free / 1e9
    if free_gb < MIN_FREE_DISK_GB:
        raise OSError(f"only {free_gb:.1f} GB free on {anchor}; the stop line is {MIN_FREE_DISK_GB} GB")


def write_version(models_dir: Path, version: str, *, model: Recommender, places, params: dict,
                  metrics: dict, report: str, manifest: dict) -> Path:
    """Write VERSION_FILES into models_dir/version; FileExistsError if the folder exists."""
    models_dir = Path(models_dir)
    final = models_dir / version
    if final.exists():
        raise FileExistsError(f"version {version} already exists in {models_dir}")
    models_dir.mkdir(parents=True, exist_ok=True)
    _check_disk(models_dir)
    # Write everything into a temporary folder, then rename it in one step: a crash can never
    # leave a half-written version that looks complete.
    tmp = models_dir / f".tmp-{version}"
    if tmp.exists():
        shutil.rmtree(tmp)
    tmp.mkdir()
    try:
        np.save(tmp / "features.npy", model.features.astype(np.float32))
        np.save(tmp / "quality.npy", model.quality.astype(np.float64))
        np.save(tmp / "coords.npy", np.column_stack([model.lat, model.lng]).astype(np.float64))
        files = {
            "places.json": _places_records(places),
            "vocabulary.json": {"names": list(model.vocab.names), "idf": model.vocab.idf.tolist(),
                                "groups": {g: [s.start, s.stop] for g, s in model.vocab.groups.items()}},
            "params.json": params,
            "metrics.json": metrics,
            "manifest.json": manifest,
        }
        for name, data in files.items():
            (tmp / name).write_bytes(_json_bytes(data))
        (tmp / "report.md").write_bytes(report.encode("utf-8"))
        tmp.rename(final)
    except BaseException:
        shutil.rmtree(tmp, ignore_errors=True)
        raise
    return final


def load_version(path: Path) -> Recommender:
    """Rebuild the Recommender that spec 004 serves, from a version folder."""
    path = Path(path)
    missing = [name for name in MODEL_FILES if not (path / name).is_file()]
    if missing:
        raise FileNotFoundError(f"{path} is not a complete version: missing {', '.join(missing)}")
    places = json.loads((path / "places.json").read_text(encoding="utf-8"))
    vocab_data = json.loads((path / "vocabulary.json").read_text(encoding="utf-8"))
    params = json.loads((path / "params.json").read_text(encoding="utf-8"))
    coords = np.load(path / "coords.npy")
    vocab = Vocabulary(names=tuple(vocab_data["names"]), idf=np.array(vocab_data["idf"], dtype=np.float64),
                       groups={g: slice(a, b) for g, (a, b) in vocab_data["groups"].items()})
    return Recommender(
        keys=np.array([p["place_key"] for p in places]),
        venues=np.array([p["venue"] for p in places]),
        lat=coords[:, 0], lng=coords[:, 1],
        quality=np.load(path / "quality.npy"),
        features=np.load(path / "features.npy"),
        vocab=vocab,
        weights=dict(params["weights"]),
    )
