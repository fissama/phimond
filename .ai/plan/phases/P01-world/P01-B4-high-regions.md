# P01 — Đợt B4: mọi map còn lại (2026-12-24)

Trạng thái: **đã dựng hết map trong registry P12 và chạy test tự động; chưa push, chờ owner xem và chơi thử.**
Yêu cầu owner: "ghép cho hoàn thiện hết tất cả các map tiếp theo", không nối nhiệm vụ trứng, chỗ nào vướng thì ghi nợ.

## Có gì

| Vùng | Cấp | Map | Vào từ |
|---|---|---|---|
| Đảo Ác Mộng | 25–30 | 6 | Trụ Quảng Trường |
| Lăng Mộ | 30–35 | 9 | Trụ Quảng Trường |
| Giao Điểm | 35–40 | 6 | Trụ Quảng Trường |
| Hải Tặc Hào | 40+ | 1 | Trụ Quảng Trường; trên tàu có trụ riêng đi các vùng cao cấp |
| Di Tích Cổ | 41–60 | 6 | Trụ trên tàu |
| Tinh Không | 41–60 | 7 | Trụ trên tàu |
| Lâu Đài Ma (U Linh Cổ Thành) | 61–120 | cổng + 60 tầng + mật thất Lv190–200 | Trụ trên tàu |
| Cây Thế Giới | 61–120 | cổng + 60 tầng + mật thất Lv190–200 | Trụ trên tàu |
| Tháp Chim (Vân Tiêu Thiên Tầng) | 121–160 | cổng + 40 tầng + 20 mật tầng | Trụ trên tàu |
| Mê Thành | 161–200 | cổng + 40 tầng + 20 mật tầng | Trụ trên tàu |
| Bang hội, đấu trường, bí cảnh, Lang Dương | — | 17 | **Chưa mở**: đã có cảnh, chưa có luật chơi |

- Khoá theo cấp người chơi như các vùng trước. Mỗi map quái có lối đi không chạm quái, nối mọi cổng và NPC.
- NPC theo roster P12-S4, có thoại. **Không có nhiệm vụ mới** (nợ P04/P17).

## Tháp hoạt động thế nào

- Mỗi tầng một cấp. Tầng do server sinh lúc khởi động từ **6 tầng mẫu mỗi tháp** (`data/maps/towers`) và loài/cấp ở `data/world/levels.json`, nên sửa mẫu là đổi cả tháp.
- **Quái gác** ở tầng 9, 19, 29…: to hơn, đánh một mình. Chưa hạ thì không lên tầng kế được; hạ một lần là mở vĩnh viễn cho nhân vật (`tower_cleared`).
- **Bia Hồi Quy** ở tầng 10, 20, 30… đưa về cổng vùng. Bia ở cổng vùng đưa thẳng lên các mốc đã mở.
- **Mật thất** (Lâu Đài, Cây Thế Giới): qua cửa lên của tầng 60. **Mật tầng** (Tháp Chim, Mê Thành): cửa phía nam ở mỗi tầng chẵn. Ra thì về cổng vùng.

## Rơi đồ

| Nơi | Bản vẽ (P20-D05) | Nguyên liệu rèn |
|---|---|---|
| Lv25–40 | 1★ 1,5% | bậc 2, mỗi loại 3% |
| Lv41–60 | 2★ 0,6% | bậc 3, mỗi loại 2% |
| Tầng Lâu Đài, Cây, Tháp Chim | 3★ 0,25% | bậc 3, mỗi loại 3% |
| Tầng Mê Thành | 4★ 0,05% | bậc 3, mỗi loại 3% |
| Mật tầng | 4★ 0,1% | bậc 4, mỗi loại 1% |
| Hai mật thất | 4★ 0,15% | bậc 4, mỗi loại 1% |

Hạt vườn 2% ở Lv25–60; tháp chưa rơi hạt. Danh mục công thức ghi cả tháp là một nơi, không liệt kê từng tầng.

## Claude tự chốt, owner đổi được

1. Tỉ lệ nguyên liệu rèn bậc 3 và 4 (`data/drops/drops.json`).
2. Bia ở cổng vùng đưa thẳng lên mốc đã mở. Tài liệu P12 chỉ nói bia đưa **về**; không có chiều lên thì mỗi lần vào phải đi bộ lại từ tầng 1.
3. Mật tầng vào bằng cửa thay vì NPC "Người Dẫn Mật Tầng".
4. Lời thoại NPC, hàng trong các cửa hàng mới.

## Đo nhịp chơi

`REGION_PLAYTEST=1 go test ./internal/character -run TestHighRegionPlaytest -v` (một pet, tự động, 3,5 giây/lượt, có hồi máu):

| Pet | Chặng | Thời gian | Thua |
|---|---|---|---|
| Xích Ưng 1★ | Lv25 → 41 | 4,7 giờ | 6 |
| Xích Ưng 1★ | Lv41 → 60 | 16,9 giờ | 17 |
| Độc Giác Trùng 2★ | Lv25 → 60 | 20,3 giờ | 0 |
| Ngục Thú | Lâu Đài tầng 1–9 (Lv61 → 70) | 10,9 giờ | 0 |

Không chặng nào kẹt cấp. Từ Lv41 mỗi map mất 2–4 giờ, khoảng 65–90 trận một cấp. Chưa đo từ Lv70 trở lên.

### Quái gác (cần owner quyết)

`-run TestGuardStrength`: một pet, đánh tự động, không trang bị, không thuốc, 10 trận mỗi mốc.

- Lâu Đài, tầng 9–49: pet 4★ cùng loài thắng 9–10/10. Pet 2★ thua gần hết từ tầng 19, trừ tầng 49.
- Cây Thế Giới: pet 4★ thắng 10/10 ở tầng 9, 29, 49; tầng 19 thắng 1–6/10; **tầng 39 thua 10/10**.
- **Tháp Chim (Lv121+) và Mê Thành (Lv161+): thua gần hết, kể cả pet 4–5★.** Nguyên nhân: pet dừng ở Lv60–100 theo số sao, còn quái lên tới Lv200.

Hai tháp cuối vì vậy đi lại và vào trận được, nhưng chưa chắc người chơi leo nổi khi chưa tính trang bị, độ cộng dung hợp và chỉnh số. Mình không tự đổi số cân bằng.

## Nợ

| Nợ | Thuộc phase |
|---|---|
| Nhiệm vụ cho mọi vùng Lv25+; nối Mỏm Đá Gió với chuỗi trứng P16 | P04, P17 |
| Mở 7 map bang hội (cần bang hội), 2 đấu trường, Cổ Điện, Địa Lao, 6 map Lang Dương | phase của từng tính năng |
| Cân bằng Lv100–200 (trần cấp pet 60–100), quái gác tầng 39 Cây Thế Giới, mật tầng | P15 |
| ~~53 NPC từ Mỏm Đá Gió trở lên dùng hình người trong thành đổi màu~~ **Xong 2026-12-24**: Codex vẽ 53 hình, Claude duyệt và cài (`art/src/hd2d/batch-21-npc/install.py`). Còn nợ dải idle và chân dung vẽ riêng → [phiếu vẽ Codex](../../../design/map-checklists/CODEX-NPC-REGIONS-2026-12-24.md) | art |
| Kiểm trên iPhone/Safari, FPS máy thật, MySQL thật | trước khi phát hành |

## Sửa ở đâu

- Bố cục: `tools/p01/regions2.py` → `python3 tools/p01/build_maps.py` (báo lỗi nếu cổng, lối đi, điểm quái sai).
- Hình mỗi vùng: một mục trong `apps/client/src/render/regionThemes.ts` (vật, sàn, nền xa, ánh sáng, hồ, đốm sáng).
- Tháp: `apps/game-server/internal/content/towers.go`; luật khoá tầng: `floorGate`, `clearGuard` trong `character/world_methods.go`.
- Art: `tools/art-gen/floors/kits8.py` (sàn, vách, bờ), `tools/p01/install_region_art2.py`, `tools/p01/make_battle_bg2.py`.
- Thêm map thì chạy `PHIMOND_ATLAS_USAGE=1 PHIMOND_ATLAS_NEW=1 npx playwright test atlas-usage --project=chromium`.
- `/api/content` nay nén gzip: thêm hơn 200 tầng làm bản thô lên 1,5 MB, bản nén khoảng 135 KB.

## Duyệt art

- **Dùng:** kit `batch-11-*` (nightmare, tomb, crossroads, ancient, astral, ghost_castle, world_tree), `batch-04` (tàu), và 232 ảnh Codex cho tháp, mê cung, bang hội, đấu trường, bí cảnh, đồng cỏ → chép vào `art/src/hd2d/batch-20-regions`. Claude xem bảng ảnh từng kit và xem trong cảnh thật.
- **Sàn Codex/Claude đã duyệt trước không dùng nguyên màu:** hậu kỳ trong game kéo tối; vẽ lại sáng hơn bằng code.
- **Không dùng:** bóng rời, viền `edge-*`, hiệu ứng `fx-*` của các kit (engine tự làm).

## Kiểm tra

- Go: toàn bộ đạt với `-race`. Test mới đi hết 200 tầng của bốn tháp bằng đúng cổng, thử khoá quái gác, bia, mật tầng, và một trận quái gác thật.
- Client: 221 test, build đạt. Mọi hình trong bảng cấu hình vùng đều có file.
- E2E Chromium: 49/50 trong lượt chạy đủ; test Mỏm Đá Gió quá giờ một lần khi máy tải nặng, chạy riêng lại 3/3 đạt. Test mới `regions-high.spec.ts`: Quảng Trường → Đảo Ác Mộng → Hải Tặc Hào → Cổng U Lâu → tầng 1 → tầng 2 → vào trận.
- Đã xem ảnh chụp của mọi map cố định và mỗi tầng mẫu một ảnh (mức Cao, ban ngày). Chưa xem ban đêm và mức Thấp.
- **Chưa kiểm:** iPhone/Safari, FPS máy thật, MySQL thật, người thật chơi.
