"""Unit test thêm cho export_places (KHÔNG khoá; analysis AN-7)."""
import shutil

import pytest

from api_support import SNAPSHOT
from recommender import export_places, train


@pytest.mark.parametrize("address, area", [
    ("8A/8B1 Thái Văn Lung, Phường, Sài Gòn, Hồ Chí Minh, Việt Nam", "Sài Gòn"),   # "Phường" trơ trọi bị bỏ
    ("37/2 Đ. Số 2, Tăng Nhơn Phú, Hồ Chí Minh 700000, Việt Nam", "Tăng Nhơn Phú"),
    ("1 Lê Lợi, Huyện Cần Giờ, Hồ Chí Minh, Việt Nam", "Huyện Cần Giờ"),
    ("", "Ho Chi Minh City"),
])
def test_area_edge_cases(address, area):
    assert export_places.area_from_address(address) == area


def test_a_street_named_after_a_province_is_not_that_province():
    assert export_places.city_from_address("123 Đường Đồng Nai, Quận 10, Hồ Chí Minh, Việt Nam") == "Ho Chi Minh City"


def test_hours_with_a_missing_day_lists_only_known_days():
    assert export_places.hours_line('{"Thứ Hai": ["08:00–17:00"]}') == "T2 08:00–17:00"


def test_export_never_needs_reviews_csv(tmp_path):
    # NFR-2: chỉ đọc catalogue.csv. Xoá reviews.csv khỏi bản sao snapshot mà vẫn xuất được.
    version = train.train(SNAPSHOT, tmp_path / "models")
    snapshot = tmp_path / "snapshot"
    shutil.copytree(SNAPSHOT, snapshot)
    (snapshot / "reviews.csv").unlink()

    records = export_places.export_places(version, snapshot)

    assert len(records) == 40
