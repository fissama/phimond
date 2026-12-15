# P15 — Level quái theo map và tiến trình luyện pet · Scope S00

Ngày: 2026-12-04. Trạng thái: **ĐÓNG 2026-12-15** — S00–S04 xong; xem [P15-closure.md](P15-closure.md).

## 0. Quyết định đã chốt (2026-12-14)

| ID | Chốt | Nguồn |
|---|---|---|
| D01 | Đường cong `need(L)=round(a×L^p)` theo bậc sao: 1★ ≈ A (5.74, 2.2), tăng dần tới thần thú 5★ = B (5.18, 2.4); sao càng cao càng khó lên cấp | Owner |
| D02 | Mỗi bãi quái cố định **một loài, một cấp**, quái cùng bãi lệch tối đa 2 cấp; cấp nằm trong dải của map. Người chơi farm từng map theo dải cấp của pet | Owner |
| D03 | Không phạt. Tính **theo từng pet**: lệch ≤1 cấp nhận 100%, mỗi cấp thêm −5%, lệch >20 cấp không có EXP. Pet phụ nhận qua item chia EXP cũng tính theo cấp của chính nó (pet chính lv140 đánh quái lv10 → pet chính 0 EXP, pet phụ lv10 nhận đủ) | Owner |
| D04 | Trainer dùng đường cong A, nhận EXP gốc của trận, trần 200 | Đề xuất được áp |
| D05 | Trần cấp pet giữ theo `level_caps` hiện tại | Đề xuất được áp |
| D06 | Migration `xp_curve` v1: giữ cấp, EXP dư quy đổi theo tỷ lệ | Đề xuất được áp |
| D07 | Như đề xuất; dải cấp map hiện tại gán theo §0.1, mỗi bãi hiện nhãn "Loài · Lv N" | Owner |
| D08 | Làm ở S03 dạng thiết kế + data | Đề xuất được áp |

### 0.1 Dải cấp bãi quái hiện có (S01)

- Emerald Forest main woods: bãi 1 `species_0022` Lv1–2; bãi 2 `species_0023` Lv3–4.
- Emerald Forest deep woods: `species_0074` Lv5–6, `species_0111` Lv7–8, `species_0112` Lv9–10.

### 0.2 S01 — đã làm (commit `ed6e2b43d`, `5de2fa4db`)

- Server: tham số `xp_curve`, `trainer_xp_curve`, `trainer_level_cap`, `xp_level_diff` trong `rules.json`; `SpawnZone.level/spread` và validator bãi (một loài, đúng dải map, lệch ≤2); EXP theo chênh cấp từng pet; migration `xp_curve` v1.
- Client: thanh EXP trainer/pet theo đường cong server; nhãn bãi quái trên bản đồ.
- Kiểm chứng: `go vet`, `go test -race ./...` kèm MySQL, vitest 73, vite build, Playwright smoke/ui-gate/battle/gear/pets 26 pass — chạy trên code đã gộp với P03 (HEAD `2c20ce673`).
Yêu cầu gốc: master spec §P15 (R01–R04, exit gate). Phụ thuộc P12, P02, P19 đã đóng. P14 code xong và chờ đóng cùng P03 (owner 2026-12-04), nên không chặn việc bắt đầu.

## 1. Mục tiêu phase (nhắc lại)

Người chơi biết luyện pet ở đâu, nuôi được **hai bố mẹ đủ lv20** và đưa pet con lv1 quay lại vòng chơi.

Exit gate gồm năm ý:
- tuyến luyện theo sao/level/map được review;
- đo được thời gian tới hai bố mẹ đủ điều kiện;
- đi lại map thấp farm từ lv1;
- kéo cấp bằng EXP share;
- EXP có/không item đúng luật, không nhân ngoài luật.

## 2. Hiện trạng (đọc từ code và data, 2026-12-04)

| Mục | Hiện hành | Nguồn |
|---|---|---|
| EXP lên cấp | **Tuyến tính**: cần `25 × L` EXP để lên từ L. Pet và trainer dùng chung công thức | `rules.xp_per_level`; `petXP`, `trainerXP` |
| EXP một trận thắng | `20 × cấp quái` mỗi quái, quy về trung bình rồi × hệ số đàn 1,0/1,3/1,6. Đàn 2 quái 40%, 3 quái 60%, nên trung bình **≈ 29,6 × cấp quái** | `battleReward`, `rules.battle_xp`, `pack_reward`, `encounter_weights` |
| Cấp quái hoang | Theo **cấp trainer**, kẹp trong dải map: `max(lo, min(hi, trainer+1−rand(0..2)))` | `battle_methods.go` |
| Cap cấp pet | Theo sao 60/70/80/90/100. **Plus (+00…+99) chưa mở**, thuộc P16 | `rules.level_caps`, `levelCap` |
| Cap trainer | 100 (`LevelCap(5)`) | `trainerXP` |
| EXP share / nhân EXP | Có từ P19: đồng hồ online, cả 3 pet nhận 100% (D33). Nhân ×2/×3 áp cho pet, không áp trainer và vàng. Mua bằng Tinh Thạch | `battleExpBonus`, shop `crystal` |
| Vàng/trận | `8 + 2 × cấp` mỗi quái × hệ số đàn | `battle_gold_base`, `battle_gold_per_level` |
| Map có quái **đang chạy** | **Chỉ 2**: Bìa Rừng Lục Bảo Lv1–5, Rừng Sâu Lục Bảo Lv5–10 | `data/maps/p01` |
| Dải cấp **đã thiết kế** | 50 field + tầng tháp ở P12 Stage 4: Lv1→60 theo vùng, tháp Lv61–200 (mỗi tầng 1 cấp), mật thất Lv190–200 | `P12-S4-map-registry.json`, `P12-S4-floor-templates.json` |

### Vấn đề chính

- **Lên cấp quá nhanh.** Với công thức tuyến tính, mỗi cấp chỉ cần ~0,85 trận. Mô phỏng (`tools/p15/pacing_sim.py`, 50 giây/trận): **lv20 sau 16 trận (~13 phút), lv100 sau ~1,2 giờ, lv199 sau ~2,3 giờ**. Hiện chưa lộ ra chỉ vì runtime mới có map tới Lv10. Mở thêm map là vỡ nhịp ngay.
- **Cấp quái bám trainer, không bám pet.** Pet con lv1 về map thấp vẫn gặp quái ở trần dải map: ít hại ở map dải hẹp, nhưng sai tinh thần R03.
- **Không có lý do rời map thấp.** Cấp quái thấp hơn pet vẫn cho EXP theo cấp quái, không phạt chênh cấp (R04).

## 3. Quyết định owner cần chốt

### D01 — Đường cong EXP

`need(L) = A × L^p`. Tham số đặt trong `data/balance/rules.json` để Backoffice chỉnh sau. Số giờ cho **một pet từ lv1**, 50 giây/trận, không EXP share:

| Phương án | lv20 | lv40 | lv60 | lv100 | lv159 | lv199 |
|---|---|---|---|---|---|---|
| Hiện hành `25×L` | 0,2 | 0,5 | 0,7 | 1,2 | 1,8 | 2,3 |
| **A nhanh** `5,74×L^2,2` | 0,8 | 4,0 | 9,8 | 30 | 85 | 139 |
| **B vừa** `5,18×L^2,4` *(đề xuất)* | 1,2 | 6,9 | 18 | 63 | 193 | 331 |
| **C chậm** `4,47×L^2,6` | 1,8 | 11 | 33 | 126 | 424 | 761 |

Tới mốc **hai bố mẹ lv20**:

| Phương án | Không EXP share | Có EXP share (luyện cùng lúc) | Có share và ×2 EXP |
|---|---|---|---|
| A | 1,6 h | 0,8 h | 0,4 h |
| B | 2,4 h | 1,2 h | 0,6 h |
| C | 3,6 h | 1,8 h | 0,9 h |

Đề xuất **B**:
- vòng đầu (bắt → luyện hai bố mẹ → dung hợp) gói trong một buổi chơi;
- lv100 mất vài chục giờ, lv199 là mục tiêu dài hạn;
- EXP share tạo khác biệt rõ nhưng không bắt buộc.

### D02 — Cấp quái hoang theo ai?

- (a) Giữ theo trainer.
- **(b) Theo pet đầu đội** *(đề xuất)*: pet lv1 về map thấp gặp quái thấp.
- (c) Ngẫu nhiên đều trong dải.

### D03 — Hệ số chênh cấp

**Đề xuất có:**
- quái thấp hơn pet **quá 5 cấp**: −10% EXP mỗi cấp, tối thiểu 10%;
- quái cao hơn pet: +5% mỗi cấp, tối đa +25%.

Áp cho từng pet nhận EXP theo cấp của chính pet đó, nên EXP share vẫn kéo được pet yếu và thường còn được thưởng thêm. Mục đích là tạo lý do đi nhiều map thay vì một bãi tối ưu (R04). Phương án khác: không phạt.

### D04 — Vai trò và đường cong trainer

Đề xuất:
- trainer dùng cùng đường cong D01, nhận EXP trận gốc (không nhân, không share);
- cap trainer **200**;
- trainer dùng để mở map/đấu trường (`min_level`) và hiển thị.

Nếu D02 chọn (a) thì trainer quyết định cấp quái, cần cân lại.

### D05 — Trần cấp

Có hai mốc lệch nhau:
- master spec: cap pet cao nhất **199** (5★ 100 + Plus 99);
- P12: quái tầng cuối/mật thất **Lv200**.

Đề xuất: **giữ quái tới Lv200, pet tối đa 199, trainer 200.** Plus vẫn thuộc P16: P15 chỉ mô phỏng, chưa mở.

### D06 — Đổi đường cong với người chơi đang có

Prod đã có nhân vật. Đề xuất:
- **giữ nguyên cấp hiện tại**;
- EXP dư trong cấp quy đổi theo tỉ lệ phần trăm sang đường cong mới (không ai bị tụt cấp);
- migration chạy một lần khi nạp, có test.

Phương án khác: reset EXP dư về 0.

### D07 — Phạm vi runtime của P15

Runtime mới có Emerald (Lv1–10). Map Lv10+ cần art/map của P01 (Bãi biển là "cập nhật nội dung sau"). Đề xuất:
- P15 **áp luật** (D01–D04, D06) vào runtime;
- **ghi dải cấp của cả 50 field + tầng** vào data để map mới chỉ cần thêm hình;
- **playtest tự động Lv1–10**; phần Lv10–199 **đo bằng mô phỏng**.

Exit gate "playtest khi tích hợp" vì thế chỉ chứng minh được tới Lv10 cho đến khi có map mới. Owner cần đồng ý cách hiểu này.

### D08 — Phần thưởng quái gác/boss tầng, đấu trường, mật thất

Đề xuất làm ở sprint S03 dưới dạng **thiết kế + data**:
- hệ số EXP/vàng cho quái gác (tầng 9, 19, …);
- quái mật thất (hệ số EXP mà P12 đẩy sang P15);
- thưởng đấu trường.

Chưa có map để chạy thật. Owner chọn loài quái gác lúc đó (P12 ghi "debate với owner khi tới phase").

## 4. Sprint đề xuất

| Sprint | Nội dung | Chứng minh |
|---|---|---|
| **S01** ✅ xong 2026-12-14 | D01–D04, D06 vào runtime: tham số trong `rules.json`, cấp quái theo pet đầu, hệ số chênh cấp, trainer cap 200, migration EXP | Go test (đường cong, chênh cấp, share + chênh cấp, migration không tụt cấp, không nhân ngoài luật) + MySQL; vitest; e2e |
| **S02** ✅ xong 2026-12-15 ([P15-S02-economy.md](P15-S02-economy.md)) | Kinh tế và đường phục hồi (R04): vàng/giờ theo cấp so với chi phí thuốc, seal, học skill, dung hợp, ấp; hết tài nguyên hoặc pet gục thì về đâu | Mô phỏng + bảng, review gameplay giữa phase |
| **S03** ✅ xong 2026-12-15 ([P15-S03-world-levels.md](P15-S03-world-levels.md)) | Dải cấp toàn thế giới vào data (50 field + tầng), quái gác/mật thất/đấu trường (D08) | Validator data, mô phỏng tuyến Lv1→199 |
| **S04** ✅ xong 2026-12-15 ([P15-S04-pacing.md](P15-S04-pacing.md)) | Đo pacing cuối: e2e từ account sạch tới hai bố mẹ lv20 trong Lv1–10, có/không EXP share; mô phỏng nhiều thế hệ tới 5★; báo cáo review cuối và closure | e2e + báo cáo |

Review gameplay/game design đầu, giữa, cuối phase theo mục 2 của master spec. Mục này là báo cáo review đầu.

## 5. Ngoài phạm vi

- Công thức Plus và kế thừa (P11/P16).
- Bản vẽ và công thức (P20).
- Dựng map mới (P01/art).
- Quest và onboarding (P04).
- Party EXP (P07).

Tinh Thạch không thêm nguồn mới (D29).
