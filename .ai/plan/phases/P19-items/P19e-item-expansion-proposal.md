# P19e — Đề xuất mở rộng hệ thống vật phẩm + brainstorm trang bị (P14)

> **Thay từ 2026-12-25 (P16-D11):** chỉ bắt được 1★. Mọi chỗ dưới đây nói về bắt 2★–5★ và về bán Phù Nhị Tinh, Phù Linh Ấn, Phù Tộc đã hết hiệu lực.

Ngày: 2026-11-27. Trạng thái: **đề xuất, chờ owner chốt**. Chưa sửa code/dữ liệu.
Yêu cầu owner (27/11): thuốc hồi nhiều bậc; nhiều loại phù bắt, ưu tiên tăng tỉ lệ bắt quái 1★; bản vẽ cho đủ 160 loài, icon theo 8 hệ × màu sao; vật phẩm rèn (3 loại nguyên liệu, farm quái cấp cao hoặc mua) và cường hoá trang bị (1–3★ mua cửa hàng, 4–5★ mua bằng Tinh Thạch); bổ sung item cần thiết; brainstorm trang bị.

> **Đổi scope cần ghi nhận:** master spec P14-R04 ghi "crafting, nâng cấp đồ, set bonus không tự thuộc scope". Owner nay đưa **rèn** và **cường hoá** vào scope. Đề xuất ghi thành quyết định mới (D36) khi chốt.

## 0. Cần owner chốt trước (tóm tắt)

| # | Câu hỏi | Đề xuất |
|---|---|---|
| Q1 | "8 hệ" là **8 tộc** (beast, bird, demon, dragon, insect, plant, spirit, undead) hay **hệ nguyên tố**? Dữ liệu chỉ có **6 nguyên tố** (đất, tối, lửa, sáng, nước, gió), còn tộc thì đúng 8 | Theo **8 tộc** (khớp số 8, đã có 8 icon trứng tộc ở batch-09 làm mô-típ) |
| Q2 | "(bạc)" / "(vàng)" ở đồ cường hoá nghĩa là gì? (a) **màu đồ**: đá bạc cho 1–3★, đá vàng cho 4–5★; (b) **tiền bạc** mới | (a). Game chỉ có vàng + Tinh Thạch; thêm tiền "bạc" là loại tiền mới, trái hướng hiện tại |
| Q3 | Trang bị N★ dành cho pet **đúng** N★ hay pet **≥** N★? | **Pet ≥ N★** mặc được (pet 5★ vẫn dùng đồ 3★ khi chưa có đồ 5★) |
| Q4 | Cường hoá thất bại: chỉ mất đá / tụt cấp / vỡ đồ? | **Chỉ mất đá**, không tụt, không vỡ; có bảo hiểm sau N lần trượt |
| Q5 | Nguyên liệu rèn 4–5★ "mua trực tiếp" bằng gì? | 1–3★ mua vàng ở lò rèn; 4–5★ **chỉ rơi** ở map cao + mật tầng, hoặc mua bằng Tinh Thạch |
| Q6 | Số ô trang bị trên pet | **4 ô** (xem §5.2) |

## 1. Hiện trạng (đo từ dữ liệu 27/11)

- Catalog 10 item. HP pet (độ cộng B, trung vị): Lv1 ≈ 256 (1★) – 416 (5★); Lv30 ≈ 404 – 657; Lv60 ≈ 558 – 906; Lv100 (5★) ≈ 1.238, cao nhất ≈ 1.960. MP 52 → 189.
  → **Thuốc Rễ Dại 120 HP** hồi ~½ máu ở Lv1 nhưng chỉ ~⅛ ở Lv100.
- Hồi máu ở NPC **miễn phí** (`heal_cost = 0`). Pet gục (HP 0) không vào trận được tới khi hồi. Một trận = 1 pet đấu 1–3 quái. ⇒ thuốc là **sức bền khi farm xa thành**, không phải cách duy nhất để hồi.
- Vàng mỗi trận ≈ `8 + 2×cấp` (× 1,3/1,6 nếu đàn 2/3): Lv10 ≈ 28–45, Lv30 ≈ 68–110, Lv60 ≈ 128–205.
- Bắt: `chance = min(0,95, capture_rate × (1 + (1 − HP%) × 2,5) × hệ số cấp / sao)`. capture_rate: 1★ 0,24 · 2★ 0,18 · 3★ 0,12 · 4★ 0,08 · 5★ 0,05; 19 thần thú (4 loài 4★ + 15 loài 5★) **không bắt được**.
- 160 loài: 50 (1★) · 30 (2★) · 24 (3★) · 21 (4★) · 35 (5★); 141 thường + 19 thần thú.
- 14 trạng thái: khống chế (ngủ, hoá đá, rối), trói buộc (trói, câm), suy yếu (chậm, mù, xui, yếu), sát thương theo lượt (độc, bỏng), có lợi (khiên, hồi, ân).
- Trang bị: chưa có. Thư đã có trường `EquipmentIDs` (đang từ chối); P11 đã có chỗ cho đồ trong công thức: `equipped = (P + Σgear_flat) × (1 + Σgear_percent)`.

## 2. Thuốc hồi (thay/mở rộng `potion`, `ether`)

| id | Tên | Hồi | Giá | Bán ở | Ghi chú |
|---|---|---|---|---|---|
| `potion` | Thuốc Rễ Dại (Sơ cấp) | 120 HP | 5 | Bìa Rừng, Chợ | giữ nguyên |
| `potion_mid` | Cao Linh Chi (Trung cấp) | 350 HP | 20 | Chợ | đủ ~1 lần đầy máu Lv20–30 |
| `potion_high` | Đan Huyết Ngọc (Cao cấp) | 800 HP | 60 | Chợ, trạm map Lv40+ | |
| `potion_pct` | Tuyết Liên Đan (Thượng phẩm) | 50% HP tối đa | 150 | trạm map Lv40+ | theo %, không lỗi thời ở cấp cao |
| `potion_full` | Hoàn Nguyên Đan | 100% HP + gỡ mọi trạng thái xấu | 400 | trạm map Lv80+ | đồ cứu nguy |
| `ether` | Sương Tinh Tú (Sơ cấp) | 30 MP | 5 | Chợ | giữ nguyên |
| `ether_mid` | Lộ Thủy Tinh (Trung cấp) | 80 MP | 25 | Chợ | |
| `ether_high` | Nguyệt Hoa Lộ (Cao cấp) | 50% MP tối đa | 90 | trạm Lv40+ | |
| `revive` | Hoàn Hồn Hương | pet gục sống lại với 30% HP, **ngoài trận** | 40 | Chợ | tránh phải đi bộ về thành |
| `cure_dot` | Giải Độc Thảo | gỡ độc, bỏng | 8 | Chợ | |
| `cure_control` | Thanh Tâm Hoàn | gỡ ngủ, hoá đá, rối, trói, câm | 15 | Chợ | |
| `cure_all` | Bách Giải Tán | gỡ mọi trạng thái xấu | 35 | trạm Lv40+ | |

**Tranh luận**
- *Hồi cố định hay %?* Cố định dễ đọc, nhưng lỗi thời; % không lỗi thời nhưng làm thuốc rẻ quá mạnh ở pet máu trâu. → Ba bậc đầu cố định (giá theo vàng kiếm được), hai bậc trên theo %, giá cao.
- *Có cần hồi sinh khi NPC hồi miễn phí?* Có, vì giá trị là **không phải quay về thành** giữa lúc farm map xa. Không cho dùng trong trận (1 pet/trận, pet gục là thua) để tránh trận "bất tử".
- *Giới hạn cấp dùng thuốc?* Không. Giới hạn bằng **nơi bán** (trạm ở map cao) đủ để đầu game không có thuốc mạnh mà không cần thêm luật.
- Giữ D31: thuốc **chỉ mua**, không rơi từ quái.

## 3. Phù bắt

Ví dụ tỉ lệ (hệ số cấp = 1):

| Sao quái | HP đầy | HP 50% | HP 10% | ×1,5 (HP đầy / 50%) | ×2,5 (HP đầy / 50%) |
|---|---|---|---|---|---|
| 1★ | 24% | 54% | 78% | 36% / 81% | **60% / 95%** |
| 2★ | 9% | 20% | 29% | 14% / 30% | 23% / 51% |
| 3★ | 4% | 9% | 13% | 6% / 14% | — |
| 5★ | 1% | 2,3% | 3,3% | — | — |

1★ vốn đã dễ nếu đánh tụt máu; giá trị thật của phù tốt là **bắt ngay khi máu còn đầy**, quan trọng khi đánh đàn 2–3 quái (đánh tụt một con thì con khác vẫn đánh mình).

| id | Tên | Hệ số | Áp cho | Giá | Ghi chú |
|---|---|---|---|---|---|
| `capture_seal` | Phù Phong Ấn | ×1 | mọi sao | 8 | giữ nguyên |
| `seal_one_star` | Phù Nhất Tinh | **×2,5** | chỉ quái **1★** | 12 | đúng yêu cầu owner |
| `seal_two_star` | Phù Nhị Tinh | ×2 | quái ≤ 2★ | 30 | |
| `seal_spirit` | Phù Linh Ấn | ×1,5 | quái ≤ 4★ | 60 | đa dụng, đắt |
| `seal_<race>` ×8 | Phù Tộc (Thú, Điểu, Ma, Long, Trùng, Mộc, Linh, Tử) | ×2 | đúng tộc, ≤ 4★ | 25 | **đợt sau**, tùy chọn |
| `seal_status` | Phù Mộng Ấn | ×1 + bỏ qua trần thưởng trạng thái | quái đang có trạng thái khống chế | 20 | tùy chọn |

Luật chung: dùng sai đối tượng (ví dụ Phù Nhất Tinh với quái 2★) → **từ chối, không mất phù** (giống luật P19-R03 "sai điều kiện không mất đồ"); bắt hụt vẫn mất phù. Phù chỉ mua, không rơi (D31).

**Tranh luận**
- *Hệ số chung hay theo sao?* Hệ số chung (×2 mọi sao) làm 5★ dễ bắt hơn → trái tinh thần D23 "5★ không cày". **Không phù nào tăng 5★**, chỉ phù ×1 dùng được với 5★.
- *8 phù theo tộc:* vui và hợp sưu tập, nhưng thêm 8 ô túi. → Để đợt sau, cần đo trước túi 48 ô có quá chật không.
- *Nhất Tinh có làm 1★ quá dễ?* 1★ là tầng cơ sở để dung hợp; owner muốn dễ. Trần 95% vẫn giữ.

## 4. Bản vẽ pet (160 item)

- Mỗi loài một bản vẽ: `bp_<species_id>` (ví dụ `bp_species_0111`), `kind: blueprint`, `ref.species_id`, `ref.star` = sao loài, `stack 99`.
- Nguồn (giữ D23/D30/D31): **1★–4★ loài thường (121)**: quái rơi + event/admin, nhãn `tradable_p08` (chưa giao dịch được tới P08). **5★ thường (20) + 19 thần thú**: chỉ event/admin/shop Tinh Thạch, **khóa**, validator cấm rơi.
- Công dụng (học công thức, dung hợp ra loài): thuộc **P20**; P19e chỉ thêm catalog + icon + bảng rơi (tỉ lệ 0 tới khi P20 chốt).
- Tên: "Bản Vẽ · <tên loài>" lấy từ tên Việt có sẵn của loài.

**Icon — phương án**

| Phương án | Số hình | Ưu | Nhược |
|---|---|---|---|
| A. 8 tộc × 5 màu sao vẽ riêng | 40 | đẹp, mỗi ô đều do họa sĩ chốt | đặt vẽ nhiều |
| **B. 8 hình tộc + 5 viền/dải màu sao ghép trong client** | 8 + 5 | rẻ, đổi màu sao không cần vẽ lại | cần code ghép lớp |
| C. 1 hình cuộn giấy + chấm màu | 1 | rẻ nhất | không phân biệt tộc |

→ Đề xuất **B**: cuộn giấy có ấn tộc (mô-típ lấy từ 8 icon trứng tộc batch-09), dải ruy-băng màu sao: 1★ xám bạc, 2★ lục, 3★ lam, 4★ tím, 5★ vàng kim; thần thú thêm hoa văn đỏ.

**Tranh luận:** 160 item làm túi chật nhanh nếu người chơi gom nhiều loài. Có thể cần **ngăn riêng "Sổ bản vẽ"** (không tính ô túi, giống Kho hạt vườn). Đề xuất quyết ở P20 khi biết bản vẽ được dùng ra sao.

## 5. Trang bị pet (P14) — brainstorm

### 5.1 Mô hình dữ liệu
- Trang bị là **bản thể riêng** (có cấp cường hoá, chỉ số phụ), **không** nhét vào `Inventory map[string]int` (giữ quy tắc không đổi format). Thêm trường mới `Character.Gear []GearItem` (save cũ không có → rỗng, tương thích ngược). Mỗi món chiếm **1 ô túi** khi không mặc.
- Pet giữ `Equipped map[slot]gear_id`. Dung hợp / Pet → Trứng tự tháo về túi, dư vào thư (P14-R02, thư đã có `EquipmentIDs`).
- Không kế thừa chỉ số đồ qua dung hợp (P11-R02).

### 5.2 Ô trang bị (Q6)

| Phương án | Ô | Nhận xét |
|---|---|---|
| 3 ô | Vòng cổ · Giáp · Bùa | đơn giản, ít quyết định build |
| **4 ô** | **Nanh/Vuốt (công) · Giáp (thủ) · Vòng cổ (HP/MP) · Bùa hộ mệnh (tốc/kháng)** | đủ lựa chọn build, mỗi ô gắn một nhóm chỉ số rõ |
| 6 ô | thêm Nhẫn, Chân | giống MMO lớn, nặng UI và ngân sách |

Video gốc có tab trang bị nhưng chưa xác minh số ô (master §250); 4 ô là đề xuất mới, không gắn nhãn luật gốc.

### 5.3 Sao trang bị (Q3) và ngân sách chỉ số
- Đồ N★ mặc được cho pet **≥ N★** (đề xuất). Phương án "đúng N★" làm đồ mất giá ngay khi người chơi nâng sao pet → bỏ.
- Mỗi món: 1 chỉ số chính cố định theo ô + 0–2 chỉ số phụ ngẫu nhiên khi rèn (số dòng phụ theo sao: 1★ 0 · 2–3★ 1 · 4–5★ 2).
- **Trần sức mạnh** (P14-R04: không làm mất động lực bắt/lai): tổng 4 món ở +0 cộng khoảng **5% / 8% / 11% / 14% / 18%** chỉ số vĩnh viễn của pet cùng sao; cường hoá tối đa cộng thêm ~50% giá trị món. ⇒ đồ 5★ +10 ≈ **27%**. Con số chốt bằng mô phỏng P14, không khóa ở đây.

### 5.4 Rèn (owner: 3 loại nguyên liệu, số lượng + độ hiếm tăng theo sao)

Ba nhóm nguyên liệu × 5 bậc = 15 item (`kind: forge_material`, stack 999):

| Bậc | Khoáng (thân đồ) | Sinh vật (lớp lót/đai) | Linh khí (khắc ấn) | Rơi ở (cấp quái) | Mua |
|---|---|---|---|---|---|
| 1★ | Quặng Đồng | Da Thô | Bụi Linh Khí | Lv1–20 | lò rèn, vàng |
| 2★ | Sắt Tinh | Da Thuộc | Hạt Linh Khí | Lv20–40 | lò rèn, vàng |
| 3★ | Bạc Linh | Vảy Linh | Ngọc Linh Khí | Lv40–80 | lò rèn, vàng (đắt) |
| 4★ | Huyền Thiết | Long Lân | Hồn Ngọc | Lv80–140, mật tầng | (Q5) |
| 5★ | Thiên Thạch Kim | Thần Lân | Thiên Hồn Ngọc | Lv140+, mật tầng | (Q5) |

Công thức rèn một món N★ (mỗi nguyên liệu bậc N):

| Sao | Mỗi loại × | Phí vàng | Ghi chú |
|---|---|---|---|
| 1★ | 3 | 100 | |
| 2★ | 5 | 400 | |
| 3★ | 8 | 1.500 | + 2 nguyên liệu 2★ mỗi loại (dùng lại đồ bậc dưới) |
| 4★ | 12 | 5.000 | + 4 nguyên liệu 3★ mỗi loại |
| 5★ | 18 | 15.000 | + 6 nguyên liệu 4★ mỗi loại |

Rèn ở NPC **Thợ Rèn** (cần thêm NPC vào thành). Rèn luôn thành công; may rủi chỉ nằm ở dòng phụ.

**Tranh luận**
- *Rơi từ quái có trái D31 không?* D31 chỉ cấm thuốc/phù/nguyên liệu **dung hợp** rơi. Nguyên liệu rèn là nhóm mới, owner cho rơi → hợp lệ, validator thêm `forge_material` vào nhóm được rơi.
- *Bán 4–5★ bằng vàng?* Làm vàng thành đường tắt lên đồ đỉnh, mất ý nghĩa farm map cao. → Q5.
- *Phân giải đồ:* đồ không dùng → trả 40% nguyên liệu. Hút đồ thừa, không tạo vàng (chống mua–rèn–bán lời).

### 5.5 Cường hoá (owner: 1–3★ mua cửa hàng, 4–5★ mua Tinh Thạch)

| id | Tên | Dùng cho | Mua | Giá |
|---|---|---|---|---|
| `enh_1` | Đá Mài Đồng | đồ 1★ | lò rèn (vàng) | 20 |
| `enh_2` | Đá Mài Bạc | đồ 2★ | lò rèn (vàng) | 60 |
| `enh_3` | Đá Mài Bạch Kim | đồ 3★ | lò rèn (vàng) | 180 |
| `enh_4` | Ngọc Cường Hoá Hoàng Kim | đồ 4★ | **Tinh Thạch** + rơi mật thất (D31) | 6 💎 |
| `enh_5` | Ngọc Cường Hoá Thiên Kim | đồ 5★ | **Tinh Thạch** + rơi mật thất (D31) | 15 💎 |

Đá đúng bậc với sao đồ (có thể cho đá bậc cao dùng cho đồ bậc thấp).

Đề xuất +0 → **+10**: mỗi cấp tốn đá và vàng tăng dần; tỉ lệ thành công +1–3: 100% · +4: 85% · +5: 75% · +6: 65% · +7: 55% · +8: 45% · +9: 35% · +10: 25%. **Thất bại chỉ mất đá + vàng** (Q4), mỗi lần trượt cộng +5% cho lần sau, thành công thì reset (không ai kẹt mãi).

**Tranh luận**
- *Vỡ/tụt cấp* tạo căng thẳng và là chỗ tiêu tiền lớn ở MMO cũ, nhưng với người chơi khó tính là "mất đồ vì RNG" → dễ bỏ game. Không có tiền thật nên không cần cơ chế ép mua bảo hộ. → Không vỡ, không tụt.
- *4–5★ chỉ qua Tinh Thạch:* Tinh Thạch hiện **chỉ có** event/admin/mốc + 1/ngày từ đơn vườn ⇒ đồ đỉnh +10 bị khóa theo lịch event. Có thể chấp nhận (đồ đỉnh hiếm), nhưng phải có **nguồn Tinh Thạch đều** trước khi mở 5★ (đề xuất: nhiệm vụ ngày/tuần, xếp hạng, P15 đo).

### 5.6 Ngoài scope (chưa đề xuất)
Set bonus, khảm ngọc, đồ có kỹ năng, giao dịch đồ (P08). Ghi lại nếu owner muốn mở sau.

## 6. Item cần thiết khác

| id | Tên | Công dụng | Nguồn | Phase |
|---|---|---|---|---|
| `town_scroll` | Phù Hồi Thành | dịch chuyển về Quảng Trường (ngoài trận) | Chợ, 15 vàng | P19e |
| `smoke_bomb` | Khói Độn | chạy khỏi trận chắc chắn (thường có tỉ lệ) | Chợ, 10 vàng | P19e, nếu chạy trận hiện có tỉ lệ trượt |
| `pet_storage_10` | Chuồng Mở Rộng (+10 kho pet) | mở rộng kho pet | Tinh Thạch (D30) | khi có trần kho pet |
| `rename_pet` | Thẻ Đặt Tên | đổi tên pet | 200 vàng | P03 |
| `skill_forget` | Sách Quên Kỹ Năng | xoá 1 kỹ năng để học cái khác | vàng | P13/P03 |
| `grade_reroll` | Đá Tẩy Tư Chất | gieo lại độ cộng (D30, P10-R05) | Tinh Thạch | P10/P16 |
| `gift_box_*` | Hộp Quà Sự Kiện | mở ra theo bảng rơi riêng | event/admin | P19e (dùng lại bảng rơi) |

Không đề xuất: hương xua/dẫn quái (quái hiện trên bản đồ, người chơi tự chọn đánh), tăng tốc chạy (đụng P01).

## 7. Kinh tế và túi đồ
- Thêm ~40 item stack + 160 bản vẽ + 15 nguyên liệu + 5 đá ⇒ túi 48 ô sẽ **chật**. Phương án: (a) giữ túi chung, tăng `bag_slots_base` lên 64; (b) ngăn riêng cho bản vẽ và nguyên liệu (giống Kho hạt vườn). → Đề xuất (b) cho bản vẽ, (a) cho phần còn lại.
- Giá thuốc/phù đặt theo vàng kiếm được (§1): một trận ở cấp tương ứng trả đủ 1–2 thuốc cùng bậc.
- Chỗ tiêu vàng lớn ở cấp cao: phí rèn và cường hoá (§5.4, §5.5) — đúng chỗ P15 đang thiếu.
- Mọi giá/tỉ lệ đặt trong `data/` (items, shops, drops, recipes) để Backoffice sau này chỉnh.

## 8. Chia đợt triển khai (sau khi owner chốt)

| Đợt | Nội dung | Đụng tới |
|---|---|---|
| **E1** | Thuốc HP/MP 5+3 bậc, hồi sinh, giải trạng thái, 4 phù mới, Phù Hồi Thành | items/shops, `item.use`, bắt pet, NPC quầy, icon ~14 |
| **E2** | 160 bản vẽ (catalog, tỉ lệ rơi 0), icon 8 tộc + 5 dải màu, ngăn Sổ bản vẽ | items, client túi, icon 13 |
| **E3** | Catalog 15 nguyên liệu rèn + 5 đá cường hoá, bảng rơi map cao, Thợ Rèn bán bậc 1–3 | items/shops/drops (chưa dùng được tới E4) |
| **E4 (P14)** | Trang bị: mô hình `Gear`, 4 ô, rèn, cường hoá, phân giải, tháo/lắp, thư trả đồ, UI so sánh | phase P14 riêng, cần design + mô phỏng ngân sách |

E1 làm được ngay sau khi chốt Q1–Q2; E3/E4 cần chốt Q3–Q6.

## 9. Quyết định owner 2026-11-27 (D36) — thay các đề xuất tương ứng ở trên

| # | Quyết định |
|---|---|
| D36-1 | "8 hệ" = **8 tộc**. Bản vẽ: 8 hình cuộn theo tộc; màu theo sao lấy từ **màu độ hiếm của ô túi** (đổi 27/11 sau khi thử: dải sao ghép quá nhỏ ở 32×32) |
| D36-2 | "(bạc)/(vàng)" là **màu đá cường hoá**: đá bạc cho đồ 1–3★ (mua vàng), ngọc vàng cho đồ 4–5★ (Tinh Thạch + rơi mật thất). Không thêm tiền mới |
| D36-3 | Đồ N★ chỉ mặc cho pet **đúng N★**. Bù lại: phân giải trả ~60% nguyên liệu; rèn đồ bậc cao cùng ô được chuyển một phần cấp cường hoá |
| D36-4 | Cường hoá thất bại **tụt cấp, không mất đồ**: +1–+5 không tụt; từ +6 trượt tụt 1 cấp, không dưới +5; cộng tỉ lệ sau mỗi lần trượt. Bùa Bảo Hộ Cường Hoá (Tinh Thạch) chặn tụt 1 lần |
| D36-5 | Nguyên liệu rèn 4–5★: **Tinh Thạch** hoặc farm mật thất/bí cảnh (Mật Thất Cổ Thành, Mật Thất Thế Thụ, các Mật Tầng). Không bán bằng vàng. Lượng nguyên liệu mỗi món ≈ ⅔ bảng §5.4 (vì 6 ô) |
| D36-6 | **6 ô trang bị:** Vũ khí (công) · Giáp (thủ) · Giày (tốc) · Nhẫn (chí mạng/chính xác) · Dây chuyền (HP/MP) · Bùa hộ mệnh (kháng trạng thái). Trần tổng giữ ~27% ở 5★ +10, chia 6 món |
| D36-7 | Phù Linh Ấn (×1,5) và 8 Phù Tộc (×2) chỉ cho quái **≤ 3★**, bán **Tinh Thạch** (1 / 2 💎 mỗi cái, có gói 10). Phù Phong Ấn/Nhất Tinh/Nhị Tinh vẫn bán vàng |
| D36-8 | Nguyên liệu dung hợp **theo bậc**: Hồn Hợp Thành và Lá Chúc Phúc mỗi loại 7 bậc (1★–5★, thần thú 4★, thần thú 5★). 1–4★ mua vàng (30/80/200/500 và 25/70/180/450); 5★ 10/8 💎, thần thú 4★ 15/12 💎, thần thú 5★ 25/20 💎. Id cũ `synthesis_soul`/`blessing_leaf` giữ làm bậc 1★. Luật dung hợp dùng bậc thuộc P16/P20 |
| D36-9 | Shop Tinh Thạch thêm: Rương Linh Thú 1–4★ (3/8/20/50 💎, 4★ giới hạn 1/ngày, hiện tỉ lệ, không thần thú); bang hội (Bang Hội Lệnh 100 💎 hoặc 50.000 vàng, Lệnh Mở Rộng Bang, Ấn Đổi Huy Hiệu, Thẻ Đổi Tên Bang, Phù Triệu Tập — chờ P08); Phù Truyền Tống, Thẻ Đổi Tên Nhân Vật, Chuồng Mở Rộng; Đá Tẩy Tư Chất, Sách Quên Kỹ Năng Bảo Toàn; Bùa Bảo Hộ Cường Hoá; Kim Tiền Phù (+50% vàng 60′), Phúc Duyên Phù (+50% rơi bản vẽ/nguyên liệu 60′, không gồm hạt vườn); trang trí không tăng sức mạnh |
| D36-10 | **Bỏ Đan Ấp Nhanh**: ấp trứng nở ngay, không chờ |
| D36-11 | Owner "tạm ổn" với nguồn Tinh Thạch đều đặn (nhiệm vụ ngày 2, tuần 10, mốc cấp, thành tựu sưu tập, xếp hạng đấu trường tuần) — **sửa D29**, vẫn không rơi từ quái, không đổi từ vàng. Con số chốt ở P15 |

Prompt vẽ icon: `P19e-icon-prompts.md`.

## 10. Đợt E1 — đã làm 2026-12-02

**Có trong game (30 vật phẩm):**

| Nhóm | Vật phẩm | Bán ở |
|---|---|---|
| Hồi HP | Cao Linh Chi (+350) · Đan Huyết Ngọc (+800) · Tuyết Liên Đan (50%) · Hoàn Nguyên Đan (100% + trong trận gỡ mọi trạng thái xấu) | Thương Phố (vàng) |
| Hồi MP | Lộ Thủy Tinh (+80) · Nguyệt Hoa Lộ (50%) | Thương Phố |
| Hồi sinh | Hoàn Hồn Hương (30% HP, chỉ ngoài trận, chỉ pet đã gục) | Thương Phố |
| Thuốc giải (chỉ trong trận) | Giải Độc Thảo (độc/bỏng) · Thanh Tâm Hoàn (ngủ/hóa đá/rối/trói/câm) · Bách Giải Tán (tất cả) | Thương Phố; Giải Độc Thảo cả Bìa Rừng |
| Phù bắt (vàng) | Phù Nhất Tinh (×2,5, chỉ 1★) · Phù Nhị Tinh (×2, ≤ 2★) | Thương Phố; Phù Nhất Tinh cả Bìa Rừng |
| Phù bắt (Tinh Thạch) | Phù Linh Ấn (×1,5, ≤ 3★, 1 💎) · 8 Phù Tộc (×2, đúng tộc, ≤ 3★, 2 💎) | Tiệm Tinh Thạch |
| Tiện ích | Phù Hồi Thành (15 vàng) · Phù Truyền Tống (2 💎) · Hộp Quà Sự Kiện (event/admin) | |
| Tinh Thạch | Rương Linh Thú 1★–4★ (3/8/20/50 💎, 4★ tối đa 1/ngày) · Kim Tiền Phù (+50% vàng 60′, 15 💎) · Phúc Duyên Phù (+50% tỉ lệ rơi đồ trừ hạt vườn 60′, 20 💎) | Tiệm Tinh Thạch |

**Luật đã cài:** dùng sai điều kiện (phù sai sao/tộc, thuốc giải khi không có trạng thái, hồi sinh pet chưa gục, HP/MP đầy, dịch chuyển tới nơi chưa đến) → từ chối, không mất đồ. Không phù nào tăng tỉ lệ bắt 5★ (validator chặn cứng khi khởi động). Rương chỉ ra loài thường bắt được, cấp 1, không thần thú. Kim Tiền/Phúc Duyên tính giờ online, chạy song song với Chia/Nhân EXP. Giới hạn ngày tính theo giờ Việt Nam, lưu ở `shop_daily` (trường mới, save cũ không có vẫn chạy).

**Khác đề xuất ban đầu (có lý do):**
- **Bỏ Khói Độn:** chạy khỏi trận hiện luôn thành công, vật phẩm không có tác dụng.
- Phù Hồi Thành chỉ dùng được khi **đã từng tới Quảng Trường**; Phù Truyền Tống chỉ tới **nơi đã từng đến** (trừ Sảnh Triệu Hồi). Người mới chưa qua phần mở đầu thì không nhảy cóc được.
- Thuốc bậc cao tạm bán ở **Thương Phố** vì chưa có map Lv40+ để đặt trạm; chuyển khi P12 mở map cao.
- Phù bán **từng cái**, chưa có gói 10.
- Chưa làm (phụ thuộc phase khác): Hồn Hợp Thành/Lá Chúc Phúc theo bậc (P16/P20), đồ bang hội (P08), Thẻ Đặt Tên/Đổi Tên, Sách Quên Kỹ Năng, Đá Tẩy Tư Chất, Chuồng Mở Rộng (P03/P13/P10). Icon đã có sẵn.

**Sửa kèm:** nhật ký "Nhận …" lấy nhầm số trong tên làm số lượng ("Rương Linh Thú 4★ ×1" hiện "×4", "Bùa Đồng Tâm (30 phút)" hiện "×30") — lỗi có từ P19. Kiểm tra lệnh bắt dùng quái đầu tiên thay vì quái người chơi chọn để xét "bắt được không" — đã sửa theo mục tiêu đã chọn.

**Kiểm chứng (container, MariaDB 10.11):** `go test -race ./...` đạt (gồm bộ MySQL/WebSocket); 10 test mới `e1_items_test.go`; client typecheck + 61 vitest + build đạt; Playwright chơi thử 13 bước đạt (nút Dùng theo trạng thái, Hộp Quà, Rương 3★, Kim Tiền Phù, từ chối Phù Hồi Thành người mới, menu chọn phù khóa phù sai tộc, thuốc giải khóa khi không có trạng thái, hồi sinh không có trong trận, Rương 4★ 1/ngày, túi 390×844 không tràn, nhật ký tiếng Việt). **Chưa** chạy `sh tools/check.sh`/`npm run e2e` trên máy owner, chưa MySQL 8/Aiven.

**Còn lại:** E2 (160 bản vẽ), E3 (nguyên liệu rèn + đá cường hoá), E4 = phase P14 (trang bị).

## 11. Đợt E2, E3 — đã làm 2026-12-02

Xem `P19e-closure.md`. Bản vẽ và nguyên liệu/đá ở trong catalog với tỉ lệ rơi 0; dùng được khi P20/P14 mở.
