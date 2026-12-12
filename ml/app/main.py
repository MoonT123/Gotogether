"""Dịch vụ ML của GoTogether.

Hiện chỉ có endpoint kiểm tra sức khoẻ; API gợi ý sẽ được thêm sau.

Chạy (từ thư mục ml/, dùng venv):
    .venv\\Scripts\\python.exe -m uvicorn app.main:app --port 8000
"""

# Lớp FastAPI từ thư viện fastapi (cài trong .venv, phiên bản cố định trong requirements.txt).
from fastapi import FastAPI

# Đối tượng ứng dụng web. Uvicorn tìm biến này: "app.main:app" nghĩa là
# "trong module app/main.py, dùng biến tên app".
app = FastAPI(title="GoTogether ML service", version="0.1.0")


# Decorator: đăng ký hàm bên dưới để trả lời request GET tới đường dẫn /health.
@app.get("/health")
def health() -> dict[str, str]:
    """Báo dịch vụ đang chạy. Backend dùng để kiểm tra trước khi gọi."""
    # FastAPI đổi dict này thành JSON {"status": "ok"} với mã HTTP 200.
    return {"status": "ok"}


def create_app(model_dir: str | None = None) -> FastAPI:
    """Tạo app có API /v1 (spec 004). Khung: chưa cài đặt."""
    raise NotImplementedError
