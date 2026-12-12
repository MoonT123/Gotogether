"""Hợp đồng API v1 (spec 004, plan D-A4): các model pydantic là NGUỒN DUY NHẤT của hợp đồng.

FastAPI đọc các class này để (1) kiểm tra dữ liệu vào, trả 422 khi sai, và (2) sinh tài liệu
OpenAPI (/docs, /openapi.json). Sửa ở đây là sửa hợp đồng: thêm trường tuỳ chọn thì không phá vỡ,
còn xoá/đổi tên/đổi kiểu thì phải lên /v2 và hỏi teammate trước (NFR-4).
Tài liệu: https://docs.pydantic.dev/latest/concepts/fields/
"""
from typing import Annotated, Literal

from pydantic import BaseModel, ConfigDict, Field

Strategy = Literal["model", "popularity_distance"]

# Annotated[str, Field(...)] = "một chuỗi có thêm luật". Dùng cho từng phần tử trong list.
Preference = Annotated[str, Field(max_length=100)]
PlaceKey = Annotated[str, Field(max_length=255)]


class RecommendRequest(BaseModel):
    """Body của POST /v1/recommendations."""

    # extra="forbid": gửi trường lạ (gõ sai tên, vd "radius") → 422 thay vì bị lặng lẽ bỏ qua.
    model_config = ConfigDict(extra="forbid")

    lat: float = Field(ge=-90, le=90, description="Vĩ độ WGS84 của người dùng.", examples=[10.7769])
    lng: float = Field(ge=-180, le=180, description="Kinh độ WGS84.", examples=[106.7009])
    # gt=0: lớn hơn hẳn 0 (bán kính 0 vô nghĩa); le=20: tối đa 20 km (C10).
    radius_km: float = Field(default=3.0, gt=0, le=20, description="Bán kính tìm kiếm, km.")
    k: int = Field(default=10, ge=1, le=50, description="Số quán tối đa trả về.")
    preferences: list[Preference] = Field(
        default_factory=list, max_length=50,
        description="Giá trị lấy từ GET /v1/vocabulary → preferences. Giá trị lạ → 422.")
    venue: str | None = Field(
        default=None, max_length=100,
        description="Chỉ lấy một loại quán (từ /v1/vocabulary → venues). Không phân biệt hoa thường, "
                    "bỏ khoảng trắng hai đầu (C21). Giá trị lạ → 422.")
    exclude: list[PlaceKey] = Field(default_factory=list, max_length=50,
                                    description="Các place_key không muốn nhận lại (vd đã hiển thị).")


class Place(BaseModel):
    """Một quán (FR-7). Không có điểm số, không có dữ liệu người review."""

    place_key: str = Field(description="Mã quán ổn định, thường là place_id của Google. Coi như chuỗi mờ.")
    name: str
    venue: str = Field(description='"restaurant", "café" hoặc "bubble tea".')
    category: str = Field(description='Loại quán theo Google; chuỗi rỗng "" khi không rõ (AN-9).')
    tags: list[str]
    lat: float
    lng: float
    rating: float | None = Field(description="Điểm Google 1–5; null khi quán chưa có đánh giá.")
    review_count: int
    address: str


class PlaceItem(Place):
    """Một quán trong danh sách kết quả: thêm khoảng cách."""

    distance_km: float = Field(description="Khoảng cách tới điểm hỏi (hoặc tới quán gốc với /similar), km.")


class PlaceList(BaseModel):
    model_version: str
    strategy: Strategy = Field(description='"popularity_distance" khi model không thắng baseline (C3).')
    items: list[PlaceItem] = Field(description="Tốt nhất trước; có thể rỗng.")


class ModelInfo(BaseModel):
    model_version: str | None = Field(description="null khi chưa nạp được model.")
    strategy: Strategy | None
    places: int


class Vocabulary(BaseModel):
    venues: list[str]
    preferences: list[str]
