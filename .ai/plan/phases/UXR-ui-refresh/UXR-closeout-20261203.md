# UXR — chấm lại sau refresh (P03-R07), 2026-12-03

Người chấm: Claude, đóng vai người chơi khó tính, cùng thước đo với bản 2026-12-02 ([plan + điểm gốc](UXR-review-and-plan-20261202.md)).
Ảnh sau: `review-20261203/` (cổng `npm run ui-gate`, 1280×720 thu nhỏ còn 960×540, và 390×844). Ảnh trước: `review-20261202/`.

**Đây là điểm tự chấm của AI. Cổng thoát P03 yêu cầu chủ dự án chấm ≥ 7 — chưa có điểm của chủ.**

## Điểm

| Màn | Trước | Sau | Còn chê gì |
|---|---|---|---|
| Đăng nhập | 8 | **8** | Không đụng |
| Bản đồ + HUD (máy tính) | 5 | **7** | Nhãn tên NPC trong cảnh vẫn chữ trơn, chưa có dấu "!" nhiệm vụ trên đầu NPC |
| Trận đấu | 4 | **7** | Chưa có thanh thứ tự lượt; nhật ký 3 dòng dưới đáy vẫn rộng |
| Túi đồ | 6 | **7.5** | Ô theo độ hiếm vẫn là viền CSS tô màu, chưa có 5 khung ô vẽ riêng |
| Tiệm NPC / Tinh Thạch / thư | 4 | **7.5** | Bảng chi tiết dùng sprite tooltip xanh trên khung nâu, hơi lệch tông |
| Linh thú (danh sách + chi tiết) | 4 | **7** | Nút ▲▼ Gỡ vẫn là nút chung; danh sách trống trải khi chỉ có 1 con |
| Nhiệm vụ | 4 | **7.5** | Chỉ "Đi tới" được NPC cùng bản đồ; khác bản đồ chỉ báo tên map |
| Điện thoại nói chung | 3 | **7** | Đầu bảng NPC vẫn chiếm ~1/4 chiều cao; chi tiết món phải cuộn mới tới nút Mua |

Trung bình **7.3** (trước 4.75), không màn nào < 6 → đạt cổng thoát theo điểm tự chấm.

## Đã làm (commit cục bộ, chưa push)

- UXR-0: token khoảng cách/chữ, khung theo loại bảng, cổng `ui-gate` 3 cỡ màn.
- UXR-1 trận: khung trạng thái pet mình (HP/MP số), quái hiện tên/cấp/hệ/sao, Vật phẩm ra thanh lệnh, kỹ năng dạng thẻ có icon, nhật ký nền tối, nút tốc độ bằng sprite.
- UXR-2 HUD: máy tính mặc định ẩn tay cầm; số HP pet chính; theo dõi nhiệm vụ trong khung pixel, bấm mở sổ; phím tắt I/P/J, 1–6 trong trận (có nhãn số), Esc hủy/đóng.
- UXR-3: tiệm NPC và Tinh Thạch dạng lưới + chi tiết, chọn số lượng bằng sprite, tổng tiền, giới hạn ngày; thư hiện đính kèm bằng ô vật phẩm; bỏ nút "Trở về menu" thừa (X luôn đóng; thư/Tinh Thạch có "← Túi đồ").
- UXR-4: thẻ pet khung pet-card, hàng sao sprite, danh tính một dòng, chỉ số có icon; danh sách đội có khung chân dung, sao, thanh HP; sổ nhiệm vụ danh sách + chi tiết (mục tiêu, tiến độ, thưởng có icon, Đi tới).
- UXR-5: bảng mở trượt nhẹ, nhấn/rê nút, ô túi nháy khi đổi số lượng, ví có số bay +/-; tắt khi bật giảm chuyển động.
- UXR-6: vùng chạm điện thoại ≥ 44 px (cạnh ngắn ≥ 40) — cổng kiểm **chặt mặc định**; tab chat dùng sprite, thu gọn thì ẩn tab.

## Kiểm (trong container, không phải máy chủ dự án)

- `tsc`, 61 vitest, `vite build`: qua.
- `ui-gate` 3 cỡ màn, 11 màn mỗi cỡ (thêm Tinh Thạch, hòm thư), chặn tràn ngang, chữ một từ/dòng, vùng chạm, và kiểm phím tắt I/J/Esc/2: qua.
- smoke e2e 15/15: qua.
- Chưa chạy trên Mac của chủ dự án; chưa thử Safari/iOS thật (quyết định: chỉ test tự động).

## Còn lại (không chặn cổng theo điểm tự chấm, ghi nợ P03)

- Thanh thứ tự lượt trong trận; dấu "!"/màu vai trò trên nhãn NPC trong cảnh.
- Art cần đặt vẽ: 5 khung ô theo độ hiếm, khung trạng thái trận riêng, font tiêu đề.
