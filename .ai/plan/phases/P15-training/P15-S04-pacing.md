# P15 S04 — Đo nhịp luyện cuối và review gameplay

Ngày: 2026-12-15. Trạng thái: **xong**. Yêu cầu: P15-R02, P15-R03, exit gate P15.

## 1. Hành trình thật từ account sạch (engine, hai map đang chạy Lv1–10)

`apps/game-server/internal/character/p15_journey_test.go` (`TestP15JourneyCleanAccountToFirstFusion`) chơi trọn vòng bằng engine thật, mọi trận lệnh *auto*:

1. tạo nhân vật mới (100 vàng, 10 phù) → nhận pet khởi đầu ở Triệu Linh Điện;
2. bắt **Hoa Tinh** ở Bìa Rừng, rồi **Hoa Loa khác giới** ở Rừng Sâu (bắt khi quái dưới nửa máu);
3. luyện hai bố mẹ tới **Lv20** ở bãi cho nhiều EXP nhất với cấp hiện tại; hồi ở NPC khi dưới nửa máu hoặc hết MP;
4. học công thức Moss Snail refinement (30 vàng) → dung hợp → nhận con thế hệ 2.

Chạy: `P15_JOURNEY_OUT=/tmp/p15journey.json go test ./internal/character -run TestP15Journey -count=1 -v` (~35 giây, nên chỉ chạy khi đặt biến).

| Kịch bản | Trận | Thời gian ở 50 giây/trận | Bố mẹ Lv10 / Lv15 / Lv20 (trận) | Thua | Lần hồi | Phù | Vàng cuối | Trainer |
|---|---|---|---|---|---|---|---|---|
| Không EXP share (bố mẹ tự ra trận, luyện lần lượt) | 254 | **3,5 giờ** | 28 / 86 / 254 | 15 | 211 | 2 | 9.497 | Lv27 |
| Có EXP share (pet khởi đầu ra trận, 4 × Chia EXP 30 phút) | 126 | **1,75 giờ** | 17 / 44 / 126 | 0 | 126 | 2 | 4.987 | Lv22 |

- Exit gate "**đo được thời gian tới hai bố mẹ đủ điều kiện**": có, trên engine thật, có và không có item.
- "**Kéo level bằng item EXP share**": pet khởi đầu cấp cao ra trận, hai bố mẹ nhận EXP theo cấp của chính mình (D03) — nhanh gấp đôi, không thua trận nào.
- "**Đi lại map thấp để farm từ Lv1**": bố mẹ bắt ở Lv1–8 luyện lại từ Bìa Rừng → Rừng Sâu; map thấp luôn cho pet thấp đủ EXP (D03), pet cao không ăn được EXP map thấp (lệch > 20 cấp = 0).
- Chỉ với Lv1–10, từ Lv12 quái thấp hơn bố mẹ nên EXP giảm dần (lv19 đánh lv10 còn 60%) — hành trình dài gấp ~2,3 lần so với khi có Bãi biển (Lv10–15) và Sa Mạc (Lv15–20). Mô phỏng chỉ dùng hai map này ra 233/117 trận, khớp engine 254/126 trong ~8% (phần chênh là trận đi bắt và trận thua) → **mô hình mô phỏng đáng tin** cho phần Lv10–199 chưa có map.

## 2. Mô phỏng toàn tuyến (dải cấp S03, luật S01)

`python3 tools/p15/pacing_sim.py` (đọc thẳng `data/`).

Giả định: 50 giây/trận, luôn đứng bãi hợp cấp nhất trong `data/world/levels.json`, không EXP share, không ×EXP.

**Giờ chơi cho MỘT pet từ Lv1** (số trong ngoặc: số map phải đổi qua):

| Loài | Lv10 | Lv20 | Lv30 | Lv40 | Lv60 | Lv70 | Lv80 | Lv90 | Lv100 | Trần |
|---|---|---|---|---|---|---|---|---|---|---|
| 1★ | 0.1 (5) | 0.7 (10) | 1.9 (20) | 3.8 (29) | 9.6 (34) | — | — | — | — | Lv60: 9.6 h |
| 2★ | 0.1 (5) | 0.8 (10) | 2.1 (20) | 4.2 (29) | 10.9 (34) | 15.4 (35) | — | — | — | Lv70: 15.4 h |
| 3★ | 0.1 (5) | 0.9 (10) | 2.4 (20) | 4.7 (29) | 12.3 (34) | 17.6 (35) | 24.0 (35) | — | — | Lv80: 24.0 h |
| 4★ | 0.1 (5) | 0.9 (10) | 2.6 (20) | 5.3 (29) | 14.0 (34) | 20.1 (35) | 27.5 (35) | 36.3 (35) | — | Lv90: 36.3 h |
| 5★ | 0.1 (5) | 1.0 (10) | 2.9 (20) | 5.9 (29) | 15.9 (34) | 23.0 (35) | 31.6 (35) | 41.8 (35) | 53.8 (35) | Lv100: 53.8 h |
| 5★ đặc biệt | 0.2 (5) | 1.1 (10) | 3.2 (20) | 6.6 (29) | 18.0 (34) | 26.2 (35) | 36.2 (35) | 48.2 (35) | 62.2 (35) | Lv100: 62.2 h |

**Khi mở độ cộng +99 (P16, chưa mở)** — giờ cho một pet từ Lv1 tới trần mới, đường cong giữ nguyên:

| Loài | Trần +00 | Trần +99 | Giờ tới trần +00 | Giờ tới trần +99 |
|---|---|---|---|---|
| 1★ | Lv60 | Lv159 | 9.6 | 83.8 |
| 2★ | Lv70 | Lv169 | 15.4 | 113 |
| 3★ | Lv80 | Lv179 | 24.0 | 153 |
| 4★ | Lv90 | Lv189 | 36.3 | 206 |
| 5★ | Lv100 | Lv199 | 53.8 | 276 |
| 5★ đặc biệt | Lv100 | Lv199 | 62.2 | 329 |

**Trainer** (EXP gốc, đường cong {'a': 5.74, 'p': 2.2}): Lv20 ≈ 0.6 h, Lv60 ≈ 9.3 h, Lv100 ≈ 29.7 h, Lv200 ≈ 139.1 h (đánh quái đúng cấp trainer).

**Hai bố mẹ Lv20** (mốc dung hợp đầu, công thức cần Lv20):

| Bố mẹ | Không share (luyện lần lượt) | Có share (luyện cùng lúc) | Share + ×2 EXP |
|---|---|---|---|
| 2 × 1★ | 1.46 h | 0.73 h | 0.37 h |
| 2 × 2★ | 1.59 h | 0.79 h | 0.40 h |
| 2 × 3★ | 1.73 h | 0.86 h | 0.43 h |
| 2 × 4★ | 1.88 h | 0.94 h | 0.47 h |
| 2 × 5★ | 2.04 h | 1.02 h | 0.51 h |

Chỉ với hai map đang chạy (Lv1–10, quái tối đa Lv10 nên EXP giảm dần từ Lv12): 2 × 1★ tới Lv20 ≈ 233 trận (3.2 h) không share, 117 trận (1.6 h) có share.

**Chuỗi thế hệ 1★ → 5★** (mỗi bước luyện 2 bố mẹ cùng sao tới Lv20 rồi dung hợp ra con sao kế tiếp ở Lv1):

- Không share: 1★ 1.5 h + 2★ 1.6 h + 3★ 1.7 h + 4★ 1.9 h = **6.6 h**; có share: **3.3 h**.
- Sau đó con 5★ Lv1 → Lv100: 53.8 h (5★ thường).

## 3. Trả lời yêu cầu P15

| Yêu cầu | Kết quả |
|---|---|
| R01 dải level theo vùng/khu spawn, độ khó, XP, tuyến mở map, trainer ≠ pet | S03: 45 field + 200 tầng + 4 mật thất, mỗi bãi một loài một cấp; quái gác/mật thất có hệ số riêng; field mở tự do theo cổng (chọn theo nhãn cấp), tầng mở theo quái gác (P12), đấu trường giữ cổng bậc I; trainer có đường cong và trần riêng (200), cấp quái không bám trainer. Drop theo vùng thuộc P19/P20. |
| R02 lv20 đủ dung hợp; dung hợp sớm vs luyện sâu | Lv20 giữ (công thức `min_level` 20). Thời gian: 1★ tới Lv20 0,7 giờ, Lv40 3,8 giờ, Lv60 9,6 giờ — luyện sâu tốn ×5/×13 thời gian; lợi ích chỉ số trứng thuộc công thức P11/P16 (chưa chốt), P15 cung cấp phía chi phí thời gian. Không có luật nào bắt max cấp. |
| R03 hai bố mẹ, nhiều thế hệ tới 5★, pet con trở lại vùng cũ, tới cap 199, EXP share | Hai bố mẹ: mục 1–2. Chuỗi 1★→5★: 6,6 giờ (3,3 giờ có share) + 5★ lên Lv100 54 giờ. Tới 199 khi P16 mở +99: 5★ ~276 giờ, 1★ tới 159 ~84 giờ. Không có sân tập/bù level; chia EXP chỉ qua item (D33), mỗi pet theo cấp của mình, pet chạm trần không nhận. |
| R04 economy, phục hồi, chênh level, boss/arena, lý do đi nhiều map | S02 + S03: ròng dương từ Lv3, trang bị là khoản hút vàng; thua/hết tiền không kẹt; tuyến luyện 1★ tới trần đi qua **34 map**, 5★ qua 34 map rồi vào tháp — không có một bãi tối ưu duy nhất. |
| Exit: tổng thưởng không bị nhân ngoài luật | Test S01 (không share → chỉ pet chính; nhân EXP chỉ cho pet; trainer EXP gốc) + S03 (`TestP15GuardAndSecretZoneRewards` đúng từng hệ số). |

## 4. Review gameplay cuối phase (mục 2 master spec)

**Ổn:**
- Vòng đầu (bắt → luyện hai bố mẹ → dung hợp) gói trong một buổi chơi: 1,75–3,5 giờ với map hiện có, 0,7–1,5 giờ khi có map Lv10–20.
- Sao càng cao càng chậm (owner D01): 1★ tới Lv60 9,6 giờ; 5★ đặc biệt tới Lv100 62 giờ. 1★ +99 (trần 159, 84 giờ) so với 5★ +00 (trần 100, 54 giờ): 1★ tốn thêm ~30 giờ để vượt trần 5★ +00 — trade-off rõ như backlog mục 7 yêu cầu, sao không phải thứ hạng sức mạnh tuyệt đối.
- EXP share là lựa chọn mạnh (×2 tốc độ khi nuôi cặp) nhưng không bắt buộc.

**Rủi ro / việc cho phase khác (không chặn đóng P15):**
1. **Hồi gần như sau mỗi trận** (211/254 trận ở hành trình không share): auto tiêu ~85–95% MP mỗi trận. Người chơi phải về NPC hoặc dùng Sương Sao liên tục. **Owner chốt hướng (D09, 2026-12-15):** tự dùng thuốc HP/MP theo thiết lập người chơi, auto ưu tiên kỹ năng nhẹ (4★ tốn ít, 5★ gần như vô hạn), hồi tự nhiên mức thấp — giao P03/P13/P05, xem closure §5.
2. **Chỉ có map Lv1–10** nên dung hợp đầu dài gấp ~2 lần thiết kế cho tới khi dựng Bãi biển/Sa Mạc (D07 owner đã chấp nhận). Nếu muốn ngắn hơn trước khi có map: hạ `min_level` công thức đầu là quyết định P16/P20.
3. **Pet 1★ chưa trang bị** thua 4–12% trận đàn ở Lv10–30. Thua không mất gì nên không chặn; P04 nghiệm thu lại với trang bị và kỹ năng thật.
4. Engine sao chép nhân vật bằng JSON mỗi lệnh (~7 ms/lệnh khi nhân vật có 20 trận lịch sử) — không thuộc P15, ghi lại cho P09 (hiệu năng).
