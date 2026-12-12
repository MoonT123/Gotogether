"""Place vectors and user profiles (spec 003 FR-3, AC-3, AC-16; plan D3, D4; analysis A-3, A-4, A-7).

Every place becomes a vector of numbers, one position per feature. Feature names:
  venue:<venue>     e.g. venue:café
  tag:<tag>         every cuisine, dietary and name tag, e.g. tag:chay, tag:lẩu
  cat:<category>    the Google category, e.g. cat:Quán cà phê
  word:<word>       a word of the place name found in >= min_name_df names and <= max_name_df of names
Each group (tags, category, words) is weighted by IDF and normalised to length 1, then scaled by
1/sqrt(3); a place without, say, name words simply has a zero block there.

A PROFILE (preferences, a user's history, or the source place of similar()) is built the same way,
but each of its non-empty blocks is scaled by sqrt(3) / (number of non-empty blocks). Then
    place · profile = the MEAN cosine over the groups the profile has     (0..1; identical = 1)
A missing group on the place side counts as 0, so sharing a name word can only raise similarity.
(Implementation finding I-1, 2026-12-10: re-normalising the whole place vector, analysis A-3, let a
café WITHOUT name words score 2/(sqrt 3 * sqrt 2) = 0.816 against a Highlands café, above another
Highlands café that shares the brand word.)
"""
from __future__ import annotations

import math
import re
import unicodedata
from collections import Counter
from dataclasses import dataclass

import numpy as np
import pandas as pd

MIN_NAME_DF = 3        # a name word must appear in at least 3 names (plan D3)
MAX_NAME_DF = 0.10     # ... and in at most 10% of names (analysis A-4)


@dataclass(frozen=True)
class Vocabulary:
    names: tuple[str, ...]     # feature names, in column order
    idf: np.ndarray            # one IDF weight per feature (float64)
    groups: dict[str, slice]   # "tags", "category", "words" -> their columns


GROUPS = ("tags", "category", "words")
# A run of letters. [^\W\d_] = "a word character that is not a digit and not '_'", i.e. a letter
# in any language (Vietnamese letters included, once the text is in NFC form).
_LETTERS = re.compile(r"[^\W\d_]+")


def _nfc(text: str) -> str:
    """Unicode NFC: "ế" typed as e + two combining marks becomes the single character "ế"."""
    return unicodedata.normalize("NFC", text)


def name_words(name: str) -> list[str]:
    """Words of a name: NFC, lowercase, split on anything that is not a letter, digits dropped, sorted, unique."""
    return sorted(set(_LETTERS.findall(_nfc(str(name)).lower())))


def _split_tags(cell) -> list[str]:
    """'japanese;nướng' -> ['japanese', 'nướng']; an empty cell -> []."""
    if not isinstance(cell, str):
        return []
    return [t.strip() for t in _nfc(cell).split(";") if t.strip()]


def _tag_features(row) -> set[str]:
    features = set()
    if isinstance(row.venue, str) and row.venue.strip():
        features.add(f"venue:{_nfc(row.venue.strip())}")
    for column in (row.cuisine_tags, row.dietary_tags, row.tags_from_name):
        features.update(f"tag:{t}" for t in _split_tags(column))
    return features


def _category_features(row) -> set[str]:
    category = row.category.strip() if isinstance(row.category, str) else ""
    return {f"cat:{_nfc(category)}"} if category else set()


def _place_features(places: pd.DataFrame) -> list[dict[str, set[str]]]:
    """For every place: {"tags": {...}, "category": {...}, "words": {...}} (words not yet filtered)."""
    return [
        {"tags": _tag_features(row), "category": _category_features(row),
         "words": {f"word:{w}" for w in name_words(row.name)}}
        for row in places.itertuples(index=False)
    ]


def build_vocabulary(places: pd.DataFrame, min_name_df: int = MIN_NAME_DF,
                     max_name_df: float = MAX_NAME_DF) -> Vocabulary:
    """Collect the feature names of all places and their IDF = ln(N / df) + 1."""
    n = len(places)
    per_place = _place_features(places)
    names: list[str] = []
    idf: list[float] = []
    groups: dict[str, slice] = {}
    for group in GROUPS:
        # df = document frequency = in how many places the feature appears
        df = Counter(f for features in per_place for f in features[group])
        if group == "words":
            # keep chain names (>= 3 places) but drop generic words (> 10% of places), analysis A-4
            df = Counter({w: c for w, c in df.items() if min_name_df <= c <= max_name_df * n})
        start = len(names)
        for feature in sorted(df):                       # sorted: the same order on every run
            names.append(feature)
            # rare feature -> large weight; a feature in every place -> weight 1 (ln 1 + 1)
            idf.append(math.log(n / df[feature]) + 1.0)
        groups[group] = slice(start, len(names))
    return Vocabulary(names=tuple(names), idf=np.array(idf, dtype=np.float64), groups=groups)


def _normalise_rows(matrix: np.ndarray) -> np.ndarray:
    """Divide every row by its length (L2 norm); an all-zero row stays zero."""
    norms = np.linalg.norm(matrix, axis=1, keepdims=True)
    return np.divide(matrix, norms, out=np.zeros_like(matrix), where=norms > 0)


def place_vectors(places: pd.DataFrame, vocab: Vocabulary) -> np.ndarray:
    """float32 matrix, one row per place (same order as `places`); each non-empty group block has
    length 1/sqrt(3), so a place with all three groups has length 1."""
    index = {name: i for i, name in enumerate(vocab.names)}
    matrix = np.zeros((len(places), len(vocab.names)), dtype=np.float64)
    for row, features in enumerate(_place_features(places)):
        for group in GROUPS:
            for feature in features[group]:
                column = index.get(feature)            # unknown or filtered-out word -> ignored
                if column is not None:
                    matrix[row, column] = vocab.idf[column]
    block_length = 1.0 / math.sqrt(len(GROUPS))
    for group in GROUPS:                               # each group gets the same total weight
        part = vocab.groups[group]
        matrix[:, part] = _normalise_rows(matrix[:, part]) * block_length
    return matrix.astype(np.float32)


def as_profile(vector: np.ndarray, vocab: Vocabulary) -> np.ndarray:
    """Turn any raw vector into a profile: place · profile = mean cosine over the profile's groups."""
    profile = np.asarray(vector, dtype=np.float64).copy()
    blocks = []
    for group in GROUPS:
        part = vocab.groups[group]
        norm = np.linalg.norm(profile[part])
        if norm > 0:
            profile[part] /= norm                      # this group of the profile: length 1
            blocks.append(part)
    if not blocks:
        return np.zeros(len(vocab.names), dtype=np.float32)   # nothing known: cold start
    # place blocks are 1/sqrt(3) long, so the dot product of one block = cos / sqrt(3);
    # multiplying the profile by sqrt(3) / n_blocks turns the sum into the mean of the cosines
    profile *= math.sqrt(len(GROUPS)) / len(blocks)
    return profile.astype(np.float32)


def feature_names(vector: np.ndarray, vocab: Vocabulary) -> set[str]:
    """The names of the non-zero features of one vector."""
    return {vocab.names[i] for i in np.flatnonzero(vector)}


def profile_from_preferences(preferences, vocab: Vocabulary) -> np.ndarray:
    """A user profile from chosen preferences: `p` switches on venue:p and/or tag:p.

    A preference that matches neither raises ValueError naming it (analysis A-7).
    An empty list gives the zero vector (cold start, FR-6).
    """
    index = {name: i for i, name in enumerate(vocab.names)}
    profile = np.zeros(len(vocab.names), dtype=np.float64)
    unknown = []
    for preference in preferences:
        p = _nfc(str(preference)).strip().lower()
        columns = [index[f] for f in (f"venue:{p}", f"tag:{p}") if f in index]
        if not columns:
            unknown.append(str(preference))
        for column in columns:
            profile[column] = vocab.idf[column]
    if unknown:
        raise ValueError(f"unknown preference(s): {', '.join(unknown)}")
    return as_profile(profile, vocab)                  # only the tags group: match = tag cosine


def profile_from_history(vectors: np.ndarray, ratings: np.ndarray, vocab: Vocabulary) -> np.ndarray:
    """Sum of the visited places' vectors weighted by max(rating - 2, 0), as a profile (plan D4)."""
    # 1-2 stars -> weight 0 (ignored), 3 -> 1, 4 -> 2, 5 -> 3; a missing rating -> 0
    weights = np.nan_to_num(np.clip(np.asarray(ratings, dtype=np.float64) - 2.0, 0.0, None))
    return as_profile(weights @ np.asarray(vectors, dtype=np.float64), vocab)
