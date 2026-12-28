# P17-S04 — Chương 4 và 5: chơi thử và chỉnh

- **Ngày:** 2026-12-28. **Trạng thái:** chơi được từ đầu tới cuối, chờ owner chơi thử.
- **Nằm ở đâu:** Sa Mạc Lv15–20 (nối ngay sau *Gọi Đàn Hạ Cánh*), rồi Mỏm Đá Gió Lv22–25.

## Chơi thử nhanh

Đăng ký tài khoản mới trên devserver, tên bắt đầu bằng `lv30chuong4` hoặc `lv30chuong5` (vd `lv30chuong4a`) là vào thẳng chương đó.
Linh thú vẫn Lv1: cần nuôi trước hai trận Lv20 và Lv25.

| Chương 4 | Cấp | Nơi | Có gì |
|---|---|---|---|
| Giếng Cạn | 15 | Sa Thạch Cổ Thành | Áp tai nghe nước cùng Dalia |
| Hoa Đỏ | 15 | Cửa Ngõ Hoàng Mạc | Cắm mốc ba bụi hoa đỏ cho Edda |
| Điệu Thổi Bầu | 17 | Bộ Lạc Hồ Lô | Nghe trẻ con thổi bầu (F06, chỉ có tiếng, không ai tả) |
| La Bàn Nói Dối (bên lề) | 18 | Hoang Sa Vô Tận | La bàn đá luôn chỉ ra biển |
| Ba Lá Cờ (bên lề) | 19 | Tai Ương Sa Mạc | Tìm cờ của ba người bạn Fenwick |
| Con Hổ Không Ngủ | 20 | Phong Ấn Cổ Địa | Trận Kiếm Xỉ Hổ Già |
| Xoay Đĩa Đá | 20 | Phong Ấn Cổ Địa | Huýt sáo, cả đàn tới, đĩa xoay, nước lên, linh thú gọi tên bạn |

| Chương 5 | Cấp | Nơi | Có gì |
|---|---|---|---|
| Rình Trộm Cừu | 22 | Trại → Dãy Phong Lĩnh | Đêm rình cùng Kestra (F07), gặp Dune lần 3 (D02, D06, D07) |
| Dấu Chân Trên Cầu | 23 | Cầu Thiên Thạch | Dấu chân ba ngón trong đá, Loren nhận ra lối đã sập |
| Đường Xuống Bị Chặn | 25 | Đỉnh Thiên Phong | Trận Nham Long Hoảng Loạn |
| Về Trại Thôi | 25 | Đỉnh Thiên Phong | Huýt sáo gọi đàn cừu, thấy Đảo Ác Mộng |

Chương 5 xen với chuỗi việc của trại: *Rình Trộm Cừu* mở sau *Đàn Miên Dương Đi Lạc*, *Đường Xuống Bị Chặn* mở sau *Viên Đá Cuối Cùng*.

## Khác với tài liệu thiết kế

- **Bể Cạn → Giếng Cạn:** map có cái giếng, không có bể. Lời "nước tới gối" giữ nguyên.
- **Hổ già** nằm trước chân đĩa đá, vì đĩa trong game dựng đứng.
- **Haru và Aven** có mặt ở Phong Ấn sau khi thắng trận.
- **Dấu chân** nằm ở nền đá hai đầu cầu, vì mặt cầu là ván gỗ.
- **Nham Long** đứng giữa người chơi và đàn cừu, để câu "nó lùi là đẩy cả đàn xuống vực" khớp với cảnh.
- Đồ Dune đánh rơi vẫn là vỏ ốc như lần trước. Chú thấy lạ, đó là chủ ý.

## Chỉnh ở đâu

- Lời: `data/story/scenes.json`. Cấp, thưởng, chỗ đứng, trận: `data/story/quests.json`.
- `needs` trong `story`: thêm một nhiệm vụ phải xong, ngoài `requires`.

## Thứ mới dùng lại được

Vật: `enter` (`left`, `right` chạy vào; `dig` trồi lên) · `spin` đĩa xoay khoét từ chính ảnh có sẵn · `clear` thú dữ quanh đó tản đi · `glow: "spring"` ánh mạch.
Câu: `who: "pet"` linh thú dẫn đội tự nói, có chân dung · `fx`: `nudge` `spin` `gourd` `run`.
Tranh: `bg` chọn phông khác bãi biển.

## Còn yếu

- Hổ già và Nham Long trong trận trông như con thường, chỉ khác tên và cấp.
- Dấu chân khổng lồ mượn hình khe nứt trên đá. Trẻ con Hồ Lô chỉ có tiếng, chưa có hình.
- Tiếng bầu và tiếng đá nghiến do mã tạo, chưa ai nghe bằng tai.
- Chưa thử trên điện thoại thật.
