# P17-S01 — Chương 1 và 2 chơi được

- **Phase:** P17 (cùng P04-R01, R02). **Ngày:** 2026-12-24. **Trạng thái: đã làm xong 2026-12-25, chờ owner chơi thử.** Cách chơi và chỗ chỉnh số: [P17-S01-guide.md](P17-S01-guide.md)
- **Owner đã duyệt:** phạm vi Chương 1–2, chơi thử rồi mới làm tiếp; đổi lời *Sói Rừng Sâu* (đã đổi trong data).
- **Vì sao chờ:** P04 Đợt 2 đang sửa cùng `quests.json`, `apply.go`, hộp thoại NPC và đoạn Triệu Linh Điện. Làm song song là sửa trùng.
- **Lời thoại lấy ở:** [08 Nhiệm vụ](P17-08-quest-flow.md) mục 6. Lời ở đó là bản chuẩn, spec này không chép lại.

## 1. Người chơi nhận được gì

**Trước:** từ tài khoản mới tới kinh thành là 10 nhiệm vụ dạy cách chơi, không có câu chuyện.

**Sau:** cùng quãng đường đó, người chơi học huýt sáo, chỉ đường cho một ông chú cầm ngược bản đồ, gỡ rối đàn sói, **nghe linh thú nói lần đầu**, mang quả trứng lạnh tới kinh thành và nhận việc từ Ezra. Hết chương 2 họ biết mình đi đâu tiếp và vì sao.

## 2. Phạm vi

**Làm:** chín nhiệm vụ mới.

| Chương | Nhiệm vụ |
|---|---|
| Mở đầu | Hai Ngắn Một Dài |
| 1 | Người Hỏi Đường · Đàn Sói Không Săn · Kẻ Canh Trứng Lạnh · Rừng Im Bặt |
| 2 | Quả Trứng Thứ Chín · Xương Cá · Tấm Biển Trống · Khảo Sát Viên |

**Không làm:** chương 3 trở đi, nhật ký "Chuyện đã qua", biến thể lời theo tộc, đổi số trận hay thưởng của 17 nhiệm vụ cũ, đổi vị trí HUD.

## 3. Hiện trạng, đã đọc trong code

| Chỗ | Hiện có | Vướng gì |
|---|---|---|
| `content.Quest` | Một `requires`, `giver`, `min_level` | Đủ cho chương 1–2 |
| `quest.accept` | Phải đứng gần NPC vai `quest` | **Tamo, Nimu, Hanae, Mira không có vai này.** Nhiệm vụ truyện cần đường nhận khác |
| `npc.interact` | Câu thoại xoay vòng theo số nhiệm vụ đã xong | Không gắn được câu với đúng bước truyện. P04 2.8 đang thêm |
| `Engine.progress(kind, target)` | Cộng tiến độ theo loại và đích | Dùng lại được cho loại việc mới |
| `startBattleIn` | Loài lấy từ bãi quái, có nhánh đấu trường một đối thủ | Cần thêm nhánh trận truyện |
| Triệu Linh Điện | Cổng ra đòi `has_pet`, vào một lần | Bước huýt sáo chèn trước khi ra |
| Vương Cung | Chỉ có Mina ở ô (9,6) | Đặt Ezra |
| Âm thanh | `ui/sound.ts` tự tổng hợp một số tiếng | Huýt sáo tổng hợp được, chưa cần file |

## 4. Thiết kế

### 4.1 Điểm truyện
File mới `data/story/points.json`, server đọc và kiểm khi khởi động:

`id`, `map`, `x`, `y`, `radius`, `kind` (`inspect` · `whistle` · `battle` · `scene`), `quest`, `sprite` (tuỳ chọn), `scene`.

- Điểm chỉ hiện với người đang ở đúng bước. Server gửi danh sách điểm đang mở trong snapshot; client không tự đoán.
- Dune, dấu chân sói, trứng lạnh đều là điểm truyện, **không phải** NPC chung của map.

### 4.2 Cảnh thoại
File mới `data/story/scenes.json`: danh sách bước `{ai nói, lời, nghỉ, lựa chọn}`. Hiện bằng hộp thoại NPC đang có. `{pet}` là tên linh thú dẫn đội, `{player}` là tên nhân vật.

### 4.3 Nhận và trả
Nhiệm vụ truyện có `auto: true`: **tự nhận** khi đủ điều kiện, **tự trả** ngay cuối cảnh. Không bắt đi thêm một vòng để bấm nhận thưởng. 17 nhiệm vụ cũ giữ cách cũ.

### 4.4 Thao tác mới
`story.act {point_id, choice?}`. Server kiểm: đúng map, đủ gần, đúng bước, không đang trong trận. Gửi lại cùng một lệnh thì không cộng thưởng lần hai.

### 4.5 Huýt sáo
- Nút tương tác đang có đổi thành **Huýt sáo** khi đứng ở điểm `whistle`. Không thêm nút mới vào HUD.
- Chạm một lần là đủ. Hai vòng sáng nhỏ, một vòng lớn lan ra từ người chơi; linh thú dẫn đội phản ứng theo cảnh.
- Tắt tiếng vẫn thấy vòng sáng. Mức đồ hoạ Thấp vẫn có vòng.

### 4.6 Trận truyện
Loài và cấp cố định, một đối thủ, không bắt được, không rơi đồ thường. Thắng thì mở cảnh kế; thua thì về như thua trận thường, điểm vẫn còn.

### 4.7 Tài khoản cũ
Coi như đã xong *Hai Ngắn Một Dài*. Ai đã xong *Sói Rừng Sâu* thì thấy *Đàn Sói Không Săn* ở lần ghé Rừng Sâu kế tiếp. Không cần đổi cấu trúc save: tiến độ nằm trong `Quests` như cũ.

## 5. Đặt ở đâu

| Điểm | Map | Quanh ô | Ghi chú |
|---|---|---|---|
| Huýt sáo đầu tiên | Triệu Linh Điện | trước Mira (14,4) | Bỏ qua được |
| Dune | Bìa Rừng | gần cổng sang Rừng Sâu (33,5–7) | Có bụi gai che để biến mất |
| Ba dấu chân sói, trứng lạnh, trận | Rừng Sâu | phía Tamo (4,9), ngoài ba bãi quái | Chọn ô đi được khi dựng |
| Tượng vua | Quảng Trường | gần Hanae (6,8) | Cần art |
| Ezra | Vương Cung | trước bệ, cách Mina (9,6) | Thêm vào `npcs.json`, đứng thật cho mọi người |

## 6. Đạt khi

1. Given tài khoản mới, when chọn linh thú, then được huýt sáo, linh thú chạy lại; bỏ qua cũng ra được cổng.
2. Given Lv4 đã xong *Học từ hoang dã*, when tới gần cổng Rừng Sâu, then gặp Dune đúng một lần; tài khoản khác đứng cạnh không thấy chú.
3. Given xong *Kẻ Canh Trứng Lạnh*, when huýt sáo, then cả rừng im, linh thú quay mặt, hiện "Phải về rồi."
4. Given đang dở bất kỳ cảnh nào, when tải lại trang, then vào lại đúng bước, không mất và không nhân thưởng.
5. Given gửi `story.act` hai lần hoặc từ xa, then server từ chối, tiến độ không đổi.
6. Given đổi linh thú giữa chương, then lời thoại dùng tên con mới, không lỗi.
7. Given tài khoản cũ Lv30, then làm liền được cả hai chương mà không phải cày.
8. Given màn 844×390, then hộp thoại, nút Huýt sáo không đè D-pad, HUD, chat.
9. Cả 17 nhiệm vụ cũ: ID, mục tiêu, thưởng, thứ tự không đổi; các test hiện có vẫn đạt.

**Đo khi chơi thử:** thời gian thêm vào đoạn mở đầu (mục tiêu dưới 8 phút đọc và làm), số lần bấm bỏ qua cảnh, có nhớ tên Dune không.

## 7. Thứ tự làm

1. Đọc lại code sau P04 Đợt 2, dùng định dạng lời thoại họ đã chọn.
2. Server: điểm truyện, cảnh, `story.act`, tự nhận và tự trả, trận truyện; kèm test.
3. Client: hiện điểm, cảnh thoại, nút và vòng sáng huýt sáo; kèm test.
4. Nhập chín nhiệm vụ, đặt Ezra.
5. Chơi thử từ ba tài khoản mới và một tài khoản cũ, sửa, rồi đưa owner chơi.

Mỗi bước một commit. **Quay lui:** bỏ `data/story/` là truyện tắt, game chạy như trước. Không migration.

## 8. Online và hiệu năng
Điểm truyện chỉ là vài dòng trong snapshot của người đang ở map đó; `story.act` tần suất rất thấp. Không ảnh hưởng mục tiêu 50 người chơi cùng lúc.

## 9. Review gameplay

| Lúc | Hỏi gì |
|---|---|
| Trước | Chơi bản sau P04, ghi thời gian tới kinh thành làm mốc |
| Giữa | Sau khi xong Chương 1: có muốn biết chuyện tiếp không? |
| Cuối | Owner chơi cả hai chương rồi quyết: làm tiếp, sửa, hay đổi hướng |
