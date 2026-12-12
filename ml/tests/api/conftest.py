"""Fixture dùng chung cho test spec 004 (plan D-A9).

Mỗi phiên test huấn luyện snapshot fixture một lần vào thư mục tạm, rồi chép ra hai bản:
một bản "shippable" (strategy model) và một bản "không shippable" (strategy B2).
Không có file model nào trong git (spec 003 FR-9).
"""
import pytest
from fastapi.testclient import TestClient

from api_support import SNAPSHOT, copy_version
from app.main import create_app
from recommender import train


@pytest.fixture(scope="session")
def trained_dir(tmp_path_factory):
    return train.train(SNAPSHOT, tmp_path_factory.mktemp("models"))


@pytest.fixture(scope="session")
def shippable_dir(trained_dir, tmp_path_factory):
    return copy_version(trained_dir, tmp_path_factory.mktemp("ship"), shippable=True)


@pytest.fixture(scope="session")
def baseline_dir(trained_dir, tmp_path_factory):
    return copy_version(trained_dir, tmp_path_factory.mktemp("noship"), shippable=False)


@pytest.fixture
def client(shippable_dir):
    # `with` chạy lifespan: phiên bản được nạp lúc khởi động (plan E-1).
    with TestClient(create_app(str(shippable_dir))) as c:
        yield c
