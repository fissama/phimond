# P02 — Đề bài art cho Codex (2026-11-26)

Hai lô độc lập, gửi Codex từng lô. Codex làm trực tiếp trong repo `phimond`, **không sửa code client/server**, **không sửa** `owner-atlas-selection-160.json`, `apps/client/public/pets/*`, `apps/client/public/ui/ui.json` (Claude cài sau khi duyệt). Mỗi ảnh nộp kèm `prompt.md`, `qa.json`, ảnh xem trước.

Hiệu ứng trận (12 bảng phong/quang/ám/vô/vật lý/phép/hồi/buff/khiên/bắt/chạy/gục) **không cần vẽ**: đã có sẵn trong `art/src/hd2d/batch-07-octopath`, Claude đã cài bằng `tools/p02/install_battle_fx.py`.

---

## Lô 1 — 7 icon trạng thái còn thiếu

**Dán nguyên khối dưới đây cho Codex:**

```text
Việc: vẽ 7 icon trạng thái trận đấu còn thiếu cho Phimond, cùng bộ với 7 icon đã có.

Tham chiếu bắt buộc (mở và đối chiếu trước khi vẽ):
- Bộ đã duyệt, phải khớp nét/màu/độ dày viền/cỡ khối: apps/client/public/ui/status_sleep.png, status_petrify.png,
  status_bind.png, status_silence.png, status_blind.png, status_confusion.png, status_doom.png (256×256 RGBA).
- Prompt gốc của bộ đó: art/src/hd2d/batch-09-octopath/status_sleep/prompt.md (giữ nguyên phong cách mô tả).
- Bảng màu/độ đổ bóng pet chỉ để căn nét: art/pets/redraws/batches/20261005/species_0001/attempt-04/packed.png.

Phong cách: muted Octopath Traveler HD-2D pixel art; khối màu lớn, 2–4 bậc đổ bóng; viền tối pha màu; sáng ấm trên-trái,
bóng lạnh; vàng cổ/da thuộc/đồng xỉn làm điểm nhấn. KHÔNG chữ, KHÔNG số, KHÔNG khung tròn, KHÔNG glow/bloom/gradient
mềm, KHÔNG bóng đổ, KHÔNG nền. Mỗi icon một ảnh riêng 256×256, nền trong suốt thật (alpha nhị phân), vật thể ở giữa,
chừa lề trong suốt ≥ 24 px. Phải đọc được ở 16×16 và 32×32 (sẽ hiện 16 px dưới thanh máu trong trận).

7 icon (id → nội dung):
1. status_poison — giọt độc xanh lục-tím có bong bóng nhỏ, đầu lâu nhỏ mờ trong giọt.
2. status_burn — ngọn lửa đồng-cam ba lưỡi trên nền vệt cháy đen nhỏ (không thành biểu tượng hệ Hỏa của kỹ năng).
3. status_slow — đồng hồ cát nghiêng màu xanh xám, cát chảy rất chậm, một vệt kéo dài phía sau.
4. status_misfortune — cỏ bốn lá úa nâu bị nứt, một mảnh rơi xuống.
5. status_frailty — tấm khiên đồng nứt đôi, vệt nứt đỏ sẫm.
6. status_regen — mầm lá xanh nhạt với dấu cộng nhỏ màu vàng nhạt bay lên.
7. status_shield — khiên lục giác xanh lam nhạt dạng tổ ong (cùng họ hình với hiệu ứng fx-defend.png ở
   apps/client/public/battle/), không có tay cầm.

Hai icon "xấu" (poison, burn, slow, misfortune, frailty) dùng tông tối/lạnh; hai icon "tốt" (regen, shield) tông sáng.
Không trùng hình với icon kỹ năng hay icon vật phẩm đã có trong apps/client/public/ui/.

Nộp vào art/src/hd2d/p02-status-icons/<id>/:
- final.png (256×256 RGBA, alpha 0/255, ≤ 48 màu mỗi icon),
- prompt.md (prompt thực dùng + đường dẫn & sha256 ảnh tham chiếu),
- qa.json {"size":[256,256],"colors":n,"partial_alpha":0,"margin_px":n,"readable_16px":true/false},
- preview-16-32.png: icon thu nhỏ 16 và 32 px đặt cạnh 3 icon cũ (sleep, bind, doom) trên nền #282c36.
Thêm art/src/hd2d/p02-status-icons/contact.png: 7 icon mới + 7 icon cũ cùng một hàng ở 64 px.
Không copy vào apps/client/public, không sửa ui.json.
```

**Claude làm sau khi nhận:** duyệt (theo uỷ quyền owner), chép `final.png` vào `apps/client/public/ui/`, thêm mục vào `ui.json`. Client đã tự hiện icon khi có `status_<id>` (`Battle.tsx`, `STATUS_ICON`), không cần sửa code.

---

## Lô 2 — Căn chân 5 loài lún dưới bóng khi ra đòn

**Claude đã duyệt 26 loài có cảnh báo (2026-11-27, theo uỷ quyền owner)** trên ảnh `Claude outputs/p02/sprites/review-26-part1.png`, `review-26-part2.png`:

- **Chấp nhận, không sửa (21 loài):** nhún/nhảy là chủ ý của động tác — loài bay/lơ lửng/nảy (0010 cá xương bơi, 0013 Ma Ảnh, 0042 Tiểu Ma Long, 0096 Nữ Yêu Minh Ưng, 0132 Sách Ma Pháp, 0152 Chim Ái Thần, 0021 Xương Rồng, 0024 Tinh Tinh Xanh, 0034 Bí Đỏ, 0135 Thằng Hề Hộp, 0011 Kẻ Đồ Tể), bước đi có nhịp nâng chân (0002, 0009, 0041, 0049), lệch ≤ 10 px nguồn (≈ 5 px trên màn: 0029, 0074, 0083, 0113), hoặc thứ thấp hơn bóng là hiệu ứng lửa/bụi chứ không phải chân (0153 khung 3, 0156 khung 3).
- **Sửa (5 loài):** loài đứng trên đất, thân/chân tụt rõ dưới bóng khi đánh: 0012, 0026, 0028, 0044, 0045.

**Dán nguyên khối dưới đây cho Codex:**

```text
Việc: căn lại vị trí khung trong atlas pet đã duyệt để chân không lún dưới bóng khi ra đòn.
Đây là CĂN KHUNG, KHÔNG vẽ lại: không đổi hình, màu, tư thế, tỷ lệ, số khung, thứ tự khung, không dời ngang.

Nguồn: candidate_path của từng loài trong
.ai/plan/phases/P10-pet-model/redraw-kit/owner-atlas-selection-160.json (atlas 1124×1405 = 4 cột × 5 hàng ô 281×281,
hàng 0 idle, 1 move, 2 attack, 3 cast, 4 down; mặt quay trái). Đối chiếu sha256 trước khi sửa.

Cách đo (giống client và tools/p02/check_battle_sprites.py): chân của một khung = số px trống dưới điểm alpha>40
thấp nhất trong ô. Điểm neo = chân NHỎ NHẤT của 4 khung hàng idle. Bóng trong trận nằm đúng điểm neo.

Sửa đúng các hàng sau (dời nguyên khung LÊN theo trục dọc, số nguyên px, tới khi chân bằng điểm neo ±2 px;
khung nào chân đã cao hơn điểm neo thì giữ nguyên):
- species_0012 Xác Chết Nửa Người: hàng attack
- species_0026 Gỗ Quỷ: hàng attack, hàng cast
- species_0028 Thủy Linh: hàng attack
- species_0044 Rồng Vuốt Xương: hàng attack
- species_0045 Nham Long: hàng attack, hàng cast
Nếu dời làm thân chạm mép trên ô thì dừng ở mức sát mép và ghi vào align.json, KHÔNG thu nhỏ.
Giữ alpha đúng như nguồn, không resample, không làm mịn, không đụng các hàng khác.

Nộp cho mỗi loài: art/pets/redraws/batches/20261127-p02-align/<species_id>/attempt-01/
- packed.png (atlas đã căn, 1124×1405),
- align.json {"source":"...","source_sha256":"...","anchor_px":n,"shifts":{"attack":[dy,dy,dy,dy],"cast":[...]},"notes":"..."}
  (dy âm = dời lên),
- before-after.png (hàng đã sửa, trước trên / sau dưới, kẻ đường neo đỏ).
Kiểm lại: tạo file tạm art/pets/redraws/batches/20261127-p02-align/selection.json dạng
{"species":{"species_0012":{"candidate_path":"art/pets/redraws/batches/20261127-p02-align/species_0012/attempt-01/packed.png","name":"..."}, ...}}
rồi chạy
  python3 tools/p02/check_battle_sprites.py --selection art/pets/redraws/batches/20261127-p02-align/selection.json --out "Claude outputs/p02/sprites-align"
và báo kết quả (5 loài phải không còn cờ sink). Commit riêng gói art này.
KHÔNG sửa owner-atlas-selection-160.json, KHÔNG xuất webp vào apps/client/public/pets.
```

**Sau khi nhận:** Claude duyệt, cập nhật `owner-atlas-selection-160.json` (đường dẫn + sha256 mới) cho 5 loài, xuất lại webp nếu loài có trong runtime, chạy lại kiểm sprite.
