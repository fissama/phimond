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
| 3.1 | **Nối vườn với linh thú** (lý do để người chơi đánh pet quay lại vườn) | Mỗi họ cây có công dụng: Thảo → hồi máu pet ngoài trận; Quả → EXP pet nhỏ; Hoa → buff kháng hệ 30 phút; Củ/Nấm/Tinh thể → nguyên liệu nâng cấp sau. Ăn từ Kho vườn, không chiếm túi. | Danh sách công dụng + mức số; có cho dùng trong trận không |
| 3.2 | ✅ **Bảng đơn hàng hằng ngày** — đã làm (G21, G22) theo quyết định 2026-11-06 "thưởng chủ yếu EXP vườn, ít vàng". | 3 đơn/ngày, làm mới 0 giờ giờ VN, đơn sau khó hơn; chưa thưởng hạt hiếm/Tinh Thạch. | Có thêm hạt hiếm hoặc Tinh Thạch vào thưởng không |
| 3.3 | **Kinh tế đầu game** | Hiện ~45 vàng/giờ/ô khi chăm liên tục (quái: 12 vàng/con). Đề xuất: giảm giá bán cây Lv1–15 còn 2/3, bù bằng EXP vườn + công dụng ở 3.1 (cân lại khi làm pet trợ thủ). | Giữ hay giảm |
| 3.4 | **Biến dị có tác động người chơi** | Chậu hạng 3+ cộng ‰ biến dị; Sách ghi biến dị cao nhất đã đạt mỗi cây (huy hiệu ở thẻ sách). | Mức cộng |
| 3.5 | **Lối về thành miễn phí** (Menu → vườn → Lên mặt đất) | Giữ (G5) hoặc thêm hồi chiêu 5 phút cho lối vào bằng Menu. | Giữ hay chặn |

Mỗi mục ở giai đoạn 3 cần: số trong `garden_balance.py`, luật server + test, UI, cập nhật DECISIONS.md.
