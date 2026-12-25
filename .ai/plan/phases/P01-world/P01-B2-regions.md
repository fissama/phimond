# P01 — Đợt B2: Bãi biển và Sa Mạc (2026-12-23)

Trạng thái: **đã dựng 11 map, đã chơi thử và chỉnh (mục cuối), chờ owner duyệt.**

| Vùng | Map an toàn (hồi sinh) | Map quái |
|---|---|---|
| Bãi biển Lv10–15 | Bến Ngư Châu | Bờ Đông Ngọc Bích 10–12 · Bờ Tây Hoàng Sa 12–13 · Vực Hải Lam 13–14 · Đảo Phú Quý 14–15 |
| Sa Mạc Lv15–20 | Sa Thạch Cổ Thành | Cửa Ngõ Hoàng Mạc 15–16 · Phong Ấn Cổ Địa 16–17 · Bộ Lạc Hồ Lô 17–18 · Hoang Sa Vô Tận 18–19 · Tai Ương Sa Mạc 19–20 |

- **Cổng:** đúng `portal-graph.json` (P12). Trụ Quảng Trường mở Bờ Đông và Cửa Ngõ; mỗi nơi có cổng một chiều về Quảng Trường. **Khóa theo cấp người chơi** (owner 2026-12-23, thay luật "chỉ khuyến nghị" của P12 cho hai vùng này): `min_level` = cấp thấp nhất của map, hai map an toàn là 10 và 15. Cấp linh thú không tính. Chặn ở cổng, trụ đá và cuộn dịch chuyển (`mapGate`). Hai map Emerald không khóa để không chặn đường người mới.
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

## Chơi thử kiểu người chơi khó tính (2026-12-23)
Cách thử: engine thật, 3 pet khởi đầu đi săn từ Lv10 tới Lv20 qua 9 map (`REGION_PLAYTEST=1 go test ./internal/character -run TestRegionPlaytest -v`), cộng một lượt đi thật trên trình duyệt và ảnh máy tính/điện thoại.

**Đã sửa trong đợt này**
| Chê | Sửa |
|---|---|
| Bãi vắng: 6 điểm quái mỗi map, hạ xong 30 giây mới hồi | 12–14 điểm mỗi map, hồi 12 giây; mỗi điểm hiện 2 con. Rừng Sâu 8 → 14, Bìa Rừng 4 → 6 |
| Sợ đông người thì hết quái | Quái riêng từng nhân vật, có test 100 người cùng đánh một con |
| Quái đứng lắc tại chỗ như đồ trang trí | Đi một đoạn, nghỉ, quay lại, mỗi con một nhịp |
| Quái dày thì đi đâu cũng bị kéo vào trận | Mỗi map có lối đi không quái nối mọi cổng và NPC (`build_maps.py` kiểm); chạm để đi thì tự vòng qua quái |
| Không biết cổng dẫn đi đâu, đủ cấp chưa | Biển tên trên cổng: tên map, cấp quái, "Cần nhân vật cấp N" |
| Hai cổng phía nam phải đi vòng ra trước mới vào được | Lòng vòm đi thẳng qua |

**Còn chê ở lượt chơi này** (1–3 đã xử lý ở mục dưới)
1. Hồi quá thường xuyên: cứ 1–3 trận là phải uống thuốc hoặc về NPC, nhất là hết MP. Đây là hướng D09 đã giao P03/P13/P05.
2. Pet khởi đầu chênh nhau lớn: Tiên Chưởng 13–27 lượt/trận, Xích Ưng 4–7 lượt.
3. Lv10 → 20 chỉ khoảng 70 trận, mỗi map 6–11 trận là đủ cấp qua map kế.
4. Không có lý do quay lại: NPC ngoài bãi chưa có nhiệm vụ phụ, chưa có quái hiếm hay boss vùng.

## Bãi quái chung, chiêu nhẹ, EXP quái (owner chốt 2026-12-23 trưa)

| Việc | Luật mới | Chỗ chỉnh |
|---|---|---|
| Tranh quái | Một con trên map, ai chạm trước thì được, biến mất với mọi người, hiện lại 10 giây sau lúc chạm. Số quái trong trận giữ nguyên (2–3; Bìa Rừng 1–2). Bỏ chạy: trả về bãi ngay | `respawn_s` trong `build_maps.py`/`regions.py`; `internal/transport/field.go` |
| Số quái | 24 con/map, mỗi điểm vẽ đúng 1 con (bỏ con đi kèm); Bìa Rừng 18 và Bộ Lạc Hồ Lô 22 vì hết chỗ | `max_alive` |
| Người mới | Cấp ≤ 5 và chưa thắng trận dạy đánh: quái riêng | `character/field.go` |
| Chiêu nhẹ | Cường kích và 6 Linh kích: 3 MP, 1.10× (trước 8–10 MP, 1.20×). Để 1.10 chứ không 1.00 vì đòn thường đã là 1.00×, 0 MP. Đòn thường của pet người chơi theo số cao nhất trong Công, Phép, Thủ (owner 25/12); quái theo Công | `tools/p01/skill_overrides.py` |
| Hồi MP | Thắng trận hồi 10% MP tối đa cho pet ra trận | `win_mp_bp` |
| Pet thủ | 22 loài có Thủ > Công và Phép (owner 25/12): Thuẫn kích 3 MP, 1.30×Thủ; dòng Địa chấn đánh cả đàn 0.90 / 1.25 / 1.60×Thủ ở Lv 5 / 20 / 40, MP và hồi chiêu như Càn quét; Phản kích của pet người chơi theo số cao hơn giữa Công và Thủ. Quái hoang không dùng các chiêu theo Thủ, phản kích vẫn theo Công | `skill_overrides.py`, `effect.scale` |
| EXP quái | Đủ 100% tới Lv5, giảm dần, từ Lv10 còn 40%. Đường cong theo sao (P15-D01) giữ nguyên | `battle_xp_ramp` |

Đo lại (`TestRegionPlaytest`, 3,5 giây/lượt): Lv10→20 từ 73 lên 175 trận, mỗi map 13–25 trận; không kẹt cấp giữa hai map. Tiên Chưởng 13–27 → 6–13 lượt/trận; hồi mỗi 2–6 trận.
Mô phỏng (`tools/p15/pacing_sim.py`, 50 giây/trận): 1★ tới Lv20 1,8 giờ, Lv60 24 giờ; 5★ tới Lv20 2,5 giờ, Lv100 134 giờ. Số giờ trong P15-S04 là trước thay đổi này.
Đông người (mô phỏng, trận 35 giây): một bãi 8 con chịu khoảng 30 người cùng cấp trước khi phải chờ; cả map 24 con khoảng 90 người.
Giới hạn: trạng thái bãi nằm trong bộ nhớ (server một bản sao); khởi động lại thì quái hiện đủ.

**Owner chốt 2026-12-23 chiều:**
- EXP quái giữ tạm mức 40% từ Lv10. Owner chơi thử khi xong hết rồi mới chỉnh (`battle_xp_ramp.pct` trong `data/balance/rules.json`).
- "Thấy người chơi khác trên map, ai đang đánh" và tách kênh khi map đông: để phase nhiều người chơi (P06), chưa làm bây giờ. Nền có sẵn: `internal/transport/field.go` đã theo dõi kết nối theo map và đẩy khung `field`.
