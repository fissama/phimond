# P02 — Phạm vi, khảo sát hiện trạng và câu hỏi cần chốt

- **Ngày:** 2026-11-18, cập nhật 2026-11-22. **Trạng thái:** Q01–Q08 + D09 đã chốt (§4.1). S01–S03 đã code và test tự động (2026-11-22), xem [P02-verification.md](P02-verification.md) và [P02-closure-checklist.md](P02-closure-checklist.md).
- **Nguồn đối chiếu:** code `main` local (v1.1.0 + 10 commit P19 chưa push), `apps/game-server/internal/character/{battle_methods,battle_action,combat_round,combat_cast}.go`, `apps/client/src/ui/Battle.tsx`, `data/balance/rules.json`, `.ai/design/v1.0.1/{COMBAT-HUD-SPEC,DEBT}.md`, `P01-closure.md`, `P13-closure.md`, `P19-design.md` §12.
- **Mức bằng chứng:** đọc code, **chưa chơi lại và chưa chạy test** trong lượt này. Mọi dòng "Đã có" dưới đây là theo code, cần xác nhận bằng playtest/e2e ở review đầu phase.

## 1. Kết quả người chơi P02 cần đạt

Chạm quái → vào trận, pet đầu đối đầu 2–3 quái. Người chơi luôn biết: ai đang đánh ai, trúng hay hụt, mất bao nhiêu máu/MP, trạng thái nào đang dính, lệnh nào dùng được và vì sao không, auto đang bật hay tắt. Trận kết thúc bằng một trong bốn kết quả rõ ràng (thắng, thua, chạy, bắt), có thưởng và đường quay về chơi tiếp. Mất mạng hoặc tải lại trang giữa trận không làm mất lượt, nhân thưởng hay kẹt UI.

## 2. Hiện trạng so với R01–R08

v1.0.0 đã làm phần lớn khung combat 1 pet vs 1–3 quái. P02 không viết lại từ đầu mà **hoàn thiện, đo và nghiệm thu** theo exit gate.

| Req | Đã có (theo code) | Thiếu / chưa chứng minh |
|---|---|---|
| R01 lệnh → mục tiêu → gửi → kết quả | Server kiểm `battle_id` + `turn` + `phase` (từ chối lượt cũ); lệnh sai bị từ chối trước khi tiêu MP/lượt. Client: chọn mục tiêu khi ≥2 quái sống, nút Hủy, `busy` khóa nút khi đang gửi/phát. Auto: client tự gửi `auto` mỗi lượt, chạm lại để Dừng | **Không có Phòng thủ** (R06 liệt kê defend; server không có choice `defend`). Chưa có test duplicate request / disconnect trước-sau ack cho lệnh trận. Auto tắt khi đóng trận, không có chỉ báo "auto đang làm gì" |
| R02 phát lại theo event server | Damage/heal nổi số, rung, FX sheet theo skill, tóm tắt thưởng; tốc độ x1/x2 (`phimond.battle.fast`) | Nhịp phát cứng (300/150 ms mỗi event, FX 520–640 ms) **không theo độ dài clip** attack/cast. Chưa kiểm hiển thị hụt (miss), status/buff/khiên, MP tiêu, `action_fallback`, `action_blocked` |
| R03 hướng/pivot mọi loài/động tác | Đội hình chữ V "> <", đặt theo điểm chân, lật gương phe mình | Chưa kiểm hết loài × động tác. Quái vẫn là **14 loài cũ** dùng atlas P10 (nợ N02, phase P15) nên bộ "pet alpha" cần chốt phạm vi (Q07) |
| R04 trình bày điều kiện dùng | Nút skill tắt khi thiếu MP/hồi chiêu; Bắt hiện số Phù, tắt khi 0; Vật phẩm tắt khi trống | Một số lỗi server còn tiếng Anh (`not enough MP`, `invalid target`, `target cannot be captured`…); chưa kiểm client có dịch hết không. Skill nhắm đồng đội tự rơi về bản thân (nợ D27) mà nút không báo |
| R05 bốn kết quả + resume | win / loss / flee / capture (+ `draw` khi chạm `battle_turn_cap` = 300). Thua → về điểm hồi sinh, hồi phục. Trận lưu trong save nhân vật | **Chưa có e2e reconnect giữa trận** (nợ N11). Chưa kiểm finishing blow + mất mạng: thưởng không nhân, kết quả vẫn phát đủ |
| R06 review gameplay | — | Chưa có. Bắt buộc 3 vòng (`P02-review.md`) |
| R07 1 pet vs 3 quái | 1–3 quái **cùng loài, cùng cấp** (`encounter_weights` 0/40/60 → 40% hai, 60% ba); quái hoang ×0,6, đàn ×0,55/×0,4 (tạm, nợ D26 → P15). 28 skill `enemy_all` đánh cả đàn. Bắt 1 con → con đó rời sân, trận kết thúc `capture` khi hết quái | Mâu thuẫn chữ nghĩa với R07 "3 quái với identity riêng" (cờ 1 trong COMBAT-HUD-SPEC, Q01). **Pet đầu gục = thua ngay** dù còn 2 dự bị; chưa có đổi pet (nợ D20, Q03). Mục tiêu đã chọn mà gục trước khi tới lượt pet thì đòn bị bỏ không có event (F04, Q05) |
| R08 combat ở Low/Med/High | Combat dùng chung preset đồ họa | Chưa đo (nợ N07/N08; AD đang trả một phần) |

## 3. Findings ban đầu (theo code)

| # | Finding | Loại | Bằng chứng | Hướng xử lý |
|---|---|---|---|---|
| F01 | Không có lệnh Phòng thủ, trong khi master spec R06 và baseline P00 có liệt kê | Lệch spec ↔ code | `battle_action.go` switch `d.Choice`; `Battle.tsx` type `Choice` | Q02 |
| F02 | Pet đầu gục là thua cả trận dù còn 2 pet dự bị khỏe | Lựa chọn thiết kế chưa chốt | `CHECK_VICTORY`: `player.HP <= 0 → loss` | Q03 |
| F03 | Encounter luôn cùng loài; R07 ghi "identity riêng" | Lệch chữ spec | `startBattle` dùng một `species` cho cả đàn | Q01 |
| F04 | Đòn thường/bắt nhắm con đã gục trong cùng vòng bị bỏ im lặng (không event, mất lượt) | Lỗi tiềm ẩn, hiếm | `fight.basic` return khi `t.HP <= 0`; capture không kiểm lại | Q05 |
| F05 | Nhịp phát event cố định, không theo clip; trận dài (8–25 lượt ở Bìa Rừng theo D26) dễ nhàm | Pacing | `Battle.tsx` `i * 300`/`150` ms | Đo ở review đầu phase; Q06 |
| F06 | Trận có thể kéo tới 300 lượt rồi Hòa | Pacing / edge | `battle_turn_cap: 300` | Q06 |
| F07 | Vàng = 12 × số quái; chưa được owner xác nhận (cờ 2 COMBAT-HUD-SPEC) | Kinh tế | `battleAction` vòng `foes` | Q08 |
| F08 | Chưa có test cho duplicate/stale/disconnect trước–sau ack/finishing blow ở mức wire thật | Thiếu bằng chứng exit gate | Không có e2e tương ứng; N11 | S01 |
| F09 | Cân bằng P13 (signature 1,50, SR/cleanse, clamp ±50%) chưa đo bằng trận thật | Bàn giao từ P13 | `P13-closure.md` | Đo ở review giữa phase, tuning thật thuộc P15 |

## 4. Câu hỏi cần owner chốt

**Q01 — Thành phần encounter.** (a) Giữ 2–3 quái cùng loài, cùng cấp; sửa câu R07 thành "mỗi quái là một đơn vị riêng A/B/C", quái khác loài chỉ cho boss/sự kiện (đề xuất của COMBAT-HUD-SPEC). (b) Trộn loài theo bảng spawn của map. *Đề xuất (a)* cho P02: quái hiện là 14 loài cũ (N02), trộn loài bây giờ sẽ phải làm lại ở P15.

**Q02 — Phòng thủ.** (a) Thêm lệnh Phòng thủ (giảm sát thương nhận trong lượt, ví dụ −50%, hồi chút MP). (b) Bỏ khỏi spec, vì đã có skill `guard`. *Đề xuất (b)*: thêm nút làm chật thanh lệnh mà ít khi đáng dùng trong trận auto; nếu sau playtest thấy thiếu thì thêm.

**Q03 — Pet đầu gục khi còn pet dự bị.** (a) Thua luôn như hiện tại. (b) Pet kế tiếp trong đội tự ra sân, trận chỉ thua khi cả đội gục. (c) Như (b) và cho người chơi chủ động đổi pet (mất lượt). *Đề xuất (b)*: đúng tinh thần "pet gục vẫn có đường chơi tiếp", không cần thêm UI chọn; (c) để P03/P07 nếu cần. Lưu ý: (b)/(c) làm EXP-share P19 và thứ tự đội ảnh hưởng combat, cần sửa contract §12 P19.

**Q04 — Auto.** (a) Như hiện tại: bật trong từng trận, đóng trận là tắt. (b) Nhớ trạng thái auto sang trận sau (vẫn phải tự chạm quái, không phải auto farm). *Đề xuất (b)*, kèm tự dừng khi pet đầu dưới ~25% HP hoặc trận có quái bắt được hiếm (ngưỡng chốt ở S03).

**Q05 — Mục tiêu đã gục trước lượt (PvE, mục tiêu là quái).** Trong 1 pet vs 3 quái, chỉ pet mình gây sát thương cho quái, nên quái đã chọn chỉ gục trước lượt pet khi pet có hiệu ứng **phản đòn** và quái đó đánh trước rồi chết vì phản đòn. Khi đó đòn của pet hiện mất im lặng. (a) Tự chuyển sang quái sống kế tiếp. (b) Phát thông báo "mục tiêu đã gục" và mất đòn. *Đề xuất (a)*; P07 (party, người khác có thể hạ mục tiêu trước) dùng lại cùng luật.

**Q06 — Nhịp trận.** Đặt mục tiêu đo ở review đầu phase: thời gian một trận auto ở Bìa Rừng/Rừng Sâu, ví dụ ≤ 30 giây ở x1. Hạ `battle_turn_cap` từ 300 xuống khoảng 50 (Hòa = quái bỏ đi, không phạt)? *Đề xuất*: đo trước, chốt số sau vòng review đầu.

**Q07 — Bộ "pet alpha" để kiểm hướng/pivot (R03).** R03 bắt kiểm từng loài ở từng động tác (đứng, đánh, dùng phép, trúng đòn, gục): quay đúng mặt vào đối thủ, chân đứng đúng bóng, thanh HP/tên/dấu mục tiêu không lệch, đòn đánh không trượt khỏi người. Câu hỏi là phải kiểm bao nhiêu loài trước khi đóng P02. (a) 3 pet khởi đầu + 14 loài quái hiện có + pet bắt được ở Đợt A/B1. (b) Toàn bộ 160 loài. *Đề xuất (a)*; 160 loài kiểm ở P05 khi thay quái (N02).

**Q08 — Vàng theo số quái.** Giữ 12 × số quái (rủi ro cao hơn, thưởng cao hơn) hay một phần cố định? *Đề xuất giữ*, P15 chỉnh số.

### 4.1. Owner đã chốt (2026-11-18)

| ID | Câu | Quyết định | Hệ quả |
|---|---|---|---|
| P02-D01 | Q01 | Giữ 2–3 quái **cùng loài, cùng cấp**; "identity riêng" nghĩa là mỗi quái là một đơn vị A/B/C riêng. Quái khác loài chỉ cho boss/sự kiện | Sửa câu R07 trong master spec khi đóng S01 |
| P02-D02 | Q02 | **Thêm lệnh Phòng thủ** (khác đề xuất) | S01 thêm choice `defend` server + nút client; số giảm sát thương/hồi MP đề xuất trong S01 spec, owner duyệt |
| P02-D03 | Q03 | **Giữ thua ngay** khi pet đầu gục (khác đề xuất). Không tự ra pet kế, không đổi pet giữa trận | Đóng nợ D20 phần PvE là "không làm"; contract EXP-share P19 §12 giữ nguyên. Đường chơi tiếp sau thua: về điểm hồi sinh + hồi phục như hiện tại |
| P02-D04 | Q04 | Auto **nhớ sang trận sau** (vẫn phải tự chạm quái); tự dừng khi pet đầu HP thấp, ngưỡng chốt ở S03 | Lưu trạng thái auto phía client; không auto farm |
| P02-D05 | Q06 | `battle_turn_cap` **300 → 50**. Hết 50 lượt = Hòa: quái bỏ đi, không phạt, không thưởng | Sửa `rules.json`; S01 kiểm flow Hòa trên UI |
| P02-D06 | Q08 | Owner giao Claude quyết (2026-11-18). Thưởng mỗi quái theo **cấp quái**; cả trận nhân **hệ số đàn** thay cho "nhân số quái" (chi tiết §4.2). Số cụ thể là tạm, P15 chỉnh | Thêm `battle_gold_base`, `battle_gold_per_level`, `pack_reward` vào `rules.json`; sửa `battleAction`; contract EXP-share P19 §12 dùng tổng EXP sau hệ số đàn |
| P02-D07 | Q05 | Mục tiêu đã gục trước lượt (vd chết vì phản đòn) → **tự chuyển sang quái sống kế tiếp** theo thứ tự A→B→C, có event báo đổi mục tiêu. Áp cho đánh thường, skill đơn mục tiêu và Bắt | P07 dùng lại luật này |
| P02-D09 | S01 | Phòng thủ: −50% đòn trực tiếp cả vòng, hồi 10% MP tối đa, hiệu lực đầu vòng (owner giao Claude chọn; nghiên cứu ở S01 spec §11.1) | S01 |
| P02-D10 | R3 | Tặng đòn đầu ngay khi chọn pet ở Triệu Linh Điện (owner chọn a, 2026-11-26); nhiệm vụ Lio không tặng trùng | Sửa mô tả nhiệm vụ first_battle |
| P02-D08 | Q07 | Kiểm hướng/pivot **đủ 160 loài** × mọi động tác (khác đề xuất) trước khi đóng P02 | S03 cần trang kiểm (fixture) dựng trận với loài bất kỳ, vì quái thật mới có 14 loài cũ (N02). Owner duyệt bảng ảnh |

### 4.2. Q08 — thưởng theo cấp quái (P02-D06)

**Hiện tại:** EXP = 20 × cấp quái mỗi con (đã theo cấp); vàng = 12 mỗi con, **không theo cấp**; cả hai nhân đủ số quái. Quái đàn bị giảm sức (`pack_scale` 1 / 0,55 / 0,4), nên công sức thực của trận 2 quái ≈ 1,1 và 3 quái ≈ 1,2 lần trận 1 quái (tổng HP và tổng sát thương nhận), nhưng thưởng gấp 2 và gấp 3.

**Vấn đề:** (1) Ở Lv100 vẫn nhận 12 vàng/con như Lv1, trong khi học skill cấp L tốn 20 + 10L vàng. (2) Gặp đàn 3 con cho thưởng gấp 3 với công sức chỉ gấp 1,2, làm EXP tăng vọt (F09 của P19).

**Quyết định:**
- Vàng mỗi quái = **8 + 2 × cấp quái**. EXP mỗi quái giữ **20 × cấp quái**.
- Tổng thưởng trận = thưởng 1 quái × **hệ số đàn: 1 quái 1,0 / 2 quái 1,3 / 3 quái 1,6** (thay cho ×2/×3). Đàn vẫn lời hơn công sức (1,6 so với 1,2) để gặp đàn là tin vui và skill đánh cả đàn có giá trị.
- Bắt được 1 con: con đó vẫn tính vào thưởng như quái bị hạ (giữ luật hiện tại).
- Không nhân vật phẩm rơi theo hệ số đàn: bảng rơi P19c vẫn tung riêng từng con.

| Trận | Vàng hiện tại | Vàng mới | EXP hiện tại | EXP mới |
|---|---|---|---|---|
| Bìa Rừng, 3 quái Lv3 | 36 | 22 | 180 | 96 |
| Rừng Sâu, 3 quái Lv8 | 36 | 38 | 480 | 256 |
| Vùng Lv40, 3 quái | 36 | 141 | 2.400 | 1.280 |
| Vùng Lv100, 3 quái | 36 | 333 | 6.000 | 3.200 |

Đối chiếu tiêu vàng: học skill cấp 40 (420 vàng) ≈ 3 trận đàn ở vùng Lv40; Thuốc 5, Phù 8 vàng trở nên rẻ ở cấp cao (để P15/P19 xem có cần giá theo cấp). Đầu game vàng giảm (Bìa Rừng 36 → 22/trận) nhưng skill đầu chỉ 30 vàng và người mới có sẵn 100 vàng.

**Rủi ro còn lại, chuyển P15:** đường cong cấp (`xp_per_level` = 25, cần 25L EXP để lên L+1) vẫn cho khoảng 1,3 cấp mỗi trận đàn 3 con cùng cấp. Hệ số đàn chỉ giảm một nửa tốc độ; chỉnh đường cong là việc của P15.

## 5. Sprint đề xuất (theo master, điều chỉnh theo hiện trạng)

| Sprint | Nội dung | Exit của sprint |
|---|---|---|
| S01 — lệnh/kết quả/reconnect | Contract lệnh trận theo Q02–Q05; lỗi server có mã + tiếng Việt; e2e duplicate request, lượt cũ, mất mạng trước/sau ack, finishing blow, tải lại trang giữa trận (trả nợ N11 phần trận) | Test tự động qua trên wire thật; owner chơi một trận mất mạng giữa chừng |
| S02 — phát lại và hiệu ứng | Nhịp theo clip attack/cast, hiện hụt/status/buff/khiên/MP, không để kết quả biến mất trước FX cuối; R04 nút báo rõ lý do | Ảnh/clip trước-sau, review giữa phase vòng 1 |
| S03 — auto, bắt, edge, fidelity | Auto theo Q04, pet kế ra sân theo Q03, bắt nhiều quái; kiểm hướng/pivot bộ pet alpha (Q07); combat ở Low/Med/High trên iPhone (R08) | Exit gate P02 + review cuối phase |

Chỉ viết `P02-S01-spec.md` sau khi chốt §4. Code bắt đầu sau khi P19 được push.

## 6. Nợ nhận vào / không nhận

- **Nhận:** D20 phần PvE (owner chốt không đổi pet, P02-D03), D27 phần PvE (skill nhắm đồng đội khi chỉ có 1 pet: báo rõ trên nút), N11 phần reconnect giữa trận, F09 đo cân bằng P13.
- **Không nhận:** N02 (đổi danh tính quái theo map, P15), D26 (đường cong quái, P15), 3v3 và party (P07), auto farm không giám sát (không chọn), R08 phần đo toàn client (AD/N07/N08 — P02 chỉ đo màn trận).
