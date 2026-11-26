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

## Lô 2 — Chỉnh khung pet bị nhảy chân / lún dưới bóng

**Chỉ gửi sau khi owner xem 8 bảng ảnh** (`Claude outputs/p02/sprites/sheet-01…08.png`) và gạch bớt những loài owner thấy *ổn* (ví dụ loài bay/lơ lửng nhún là chủ ý). Danh sách mặc định lấy từ `evidence/sprite-check-20261122.md`.

**Dán nguyên khối dưới đây cho Codex (sửa danh sách nếu owner gạch bớt):**

```text
Việc: căn lại vị trí khung trong atlas pet đã duyệt để chân không nhảy khi đứng/đi và không lún dưới bóng khi ra đòn.
Đây là CĂN KHUNG, KHÔNG vẽ lại: không đổi hình, màu, tư thế, tỷ lệ, số khung, thứ tự khung.

Nguồn: đường dẫn candidate_path của từng loài trong
.ai/plan/phases/P10-pet-model/redraw-kit/owner-atlas-selection-160.json (atlas 4 cột × 5 hàng, ô 281×281,
hàng idle/move/attack/cast/down, mặt quay trái). Đối chiếu sha256 trước khi sửa.

Cách đo (giống client và tools/p02/check_battle_sprites.py): chân của một khung = khoảng trống dưới điểm alpha>40 thấp nhất
trong ô. Điểm neo = chân thấp nhất của hàng idle (footPad). Bóng trong trận nằm đúng điểm neo.

Nhóm A — chân lún dưới bóng khi ra đòn (hàng attack/cast có chân thấp hơn điểm neo > 8 px):
species_0011 (attack), 0012 (attack), 0026 (attack, cast), 0028 (attack), 0029 (cast), 0044 (attack),
0045 (attack, cast), 0074 (cast), 0083 (cast), 0096 (cast), 0113 (cast), 0153 (attack), 0156 (cast).
→ Dời nguyên khối khung đó LÊN theo trục dọc cho tới khi chân nằm đúng điểm neo (±2 px). Không dời ngang.
   Nếu dời làm thân chạm mép trên ô: báo lại, KHÔNG thu nhỏ.

Nhóm B — chân nhảy trong hàng lặp idle/move (> 10 px giữa các khung):
species_0002 (idle), 0009 (idle, move), 0010 (idle, move), 0011 (move), 0013 (move), 0021 (idle, move),
0024 (idle, move), 0034 (idle), 0041 (idle, move), 0042 (idle), 0044 (move), 0045 (move), 0049 (idle),
0096 (idle), 0132 (idle, move), 0135 (move), 0152 (move).
→ Với loài đứng trên đất: dời từng khung theo trục dọc để chân các khung trong hàng lệch nhau ≤ 4 px
   (lấy khung chân thấp nhất làm chuẩn). Với loài BAY/LƠ LỬNG (thân không chạm đất trong mọi khung, ví dụ sách, hồn,
   dơi, chim đang bay): KHÔNG sửa, ghi lý do vào qa.json.

Ràng buộc: giữ ô 281×281, kích thước atlas 1124×1405, alpha nhị phân như nguồn; chỉ tịnh tiến nguyên khung bằng số
nguyên pixel; không resample, không làm mịn.

Nộp cho mỗi loài: art/pets/redraws/batches/20261126-p02-align/<species_id>/attempt-01/
- packed.png (atlas đã căn),
- align.json {"source":..., "source_sha256":..., "shifts":{"idle":[dy,dy,dy,dy], "move":[...], ...}, "skipped_reason": "..."},
- before-after.png (dải 20 khung trước/sau, kẻ đường neo đỏ).
Sau khi xong chạy:
  python3 tools/p02/check_battle_sprites.py --selection <file json tạm trỏ tới các packed.png mới> --out "Claude outputs/p02/sprites-align"
và đính kèm kết quả. KHÔNG sửa owner-atlas-selection-160.json, KHÔNG xuất webp runtime.
```

**Sau khi owner duyệt lô 2:** Claude cập nhật `owner-atlas-selection-160.json` (đường dẫn + sha256 mới), xuất lại webp cho các loài đang có trong runtime (`tools/build-web-assets/build_assets.py`), chạy lại kiểm sprite.
