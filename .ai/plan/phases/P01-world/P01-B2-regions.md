# P01 — Đợt B2: Bãi biển và Sa Mạc (2026-12-23)

Trạng thái: **đã dựng 11 map, chờ owner chơi thử và duyệt.** Chưa push.

| Vùng | Map an toàn (hồi sinh) | Map quái |
|---|---|---|
| Bãi biển Lv10–15 | Bến Ngư Châu | Bờ Đông Ngọc Bích 10–12 · Bờ Tây Hoàng Sa 12–13 · Vực Hải Lam 13–14 · Đảo Phú Quý 14–15 |
| Sa Mạc Lv15–20 | Sa Thạch Cổ Thành | Cửa Ngõ Hoàng Mạc 15–16 · Phong Ấn Cổ Địa 16–17 · Bộ Lạc Hồ Lô 17–18 · Hoang Sa Vô Tận 18–19 · Tai Ương Sa Mạc 19–20 |

- **Cổng:** đúng `portal-graph.json` (P12). Trụ Quảng Trường mở Bờ Đông và Cửa Ngõ; mỗi nơi có cổng một chiều về Quảng Trường. Không khóa cấp (cấp map chỉ là khuyến nghị, theo luật P12).
- **Bãi quái:** `regions.py` đọc thẳng `data/world/levels.json`; `build_world_levels.py` chỉ bật cờ `runtime` cho map đã dựng, loài và cấp không đổi.
- **NPC:** 17 NPC theo roster P12-S4. Hồi máu, cửa hàng, dạy kỹ năng chỉ ở hai map an toàn.
- **Cửa hàng:** `fish_shop`, `desert_brisa` bán hàng có sẵn, giá bằng Chủ Tạp Hóa Bao.
- **Rơi đồ:** hạt vườn 2% theo cấp map (như Rừng Sâu), nguyên liệu rèn bậc 1, bản vẽ loài (tỉ lệ 0 = chưa mở, như Rừng Sâu).

## Sửa ở đâu
- Bố cục: `tools/p01/regions.py` → `python3 tools/p01/build_maps.py` → `python3 tools/p15/build_world_levels.py`.
- Hình ảnh: `apps/client/src/render/regions.ts` (ký tự → asset, biển động, cổng, nền xa).
- Cài art: `python3 tools/p01/install_region_art.py`. Sàn vẽ bằng code: `tools/art-gen/floors/kits6.py`.
- Đổi prop thì chạy lại `PHIMOND_ATLAS_USAGE=1 npx playwright test atlas-usage --project=chromium`.

## Duyệt art Codex
- 5 sàn Sa Mạc `REDRAW-desert-*`: không dùng (vàng chanh, lệch tông đất nung). Thay bằng sàn code.
- 5 mốc `NEW-desert_*-landmark-01`: không dùng (nét mềm, thiếu viền tối). Kit batch-11 đã có mốc riêng cho từng map.
- 11 ảnh SCENE: chỉ tham khảo bố cục.

## Đang dùng tạm, chờ art
- Cổng Bãi biển: hai cọc gỗ + ánh sáng (chờ `EXTRA-beach-portal-active` → cài với id `beach-portal-active`).
- Nền trận `battle-bg-beach/desert.png`: chụp từ cảnh trong game.
- NPC Edda, Fenwick, Galen mượn hình nhân vật khác; Brisa, Calder trùng thiết kế với Pua và Trưởng lão Quảng Trường.

## Kiểm tra
Go test + vet (trừ `persistence`: bản kiểm không có thư mục migration), `-race` cho content/character/world/transport, 100 unit test client, build, 33 e2e Chromium (có một lượt đi thật qua cả hai vùng). Chưa kiểm trên iPhone/Safari và FPS máy thật.
