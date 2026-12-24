# P01 — Đợt B3: Mỏm Đá Gió (2026-12-23)

Trạng thái: **đã dựng 6 map và chạy test tự động; chưa push, chờ owner xem và chơi thử.** Owner chọn làm vùng này song song với P16.

| Map | Cấp | Quái | Điểm riêng |
|---|---|---|---|
| Cầu Thiên Thạch | 20–21 | Cốt Xà, Kim Chủy Thú, Lâm Yêu (1★) | Khe vực, cầu treo; cổng một chiều về Quảng Trường |
| Trại Phong Thạch | an toàn | — | Hồi máu, cửa hàng, dạy kỹ năng; nơi hồi sinh của vùng |
| Hẻm Gió Gào | 21–22 | Thứ Bối Long, Cốt Trảo Long, Nham Long (2★) | Đá huýt gió, ngõ cụt |
| Dãy Phong Lĩnh | 22–23 | Tiêm Nha Long, Miên Dương, Đao Ba Hùng (2★) | Sống núi răng cưa, bắt đầu có tuyết |
| Sơn Đạo Phong Vân | 23–24 | Tê Điểu, Thứ Bối Long, Cốt Trảo Long (2★) | Đường núi |
| Đỉnh Thiên Phong | 24–25 | Nham Long, Tiêm Nha Long (2★) | Biển mây mép tây, tháp đá gió |

- **Cổng:** đúng `portal-graph.json` (P12); trụ Quảng Trường mở Cầu Thiên Thạch. Khóa theo cấp người chơi như Bãi biển và Sa Mạc.
- **Đây là vùng đầu tiên bắt được linh thú 2★**, tức nguồn bố mẹ để nâng lên 3★.
- **Bãi quái:** 20–24 con/map, chung mọi người, hiện lại 10 giây (Cầu 21, Đỉnh 20 vì khe vực và biển mây chiếm chỗ). Loài và cấp lấy từ `data/world/levels.json`, không đổi.
- **NPC:** 8 người theo roster P12-S4. Iris bán như Brisa ở Sa Mạc.
- **Rơi đồ:** bản vẽ 1★ 1,5% (P20-D05), hạt vườn 2%, **nguyên liệu rèn bậc 2 mỗi loại 3%** (bảng `forge_t2`, Lv20–40; trước đây bậc 2 chỉ mua được).
- **Nhiệm vụ:** Khói Trại Trên Núi (Lv20, nhận ở Quản Sự Tessa) → Tiếng Gào Trong Hẻm (21) → Đàn Miên Dương Đi Lạc (22) → Viên Đá Cuối Cùng (24).

**Nợ (owner 2026-12-23):** chưa nối với chuỗi trứng/dung hợp của P16; các vùng sau dựng map trước, nhiệm vụ làm ở P04/P17.

Claude tự chốt, owner đổi được: tỉ lệ 3% của nguyên liệu bậc 2, nội dung và phần thưởng 4 nhiệm vụ, lời thoại NPC.

## Đo nhịp chơi

`REGION_PLAYTEST=1 go test ./internal/character -run TestRegionPlaytest -v`, một pet khởi đầu 1★, 3,5 giây/lượt, tự động, có hồi máu:

| Pet khởi đầu | Lv20 → 26 | Thua | Số trận mỗi lần hồi |
|---|---|---|---|
| Xích Ưng | 81 phút | 0 | 3,0–4,2 |
| Sa Hạt | 83 phút | 0 | 2,1–4,5 |
| Tiên Chưởng | 118 phút | 0 | 1,9–3,2 |

Mỗi map 25–30 trận là đủ cấp qua map kế, không kẹt. Đỉnh Thiên Phong dài gấp đôi vì là map cuối (đo tới Lv26).

## Sửa kèm

- **Vừa tới map đã bị kéo vào trận:** quái đứng sát điểm đến ở lối Rừng Sâu → Bìa Rừng (có sẵn trong game). Đã dời; `build_maps.py` nay báo lỗi nếu điểm đến nằm trong tầm chạm của quái.
- **Vệt nắng bị cắt thẳng ở mép map** (Sa Mạc, Bãi biển): nay tan dần.

## Sửa ở đâu

- Bố cục: `tools/p01/regions.py` → `python3 tools/p01/build_maps.py` → `python3 tools/p15/build_world_levels.py`.
- Hình: `apps/client/src/render/regions.ts` (khe vực, biển mây, cầu treo, tuyết bay), `diorama.ts` (vách đá).
- Art: `python3 tools/p01/install_region_art.py windrock`; sàn và vách: `tools/art-gen/floors/kits7.py`; nền trận: `tools/p01/make_battle_bg.py`.
- Đổi prop thì chạy lại `PHIMOND_ATLAS_USAGE=1 npx playwright test atlas-usage --project=chromium`.

## Duyệt art

- **Dùng:** 41 ảnh kit `batch-11-windrock`, 6 NPC `npc-mountain_*` (Claude xem từng ảnh và xem trong cảnh thật).
- **Sàn `REDRAW-windrock-*` đã duyệt 23/12: không dùng nguyên màu.** Vào game, hậu kỳ kéo đá xám lam thành xanh đen như ban đêm. Vẽ lại cùng công thức, màu sáng và trung tính hơn.
- **Không dùng:** kính tuyết, găng tay, la bàn, đinh leo… (vẽ kiểu biểu tượng, to so với nhân vật).
- **Tạm:** Loren mượn hình lính gác, Nolan mượn hình lữ khách; chờ art riêng.

## Kiểm tra

Go toàn bộ đạt (`-race` trước khi ghép P16), 220 test client, build đạt, e2e Chromium đạt (thêm `windrock.spec.ts`: trụ đá → qua cầu → trại → cửa hàng → cổng khóa cấp → trận). Chưa kiểm trên iPhone/Safari, FPS máy thật và MySQL thật.
