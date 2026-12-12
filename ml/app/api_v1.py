"""Các endpoint /v1 (spec 004, plan D-A6). T-04: chỉ có /v1/model; các route khác ở T-05."""
from fastapi import APIRouter, HTTPException, Request

from app.schemas import ModelInfo
from app.serving import Served

router = APIRouter(prefix="/v1")


def served_or_503(request: Request) -> Served:
    """Model đang phục vụ; chưa nạp được → 503 (FR-1)."""
    served = getattr(request.app.state, "served", None)
    if served is None:
        raise HTTPException(status_code=503, detail="model not loaded")
    return served


@router.get("/model", response_model=ModelInfo, summary="Phiên bản model đang phục vụ")
def model_info(request: Request) -> ModelInfo:
    # Endpoint này KHÔNG trả 503: nó là nơi để hỏi "đã nạp model chưa?" (FR-2).
    served = getattr(request.app.state, "served", None)
    if served is None:
        return ModelInfo(model_version=None, strategy=None, places=0)
    return ModelInfo(model_version=served.version, strategy=served.strategy, places=len(served.places))
