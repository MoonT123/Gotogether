"""Xuất hợp đồng OpenAPI ra ml/contract/openapi-v1.json (spec 004 FR-11, plan D-A7).

Chạy (từ thư mục ml/):
    .venv\\Scripts\\python.exe -m app.export_openapi

File này được commit để teammate đọc hợp đồng trên GitHub mà không cần chạy dịch vụ.
Test AC-13 sinh lại hợp đồng từ code và so với file: sửa schemas.py mà quên xuất lại → test đỏ.
"""
import json
from pathlib import Path

CONTRACT_FILE = Path(__file__).resolve().parents[1] / "contract" / "openapi-v1.json"


def openapi_json(app) -> str:
    """Hợp đồng dạng chuỗi JSON ổn định: khoá sắp xếp, thụt 1 dấu cách, giữ tiếng Việt, LF cuối file.

    Cùng code → cùng chuỗi từng byte, nên so sánh được và git diff chỉ hiện thay đổi thật.
    """
    return json.dumps(app.openapi(), sort_keys=True, indent=1, ensure_ascii=False) + "\n"


def main() -> int:
    from app.main import create_app    # import ở đây để module nhẹ khi chỉ dùng openapi_json
    text = openapi_json(create_app())
    CONTRACT_FILE.parent.mkdir(parents=True, exist_ok=True)
    # newline="\n": trên Windows, ghi file văn bản mặc định đổi \n thành \r\n; ở đây giữ nguyên LF.
    CONTRACT_FILE.write_text(text, encoding="utf-8", newline="\n")
    paths = json.loads(text)["paths"]
    print(f"wrote {CONTRACT_FILE.name}: {len(text.encode('utf-8')):,} bytes, {len(paths)} paths")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
