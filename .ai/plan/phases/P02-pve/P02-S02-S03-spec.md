# P02-S02 + S03 — Phát lại trận, lý do trên nút, Tự động, kiểm 160 loài, hiệu năng màn trận

- **Ngày:** 2026-11-22. **Thực hiện:** Claude. **Review:** owner.
- **Trạng thái:** code xong, test tự động qua ([P02-verification.md](P02-verification.md)); **chưa playtest người thật**, chưa duyệt bảng ảnh 160 loài, chưa đo iPhone.
- Gộp hai sprint vì cùng một màn (`apps/client/src/ui/Battle.tsx`) và không có quyết định mới ngoài D04/D08.

## 1. Kết quả người chơi

- Đòn đánh ăn khớp hoạt họa: con ra đòn chạy trọn động tác (đánh thường/vật lý dùng hàng `attack`, phép dùng `cast`), số sát thương hiện ở khung chạm, con gục giữ khung cuối thay vì lặp vòng. Kết quả trận chỉ hiện sau khi hiệu ứng cuối chạy xong.
- Thấy được những gì trước đây chỉ có trong log: **Hụt**, tên trạng thái vừa dính, **Kháng**, **Giải trừ**, **Cường hóa**, **Khiên ±n**, **Thủ · +n MP**, **−n MP**, **Bị khống chế**, **Mục tiêu mới**.
- Nút không dùng được nói rõ vì sao: kỹ năng "thiếu MP", "chờ n lượt", "đang bị trói", "đang bị câm lặng", "cần đồng đội"; kỹ năng nhắm đồng đội ghi "(lên bản thân)" khi đánh một mình; Tấn công "Bị trói"; Bắt "Hết Phù" / "Không bắt được".
- Tự động nhớ sang trận sau (D04); tự dừng một lần mỗi trận khi máu pet ra trận dưới **25%** (vẫn nhớ lựa chọn cho trận sau; bật lại tay thì không dừng nữa trong trận đó).
- Màn trận không còn vẽ lại cảnh 3D phía sau lớp mờ (R08): giữ khung cuối, rời trận vẽ lại.

## 2. Traceability

| Req | Phần làm |
|---|---|
| R02 | Nhịp theo clip (`battlePlayback.ts`), attack/cast/down one-shot, chữ nổi hit/miss/status/buff/khiên/MP, kết quả không hiện trước FX cuối |
| R03 / D08 | Công cụ `tools/p02/check_battle_sprites.py` kiểm đủ 160 atlas đã duyệt + 8 bảng ảnh cho owner |
| R04 | Lý do trên nút khớp kiểm tra server (`usable`, `blockedChannel`, đích `ally_other/ally_fainted`) |
| R01 / D04 | Tự động nhớ + tự dừng máu thấp |
| R08 | Ngừng vẽ 3D trong trận ở mọi mức Low/Medium/High; đo thiết bị thật còn lại cho owner |

## 3. Behavior contract

| Tình huống | Hành vi |
|---|---|
| Gói sự kiện một lượt | Mốc phát theo `planPlayback`: ra đòn 440 ms (55% clip 800 ms) → sát thương 380 ms → … ; ×2 chia đôi; đuôi chờ 450 ms rồi mới mở khóa lệnh / hiện kết quả |
| Thưởng, tiền, vật phẩm, lên cấp | Không chiếm nhịp (40 ms), ghi vào chat hệ thống (luật 2026-11-02) |
| Pet gục | Hàng `down` chạy một lần, giữ khung cuối |
| Auto + máu < 25% | Dừng, log "Tự động dừng: máu … dưới 25%", không ghi tắt vào bộ nhớ |
| Tải lại trang giữa trận | Trận mở lại với lựa chọn Tự động đã nhớ |
| Đổi mức đồ họa | Màn trận là DOM, không phụ thuộc mức; cảnh 3D phía sau đứng yên ở mọi mức |

## 4. Kiểm 160 loài (D08) — cách đọc

`check_battle_sprites.py` đo từng khung của 160 atlas (đường dẫn + SHA-256 trong `owner-atlas-selection-160.json`) đúng theo cách client neo sprite (`footPad` = chân thấp nhất hàng idle, bóng rộng 0,95 × `bodyW`):

- **Lỗi (chặn):** khung trống, thân chạm mép ô. Kết quả 2026-11-22: **0**.
- **Cảnh báo:** chân nhảy trong hàng lặp idle/move > 10 px nguồn; chân **lún dưới bóng** khi đánh/phép > 8 px. Kết quả: **26 loài** — danh sách ở [evidence/sprite-check-20261122.md](evidence/sprite-check-20261122.md).
- **Thông tin:** bật lên khi ra đòn > 18 px (nhảy/bổ nhào — thường là chủ ý), tâm thân dịch nhiều, khối thân lệch phải (heuristic hướng). Không chặn.

Bảng ảnh: mỗi loài một dải 20 khung (idle/move/attack/cast/down), đường đỏ = điểm neo chân runtime, elip xám = bóng như trong trận; ô viền cam = hàng có cảnh báo. Owner xem 8 tấm, chốt: loài nào cần vẽ lại / chỉnh neo, loài nào chấp nhận.

## 5. Ngoài scope

Chỉnh neo riêng từng loài theo khung (per-frame foot offset) — chỉ làm nếu owner thấy cảnh báo "nhảy chân" là lỗi; VFX theo hệ còn thiếu (phong/quang/ám/vô dùng CSS) — art; 3v3 và mục tiêu đồng đội — P07.
