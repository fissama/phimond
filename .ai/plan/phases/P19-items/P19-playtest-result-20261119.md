# P19 — Kết quả chơi thử tự động 2026-11-18/19

Người chạy: agent (thay owner), trình duyệt Chrome thật điều khiển bằng Playwright, client Vite + **server Go thật + MariaDB 10.11 cục bộ** (không phải MySQL 8, không phải DB đang chạy). Tài khoản `p00p19*`. Gửi quà bằng `phimond-admin` thật. Ảnh chụp màn hình nằm trong `/tmp/p19/shots` của môi trường agent (không lưu vào repo). Đây **không thay thế** việc owner tự chơi trên máy mình: agent không đánh giá được cảm giác chơi, độ đẹp và giá.

| # | Kết quả | Ghi chú |
|---|---|---|
| 1.1 Túi | Đạt | “Ô túi: 4/48”, nhãn độ hiếm Thường/Khá |
| 1.2 Quầy Bìa Rừng | Đạt | chỉ Phù Phong Ấn, Sương Tinh Tú (thuốc) |
| 1.3 Quầy Thương Phố | Đạt | thêm Ẩn dược (ether) |
| 1.4 Phòng thú cưng | Đạt | có Bùa Đồng Tâm (30 phút) 300 vàng |
| 1.5 Mua/bán | Đạt | mua 5 Thuốc −25 vàng; bán 2 Thuốc +1 vàng/món (25% giá mua làm tròn xuống) |
| 1.6 Bỏ đồ | Đạt, có góp ý | Bấm Bỏ hiện “Bỏ hết?”: **bỏ cả chồng**, chưa có nút Hủy riêng (đóng túi thì huỷ) |
| 1.7 Bán đồ khóa | Đạt | không có trong danh sách bán; gửi lệnh bán thẳng lên server bị từ chối, còn nguyên 1 |
| 1.8 Đăng nhập lại | Đạt | vàng, Tinh Thạch, túi 5/56 giữ nguyên |
| 2.1 Chạy thử CLI | Đạt | không có thư |
| 2.2 Chấm thư | **Lỗi, đã sửa** | Thư admin gửi cho người đang online không báo (chỉ có khi vào lại). Sửa: client hỏi thư mỗi 60 giây khi tab đang mở. Chạy lại: chấm đỏ hiện sau 55 giây, không cần mở túi |
| 2.3 Nhận thư | Đạt | 200 Tinh Thạch, 2000 vàng, 3 Thuốc, 1 Bùa, 2 pet cùng vào |
| 2.4 Gửi lại cùng grant-id | Đạt | CLI bỏ qua; game không có thư thứ hai |
| 2.5 Nhận tất cả bấm 3 lần | Đạt | 200→220 (đúng 2 thư ×10) |
| 2.6 `phimond-admin mail` | Đạt | liệt kê đúng, trạng thái đã nhận |
| 3.1 Tiệm Tinh Thạch | Đạt | 4 món; mua cả 4 trừ đúng 140 |
| 3.2 Túi Càn Khôn | Đạt | 48 → 56 ô |
| 3.3 Bùa Đồng Tâm | Đạt | “Chia EXP: còn 30 phút” |
| 3.4 Chia EXP | Đạt | 3 pet cùng nhận EXP (pet dự bị Lv1→Lv3 sau một trận) |
| 3.5 Đồng hồ khi offline | Đạt | offline ~75 giây, Bùa chỉ giảm 19 giây (mở/đóng phiên) |
| 3.6 Nhân 2 | Đạt | EXP nhân, vàng không nhân (36 vàng cho 3 quái) |
| 3.7 Nhân 3 đè nhân 2 | Đạt | “Nhân 2: tạm dừng · Nhân 3: còn 60 phút”, không cộng dồn |
| 3.8 Bán Bùa 120′ | Đạt | từ chối |
| 4.1 Báo cáo kinh tế | Đạt | ledger khớp: Tinh Thạch vào từ admin, tiêu shop.crystal; vàng vào từ battle/admin/bán |
| 4.2 Log server | Đạt | 0 panic |

## Lỗi tìm thấy và sửa (commit client)

1. **Chấm thư không hiện cho người đang online** → thêm hỏi lại mỗi 60 giây (`apps/client/src/game/world.ts`).
2. **Nhật ký ghi “Nhận 5 vàng” khi nhận Tinh Thạch** (client dịch `currency_gain` luôn là vàng) → hiện câu server gửi “Nhận 5 Tinh Thạch” (`apps/client/src/game/content.ts`). Cũng sửa `currency_spend` của Tinh Thạch.

## Việc mình chưa kiểm được

- Cảm nhận chơi, giá, màn hình điện thoại, độ đẹp của bố cục túi/quầy/hòm thư.
- MySQL 8 và Aiven.
- Bộ `npm run e2e` có sẵn của repo vẫn chưa chạy (mình chạy kịch bản riêng, không đưa vào repo).
- Thời gian chia EXP kéo dài nhiều giờ, cap 600 phút.
- Pet bố mẹ chờ thư (P16) chưa có luồng nào dùng, chỉ có unit test.

## Góp ý cho owner quyết

- Nút “Bỏ”: nên cho chọn số lượng hoặc thêm nút Hủy? (hiện bỏ cả chồng sau 1 lần xác nhận)
- Giá Bùa Đồng Tâm 30 phút (300 vàng) hiện rất rẻ so với quái đầu (≈12 vàng/quái); cân bằng thật để P15.
