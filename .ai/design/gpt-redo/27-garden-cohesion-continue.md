# Prompt G-COHESION tiếp (2026-11-17) — chia 2 chặng, gửi chặng 1 trước

Claude đã xem ảnh thật: seeds G2 và bệ mid-01 lượt 8 nhìn tốt. Claude (người đặt tiêu chí) điều chỉnh 3 ngưỡng có công bố bên dưới để gỡ kẹt; không nới ngưỡng nào khác.

## CHẶNG 1 — Hoàn thiện art garden-a v2 + seeds + fx-seat
```
TIẾP TỤC G-COHESION (đọc garden-a/PROGRESS-CODEX.md, DECISIONS-G2.md, 26-garden-cohesion-prompt.md, mục C). KHÔNG ĐƯỢC DỪNG GIỮA CHỪNG: làm tuần tự theo danh sách dưới; sau MỖI asset xong (đạt hoặc hết 8 lượt) ghi ngay một dòng vào PROGRESS-CODEX.md (id, lượt đã dùng, số đo, trạng thái) rồi sang asset kế. Chỉ báo xong khi cả danh sách ở trạng thái ready_for_claude_review hoặc blocked-có-số-đo. Không hỏi lại. Lượt ImageGen chạm 429 thì ghi trạng thái, làm tiếp việc code/đo không cần ImageGen, rồi quay lại vẽ.

QUYẾT ĐỊNH CỦA CLAUDE (thay các ngưỡng cũ, có hiệu lực ngay):
 D1. C1 mật độ pixel: dải cho phép ±40% quanh trung vị (1.4649 -> 0.879–2.051). Bệ mid-01 candidate-g2-08 (run 2.039, 38 màu, seam 0) đã được Claude xem ở preview 3x3: ĐẠT, hãy áp thành final (giữ final cũ thành final-before-g2.png), status ready_for_claude_review, approved:false.
 D2. Seam bệ (tileable x): trung bình tuyệt đối RGB mép đối <= 8.0 (chỉ cho ledge-mid), BẮT BUỘC kèm preview 3x3 + 3x3 lệch nửa ô + 4x nền tối mà Claude/Codex nhìn không thấy đường ghép và không thấy magenta/tím. Tường vẫn <= 6.
 D3. Viền magenta/tím: KHÔNG vẽ lại để sửa. Dùng đúng defringe đã có (garden-b tools/defringe.py: chỉ xử lý pixel biên, dùng lại palette sẵn có) rồi đo lại và nhìn 4x nền tối. Áp cho mọi asset G2 (bệ, tường, seeds, rễ, bóng, FX...).

DANH SÁCH (theo thứ tự):
 1. garden-c/seeds: chạy defringe lên bản raw-g2-02 đã đóng gói (viền mô đất hiện bị coi là tím); đo lại 8/8; sửa trạng thái manifest nhất quán với PROGRESS (hiện manifest ghi needs_claude_review nhưng PROGRESS ghi blocked: thống nhất theo kết quả đo mới); ghi rõ breaking change 64->96 px, pivot (48,84).
 2. gd-ledge-mid-01: áp candidate-g2-08 (D1).
 3. gd-ledge-mid-02: dùng candidate tốt nhất theo D2/D3 (ưu tiên candidate raw-g2-08 hoặc raw-g2-02 seam 6.063 nếu qua defringe + nhìn 3x3 sạch); nếu vẫn không qua, vẽ thêm tối đa 2 lượt từ cùng prompt của mid-01 (cùng kiểu bệ) và dừng.
 4. gd-ledge-cap-l/r: khớp mép với mid-01 đã chốt (đo chênh pixel mép <= 2%, hiện 33–39%: vẽ lại kèm ảnh ghép tham chiếu có đoạn cuối của mid-01 để ImageGen nối liền; hoặc cắt từ chính mid-01 + thân gốc).
 5. gd-wall-soil-01/02/03: đóng gói candidate tốt nhất (01-g2-02, 02-g2-03, 03-g2-02 đều đạt C1/C3) qua defringe, đo C4 tileable, nhìn 3x3 và 3x3 lệch; áp final.
 6. gd-roots-hang-01..04, gd-shadow-pot, gd-shadow-crop-small, gd-lantern-unlit/lit, gd-pillar-01/02 + vein, 2 mảnh trang trí (nấm, tinh thể): tách từ raw đã có, vẽ lại các cái còn thiếu, đóng gói, đo C1/C2/C6.
 7. garden-c/fx-seat (A7 trong 26): pot-seat, plant-dirt, harvest-dirt, water-splash, soil-collar S/M/L; đo C7b.
 8. Cập nhật manifest garden-a và garden-c, contact-sheet.png, qa.json mỗi asset, preview 3x3/4x nền tối/lưới pivot theo A/Đơn 16.
 Không sửa 70 asset garden-b, không tự đặt approved:true.
BÁO CUỐI: bảng asset x cổng (số đo), file tạo/sửa, asset blocked + số đo + đề xuất. KHÔNG tự hạ thêm tiêu chí.
```

## CHẶNG 2 — Ghép cảnh + đo liên kết (gửi sau khi chặng 1 xong)
```
TIẾP TỤC G-COHESION chặng 2 (đọc 26-garden-cohesion-prompt.md mục B, C và PROGRESS-CODEX.md). KHÔNG ĐƯỢC DỪNG GIỮA CHỪNG, không hỏi lại; ghi PROGRESS sau mỗi mục.
 1. Hoàn thiện tools/garden_scene: dùng asset garden-a v2 đã áp, bóng tiếp xúc dưới chậu đúng contact_y, soil-collar + bóng gốc cho mọi cây, fx-seat gắn vào hành động (nâng cấp/đổi chậu, gieo, thu hoạch, tưới), ánh sáng đèn lồng (gradient cộng màu, nhấp nháy nhẹ), vignette, color grade, tint theo tầng (garden_scene.config.json), đèn/trụ/rễ/trang trí đặt theo luật không đè cây; nút xem thử từng FX.
 2. `node tools/garden_scene/shot.mjs` xuất đủ 4 kiểu ảnh (cảnh đầy random seed cố định, Lv1–12, Lv100, crop 4x đoạn bệ + chậu + đèn) vào docs/garden/screens-g2/ kèm trước/sau so với preview v1 (ref/garden-preview-v1-issues.png).
 3. Hoàn tất tools/measure_cohesion.py: đủ C1–C8 (bản sơ bộ hiện trả INCOMPLETE), chạy trên toàn garden-a/b/c, in bảng + qa JSON.
 4. Sửa mọi mục C còn đỏ bằng cấu hình cảnh/asset (không hạ ngưỡng), tới khi xanh hoặc có số đo chứng minh.
BÁO CUỐI: bảng C1–C8 với số đo, ảnh trước/sau, file tạo/sửa, việc còn lại kèm lý do đo được.
```
