# Dịch vụ gợi ý (FastAPI). Không mở ra Internet: chỉ backend gọi qua mạng nội bộ.
FROM python:3.14-slim
WORKDIR /app
ENV PYTHONUNBUFFERED=1 PYTHONDONTWRITEBYTECODE=1
COPY ml/requirements.txt ./
RUN pip install --no-cache-dir -r requirements.txt
COPY ml/app ./app
COPY ml/recommender ./recommender
COPY ml/models ./models

# Thiếu biến này thì dịch vụ vẫn chạy nhưng /v1/* trả 503, và app âm thầm dùng danh sách dự phòng.
ENV GOTOGETHER_MODEL_DIR=/app/models/recommender/v1-998036697e66
USER nobody
# --host "": nghe cả IPv4 lẫn IPv6 (mạng nội bộ của Railway có thể chỉ dùng IPv6).
CMD ["python", "-m", "uvicorn", "app.main:app", "--host", "", "--port", "8000"]
