# P03 — Closure (2026-12-15)

**Kết luận: ĐÓNG (owner chốt 2026-12-15; đạt ở mức test tự động + soát ảnh 1280×720 và 390×844).** Owner chưa chơi thử tay trên máy; art Codex và nghiệm thu dung hợp đầu-cuối chuyển sang sau (bảng cuối). Chưa push.

## Căn cứ

- **Code (session chung P14 + P03):**
  - 160 atlas linh thú đã duyệt được xuất cho client (trước đó 144 loài hiện chung một hình thay thế).
  - Kho linh thú 30 chỗ, +10 mỗi Chuồng Mở Rộng, tối đa 100; chặn bắt (trước khi tốn phù), mở Rương Linh Thú và nhận thư có linh thú khi kho đầy; save cũ vượt kho giữ nguyên.
  - Thẻ Đặt Tên (200 vàng, Chủ Tiệm Linh Thú Pomi), đổi tên trong chi tiết linh thú.
  - Danh sách linh thú: chip "Kho N/30", 3 thẻ đội hình (Ra trận/Dự bị), kho dạng lưới. Chi tiết: linh thú chuyển động trên nền theo hệ, tên chỉ số đầy đủ, bậc tăng trưởng sau giám định, kỹ năng dạng thẻ, Cho ra trận / Vào đội / Cất về kho / Đổi tên / Thả có xác nhận.
  - Giám định ở Lão Sư Thuần Linh Haru (Phòng thú cưng), 5 vàng.
  - Phả hệ (thế hệ, bố mẹ, ông bà) trong chi tiết linh thú (R05).
  - Bàn dung hợp ở Haru (R04): hai ô bố mẹ hai bên vòng kết quả, dải chọn linh thú, hàng yêu cầu dạng thẻ, xác nhận tiêu hai linh thú.
- **Chi tiết:** [S01b + S02](P03-S01b-S02-20261211.md), [S03 + R06](P03-S03-R06-20261214.md), [đánh giá đầu phase](P03-pet-ui-review-20261204.md).
- **Test (2026-12-15, trên nhánh gồm cả P15):** Go `-race` + MySQL toàn bộ đạt; `npm run check` (typecheck, vitest 78/78, build) đạt; e2e chromium toàn bộ 29 đạt, 3 bỏ qua (gồm `pets.spec`, `gear.spec`, `ui-gate` 3 cỡ màn).

## Quyết định owner

| Ngày | Quyết định |
|---|---|
| 2026-12-04 | Kho 30 chỗ + Chuồng Mở Rộng (tối đa 100); Thẻ Đặt Tên làm trong P03; xuất đủ 160 atlas |
| 2026-12-15 | Dung hợp chỉ cần **bản vẽ đã mở + đủ cấp tối thiểu + đủ vật phẩm**; bỏ yêu cầu một đực một cái (`opposite_gender: false` trong `data/recipes/recipes.json`, cờ vẫn còn trong engine) |
| 2026-12-15 | Đóng P03, chuyển art Codex và nghiệm thu dung hợp đầu-cuối sang sau |

Claude tự chốt (owner đổi được): không mở cường hoá linh thú kiểu cũ (luật donor cũ tiêu một con mà không tăng chỉ số nào; P16 thiết kế lại).

## Exit gate

| Điều kiện (master spec P03) | Kết luận |
|---|---|
| R01 quản lý 3 pet: đội hình, ra trận/dự bị, kho | Đạt (e2e `pets.spec.ts`, `smoke`) |
| R02 chỉ số, bậc tăng trưởng, kỹ năng đọc được | Đạt (soát ảnh; bỏ số uy lực nội bộ) |
| R03 giám định | Đạt (Go test ở Haru; UI tab Giám định) |
| R04 chuẩn bị dung hợp: chọn pet hợp lệ, giải thích điều kiện thiếu, chi phí, xác nhận tiêu hai pet | Đạt phần P03 (Go + vitest + soát ảnh). Nghiệm thu đầu-cuối: P16 |
| R05 phả hệ | Đạt (vitest + soát ảnh) |
| R06 review gameplay | Có, tự chấm (HUD 5→7, danh sách 4→8, chi tiết 5→8); owner chưa chơi tay |
| R07 UXR | Code xong; owner chưa chấm điểm |
| Cổng giao diện 3 cỡ màn | Đạt (`ui-gate.spec.ts`) |

## Chuyển tiếp (không chặn đóng)

| Việc | Nơi xử lý |
|---|---|
| Art Codex batch `p03-pet-ui` (sân khấu theo hệ, hình bóng ô trang bị, huy hiệu bậc); hiện là CSS tạm | Theo dõi riêng; prompt ở [P03-pet-art-prompts.md](P03-pet-art-prompts.md) |
| Học bản vẽ trong game (hiện tab Dung hợp ghi "chưa mở bản vẽ nào") | P20 |
| Nghiệm thu dung hợp đầu-cuối, cường hoá linh thú kiểu mới | P16 |
| Chơi thử tay và chấm R07 | Playtest P05 |
| Thẻ yêu cầu cấp hiện ✕ ngay khi chưa chọn con nào (có thể đổi sang trung tính) | Tinh chỉnh nhỏ khi có art |
