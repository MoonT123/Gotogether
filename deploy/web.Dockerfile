# Giao diện + API trong một image. Chạy từ thư mục do deploy/package.sh tạo ra.

# 1. Build giao diện. Giá trị VITE_... nằm trong file JavaScript gửi cho trình duyệt, nên chỉ đặt
#    giá trị công khai ở đây. Services key và mật khẩu là biến lúc chạy, không bao giờ là ARG.
FROM node:22-slim AS client
WORKDIR /app/client
COPY client/package.json client/package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY client ./
ARG VITE_VIETMAP_TILEMAP_KEY=""
ARG VITE_GOOGLE_CLIENT_ID=""
RUN npm run build

# 2. Server, chỉ có thư viện cần lúc chạy.
FROM node:22-slim
WORKDIR /app/server
COPY server/package.json server/package-lock.json ./
RUN npm ci --omit=dev --no-audit --no-fund
COPY server/src ./src
COPY --from=client /app/client/dist /app/client/dist
# Danh sách quán cho lần khởi động đầu tiên.
COPY ml/data/processed /app/ml/data/processed

# Database nằm trên volume gắn ở /data để không mất khi deploy lại.
# Volume thuộc về root, nên container chạy bằng root.
ENV NODE_ENV=production CLIENT_DIST=/app/client/dist DATABASE_PATH=/data/gotogether.sqlite
CMD ["node", "src/server.js"]
