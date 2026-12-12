"""Hàm dùng chung cho test spec 004 (import bằng `from api_support import ...`).

Tên api_support (không phải support) để không trùng với tests/catalogue/support.py và
tests/recommender/rec_support.py: pytest đưa mọi thư mục test vào sys.path.

Mọi dữ liệu ở đây là GIẢ: snapshot fixture của spec 003 (40 quán, 20 café, 20 restaurant).
"""
import json
import shutil
from pathlib import Path

ML_DIR = Path(__file__).resolve().parents[2]                       # tests/api/api_support.py -> ml/
SNAPSHOT = ML_DIR / "tests" / "recommender" / "fixtures" / "snapshot"
CONTRACT_FILE = ML_DIR / "contract" / "openapi-v1.json"

# FR-7: đúng những trường này, không hơn (không score, không dữ liệu người review).
ITEM_FIELDS = {"place_key", "name", "venue", "category", "tags", "lat", "lng", "distance_km",
               "rating", "review_count", "address"}
DETAIL_FIELDS = ITEM_FIELDS - {"distance_km"}


def copy_version(version_dir: Path, target_parent: Path, *, shippable: bool) -> Path:
    """Chép một thư mục phiên bản và đặt manifest.shippable (plan D-A9)."""
    target = Path(target_parent) / version_dir.name
    shutil.copytree(version_dir, target)
    manifest_path = target / "manifest.json"
    manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
    manifest["shippable"] = shippable
    manifest_path.write_text(json.dumps(manifest), encoding="utf-8")
    return target


def places_of(version_dir: Path) -> list[dict]:
    return json.loads((Path(version_dir) / "places.json").read_text(encoding="utf-8"))


def centre(version_dir: Path) -> tuple[float, float]:
    """Điểm giữa các quán fixture: mọi quán đều cách điểm này vài km."""
    places = places_of(version_dir)
    return (sum(p["lat"] for p in places) / len(places), sum(p["lng"] for p in places) / len(places))
