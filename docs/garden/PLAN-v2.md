# Căn Mạch Linh Viên — kế hoạch cải thiện v2

Nguồn: buổi chơi thử đóng vai người chơi khó tính (2026-11-20). Vấn đề chính: **chạm quá nhiều**, **vắng nhà bị phạt
hai lần** (khát + sâu làm cây đứng yên), **trồng không để làm gì** ngoài vàng, **không biết cây chín khi ở ngoài**, và
phần nhìn **không báo trạng thái** (chín/sâu/biển tầng/tầng khóa).

## Giai đoạn 1 — đã làm (code, không cần art mới)

| # | Việc | Ở đâu |
|---|---|---|
| 1.1 | **Cây chín ≥ 1 giờ tự lớn tới chín** sau một lần tưới (lúc gieo). Cây ngắn vẫn cần tưới. Thẻ hạt ghi "(không cần tưới)". | `moist_full_from_s` (balance) → `moistMS` server; `selfWatering` client |
| 1.2 | **Sâu không làm cây ngừng lớn.** Bắt sâu vẫn được vật phẩm + 50% EXP; để sâu tới lúc thu thì mất 30% sản lượng (tối thiểu 1) và không có vật phẩm. Tưới không còn bị chặn khi có sâu. | `pest_yield_cut_pct`, `harvestCell` |
| 1.3 | ~~"Chăm vườn" một chạm~~ — **đã tắt 2026-11-26 (G14):** chăm tay từng cây; logic `garden.tend` giữ sau cờ `tend_enabled=false` cho pet trợ thủ (tốn Tinh Thạch theo giờ) làm sau. | `garden.tend`, `gardenTend`, `rules.tend_enabled` |
| 1.4 | **Huy hiệu ngoài vườn:** chấm đỏ ở nút Menu + số chậu cần chăm trên nút Linh Viên (tính lại mỗi 15 s). | `useGardenCare` trong `Hud.tsx` |
| 1.5 | **Bong bóng chín / có sâu** (vẽ tạm bằng canvas + icon có sẵn, to hơn bong bóng khát); bỏ lá cắn dễ nhầm. Thứ tự: sâu > chín > khát = đúng việc một chạm sẽ làm. | `drawBubble` trong `scene.ts` |
| 1.6 | **Biển tầng to + chữ viền tối** đọc được trên điện thoại; **bảng điều kiện** trên tầng khóa ("Tầng 2 · cấp vườn 8 · 300◈", vàng khi đủ cấp). | `drawTierFront`, `drawLockedTier` |
| 1.7 | Gợi ý chuyển lên trên (PC) / ngắn hơn và tắt sau 6 s (điện thoại); thẻ hạt bỏ "lãi ~1.5" thành "thu 2–3 × 1◈"; điện thoại thu gọn nút cạnh, ẩn ▲▼ khi màn thấp. | `Garden.tsx`, `style.css` |
| 1.8 | **Chỗ cắm art vòng 2:** ảnh nào được duyệt thì `install_garden_art.py` tự cài và ghi `art-v2.gen.ts`, game tự dùng; chưa có thì vẽ tạm. | `OPTIONAL_ART`, `gardenImg(id, true)` |

Kiểm: `go test ./...` (thêm 4 test: sâu không dừng cây, thu khi còn sâu mất sản lượng, cây dài không cần tưới lại,
chăm cả vườn), 12 unit test client, e2e vườn 3/3 (thêm kiểm nút "Cấp 5"), ảnh chụp PC + điện thoại 844×390.

## Giai đoạn 2 — art vòng 2 (Codex vẽ, Claude duyệt)

**Trạng thái 2026-11-25 (chiều):** `garden-e` đủ 12/12 (2 dải chuyển vùng vẽ lại đã đạt). Kit khung UI `garden-f` ([ART-BRIEF-v2b.md](ART-BRIEF-v2b.md)) đạt 14/15, đã cài và áp vào giao diện vườn (`src/garden/skin.ts`); còn **`gd-ui-btn-primary` vẽ lại** (không nổi hơn nút thường; lý do ở `claude_review` trong `garden-f/manifest.json`) — trong lúc chờ, nút chính dùng skin chung của game.

Trước đó: lô `garden-e` đạt 10/12, đã cài vào game: 2 bong bóng, 3 biển tầng, đáy giếng, rễ + bảng tầng khóa, cổng phong ấn lớn, icon Chăm vườn. **Vẽ lại:** `gd-band-shallow-deep`, `gd-band-deep-abyss` (đục gần hết, mép dưới thẳng thành vạch kẻ; lý do chi tiết ở `claude_review` trong `art/src/hd2d/garden-e/manifest.json`). Kit khung UI (P2) chưa ra đề.

Đề bài: [ART-BRIEF-v2.md](ART-BRIEF-v2.md). P0: `bubble-ripe`, `bubble-pest`, 3 biển tầng v2. P1: đáy giếng, rễ khóa tầng +
bảng treo, 2 dải chuyển vùng, cổng phong ấn lớn. P2: icon Chăm vườn, kit khung UI.
Code đã cắm sẵn cho mọi asset P0–P1 (`icon-tend` đã vẽ nhưng chưa dùng vì nút Chăm vườn tắt); kit khung UI sẽ cắm khi có đề chi tiết.

## Giai đoạn 3 — gameplay cần chủ dự án chốt trước khi làm

| # | Việc | Đề xuất của Claude | Cần chốt |
|---|---|---|---|
| 3.1 | **Nối vườn với linh thú** (lý do để người chơi đánh pet quay lại vườn) | Mỗi họ cây có công dụng: Thảo → hồi máu pet ngoài trận; Quả → EXP pet nhỏ; Hoa → buff kháng hệ 30 phút; Củ/Nấm/Tinh thể → nguyên liệu nâng cấp sau. Ăn từ Kho vườn, không chiếm túi. | Danh sách công dụng + mức số; có cho dùng trong trận không — **Để sau (2026-11-27):** sẽ có hệ thống cần tới; hiện làm như game độc lập. |
| 3.2 | ✅ **Bảng đơn hàng hằng ngày** — đã làm (G21, G22) theo quyết định 2026-11-06 "thưởng chủ yếu EXP vườn, ít vàng". | 3 đơn/ngày, làm mới 0 giờ giờ VN, đơn sau khó hơn; chưa thưởng hạt hiếm/Tinh Thạch. | Có thêm hạt hiếm hoặc Tinh Thạch vào thưởng không |
| 3.3 | ✅ **Kinh tế đầu game** — đã làm (G24): cây Lv1–15 chín chậm hơn (Lv1 ×1,5, giảm dần), vì giá bán đều 1 vàng không cắt 2/3 được. | Đo lại sau khi chơi thử. | — |
| 3.4 | ✅ **Biến dị có tác động** — chậu hạng 3/4/5 cộng +25/50/100% tỉ lệ biến dị (G25). Sách ghi biến dị cao nhất chưa làm. | — | — |
| 3.5 | **Lối về thành miễn phí** (Menu → vườn → Lên mặt đất) | Giữ (G5) hoặc thêm hồi chiêu 5 phút cho lối vào bằng Menu. | Giữ hay chặn — chưa chốt, giữ nguyên (G5). |

Mỗi mục ở giai đoạn 3 cần: số trong `garden_balance.py`, luật server + test, UI, cập nhật DECISIONS.md.

## Giai đoạn 4 — đã duyệt hướng, chưa làm

| # | Việc | Ghi chú |
|---|---|---|
| 4.1 | **Hạt rơi từ quái** (G27) | Prompt cho session items: [PROMPT-monster-seeds.md](PROMPT-monster-seeds.md). |
| 4.2 | **Đơn hàng thưởng hạt/Tinh Thạch** | ✅ làm (G26). |
| 4.3 | **Thăm vườn bạn bè** (G28) | Thiết kế sơ bộ bên dưới; bị chặn vì chưa có hệ thống bạn bè. |

### 4.3. Thăm vườn bạn bè — thiết kế sơ bộ (chốt hướng 2026-11-27)
- Điều kiện: là bạn của nhau (tối đa 50 bạn, kết bạn hai chiều, theo master plan P06).
- Vào xem vườn bạn (chỉ đọc cảnh): thấy chậu, cây, chín/khát/sâu.
- Ba việc, mỗi việc **giới hạn lượt/ngày** (làm mới 0 giờ giờ VN như đơn hàng), đề xuất: **tưới giúp** 10 lượt/ngày (đẩy `MoistUntilMS` như tưới thường, người tưới nhận EXP vườn nhỏ); **bắt sâu giúp** 5 lượt/ngày (người bắt nhận vật phẩm sâu + 50% EXP, chủ vườn không mất sản lượng); **hái trộm** 3 lượt/ngày.
- **Hái trộm là cơ chế game, chủ vườn không tắt được.** Chỉ trộm được cây **đã chín mà chủ chưa thu**. Đề xuất giới hạn để chủ không mất quá nhiều: lấy 1 nông sản mỗi lần, mỗi chậu bị trộm tối đa 1 lần mỗi vụ (chốt số khi làm).
- Chủ vườn nhận thư/nhật ký "ai tưới/bắt sâu/trộm" để có phản hồi xã hội.
- Chống lạm dụng: giới hạn theo cặp (không tưới/trộm một người quá N lần/ngày), ghi sổ mọi thao tác.
- Phụ thuộc (đã ghi master plan P06): danh sách bạn bè, lệnh ghi vào nhân vật khác an toàn (khóa phiên, lưu bền), khóa đua với chủ vườn đang thao tác.
