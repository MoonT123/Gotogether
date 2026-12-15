"""Các endpoint /v1 (spec 004, plan D-A5, D-A6).

Thứ tự kiểm tra trong mỗi route: (1) có model chưa → 503, (2) dữ liệu vào hợp lệ → 422 / 404,
(3) mới gọi model. Lỗi bất ngờ ở bước 3 là bug, đi vào handler 500 trong main.py (AC-26).
"""
from fastapi import APIRouter, Depends, HTTPException, Path, Query, Request
from fastapi.exceptions import RequestValidationError

from app import serving
from app.schemas import ModelInfo, Place, PlaceItem, PlaceList, RecommendRequest, Vocabulary
from app.serving import Served
# Gọi qua module (rank.recommend) chứ không import thẳng hàm, để test AC-26 thay được hàm này.
from recommender import rank

router = APIRouter(prefix="/v1")

NOT_LOADED = {503: {"description": "Chưa nạp được model", "content": {
    "application/json": {"example": {"detail": "model not loaded"}}}}}
UNKNOWN_KEY = {404: {"description": "place_key không tồn tại", "content": {
    "application/json": {"example": {"detail": "unknown place_key"}}}}}


def served_or_503(request: Request) -> Served:
    """Dependency: model đang phục vụ; chưa nạp được → 503 (FR-1).

    Depends(...) bảo FastAPI gọi hàm này trước route và đưa kết quả vào tham số.
    https://fastapi.tiangolo.com/tutorial/dependencies/
    """
    served = getattr(request.app.state, "served", None)
    if served is None:
        raise HTTPException(status_code=503, detail="model not loaded")
    return served


def _invalid(field: str, error: ValueError) -> RequestValidationError:
    """Lỗi 422 cùng dạng chuẩn của FastAPI: {"detail": [{"loc", "msg", "type"}]} (D-A5)."""
    return RequestValidationError([{"loc": ("body", field), "msg": str(error), "type": "value_error"}])


def _require_place(served: Served, place_key: str) -> dict:
    if place_key not in served.places:
        raise HTTPException(status_code=404, detail="unknown place_key")
    return served.places[place_key]


def _items(served: Served, hits) -> list[PlaceItem]:
    # Hit có score, nhưng hợp đồng không trả score (FR-7): chỉ lấy place_key và khoảng cách.
    return [PlaceItem(**served.places[h.place_key], distance_km=round(float(h.distance_km), 3))
            for h in hits]


@router.get("/model", response_model=ModelInfo, summary="Phiên bản model đang phục vụ")
def model_info(request: Request) -> ModelInfo:
    # Endpoint này KHÔNG trả 503: nó là nơi để hỏi "đã nạp model chưa?" (FR-2).
    served = getattr(request.app.state, "served", None)
    if served is None:
        return ModelInfo(model_version=None, strategy=None, places=0)
    return ModelInfo(model_version=served.version, strategy=served.strategy, places=len(served.places))


@router.post("/recommendations", response_model=PlaceList, responses=NOT_LOADED,
             summary="Quán gần một vị trí, tốt nhất trước")
def recommendations(body: RecommendRequest, served: Served = Depends(served_or_503)) -> PlaceList:
    try:
        venue = serving.check_venue(served, body.venue)
    except ValueError as error:
        raise _invalid("venue", error) from None
    try:
        serving.check_preferences(served, body.preferences)
    except ValueError as error:
        raise _invalid("preferences", error) from None

    hits = rank.recommend(served.model, body.lat, body.lng, radius_km=body.radius_km, k=body.k,
                          preferences=body.preferences, venue=venue, exclude=body.exclude)
    return PlaceList(model_version=served.version, strategy=served.strategy, items=_items(served, hits))


@router.get("/places/{place_key}/similar", response_model=PlaceList, responses={**NOT_LOADED, **UNKNOWN_KEY},
            summary="Quán giống một quán (không gồm chính nó)")
def similar(place_key: str = Path(max_length=255),
            k: int = Query(10, ge=1, le=50),
            radius_km: float | None = Query(None, gt=0, le=20,
                                            description="Không có thì tìm trong cả danh mục."),
            served: Served = Depends(served_or_503)) -> PlaceList:
    _require_place(served, place_key)
    hits = rank.similar(served.model, place_key, k=k, radius_km=radius_km)
    return PlaceList(model_version=served.version, strategy=served.strategy, items=_items(served, hits))


@router.get("/places/{place_key}", response_model=Place, responses={**NOT_LOADED, **UNKNOWN_KEY},
            summary="Chi tiết một quán")
def place(place_key: str = Path(max_length=255), served: Served = Depends(served_or_503)) -> Place:
    return Place(**_require_place(served, place_key))


@router.get("/vocabulary", response_model=Vocabulary, responses=NOT_LOADED,
            summary="Giá trị hợp lệ cho venue và preferences")
def vocabulary(served: Served = Depends(served_or_503)) -> Vocabulary:
    return Vocabulary(venues=served.venues, preferences=served.preferences)
