# P06-S04 — đo tải 50 người (2026-12-28)

**Kết luận:** đạt mọi ngưỡng P00 ở 50 người trong sandbox, sau khi sửa hai lỗi mà lượt đo tìm ra. **Chưa được ghi là "hỗ trợ 50 CCU"**: còn thiếu lượt ngâm 2 giờ trên máy gần giống bản thật, và client thật trên điện thoại khi map đông.

## Hai lỗi tìm ra và đã sửa

### 1. Nhân vật cũ vào game rồi đi là hỏng việc lưu (chặn phát hành)

- **Triệu chứng:** vị trí không lưu được nữa. Lệnh mua bán, đánh trận sau đó đều báo lỗi cho tới khi máy chủ bỏ nhân vật khỏi bộ nhớ.
- **Nguyên nhân:** bước đi được lưu bằng đường tắt chỉ cho đổi vị trí. Nhưng khi nạp save cũ hoặc khi bước đi, máy chủ còn tự đổi thứ khác: nhận nhiệm vụ truyện mới, đưa người ra khỏi vườn, dời khỏi map đã bỏ. Kho dữ liệu từ chối đúng luật, và từ chối mãi.
- **Ai bị:** nhân vật cũ nhận truyện P17 (chưa phát hành). Người thoát game khi đang trong vườn hoặc đứng ở map đã bỏ cũng bị theo cùng cách.
- **Sửa:** khi nạp save, máy chủ sửa cho đúng dạng rồi lưu bền ngay. Bước đi không còn được đổi gì ngoài vị trí.
- **Vì sao test cũ không thấy:** kho dữ liệu dùng cho e2e không kiểm luật này. Giờ hai kho dùng chung một hàm kiểm.

### 2. Save phình theo số trận

- Save giữ trọn diễn biến 20 trận gần nhất: tới 346 KB mỗi người, và mỗi bước đi đều đọc ghi lại cả khối.
- Giờ chỉ giữ trận vừa xong; save cũ được cắt gọn khi vào game. Nhật ký mọi trận vẫn ở bảng `audit_events`. Không màn hình nào dùng danh sách 20 trận; `GET /api/battles` giờ trả một trận.

| Ngâm 30 phút, 50 người | Trước | Sau |
|---|---|---|
| Lệnh đánh trận xong trong 50 ms (máy chủ) | 92,07% | 99,99% |
| CPU trung bình (một nhân) | 27% | 9% |
| RAM đỉnh | 57 MB | 30 MB |
| Save lớn nhất | 346 KB | 30 KB |

## Kết quả so với ngưỡng P00

Mạng giả lập 150 ms, dao động 30 ms.

| Chỉ số | Ngưỡng | Ngâm 30 phút, 50 người |
|---|---|---|
| Máy chủ xử lý lệnh | p95 ≤ 50 ms, p99 ≤ 100 ms | ≥ 99,99% trong 50 ms |
| Người chơi nhận trả lời | p95 ≤ 250 ms, p99 ≤ 400 ms | p95 ≤ 178 ms, p99 ≤ 182 ms ở mọi loại lệnh |
| Thấy người khác bước | p95 ≤ 250 ms | p95 220 ms |
| Lỗi nội bộ, quá hạn | < 0,1% | 0 trên khoảng 181.000 lệnh |
| Vàng, đồ, linh thú | không mất, không nhân | khớp ở cả 50 người, có gửi lại lệnh trùng |
| CPU | ≤ 70% | 9% một nhân |
| RAM | không tăng dần | phẳng ở 30 MB |

## Các kịch bản khác

| Kịch bản | Lỗi | Sổ sách | Ghi chú |
|---|---|---|---|
| 50 người chung một map, 10 người đánh trận tại đó | 0 | khớp | 20 kB/giây mỗi người, thấy nhau p95 220 ms |
| 50 người cùng đánh trận | 0 | khớp | quái theo luật bãi thật (thường 2–3 con), không ép đủ 3 con mọi trận |
| 10 người liên tục rớt mạng, 3 kết nối không đọc tin | 0 | khớp | vào lại p95 176 ms; người khác không bị chậm |
| 75 người | 0 | khớp | CPU 18% một nhân; chạy 90 giây, chưa đủ 15 phút của gate |
| Mạng 300 ms dao động 100 ms, 10 người rớt mạng | 0 | khớp | trả lời p95 dưới 390 ms |
| Database chậm thêm 5 ms mỗi lượt | 0 | khớp | trả lời p95 235 ms vẫn đạt, nhưng máy chủ chỉ xong 57% lệnh đánh trong 50 ms. Nên đặt database cùng mạng LAN như hiện nay |

## Điều kiện đo

- Sandbox 2 nhân, không GPU. Máy chủ, MariaDB 10.11 và bot chạy chung máy, nên số CPU chỉ để tham khảo.
- Bot: 40% đi 4 ô/giây, 40% đánh trận mỗi 2 giây một lệnh, 20% mua bán; mỗi người khoảng 5–10 câu chat mỗi phút; 120 lệnh/người/phút.
- Công cụ và cách chạy lại: [`tools/p06/README.md`](../../../../tools/p06/README.md).

## Còn thiếu để đóng gate 50 CCU

1. Ngâm 2 giờ và 75 người 15 phút trên máy gần giống bản thật, với MySQL 8.4 thật, bot ở máy khác.
2. Client thật trên iPhone trong lúc bot chạy: đo khung hình và chơi một vòng.
3. Bộ nhớ máy chủ giữ tối đa 128 nhân vật cùng lúc (`maxLiveCharacters`). Đủ cho 50, phải nâng trước khi nhắm tới hơn 100 người.
