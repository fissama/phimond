# P15 — Closure

Ngày đóng: 2026-12-15. Trạng thái: **ĐÓNG** (chờ owner xác nhận; chưa push).

## 1. Đã giao

| Sprint | Nội dung | Tài liệu |
|---|---|---|
| S00 | Hiện trạng, mô phỏng ban đầu, 8 quyết định D01–D08 | [P15-scope.md](P15-scope.md) |
| S01 | Đường cong EXP theo bậc sao, bãi quái một loài một cấp, EXP theo chênh cấp từng pet, trainer cap 200, migration không tụt cấp, nhãn bãi trên bản đồ | [P15-scope.md §0.2](P15-scope.md) |
| S02 | Kinh tế đo bằng engine thật; đường phục hồi có test; quái không bị trần cấp theo sao | [P15-S02-economy.md](P15-S02-economy.md) |
| S03 | Dải cấp toàn thế giới (45 field, 200 tầng, 4 mật thất) có validator khi khởi động; thưởng quái gác/mật thất | [P15-S03-world-levels.md](P15-S03-world-levels.md) |
| S04 | Hành trình account sạch → dung hợp đầu trên engine; mô phỏng toàn tuyến tới Lv199; review cuối | [P15-S04-pacing.md](P15-S04-pacing.md) |

## 2. Quyết định

D01–D08 ở [P15-scope.md §0](P15-scope.md). Thêm trong S02–S03 (đề xuất được áp, owner có thể đổi bằng số trong `rules.json`/builder):

- `monster_level_cap` = 200; bắt quái vượt trần sao thì pet về trần sao.
- `zone_roles`: quái gác EXP/vàng 500%, sức 1,3, đánh một mình; mật thất 150%, sức 0,8. Đấu trường giữ thưởng thường.
- Vùng nhiều map chung dải P12 chia dải con 2 cấp theo độ sâu cổng; bãi lệch 1 cấp.
- Giá vật phẩm/dịch vụ: không đổi (S02 kết luận chưa cần).

## 3. Exit gate

| Tiêu chí | Kết quả |
|---|---|
| Tuyến luyện theo sao/level/map được review | S03 + S04 §2–4 |
| Playtest khi tích hợp, đo thời gian tới hai bố mẹ đủ điều kiện | Hành trình engine thật: 3,5 giờ không share / 1,75 giờ có share với map Lv1–10 (S04 §1). Theo D07, phần Lv10–199 đo bằng mô phỏng đã đối chiếu với engine (lệch ~8%) |
| Đi lại map thấp để farm từ Lv1 | Hành trình S04 + `TestP15ShareCarriesLowPetsButNotOverLevelLead` |
| Kéo level bằng item EXP share | Hành trình S04 (có share) + test S01 |
| EXP khi không có/có item; tổng thưởng không nhân ngoài luật | `TestP15NoShareMeansOnlyLead`, `TestP15ShareCarries…`, `TestP15GuardAndSecretZoneRewards` |
| P04 nghiệm thu lại từ account sạch | Chuyển P04 |

## 4. Kiểm chứng (2026-12-15, trên code gộp với HEAD hiện tại)

- `go vet ./...`; `go test -race ./...` kèm MySQL (MariaDB 10.11): tất cả ok.
- `tools/p15/build_world_levels.py --check`: ok.
- Client: vitest 73/73; vite build ok; Playwright smoke, ui-gate, battle, gear, pets: 26/26 pass.
- Đo chạy theo yêu cầu: `TestP15CombatSample` (S02/S03), `TestP15JourneyCleanAccountToFirstFusion` (S04).

## 5. Bàn giao

- **P01/art:** dựng map mới thì chép bãi từ `data/world/levels.json`, đổi `runtime: true`; server tự kiểm khớp. Cờ mở tầng theo quái gác và Bia Hồi Quy làm cùng map tháp.
- **Hồi HP/MP khi farm — owner chốt hướng 2026-12-15 (D09):** hiện hồi gần như sau mỗi trận vì auto tiêu hết MP. Hướng xử lý:
  - **tự dùng thuốc theo thiết lập của người chơi** (vd dùng thuốc HP khi máu dưới X%, Sương Sao khi MP dưới Y%, chọn loại thuốc), áp cho cả HP và MP;
  - **auto ưu tiên kỹ năng "nhẹ"** (Càn quét nhẹ 10 MP, các sóng hệ nhẹ 12 MP — đã có trong P13) khi farm; MP tối đa tăng theo sao nên pet 4★ dùng kỹ năng nhẹ tốn ít so với MP, 5★ gần như dùng không hết → farm dễ;
  - **hồi HP/MP tự nhiên ở mức thấp** (ngoài trận) để giữ cân bằng, không thay thế thuốc.
  - **Đã làm 2026-12-24** (`character/auto_care.go`, Cài đặt → "Khi đi farm"): tự dùng thuốc sau mỗi trận quái hoang theo ngưỡng HP/MP và loại thuốc người chơi chọn; "Tiết kiệm MP" cho đánh tự động (chỉ chiêu ≤ 12 MP và hồi máu khi nguy cấp). Mặc định tắt hết. Để "Tự chọn" thì không đụng thuốc giá trên 100 vàng. Thắng trận hồi 10% MP (`win_mp_bp`, 2026-12-23) đóng vai hồi tự nhiên; HP chưa có hồi tự nhiên.
  - Chủ sở hữu: P03 (thiết lập + UI), P13 (lựa chọn kỹ năng của auto), P05 (HUD); số liệu hồi tự nhiên đo lại bằng `TestP15CombatSample`/hành trình P15.
- **P04:** nghiệm thu lại toàn bộ từ account sạch với trang bị/kỹ năng thật; kiểm pet 1★ không trang bị thua 4–12% trận đàn Lv10–30.
- **P16:** mở độ cộng +99 (đường tới Lv199 đã mô phỏng); lợi ích chỉ số trứng khi luyện sâu; có cho bắt quái gác không; `min_level` công thức đầu nếu muốn rút ngắn trước khi có map Lv10–20.
- **P07/P08:** thưởng đấu trường theo bậc/xếp hạng; economy liên người chơi xem lại thu nhập S02.
- **P09:** chi phí sao chép nhân vật bằng JSON mỗi lệnh (~7 ms).
- **Owner:** đổi loài quái gác nếu muốn (P12 hẹn "debate khi tới phase") — sửa builder rồi sinh lại.

## 6. Commit

- `811ca12ce` docs(p15): S00 scope, mô phỏng ban đầu
- `ed6e2b43d` feat(p15-s01): đường cong EXP theo sao, bãi quái cấp cố định, EXP theo chênh cấp
- `5de2fa4db` feat(p15-s01): client — thanh EXP theo đường cong, nhãn bãi quái
- `8b8d86fec` docs(p15): quyết định owner D01–D08, S01 xong
- `b1bb15396` feat(p15-s02,s03): dải cấp toàn thế giới, thưởng quái gác/mật thất, quái không bị trần sao
- `a8f8fd59a` test(p15-s02,s04): đo chiến đấu bằng engine, hành trình account sạch, công cụ kinh tế/nhịp luyện
- commit tài liệu này: S02–S04, closure, master plan

## Bổ sung 2026-12-22 — trận cho người mới (owner chốt)

- **Nhiệm vụ đầu chỉ gặp 1 quái** (`data/quests/quests.json`, `first_battle.wild_pack = 1`): áp tới khi thắng trận đầu, kể cả
  lúc chưa nhận nhiệm vụ. Mục đích là dạy cách đánh.
- **Bìa Rừng 1–2 quái, tỉ lệ 50/50** (`encounter_weights` trong `data/maps/p01/emerald_forest_main_woods.json`). Map không khai
  báo vẫn theo luật chung 40% hai quái, 60% ba quái.
- Lý do: Sa Hạt Lv1 gặp 3 Hoa Tinh mất trung bình 23 lượt, còn 27% máu, thua 9% (mô phỏng 400 trận). Gặp 1–2 quái: khoảng 5 lượt,
  thắng 100%.
- Tiến độ không đổi: hành trình tới lần dung hợp đầu vẫn 254 trận (126 trận khi có chia EXP), trước và sau thay đổi.
- Kiểm: `go test ./internal/character -run 'TestFirst'`; hành trình: `P15_JOURNEY=1 go test ./internal/character -run TestP15Journey -v`.
