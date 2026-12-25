# P17-S01 — Chơi thử và chỉnh Chương 1–2

Làm xong 2026-12-25. Có spoiler.

## Chơi thử

Khởi động lại server game (`sh tools/server.sh`) rồi tải lại trang. Không có migration.

| Tài khoản | Bắt đầu ở đâu |
|---|---|
| Mới | Chọn linh thú xong là vào bài huýt sáo |
| Cũ, đã xong *Học từ hoang dã*, từ Lv4 | Đi một bước ở bất cứ đâu, sổ nhiệm vụ (J) hiện *Người Hỏi Đường* |

| Nhiệm vụ | Lv | Ở đâu |
|---|---|---|
| Hai Ngắn Một Dài | 1 | Tự mở sau lễ nhận linh thú |
| Người Hỏi Đường | 4 | Bìa Rừng, sát cổng sang Rừng Sâu |
| Đàn Sói Không Săn | 6 | Rừng Sâu, Cụ Rêu Tamo |
| Kẻ Canh Trứng Lạnh | 7 | Rừng Sâu, gốc cây phía trên Tamo |
| Rừng Im Bặt | 7 | Rừng Sâu, cạnh Tamo, nút Chọn thành **Huýt sáo** |
| Quả Trứng Thứ Chín | 8 | Phòng thú cưng, Nimu |
| Xương Cá (bên lề) | 8 | Quảng Trường, Hanae rồi tượng vua |
| Tấm Biển Trống (bên lề) | 8 | Phòng thú cưng, Haru |
| Khảo Sát Viên | 10 | Vương Cung, Ezra |

Phím: E, Space hoặc Enter để qua câu; mũi tên chọn câu trả lời; Esc hoặc nút *Bỏ qua* để bỏ cảnh.

## Chỉnh ở đâu

- `data/story/scenes.json`: lời thoại, khoảng lặng (`pause`, mili giây), câu trả lời. `{pet}` và `{player}` được thay bằng tên thật. Lời Chương 1–2 trong game lấy theo file này; đã thêm vài câu dẫn so với P17-08 mục 6.
- `data/story/quests.json`: cấp mở, thưởng, chỗ đứng, cấp và sức con đầu đàn (`battle.level`, `battle.scale`), vật hiện trên map.
- Sửa xong phải khởi động lại server; sai dữ liệu thì server báo ngay lúc khởi động.
- Tắt truyện: bỏ thư mục `data/story/`. Save cũ vẫn chạy.

## Đã kiểm

- Trận đầu đàn, mô phỏng 40 trận mỗi loại, đánh tự động có 5 thuốc: Lv7 thắng 39–40/40, khoảng 7–10 lượt. Đo trước khi gộp đợt cân bằng đòn thường của P04; sau khi gộp chỉ chơi lại bằng test tự động.
- Go, 259 test client, toàn bộ e2e: chỉ một test cũ phải sửa, vì HUD nay ưu tiên chuyện chính ở map đang đứng. Sau khi gộp main mới, chạy lại Go, client và ba bộ e2e liên quan, đều đạt.
- `apps/client/tests/e2e/story.spec.ts` chơi trọn hai chương. Các e2e khác bỏ qua cảnh bằng cờ `phimond.story=skip`.

## Khác spec, và chỗ còn yếu

- Bài huýt sáo diễn trên nền Triệu Linh Điện ngay sau lễ, không đứng trước Mira: chọn linh thú xong là game đưa thẳng sang Bìa Rừng.
- Điểm truyện nằm trong từng nhiệm vụ (`steps`, `props`), không có file `points.json` riêng.
- Tiếng huýt sáo là tiếng tổng hợp, chưa nghe trên loa thật.
- Vật truyện không chặn đường, người chơi vẫn đi xuyên qua Dune hay quả trứng.
- Tấm biển trống chưa có hình, mới chỉ có trong lời Haru.
