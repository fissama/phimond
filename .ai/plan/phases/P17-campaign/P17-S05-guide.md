# P17-S05 — Chương 6 "Hòn Đảo Mất Tên": chơi thử và chỉnh

- **Ngày:** 2026-12-28. **Trạng thái:** chơi được từ đầu tới cuối, chờ owner chơi thử.
- **Nằm ở đâu:** Đảo Ác Mộng, Lv25–30, nối ngay sau *Về Trại Thôi* (cuối Chương 5).
- **Chơi thử nhanh:** đăng ký tài khoản devserver tên bắt đầu bằng `lv30chuong6`.

| Nhiệm vụ | Cấp | Nơi | Có gì |
|---|---|---|---|
| Còn Thở Là Còn Trong Đội | 25 | Trại Tàn Sinh | Hai trận mở đường lấy nước, Pavel chữa cả đội |
| Phế Tích Tự Quên | 27 | Phế Tích Cổ Thành | Xếp sáu bức vẽ, mỗi ngày mất một cửa sổ |
| Cổng Kiểm Đếm | 28 | Cổng Tai Kiếp | Đọc số linh thú từng đi qua đảo |
| Tên Cũ Của Đảo | 28 | Trại Tàn Sinh | Rhea kể Đảo Tiễn Linh, lần đầu nhắc Đại Hồi Quy |
| Thuyền Không Người | 29 | Tuyệt Vọng Hải Địa | Đón thuyền trống cùng Vesna (C02) |
| Người Soát Bến | 30 | Tuyệt Vọng Hải Địa → Trại | Trận Dương Đầu Ma, trả sổ bến, đống lửa đêm |

## Khác với tài liệu thiết kế

- *Còn Thở…*: đánh hai trận truyện ngay lối đông của trại, thay cho "hạ 4 linh thú bất kỳ ở Đông Đảo".
- Con số trên cổng là **năm vạn sáu nghìn** trong bảy ngày. Tài liệu chỉ ghi "vạn mấy"; sửa ở cảnh `tally` và `tally_done`.
- Đảo không có bến nước trong map: cầu ván (`story-tienlinh-pier`) và thuyền là vật của riêng đoạn truyện. Vật nằm bẹt có `deep`: kéo theo chiều sâu để hình vẽ sẵn góc chếch hiện đúng như bản vẽ (2.2 là vừa góc camera).

## Mới

- Xếp tranh nhận 5 hoặc 6 bức. Câu nhắc nằm trong dữ liệu (`hints` của cảnh), không còn trong mã.
- Tranh: `crop` lấy một phần hình, `bg` nhận cả đường dẫn như `battle/battle-bg-nightmare`.

## Còn yếu

- Dương Đầu Ma trong trận trông như con thường. Cuốn sổ bến chỉ có trong lời, chưa có hình.
- Mặt nước ở bến chỉ có quanh chân cầu ván, chưa phải biển.
- Chưa thử trên điện thoại thật, chưa nghe âm thanh bằng tai.
