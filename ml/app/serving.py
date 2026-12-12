"""Nạp một phiên bản model để phục vụ qua HTTP (spec 004, plan D-A2, D-A3). Khung: chưa cài đặt."""
from dataclasses import dataclass
from pathlib import Path

from recommender.rank import Recommender


@dataclass(frozen=True)
class Served:
    version: str
    strategy: str                 # "model" hoặc "popularity_distance" (C3)
    model: Recommender
    places: dict[str, dict]       # place_key -> bản ghi trong places.json
    venues: list[str]
    preferences: list[str]


def load_served(path: Path) -> Served:
    raise NotImplementedError
