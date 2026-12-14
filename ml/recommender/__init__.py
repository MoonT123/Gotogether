"""Spec 003: restaurant recommender v1 (popularity + content + distance).

data.py       load + validate a cleaned snapshot, SHA-256 of the inputs   (FR-1)
quality.py    Bayesian quality score                                       (FR-2)
features.py   place vectors: tags + category + name words, IDF, profiles   (FR-3)
rank.py       haversine distance, recommend(), similar()                   (FR-4..FR-6)
split.py      leave-last-date-out test / validation splits                 (FR-7, FR-8)
evaluate.py   metrics, systems R / B1 / B2 / M, bootstrap, ship rule       (FR-7, FR-10)
artifacts.py  content-addressed versions: write / load                     (FR-9)
train.py      command line: python -m recommender.train <snapshot_dir>     (FR-11)

Spec 004 (the API) imports rank.py and artifacts.load_version(), so ranking is written once.
"""
