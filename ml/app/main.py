"""Dịch vụ ML của GoTogether.

Chạy (từ thư mục ml/, dùng venv):
    $env:GOTOGETHER_MODEL_DIR = "models\\recommender\\v1-998036697e66"
    .venv\\Scripts\\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8000

Không đặt GOTOGETHER_MODEL_DIR thì dịch vụ vẫn chạy: /health trả lời, còn /v1/* trả 503 (C1, FR-1).
"""

import logging
import os
from contextlib import asynccontextmanager

# Lớp FastAPI từ thư viện fastapi (cài trong .venv, phiên bản cố định trong requirements.txt).
from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse

from app import api_v1
from app.serving import load_served

log = logging.getLogger("gotogether.ml")


def create_app(model_dir: str | None = None) -> FastAPI:
    """Tạo app. `model_dir=None` → đọc biến môi trường GOTOGETHER_MODEL_DIR (C1)."""

    # lifespan: code trước `yield` chạy MỘT lần lúc khởi động, sau `yield` chạy lúc tắt.
    # Nạp model ở đây (~0,5 s) thay vì mỗi request. Tài liệu:
    # https://fastapi.tiangolo.com/advanced/events/#lifespan
    @asynccontextmanager
    async def lifespan(app: FastAPI):
        folder = model_dir if model_dir is not None else os.environ.get("GOTOGETHER_MODEL_DIR")
        app.state.served = None
        if folder:
            try:
                app.state.served = load_served(folder)
                log.info("loaded model %s (%s)", app.state.served.version, app.state.served.strategy)
            except Exception as error:   # thư mục thiếu/hỏng: vẫn khởi động, /v1/* trả 503 (AC-2)
                log.error("cannot load model from %s: %s", folder, type(error).__name__)
        else:
            log.warning("GOTOGETHER_MODEL_DIR is not set; /v1/* will answer 503")
        yield

    app = FastAPI(title="GoTogether ML service", version="1.0.0", lifespan=lifespan)

    # Decorator: đăng ký hàm bên dưới để trả lời request GET tới đường dẫn /health.
    @app.get("/health")
    def health() -> dict[str, str]:
        """Báo dịch vụ đang chạy. Backend dùng để kiểm tra trước khi gọi."""
        # FastAPI đổi dict này thành JSON {"status": "ok"} với mã HTTP 200.
        return {"status": "ok"}

    # Lỗi bất ngờ (bug): ghi đầy đủ vào log của server, nhưng chỉ trả "internal error" cho người gọi.
    # Không bao giờ lộ traceback hay đường dẫn file trong response (FR-9, AC-26).
    @app.exception_handler(Exception)
    async def internal_error(request: Request, error: Exception) -> JSONResponse:
        log.exception("unhandled error on %s %s", request.method, request.url.path)
        return JSONResponse(status_code=500, content={"detail": "internal error"})

    app.include_router(api_v1.router)
    return app


# Uvicorn tìm biến này: "app.main:app" nghĩa là "trong module app/main.py, dùng biến tên app".
app = create_app()
