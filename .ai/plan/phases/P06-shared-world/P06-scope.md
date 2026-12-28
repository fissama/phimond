# P06 — Thế giới chung: phạm vi và việc chờ owner

Cập nhật 2026-12-28. Luật gốc: [master spec, P06](../../PHIMOND_MASTER_SPEC.md). Trạng thái: **đang làm S01, chưa bật cho người chơi**.

## S01 — nhìn thấy nhau (đã có mã)

Bật bằng biến máy chủ `GAME_PRESENCE=1`. Không đặt thì game chạy như cũ, không gửi thêm gì.

- Người cùng map thấy nhau: nhân vật, tên, dấu "đang đánh". Đi lại mượt, sang map hoặc thoát thì mờ đi.
- Chỗ riêng không ai thấy ai: Triệu Linh Điện, Điền Trang, Phòng thú cưng (P12) và vườn.
- Người khác chỉ nhận: tên, giới tính, cấp, ô đứng, có đang đánh không, và một mã tạm đổi mỗi lần chạy lại máy chủ. Không có id nhân vật, linh thú, vàng hay túi đồ.
- Một nhân vật mở nhiều kết nối vẫn chỉ hiện một người.
- Máy yếu vẽ ít hơn: gần nhất 12 (Thấp), 24 (Trung bình), 40 người (Cao). Chưa đo trên điện thoại thật.

Đo ngày 2026-12-28 bằng [`tools/p06/presence_load.mjs`](../../../../tools/p06/presence_load.mjs), 50 người đi liên tục trong một map, 45 giây, máy chủ thử với dữ liệu trong bộ nhớ:

| Chỉ số | Kết quả |
|---|---|
| Mỗi người thấy | đủ 49 người còn lại |
| Bước đi của mình được xác nhận | p50 0,5 ms; p95 0,9 ms |
| Thấy người khác bước | p50 76 ms; p95 143 ms (nhịp gửi 150 ms) |
| Lượng tin mỗi người nhận | 15 kB/giây, 6,6 tin/giây |

Đây là số trên cùng một máy, chưa có độ trễ mạng, MySQL hay trận đánh. **Không thay cho nghiệm thu 50 người của P06-R06.**

## Còn lại của P06

| Phần | Việc | Chờ |
|---|---|---|
| S01 | Đo trên iPhone thật khi map đông | owner |
| S02 | Đi qua nhiều map, mất mạng giữa chừng, hai người chạm cùng con quái (bãi quái chung đã có, cần test hai người thật) | câu 3 |
| S03 | Chat gần, chặn/ẩn người, bạn bè hai chiều tối đa 50 | câu 4, 5 |
| S04 | Tải 50 người có trận đánh, MySQL và mạng chậm | sau S02, S03 |

## Câu cần owner chốt

1. **Khi nào bật cho người chơi?**
   - (a) Bật trên bản thử trước, chơi vài ngày rồi mới bật chính thức. **Khuyến nghị.**
   - (b) Bật cùng lúc với bạn bè và chat. Đỡ thay đổi lặt vặt nhưng lâu có phản hồi.
2. **Có hiện linh thú đi theo người khác không?**
   - (a) Chưa hiện, chỉ hiện người. Nhẹ máy. **Khuyến nghị cho bản đầu.**
   - (b) Chỉ hiện linh thú của vài người gần nhất, ở mức Cao. Khoe được thú, nhưng phải tải thêm ảnh.
   - (c) Hiện hết. Nặng cho điện thoại.
3. **Một nhân vật mở hai nơi cùng lúc?** Hiện cho tối đa ba kết nối cùng chạy.
   - (a) Nơi mở sau thay nơi trước, nơi cũ báo "đã đăng nhập ở nơi khác". Dễ hiểu, dễ kiểm soát khi có party và PvP. **Khuyến nghị.**
   - (b) Giữ như hiện tại.
4. **Chạm vào người khác thì ra gì?**
   - (a) Bảng nhỏ: tên, cấp, Kết bạn, Chặn; sau này thêm Mời đội, Thách đấu. **Khuyến nghị.**
   - (b) Chưa cho chạm, chỉ nhìn.
5. **Chat bản đầu?**
   - (a) Chỉ người cùng map, không lưu lại, có giới hạn tốc độ, chặn và báo xấu. **Khuyến nghị.**
   - (b) Chỉ câu mẫu và biểu cảm. An toàn nhất, đỡ phải kiểm duyệt.
   - (c) Chat toàn máy chủ. Dễ bị spam khi còn ít người.
   - Chat tự do cần xem lại [việc pháp lý còn mở](../../../../docs/ACCOUNTS.md) trước khi mở rộng rãi.
6. **Hai mẫu nhân vật thì ai cũng giống ai.** Lúc này phân biệt bằng tên.
   - (a) Đổi màu áo theo lựa chọn khi tạo nhân vật, cần Codex vẽ thêm bản màu. **Khuyến nghị**, làm sau S02.
   - (b) Chờ hệ thời trang.
