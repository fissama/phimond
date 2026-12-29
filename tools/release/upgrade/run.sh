#!/usr/bin/env bash
# Diễn tập nâng cấp: máy chủ bản đang chạy tạo nhân vật, migrate, rồi chơi trên bản sắp phát hành.
#   MYSQL_HOST=… MYSQL_USER=… MYSQL_PASSWORD=… tools/release/upgrade/run.sh v1.1.1
# Chỉ dùng MySQL thử: script tạo database mới tên phimond_up_<giờ>, không đụng database khác.
set -euo pipefail
OLD=${1:?tag bản đang chạy, ví dụ v1.1.1}
ROOT=$(git rev-parse --show-toplevel); W=$(mktemp -d); export MYSQL_DATABASE=phimond_up_$(date +%H%M%S)
git -C "$ROOT" archive "$OLD" apps/game-server data migrations | tar x -C "$W"
mkdir -p "$W/apps/game-server/cmd/oldseed"; cp "$ROOT/tools/release/upgrade/oldseed.go.txt" "$W/apps/game-server/cmd/oldseed/main.go"
(cd "$W/apps/game-server" && go build -o "$W/oldserver" ./cmd/server && go build -o "$W/oldseed" ./cmd/oldseed)
(cd "$ROOT/apps/game-server" && go build -o "$W/newserver" ./cmd/server)
"$W/oldserver" -migrate -migrations "$W/migrations"
GAME_DATA_DIR="$W/data" "$W/oldseed" "$W/save.json"
"$W/newserver" -migrate -migrations "$ROOT/migrations"
GAME_DATA_DIR="$ROOT/data" GAME_ADDR=127.0.0.1:8291 GAME_TRUSTED_PROXIES=127.0.0.1/32 "$W/newserver" > "$W/server.log" 2>&1 & P=$!
trap 'kill $P 2>/dev/null' EXIT
sleep 3
node "$ROOT/tools/release/upgrade/play.mjs" http://127.0.0.1:8291 "$W/save.json" "$ROOT/data"
echo "Dòng lỗi trong log server (phải là 0): $(grep -ci 'fail\|panic' "$W/server.log" || true)"
