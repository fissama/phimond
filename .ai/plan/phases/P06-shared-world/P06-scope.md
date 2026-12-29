# P06 — Thế giới chung: phạm vi và việc chờ owner

Cập nhật 2026-12-28. Luật gốc: [master spec, P06](../../PHIMOND_MASTER_SPEC.md). Trạng thái: **S01, S02, S03 đã có mã, chưa bật cho người chơi; S04 đã đo trong sandbox, còn đo trên máy gần giống bản thật**.

## S01 — nhìn thấy nhau (đã có mã)

Bật bằng biến máy chủ `GAME_PRESENCE=1`. Không đặt thì game chạy như cũ, không gửi thêm gì.

- Người cùng map thấy nhau: nhân vật, tên, dấu "đang đánh". Đi lại mượt, sang map hoặc thoát thì mờ đi.
- Chỗ riêng không ai thấy ai: Triệu Linh Điện, Điền Trang, Phòng thú cưng (P12) và vườn.
- Linh thú đang dắt đi theo sau lưng, chỉ một con là con đang ra trận. Của mình thì luôn thấy, kể cả khi chưa bật phần nhiều người. Của người khác chỉ vẽ ở nửa số người gần nhất.
- Người khác chỉ nhận: tên, giới tính, cấp, ô đứng, có đang đánh không, loài linh thú đang dắt, và một mã tạm đổi mỗi lần chạy lại máy chủ. Không có id nhân vật, chỉ số linh thú, vàng hay túi đồ.
- Một nhân vật mở nhiều kết nối vẫn chỉ hiện một người.
- Máy yếu vẽ ít hơn: gần nhất 12 (Thấp), 24 (Trung bình), 40 người (Cao). Chưa đo trên điện thoại thật.

Đo ngày 2026-12-28 bằng [`tools/p06/presence_load.mjs`](../../../../tools/p06/presence_load.mjs), 50 người đi liên tục trong một map, 45 giây, máy chủ thử với dữ liệu trong bộ nhớ:

| Chỉ số | Kết quả |
|---|---|
| Mỗi người thấy | đủ 49 người còn lại |
| Bước đi của mình được xác nhận | p50 0,4 ms; p95 0,8 ms |
| Thấy người khác bước | p50 76 ms; p95 144 ms (nhịp gửi 150 ms) |
| Lượng tin mỗi người nhận | 19 kB/giây, 6,6 tin/giây |
| Chat map (khoảng 5 câu/phút mỗi người) | 193 câu gửi, 9.650 lượt nghe, không mất câu nào |
| CPU, bộ nhớ máy chủ | khoảng 5% một nhân, 27 MB |

Đây là số trên cùng một máy, chưa có độ trễ mạng, MySQL hay trận đánh. **Không thay cho nghiệm thu 50 người của P06-R06.**

## S03 — trò chuyện và bạn bè (đã có mã)

Bật cùng `GAME_PRESENCE=1`. Máy chủ chưa bật thì tab chat và nút Bạn bè không hiện.

- **Chạm vào một người** (hoặc bấm tên trong khung chat): tên, cấp, con đang dắt; Trò chuyện, Kết bạn, Chặn, Báo xấu.
- **Chat Khu vực:** người cùng map nghe. **Riêng:** người lạ, khác map cũng được. **Bạn bè:** nhắn từng người bạn đang chơi. **Bang hội:** có tab, báo chưa mở cho tới khi có bang hội (P08).
- **Bạn bè:** hai chiều, tối đa 50, tối đa 50 lời mời chờ mỗi phía. Hai người cùng mời nhau thì thành bạn luôn. Chỉ bạn bè biết nhau có đang chơi hay không.
- **Chặn:** hai bên không nghe nhau và không còn là bạn. Người bị chặn không biết mình bị chặn: câu báo giống hệt khi người kia không chơi.
- **Báo xấu:** lưu tối đa 10 câu gần nhất mà người báo đã thấy. Tin riêng của người bị báo với người khác không bị kèm theo.
- **Giới hạn:** 120 ký tự, 20 câu/phút; 10 lời mời/phút; 5 báo xấu/phút. Bỏ ký tự ẩn và ký tự đảo chiều chữ.
- **Lọc từ xấu:** thay bằng dấu `*` trong chat và trong tên hiện cho người khác. Khớp nguyên từ có dấu nên "lợn", "các", "buổi" không bị che; viết lách kiểu "d1t" thì lọt. Sửa danh sách ở [`data/social/banned_words.json`](../../../../data/social/banned_words.json) rồi khởi động lại máy chủ. Báo xấu vẫn giữ câu gốc.
- Chat không được lưu lại. Ai không chơi lúc đó thì không nhận được tin.

## S02 — mất mạng và tranh quái (đã kiểm)

| Tình huống | Kết quả |
|---|---|
| Hai người chạm cùng một con | Đúng một người vào trận, người kia được báo quái đã bị giành |
| Người thắng bỏ chạy | Quái về bãi ngay, người kia đánh được |
| Rớt mạng giữa trận | Vào lại vẫn đúng trận đó, đúng lượt đó. Lệnh cũ gửi lại không đánh thêm vòng |
| Mất mạng rồi có lại | Tự nối lại, người khác thấy đúng một nhân vật, đứng đúng chỗ máy chủ ghi |
| Mất sóng không kịp báo | Nhân vật còn đứng trên map tối đa khoảng 35 giây rồi biến mất. Vào lại sớm hơn thì không bị nhân đôi |
| Cùng qua cổng sang map khác | Vẫn thấy nhau |

Test: `apps/game-server/internal/transport/shared_world_test.go`, `apps/client/tests/e2e/presence.spec.ts`.

## Một tài khoản, một nơi chơi (luôn bật)

- Đăng nhập ở nơi mới thì nơi cũ dừng ngay và phiên cũ hết hiệu lực. Mở tab thứ hai thì tab đầu dừng.
- Nơi cũ hiện "Tài khoản đang được chơi ở nơi khác" kèm nút chơi tiếp, không tự giành lại. Máy chủ báo bằng một tin trước khi đóng, không dựa vào mã đóng vì proxy có thể làm mất nó.
- Vẫn giữ ba ô nhân vật như cũ, mỗi lúc chỉ chơi một nhân vật.

## Vận hành

- **Cần chạy migration `005_social.sql`** trước khi lên bản máy chủ này (ba bảng mới: `relations`, `blocks`, `chat_reports`; không sửa bảng cũ). Máy chủ từ chối khởi động nếu thiếu. Đã chạy từ database trống tới 005 trên MariaDB trong sandbox, chưa chạy trên MySQL thật.
- Bạn bè gắn với nhân vật, không gắn với tài khoản.
- Đọc báo xấu: `SELECT id, reporter_id, target_id, context, created_at FROM chat_reports ORDER BY id DESC LIMIT 50;`. Chưa có màn duyệt và chưa có lệnh cấm chat.
- Chỉ đúng khi chạy **một** tiến trình máy chủ: người ở hai tiến trình khác nhau không thấy nhau và không bị luật một nơi chơi ràng buộc.

## Còn lại của P06

| Phần | Việc | Chờ |
|---|---|---|
| S01 | Đo trên iPhone thật khi map đông | owner |
| S04 | Ngâm 2 giờ và 75 người 15 phút trên máy gần giống bản thật ([kết quả sandbox](P06-S04-load.md)) | chỗ chạy thử |
| Bật thử | Phát hành bản thử với `GAME_PRESENCE=1`, chơi vài ngày | owner |

## Owner đã chốt 2026-12-28

1. Bật trên bản thử trước, chơi vài ngày rồi mới bật chính thức.
2. Có dắt thú theo sau lưng, chỉ con đang chọn.
3. Một tài khoản chỉ một phiên, mỗi lúc chỉ một nhân vật.
4. Chạm người khác: kết bạn, chặn, và trò chuyện với cả người lạ lẫn bạn bè.
5. Chat chung map, chat riêng, chat bạn bè, chat bang hội.
6. Lọc từ xấu ở mức cơ bản. Chưa làm lệnh cấm chat và màn duyệt báo xấu.
7. Giữ hai mẫu nhân vật, không thêm màu áo.
