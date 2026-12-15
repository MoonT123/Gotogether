"""Leave-last-date-out splits (spec 003 FR-7, FR-8, AC-10; plan D7; C3, C6; analysis A-5, A-9).

test:        for every reviewer with >= 2 review dates, ALL reviews on the latest date are held out;
             the earlier reviews are the history.
validation:  the test held-out reviews are removed first, then the same rule is applied again, so the
             target is each reviewer's second-latest date (used only to choose weights).
Relevant = a held-out place rated >= 4 (C3). Reviews with an empty reviewer ID or no rating are
dropped before anything else (A-5). Reviewer IDs stay in memory only (NFR-4).
"""
from __future__ import annotations

from dataclasses import dataclass

import pandas as pd

RELEVANT_MIN_RATING = 4


@dataclass(frozen=True)
class Split:
    history: pd.DataFrame             # every usable review that is not held out (and, for validation, not test)
    heldout: pd.DataFrame             # the held-out reviews
    relevant: dict[str, set[str]]     # reviewer -> held-out places rated >= 4 (reviewers with none are absent)
    relevant_any: dict[str, set[str]] # reviewer -> all held-out places


def usable(reviews: pd.DataFrame) -> pd.DataFrame:
    """Drop reviews with an empty reviewer ID or no rating (analysis A-5), sorted by review_id."""
    reviewer = reviews["reviewer_id"]
    keep = reviewer.notna() & (reviewer.astype(str).str.strip() != "") & reviews["rating"].notna()
    return reviews[keep].sort_values("review_id", kind="stable").reset_index(drop=True)


def _hold_out_latest(reviews: pd.DataFrame) -> tuple[pd.DataFrame, pd.DataFrame]:
    """(history, heldout): every review on the latest date of a reviewer with >= 2 dates is held out."""
    by_reviewer = reviews.groupby("reviewer_id")["posted_at"]
    n_dates = by_reviewer.transform("nunique")
    latest = by_reviewer.transform("max")      # ISO dates (YYYY-MM-DD) sort correctly as text
    held = (n_dates >= 2) & (reviews["posted_at"] == latest)
    return reviews[~held], reviews[held]


def _group(heldout: pd.DataFrame) -> dict[str, set[str]]:
    return {reviewer: set(rows["place_id"]) for reviewer, rows in heldout.groupby("reviewer_id")}


def split(reviews: pd.DataFrame, target: str = "test") -> Split:
    """target is "test" or "validation"; anything else raises ValueError."""
    if target not in ("test", "validation"):
        raise ValueError(f"target must be 'test' or 'validation', not {target!r}")
    history, heldout = _hold_out_latest(usable(reviews))
    if target == "validation":
        # The test reviews are thrown away (never seen while tuning); the same rule applied again
        # holds out each reviewer's second-latest date (only reviewers with >= 3 dates qualify).
        history, heldout = _hold_out_latest(history)
    # A place already in the reviewer's history cannot be recommended again (it is excluded from
    # the candidates), so it cannot count as a hit either (analysis A-9: 0 such pairs today).
    seen = set(zip(history["reviewer_id"], history["place_id"]))
    repeat = [(r, p) in seen for r, p in zip(heldout["reviewer_id"], heldout["place_id"])]
    heldout = heldout[~pd.Series(repeat, index=heldout.index, dtype=bool)]
    good = heldout[heldout["rating"] >= RELEVANT_MIN_RATING]
    return Split(
        history=history.reset_index(drop=True),
        heldout=heldout.reset_index(drop=True),
        relevant=_group(good),
        relevant_any=_group(heldout),
    )
