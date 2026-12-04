# P03 — Đánh giá giao diện linh thú (người chơi khó tính), 2026-12-04

Người chấm: Claude, đóng vai người chơi khó tính. Ảnh hiện trạng: `review-20261204/before-*.jpg`
(1280×720 và 390×844; nhân vật mới + 2 linh thú nhận qua thư: Băng Cốt Long 5★ Lv32, Chu Thần Hoa 3★ Lv14).
Thước đo giống [UXR 2026-12-02](../UXR-ui-refresh/UXR-review-and-plan-20261202.md). Điểm tự chấm trước đó (7/10) là
quá dễ: bản đó chỉ có 1 con khởi đầu nên không lộ lỗi.

## Điểm

| Màn | Điểm | Một câu |
|---|---|---|
| HUD cụm linh thú (góc trái) | **5** | Hai ô pet phụ là khung rỗng có hình con nhện lạ, không tên, không biết là con nào |
| Danh sách linh thú | **4** | Một bảng tính có nút; con 5★ trông y hệt con 3★, cùng một hình sai |
| Chi tiết linh thú | **5** | Thẻ vàng đẹp nhưng bên phải là bảng Excel; không làm được gì ngoài đọc |

## Lỗi nặng (chặn, sửa bằng code)

1. **Sai hình linh thú.** Client chỉ mang atlas của 16 loài. Mọi loài khác (nhận từ Rương Linh Thú, thư admin, sau này bắt
   ở map mới) đều hiện **cùng một hình thay thế** (con đầu tiên trong atlas). Con 5★ Băng Cốt Long hiện thành con nhện nhỏ
   ở danh sách, chi tiết, HUD và cả trong trận. Với người chơi, đây là "game lỗi", không phải "giao diện xấu".
   → Xuất đủ 160 atlas đã duyệt (P10, khóa SHA-256), tải theo nhu cầu.
2. **HUD pet phụ không nhận ra được:** chỉ có hình nhỏ + số cấp, hai thanh không số; khi hình sai thì hoàn toàn mù.

## Danh sách linh thú — chê

- **Soup nút:** mỗi hàng 5 nút cùng cỡ, cùng màu (Ra trận / ▲ / ▼ / Gỡ / Chi tiết). "Ra trận"/"Dự bị" trông như nút
  nhưng bấm không được. Trên điện thoại nút rớt xuống hàng thứ hai.
- **Không phân cấp:** con ra trận chỉ sáng hơn một chút. Không có cảm giác "đội hình" (3 vị trí), chỉ là 3 hàng.
- **Thiếu nhận diện:** không có icon hệ, tộc, giới tính, trang bị, trạng thái giám định; chân dung 42 px.
- **Chữ kỹ thuật:** "Lv 32 · HP 748/748 · MP 104/104" một dòng xám; thanh HP mảnh không số; thanh EXP không có.
- **Câu giải thích dài** "Chỉ linh thú ở vị trí đầu ra trận…" chiếm chỗ mãi mãi.
- **Không có kho:** chưa biết có bao nhiêu chỗ chứa, linh thú "ở nhà" không thấy khi rỗng; không sắp xếp.

## Chi tiết linh thú — chê

- **Chân dung là ảnh thẻ:** cắt nửa thân, tĩnh, nền xanh phẳng. Game có atlas hoạt họa 20 khung mà không dùng.
  Không có "sân khấu" theo hệ.
- **Bảng chỉ số kiểu Excel:** ô xám đều nhau, số dạt về mép phải, bậc tăng trưởng là chữ cái màu cỡ 11 px. Không thanh, không
  so sánh, "Kháng TT" viết tắt. EXP là "0/800" thay vì thanh.
- **Dòng danh tính** "Hệ Thủy Bất tử ♀ Cái Chưa giám định": tộc không icon, "Chưa giám định" xám không chỉ đi đâu để giám định.
- **Kỹ năng:** một hàng chữ "Phép · Thổ · Uy lực 1.20 · 10 MP" — "Uy lực 1.20" là số của dev; không icon dù trận đã có icon
  kỹ năng. Ô trống "Chưa học kỹ năng nào" dài dòng.
- **Ô trang bị trống:** 6 ô vuông y hệt nhau, chỉ có chữ dưới; không có hình bóng món đồ.
- **Không có hành động:** không đặt làm con chính, không thêm/gỡ đội, không thả, không đi giám định. Nút "Danh sách linh thú"
  ở đáy trùng với nút quay lại.
- Tên ghi hai lần (bảng tên + đầu thẻ); thẻ "Lv 32" nằm trong thẻ còn sao nằm ngoài, lệch.

## HUD — chê

- Ô pet chính ổn. Hai ô phụ: khung to mà nội dung bé, hình tròn trống, chỉ số cấp; không biết con nào, HP bao nhiêu.
- Điện thoại: cột trái (người chơi + 3 pet + nhiệm vụ) chiếm ~1/3 chiều cao.

## Kế hoạch sửa

**Code (Claude, làm ngay):**
1. Xuất đủ 160 atlas (lazy theo loài) → sửa hình ở mọi nơi.
2. Danh sách: thẻ đội hình 3 vị trí (vị trí 1 lớn, có huy hiệu ra trận), hàng có chân dung lớn hơn, icon hệ/tộc/giới tính,
   thanh HP/EXP có số, chấm trang bị; thao tác gom vào menu nhỏ "⋯" / kéo đổi chỗ bằng nút mũi tên gọn; bỏ câu giải thích
   (chuyển thành tooltip); khu "Ở nhà" có số chỗ.
3. Chi tiết: chân dung hoạt họa (idle) trên nền sân khấu theo hệ; chỉ số có thanh theo bậc, bậc thành huy hiệu; EXP thanh;
   kỹ năng dạng thẻ có icon (dùng chung trận); hành động: Đặt làm con chính, Thêm/Gỡ đội, Thả (xác nhận), "Đi giám định".
4. HUD pet phụ: tên ngắn + HP số khi rê/ chạm; thu nhỏ ô trên điện thoại.

**Art (Codex):** xem [P03-pet-art-prompts.md](P03-pet-art-prompts.md) — nền sân khấu 7 hệ, hình bóng 6 ô trang bị,
huy hiệu ra trận/dự bị/ở nhà, icon giới tính, dấu giám định, huy hiệu bậc tăng trưởng.
