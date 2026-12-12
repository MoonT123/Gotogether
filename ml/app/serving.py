"""Nạp một phiên bản model để phục vụ qua HTTP (spec 004, plan D-A2, D-A3).

Tách khỏi phần HTTP để kiểm thử được mà không cần web server, và để main.py/api_v1.py chỉ lo
việc nhận request và trả response.
"""
import dataclasses
import json
import unicodedata
from dataclasses import dataclass
from pathlib import Path

from recommender import artifacts
from recommender.rank import Recommender


@dataclass(frozen=True)
class Served:
    version: str
    strategy: str                 # "model" hoặc "popularity_distance" (C3)
    model: Recommender
    places: dict[str, dict]       # place_key -> bản ghi trong places.json
    venues: list[str]
    preferences: list[str]


def _read_json(path: Path):
    return json.loads(path.read_text(encoding="utf-8"))


def load_served(path: Path) -> Served:
    """Đọc thư mục phiên bản và chọn chiến lược phục vụ. Lỗi (thiếu file, JSON hỏng) được ném ra."""
    path = Path(path)
    model = artifacts.load_version(path)              # thiếu file → FileNotFoundError
    manifest = _read_json(path / "manifest.json")
    places = {p["place_key"]: p for p in _read_json(path / "places.json")}

    # C3: model chỉ được phục vụ khi đã thắng baseline lúc đánh giá (manifest.shippable).
    # Nếu không, phục vụ B2 = cùng công thức nhưng trọng số của baseline "độ phổ biến + khoảng cách".
    # dataclasses.replace tạo bản sao với một trường thay đổi (Recommender là frozen, không sửa tại chỗ).
    if manifest.get("shippable") is True:
        strategy = "model"
    else:
        b2 = _read_json(path / "metrics.json")["weights"]["B2"]
        model = dataclasses.replace(model, weights=dict(b2))
        strategy = "popularity_distance"

    # Một preference p hợp lệ khi có đặc trưng "venue:p" hoặc "tag:p" (features.profile_from_preferences).
    preferences = sorted({name.split(":", 1)[1] for name in model.vocab.names
                          if name.startswith(("venue:", "tag:"))})
    return Served(version=manifest["version"], strategy=strategy, model=model, places=places,
                  venues=sorted(set(model.venues.tolist())), preferences=preferences)


def normalise(text: str) -> str:
    """NFC + bỏ khoảng trắng hai đầu + chữ thường: " Café " và "café" thành một (C21).

    NFC: chữ "é" có thể được gõ thành 1 ký tự hoặc "e" + dấu; NFC gộp về một dạng để so sánh đúng.
    """
    return unicodedata.normalize("NFC", text).strip().lower()


def check_venue(served: Served, venue: str | None) -> str | None:
    """Trả về venue đã chuẩn hoá; venue lạ → ValueError nêu tên nó (C21)."""
    if venue is None:
        return None
    value = normalise(venue)
    if value not in served.venues:
        raise ValueError(f"unknown venue: {venue}")
    return value


def check_preferences(served: Served, preferences: list[str]) -> None:
    """Preference lạ → ValueError nêu tên (FR-9). Kiểm tra TRƯỚC khi gọi model, để mọi ValueError
    khác (bug thật) không bị nhầm thành lỗi của người gọi."""
    known = set(served.preferences)
    unknown = [p for p in preferences if normalise(p) not in known]
    if unknown:
        raise ValueError(f"unknown preference(s): {', '.join(unknown)}")
