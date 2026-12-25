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
| Khảo Sát Viên | 8 | Vương Cung, Ezra |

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
- Tấm biển trống chưa có hình, mới chỉ có trong lời Haru. Prompt gửi Codex ở mục cuối.

## Lượt chơi khó tính 2026-12-25

Chơi từ tài khoản mới tới Ezra bằng phím và chuột, luật thật (quái ra 2–3 con): khoảng 12 phút nếu đọc nhanh.

Đã sửa:

- Thiếu hoặc sai manh mối so với P17-04: F02 (lời Lio, nay ở câu trả thưởng *Học từ hoang dã*), F03 (nhịp tru của sói), F04 (hai ngón tay trên miệng tượng vua), con sói già và đống lửa của Tamo, trứng rung mỗi chiều, rừng im trước rồi mới huýt. Có test giữ các câu này (`tests/unit/story.test.ts`).
- Khảo Sát Viên mở từ Lv8 thay vì Lv10. Người chơi xong Quả Trứng Thứ Chín lúc Lv8, chuyện khựng lại mà không có gì chỉ đường.
- Cụ Tamo đắp lá, hồi đầy đội trước trận đầu đàn. Thua hoặc bỏ chạy rồi quay lại thì vào trận luôn, không nghe lại lời dặn.
- HUD nhắc nhận việc ở cùng map trước khi dẫn đi theo chuyện chính.
- Xong cao trào chỉ hiện một thông báo. Thẻ tên khu vực không đè bảng kết quả trận.
- Lio, Tamo xưng hô thống nhất với phần còn lại của game.

Còn lại: Hanae trong game là ông cụ có râu, còn P17-02 và P17-03 viết là "bà". Lời thoại không nhắc giới tính nên chưa lộ; cần chọn sửa tài liệu hay vẽ lại NPC.

### Prompt: `story-blank-plaque`

Cỡ 160×112. Đính kèm trực tiếp `hall-wall-timber.png` (chất gỗ, ánh sáng) và `city-hanging-sign.png` (cỡ hạt pixel). Nộp vào `art/src/hd2d/p17-s01/story-blank-plaque/`.

```text
HD-2D pixel-art wall prop for Phimond, matching the attached references in wood tone, pixel density, outline weight and top-left warm key light. A wide, old wooden name plaque hung flat on a wall by a short cord on two iron nails. Plain carved border, a little worn at the corners, polished by many years of dusting. The face of the plaque is completely empty: no letters, no symbols, no marks. It should look cared for and waiting, not broken or forgotten. Front view for a camera looking down 24 degrees. Transparent background, alpha 0 or 255 only, 33-48 colours, at least 8 px clear margin, no ground shadow, no glow, no text.
```
