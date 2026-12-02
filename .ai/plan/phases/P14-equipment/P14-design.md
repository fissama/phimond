# P14 — Trang bị pet: thiết kế đã triển khai

Ngày: 2026-12-02. Nguồn quyết định: owner D36 (27/11, [P19e proposal §9](../P19-items/P19e-item-expansion-proposal.md)),
P11 F04 (kênh trang bị), P14-R01…R04 (master spec). Mọi số nằm trong `data/gear/gear.json`, `data/shops/shops.json`,
`data/drops/drops.json` để Backoffice chỉnh sau; chỉ số của món luôn suy ra từ catalog nên chỉnh số áp cho cả đồ đã rèn.

Các điểm D36 để ngỏ, Claude chốt theo hướng đơn giản. Đánh dấu **(Claude chốt)**, owner đổi được ở lượt review.

## 1. Mô hình

- Mỗi món là một bản thể trong `Character.Gear` (`id, slot, star, plus, subs[], pet_id, held_by_mail, fail_streak`).
  Không nằm trong túi chồng `Inventory`; món chưa mặc chiếm **1 ô túi**. Save cũ không có trường này → rỗng.
- Pet giữ `gear` = tổng kênh trang bị đang mặc (dữ liệu suy ra, tính lại khi mặc/tháo/cường hoá/nạp nhân vật).
- Chỉ số theo P11 F04: `equipped = (P + Σflat) × (1 + Σ%)`, rồi `× (1 + Σbuff trận)`. Không làm tròn giữa chừng.
  `attack/magic/...` của pet vẫn là chỉ số vĩnh viễn; `gear.stats` là chỉ số đã gồm đồ (hiển thị "40 +2").
  HP/MP tối đa gồm đồ; mặc đồ không hồi máu miễn phí (giữ HP hiện tại).
- Trang bị **không** vào kế thừa/dung hợp (P11: no genetic gear transfer).
- Trận đấu dùng ảnh chụp pet lúc vào trận; mọi lệnh trang bị bị chặn khi đang trong trận.

## 2. Sáu ô (D36-6) và ngân sách

| Ô | Dòng chính | Kiểu |
|---|---|---|
| Vũ khí | Tấn công % và Phép % (cùng giá trị) | % |
| Giáp | Phòng thủ % | % |
| Giày | Tốc độ % (×0,6 ngân sách) **(Claude chốt: tốc độ đổi thứ tự lượt nên giảm)** | % |
| Nhẫn | Bạo kích + phần nghìn (gốc 5%) **(Claude chốt: bỏ "chính xác" vì tỉ lệ trúng đã chạm trần 95%)** | ‰ |
| Dây chuyền | HP % và MP % (×0,5) — MP theo D36-6, mở rộng câu P11 "MP không có kênh trang bị ở v1" | % |
| Bùa hộ mệnh | Kháng trạng thái cộng thẳng **(Claude chốt: SR nhỏ nên cộng thẳng)** | điểm |

Ngân sách dòng chính ở +0 theo sao (1★→5★): 5% / 8% / 11% / 14% / 18%; Bùa 6/10/14/18/24 điểm; Nhẫn 1/2/3/4/5%.
Mỗi cấp cường hoá +5% giá trị dòng chính → +10 = ×1,5 ⇒ **5★ +10 = 27%** (khớp D36-6, test khóa).
Dòng phụ: 1★ 0 · 2–3★ 1 · 4–5★ 2 dòng, chọn không trùng (bỏ chỉ số đã là dòng chính của ô), giá trị 50–100% trần sao
(trần %: 2/3/4/5% từ 2★; SR 2–5; bạo kích 0,5–1,2%). Dòng phụ không tăng theo cường hoá.

**Đồ N★ chỉ mặc cho pet đúng N★** (D36-3). Pet lên sao phải đổi đồ; bù lại bằng phân giải và rèn kế thừa (§4).

## 3. Rèn (Thợ Rèn Gorun, Thương Phố)

NPC `mk_smith` (roster P12-S4) ở (23,4) Thương Phố, vai `forge` + `shop`. Rèn luôn thành công; may rủi chỉ ở dòng phụ.

| Sao | Nguyên liệu (mỗi loại Khoáng/Sinh vật/Linh khí) | Phí vàng |
|---|---|---|
| 1★ | 2 × bậc 1 | 70 |
| 2★ | 3 × bậc 2 | 270 |
| 3★ | 5 × bậc 3 + 1 × bậc 2 | 1.000 |
| 4★ | 8 × bậc 4 + 3 × bậc 3 | 3.300 |
| 5★ | 12 × bậc 5 + 4 × bậc 4 | 10.000 |

(= ⅔ bảng §5.4 theo D36-5, vì 6 ô.)

Nguồn nguyên liệu:
- Bậc 1–3: quầy vàng của Gorun (15 / 45 / 140 mỗi viên). Bậc 1 rơi từ quái Lv1–20 (Bìa Rừng, Rừng Sâu): **5% mỗi
  loại mỗi quái bị hạ** (P19e để 0, P14 bật). Bậc 2–3 chưa rơi vì chưa có map quái Lv20+ (mở khi có map).
- Bậc 4–5: Tiệm Tinh Thạch (bậc 4: 2 💎, bậc 5: 5 💎 mỗi viên) hoặc rơi ở mật thất (chưa có map). Khóa, không bán vàng.
- Nguyên liệu bậc 1–3 bán lại NPC được 25% giá.

## 4. Cường hoá, phân giải, kế thừa

**Cường hoá** +0 → +10 tại Gorun (D36-4). Đá đúng bậc sao của món: Đá Mài Đồng/Bạc/Bạch Kim (20/60/180 vàng ở Gorun),
Ngọc Hoàng Kim/Thiên Kim (6/15 💎). Mỗi lần thử:

| Lên | +1–3 | +4 | +5 | +6 | +7 | +8 | +9 | +10 |
|---|---|---|---|---|---|---|---|---|
| Tỉ lệ | 100% | 85% | 75% | 65% | 55% | 45% | 35% | 25% |
| Đá | 1 | 1 | 1 | 2 | 2 | 2 | 3 | 3 |

Vàng mỗi lần = 15/40/120/350/900 (theo sao) × cấp đích. Trượt: cộng +5% tỉ lệ cho lần sau, thành công thì về 0.
Từ +6 trở lên trượt thì **tụt 1 cấp, không dưới +5**; đồ không bao giờ vỡ. **Bùa Bảo Hộ Cường Hoá** (5 💎, khóa) dùng
kèm một lần thử từ +6: trượt không tụt; bùa mất sau lần thử.

**Phân giải** món trong túi: trả 60% nguyên liệu rèn (làm tròn xuống), không trả đá/vàng (chống mua–rèn–bán lời).
**Bỏ** món: ở đâu cũng được, không nhận gì.

**Rèn kế thừa** (D36-3): khi rèn món N★, có thể chọn một món cùng ô N−1★ trong túi làm phôi: phôi mất (không hoàn
nguyên liệu), món mới bắt đầu ở 50% cấp cường hoá của phôi (làm tròn xuống).

## 5. Rời đội, hòm thư, túi

- Thả pet, pet làm nguyên liệu cường hoá (strengthen), bố mẹ bị tiêu khi dung hợp: đồ tự tháo về túi; phần không vừa túi
  vào **một** thư `equipment_return` bắt buộc nhận (P19-R03a). Món chờ thư không mặc/cường hoá/bỏ được.
  Không có hòm thư mà túi thiếu chỗ → từ chối cả lệnh (không bao giờ mất đồ).
- Nhận thư trang bị: cần đủ ô cho mọi món; nhận trọn thư hoặc không.
- Món trỏ tới pet không dùng được (dữ liệu hỏng) tự về túi khi nạp nhân vật.
- Mặc đổi món cùng ô không tốn thêm ô. Tháo món cần 1 ô trống.

## 6. Lệnh (WebSocket intent)

`gear.equip {gear_id, pet_id}` · `gear.unequip {gear_id}` · `gear.forge {gear_slot, star, gear_id?}` (kề Thợ Rèn) ·
`gear.enhance {gear_id, guard?}` (kề Thợ Rèn) · `gear.salvage {gear_id}` (kề Thợ Rèn) · `gear.discard {gear_id}`.
Snapshot thêm `gear[]` (đã tính `name`, `main[]`, `subs[]`); pet thêm `gear` (pct_bp, flat_milli, crit_pm, stats).
Catalog gửi client thêm `gear` (data/gear/gear.json).

## 7. Giao diện

- Chi tiết linh thú: 6 ô trang bị; bấm ô → xem/tháo món đang mặc, danh sách món cùng ô trong túi (món sai sao bị khóa,
  ghi "Cần N★"); món đúng sao có dòng so sánh trước/sau ("Tấn công +5% → +5,8%", P14-R03). Chỉ số hiện phần cộng
  xanh ("40 +2").
- Túi: tab "Trang bị"; món chiếm ô lưới, viền/tên màu theo sao, "+N" ở góc; chi tiết có "Mặc cho…" và "Bỏ".
- Thợ Rèn: mục "Lò rèn" gồm Rèn (chọn ô, sao, xem trước dòng chính, nguyên liệu có/cần, phôi tuỳ chọn), Cường hoá
  (chọn món đang mặc hoặc trong túi, tỉ lệ đã cộng bù trượt, kết quả nếu trượt, tuỳ chọn Bùa Bảo Hộ), Phân giải.
- Icon: 30 icon `gear_<ô>_<sao>` và `enhance_guard` đã có từ P19e; NPC dùng sprite `npc-mk_smith` có sẵn.

## 8. Ngoài phạm vi / chuyển phase

| Việc | Phase |
|---|---|
| Đồ rơi từ quái/boss, set bonus, khảm ngọc, đồ có kỹ năng | Không mở (ghi lại nếu owner muốn) |
| Giao dịch trang bị (1–3★ `tradable_p08`, 4–5★ khóa) | P08 |
| Tỉ lệ rơi nguyên liệu bậc 2–5, map mật thất | P15 / khi P12 mở map cao |
| Chỉnh giá/tỉ lệ theo nhịp kinh tế thật | P15 |
| Dung hợp/Pet→Egg mới (P16) phải gọi `stripGear` trong cùng lệnh | P16 |
| PvP: giới hạn sức mạnh trang bị | P07 |
