# P15 S05 — Độ khó Lv130–200: người chơi cần linh thú 4★

- **Ngày:** 2026-12-25. **Trạng thái:** code xong trên `main` máy, chưa phát hành.
- **Mục tiêu (owner):** 3★ kế thừa ổn đi tới tầm Lv100–150. 4★ kế thừa vừa đủ đi hết Lv140–200, cả nhiệm vụ chính lẫn farm.
  4★/5★ thần thú là hiếm và mạnh vượt trội, không phải điều kiện để qua màn; chủ yếu cần khi farm map có đồ hiếm.

## 1. Quyết định owner

| Mục | Chốt |
|---|---|
| Trần cấp | Giữ luật cũ: trần gốc + độ cộng tới +99, không thêm trần riêng theo sao |
| Độ khó map ẩn | Kiểu A: 4★ thắng phần lớn nhưng mất nhiều máu. Áp cho map ẩn chỉ vào được từ tầng cuối U Linh Cổ Thành và Thế Thụ (Lv190–200) |
| EXP | Bù từ dải quái mạnh dần, để thời gian cày không dài thêm |

Trần gốc trong P10-D07 và trong game là **60/70/80/90/100**, nên 3★+99 tới Lv179. Owner nhớ là 50/60/70 (3★+99 = Lv169).
Bản này giữ số đã duyệt.

## 2. Luật và số (`data/balance/rules.json`)

- `endgame`: máu và sức đánh của quái tăng đều từ Lv130, tới ×2,5 ở Lv200. Quái gác tới ×1,3.
  EXP tăng đều từ Lv130, tới 160% ở Lv170 rồi giữ nguyên. Vàng không đổi.
- `level_gap`: quái hơn linh thú ra trận quá 10 cấp thì mỗi cấp thêm 10% sức đánh (không thêm máu). Khung chat báo một dòng.
- `zone_roles.hidden`: vai mới của hai map ẩn trên, sức 0,96 (mật tầng Tháp Chim và Mê Thành giữ `secret` 0,8). Thưởng như `secret`.

## 3. Số đo

Engine thật, 60 trận mỗi ô, đánh tự động, không thuốc, đồ +5, kỹ năng gốc theo thứ tự học. "Kế thừa vừa đủ": mỗi đời luyện tới
trần gốc, con phụ +0. Đo trên bản đã có `9a5750075` (pet thủ, đòn thường theo chỉ số cao nhất). Mỗi ô là tỉ lệ thắng và máu mất mỗi trận thắng. Quái gác cao hơn cột 2 cấp.

| | Lv149 | Lv159 | Lv169 | Lv179 | Lv189 | Lv200 |
|---|---|---|---|---|---|---|
| 3★ +55 (trần Lv135), quái thường | 100%, −16% | 81%, −54% | 85%, −47% | 35% | 0% | 13% |
| 3★ +99 (trần Lv179), quái thường | 100%, −6% | 100%, −17% | 100%, −8% | 98%, −14% | 96%, −22% | 86%, −48% |
| 3★ +99, quái gác | 100% | 96% | 95%, −55% | 100%, −31% | 70%, −74% | 0% |
| 4★ không kế thừa, quái thường | 100%, −7% | 100%, −21% | 100%, −11% | 100%, −17% | 100%, −25% | 100%, −33% |
| 4★ kế thừa vừa đủ, quái thường | 100%, −3% | 100%, −10% | 100%, −5% | 100%, −9% | 100%, −12% | 100%, −16% |
| 4★ kế thừa vừa đủ, quái gác | 100% | 100% | 100%, −39% | 100% | 100%, −49% | 61%, −82% |

Map ẩn (Lv190 / Lv200): 3★+99 46% / 45%; 4★ không kế thừa 43% / 65%; 4★ kế thừa 91% / 100% (mất 55% / 36% máu);
5★ 100% / 100%; thần thú 4★ 90% / 100%; thần thú 5★ 100% / 100%.

EXP mỗi giờ của 4★ kế thừa so với luật cũ, đo trước khi có hai thay đổi pet thủ và đòn thường: Lv149 +8%, Lv169 −5%,
Lv179 −5%, Lv189 −10%, Lv200 −12% (chưa tính giờ hồi máu).

Đo lại: `ENDGAME_SIM=1 go test ./internal/character -run TestEndgameSim -count=1 -v`; thêm `ENDGAME_OLD=1` để so với luật cũ.

## 4. Cần theo dõi

- 3★ +99 vẫn farm được tới gần Lv200, vì không có trần riêng. Nó dừng ở quái gác cuối và map ẩn.
- Quái gác cuối Mê Thành (5★ Lv200): 4★ thắng khoảng 6/10 trận khi để máy đánh. Chưa đo đánh tay và dùng thuốc.
- Linh thú đánh phép không mang đòn đơn mục tiêu gần như không hạ được quái gác. Nên có gợi ý trong màn kỹ năng.
- Giờ luyện trong P15-S04 đã cũ (tính trước khi EXP quái giảm còn 40%). Chạy lại `tools/p15/pacing_sim.py`: 4★ Lv1→189 khoảng 429 giờ
  không chia EXP, chưa tính luyện bố mẹ; công cụ này tính 50 giây mỗi trận.
- Vàng mỗi giờ giảm ở Lv130+ vì trận dài hơn, chưa bù.
