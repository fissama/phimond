#!/bin/sh
# Fast local gates; live DB/browser tests are explicit and separate.
set -eu
root=$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)
cd "$root/apps/game-server"
go test -race ./...
go vet ./...
cd "$root"
# P01: 5 map Đợt A hợp lệ (BFS, cổng, điểm đến, NPC, điểm quái) và client mới
python3 tools/p01/build_maps.py --check
# P19: catalog vật phẩm (mô tả/tên tiếng Việt/icon)
python3 tools/p19/check_items.py
# Căn Mạch Linh Viên: data/garden khớp bộ sinh cân bằng
python3 tools/garden/garden_balance.py --check
# art vườn trong client khớp art đã duyệt (cần art/ đầy đủ trên máy + Pillow; bỏ qua trên bản clone thiếu art)
if [ -f art/src/hd2d/garden-b/manifest.json ]; then python3 tools/garden/install_garden_art.py --check; fi
(cd "$root/apps/client" && npm run check)
node --test tools/load_gameplay_test.mjs
# Cổng thiết kế P13 (skill/roster candidate V7.1, review server)
(cd "$root/tools/content" && python3 -B -m unittest -q test_p13_design test_p13_roster_review)
(cd "$root/tools/p13_review" && python3 -B -m unittest -q test_server)
cd "$root/apps/web"
npm test
npm run typecheck
# Cổng art HD-2D (asset + layout map). Bỏ qua tạm: HD2D_ART_GATE=0 sh tools/check.sh
if [ "${HD2D_ART_GATE:-1}" != "0" ]; then
  sh "$root/tools/check_hd2d_art.sh"
fi
