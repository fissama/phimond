#!/usr/bin/env bash
# Đổi tag image trong bản clone của phimond-infra. Workflow `rollout` gọi, chạy ở gốc repo phimond (cần tag git).
#   set-version.sh <thư mục infra> live|staging 'cả hai'|web|server <version> [true nếu database đã sẵn sàng]
set -euo pipefail
infra="$1"; env="$2"; target="$3"; version="$4"; db_ready="${5:-false}"
case "$env" in
  live) dir="$infra/deploy/phimond" ;;
  staging) dir="$infra/deploy/phimond-staging" ;;
  *) echo "::error::Không có môi trường '$env'"; exit 1 ;;
esac
[[ "$version" =~ ^[A-Za-z0-9._-]+$ ]] || { echo "::error::Số bản không hợp lệ: $version"; exit 1; }

set_tag() { # <image> <file>
  sed -i -E "s#(image: [^ ]+/phimond/$1:)[A-Za-z0-9._-]+#\1$version#" "$2"
  grep -q "/phimond/$1:$version\$" "$2" || { echo "::error::Không thấy image $1 trong $2"; exit 1; }
}

if [ "$target" != web ]; then
  # Server từ chối chạy khi thiếu migration, tức là live sẽ sập. Bản thử tự migrate khi khởi động nên không cần kiểm.
  now=$(sed -nE 's#.*image: [^ ]+/phimond/phimond-server:([A-Za-z0-9._-]+)$#\1#p' "$dir/server-deployment.yaml" | head -1)
  if [ "$env" = live ] && [ "$db_ready" != true ] && ! git diff --quiet "$now" "$version" -- migrations; then
    echo "::error::Migration của $now và $version khác nhau. Đóng cửa, sao lưu, chạy tools/ops/migrate.sh $version, rồi bấm lại và đánh dấu ô database."
    exit 1
  fi
  set_tag phimond-server "$dir/server-deployment.yaml"
  if [ -f "$dir/jobs/migrate-job.yaml" ]; then set_tag phimond-server "$dir/jobs/migrate-job.yaml"; fi
fi
if [ "$target" != server ]; then set_tag phimond-web "$dir/web-deployment.yaml"; fi
