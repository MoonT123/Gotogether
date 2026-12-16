#!/usr/bin/env bash
# Tạo thư mục để deploy: chỉ gồm các file ĐÃ COMMIT và có trong danh sách dưới đây,
# nên .env, database trên máy và reviews.csv không bao giờ bị đưa lên.
# Dùng (Git Bash, ở thư mục gốc của repo): bash deploy/package.sh <thư-mục-mới>
set -euo pipefail
out=${1:?"Thiếu tên thư mục. Ví dụ: bash deploy/package.sh ../gotogether-deploy"}
[ -e "$out" ] && { echo "$out đã tồn tại. Xoá nó hoặc chọn tên khác."; exit 1; }
cd "$(git rev-parse --show-toplevel)"
git diff --quiet HEAD || echo "Lưu ý: có thay đổi chưa commit, chúng KHÔNG nằm trong gói."

catalogue=$(git ls-files 'ml/data/processed/*/catalogue.csv' | sort | tail -1)
mkdir -p "$out"
git archive HEAD deploy client server ml/app ml/recommender ml/models ml/requirements.txt "$catalogue" \
  ':!server/test' ':!client/test' | tar -x -C "$out"
echo "Đã tạo $out từ commit $(git rev-parse --short HEAD)."
