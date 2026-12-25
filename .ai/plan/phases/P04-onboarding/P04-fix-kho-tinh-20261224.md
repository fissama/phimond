# P04 — Sửa theo góp ý người chơi khó tính (đoạn mở đầu, Lv 1–8)

- **Ngày:** 2026-12-24. **Trạng thái:** Đợt 1 và 2 xong code trên `main` máy, chờ Đợt 4 nghiệm thu.
- **Nguồn:** Claude chơi tài khoản mới tới Lv 8 (18 trận, thua 4), bản `e1edf1f3b`, Chromium 1280×720 và 844×390.
- **Đợt 1 xong (16:00 24/12):** 1.1–1.8 đã vào main máy. Kiểm: Go, 244 unit, e2e (trọn bộ, 4 ca nhãn cấp sửa phép kiểm rồi chạy lại đạt), ảnh 1280×720 và 844×390. Nút dẫn đường đã đưa lên ngay dưới mục tiêu, 844×390 thấy đủ không phải cuộn; đo vào trận đầu: nền đã nạp xong từ trước.
- **Đợt 2 xong (24/12):** 2.1–2.5, 2.7–2.9 ở `2f586a928` (server, data) và `7d505cfb5` (client). Kiểm lại 25/12 trên cây `6b3e9e5c7`: Go toàn bộ, 249 unit, tsc đạt; e2e trọn bộ 54 đạt, 3 bỏ qua, 1 hỏng (`ui-gate` tablet 1024×768, lúc máy đang build song song; chạy riêng lại 5/5 đạt). Chưa làm: Đợt 4, iPhone/Safari.
- **Hai bản Đợt 2:** session `019DBYpe…` cũng làm Đợt 2, nằm ở nhánh `origin/p04-dot2` (chưa vào main). Hai bản trùng việc, không gộp chồng lên nhau; muốn đổi bản thì owner chọn.
- **Pet thủ xong (25/12):** Thuẫn kích 1,3×, dòng Địa chấn theo Thủ, Phản kích theo Công hoặc Thủ. Kiểm: Go toàn bộ, 253 unit, e2e 57 đạt 3 bỏ qua. Bot Tiên Chưởng 2 lượt tới Quảng Trường, không thua, nhưng nhiều trận vẫn 14–22 lượt: hết MP (khoảng trận thứ 4) thì đòn thường 1,0×Công quá yếu với pet thủ và pet phép. Đã sửa cùng ngày theo quyết định owner: đòn thường của pet người chơi theo số cao nhất trong Công, Phép, Thủ. Sau khi sửa, cạn MP vẫn 6,2 / 4,5 / 5,3 lượt (Tiên Chưởng / Sa Hạt / Xích Ưng); bot Tiên Chưởng 8 trận, dài nhất 9 lượt. Icon `skill_quake*` đang là bản chép của Càn quét, chờ vẽ.
- **Đang làm (14:15 25/12):** 12 lỗi của lượt chơi khó tính lần 2 (trụ dịch chuyển chỉ đúng nơi, chữ Phản kích/Tiên Chưởng, Cường kích yếu hơn đòn thường, hình Địa chấn, nhắc hồi máu, câu chào Lio, thứ tự sổ, nhãn NPC đè khung mục tiêu, nhãn DEF, tên gọi dung hợp, thanh cuộn ngang) do session `019DBYpe…` làm; session khác đừng sửa trùng.
- **Lượt chơi khó tính lần 3 xong (25/12):**
  - Chỉ bắt được 1★ (P16-D11). "Đàn Miên Dương Đi Lạc" đổi từ bắt một con 2★ sang thắng ba trận.
  - Bấm khung mục tiêu mở đúng việc đang hiện; sổ và khung dùng chung một thứ tự (`openQuests`). Thiếu cấp thì ghi nơi luyện hợp cấp linh thú và có nút dẫn tới.
  - Mười một việc phụ Lv10–19 ở Bãi biển và Sa Mạc (`beach_0*`, `desert_0*`), không đụng Chương 3–4 của P17.
  - Nhận thưởng "Tới Hoàng Môn" ở Tessa thì "Báo cáo Quản Sự" tính là đã gặp (`meetNext`).
  - Quái hơn linh thú quá 10 cấp: nhãn trên map đỏ lên và ghi "Đánh đau hơn N%".
  - Cảnh Mira dùng nền chụp từ chính Triệu Linh Điện (`battle-bg-summoning`).
  - Kiểm: Go toàn bộ, 263 unit, tsc; e2e 58 đạt, 3 bỏ qua, 2 hỏng: một ca tìm Phù Nhị Tinh trong tiệm (đã sửa test), một ca quá giờ lúc chạy trọn bộ; chạy riêng lại cả hai đạt 2/2.
- **Đích:** chơi lại đúng đoạn này, không còn điểm nào ở mục 1 bị chê.

## 0. Đính chính sau khi đọc code và mô phỏng

- **"Hoa Tinh quá mạnh" là nói quá.** Mô phỏng 400 trận mỗi ô, một đấu hai, vào trận đầy máu, đánh tự động: cả ba linh thú khởi đầu ở Lv 1–4 đều thắng 100%. Lần thua là do vào trận còn 56% máu và mất 4 lượt ném phù. Lỗi thật là **trận quá dài**: 8–16 lượt.
- **Gốc của trận dài:** quái đi đàn bị giảm máu và sát thương (`wild_scale` × `pack_scale` = 0,33) nhưng lượng hồi máu không giảm. Hoa Tinh có 87 máu mà mỗi lần hồi 58.
- **Máu quái tụt trước khi trúng đòn:** đã được sửa ở `93ddf3ec1`. Chỉ còn việc xem lại.

| Linh thú Lv 1 đấu 2 Hoa Tinh | Hiện nay | Hồi máu giảm theo đàn | Bỏ hẳn chiêu hồi |
|---|---|---|---|
| Xích Ưng | 8,4 lượt, còn 68% máu | 6,1 lượt, còn 76% | 5,2 lượt, còn 75% |
| Tiên Chưởng | 16,2 lượt, còn 63% | 9,0 lượt, còn 80% | 7,2 lượt, còn 79% |
| Sa Hạt | 8,9 lượt, còn 62% | 5,6 lượt, còn 77% | 5,2 lượt, còn 73% |

## 1. Việc phải làm

### Đợt 1 — Lỗi rõ, không cần hỏi thêm

| # | Bị chê | Gốc | Sửa | Đạt khi |
|---|---|---|---|---|
| 1.1 | Bảng chọn linh thú hoá vàng, mất chữ | `skinOc.ts` tô vàng mọi `.dialog .item:hover`, kể cả khung không bấm được | Chỉ tô phần tử bấm được | Để chuột ở mọi vị trí trên bảng vẫn đọc đủ chữ; rà các bảng khác dùng `.item` |
| 1.2 | "NPC gần nhất" nhưng nút xám, ghi map cũ | `Overlays.tsx`: nút chỉ biết người giao việc; server cho nộp ở mọi NPC nhiệm vụ | Xong việc thì dẫn tới NPC nhiệm vụ trong map đang đứng; không có thì ghi rõ tên NPC và map | Ở Rừng Sâu, nút ghi "Đi tới Người Gác Rừng Mero" và đi tới được |
| 1.3 | Nhiệm vụ khác map không dẫn đường | Nút tắt khi NPC hoặc đích ở map khác, không có nút cho việc "đi tới map" | Dẫn tới cổng của map kế trên đường đi | Từ Bìa Rừng bấm một nút là tới cổng Rừng Sâu, đi theo đường mòn |
| 1.4 | Quay ngược về Lio để được bảo gặp Cụ Rêu | `quests.json`: `elder_tamo` do `forest_guide` giao | Đổi người giao thành Mero (`sau_guard`) | Nộp `first_steps` ở Mero là nhận ngay việc kế; tài khoản đang dở không kẹt |
| 1.5 | Phím E không bỏ qua chữ đang chạy | `Typed` chỉ nhận bấm chuột | E, Space, Enter: hiện hết câu, bấm nữa mới chọn | Test bàn phím |
| 1.6 | Bản đồ ghi Lv 1, vào trận Lv 2 | Nhãn lấy cấp gốc của bãi, quái thật có biên độ 1 cấp | Ghi "Lv 1–2" | Cấp trong trận luôn nằm trong khoảng ghi |
| 1.7 | Nút "Vật phẩm" chớp thành "Trống" mỗi lượt | `Battle.tsx` dùng chung lý do khoá cho lúc đang diễn đòn | Chỉ ghi "Trống" khi hết thuốc thật | Xem lại một trận |
| 1.8 | Vài giây đầu trận nền mờ | Nền vẽ tải sau khi vào trận | Nạp trước nền trận khi vào map | Vào trận đầu thấy ngay nền đúng |

### Đợt 2 — Cảm giác chơi, theo câu trả lời ở mục 2

| # | Bị chê | Sửa | Đạt khi |
|---|---|---|---|
| 2.1 | Bệ trưng thú xịn, nhận thú khác (Q1) | **Mira** nói lời trao hậu duệ thay thần thú 5★ trên bệ, bảng ghi rõ "hậu duệ của …" | Đọc bảng là hiểu vì sao con nhận được khác con trên bệ |
| 2.2 | Nhận linh thú đầu tiên chỉ có màn đen | Linh thú bước khỏi bệ, loé sáng, hiện tên và đòn đầu tiên, khoảng 2 giây, bỏ qua được | Có ở cả ba con; mức đồ hoạ Thấp vẫn chạy |
| 2.3 | Trận thường dài (Q2) | Hồi máu của quái giảm cùng tỉ lệ đàn | Trận đầu game khoảng 5–9 lượt; quái gác không đổi |
| 2.4 | Lên cấp như không (Q3) | Thắng trận hiện "Lv 4 → 5" kèm từng chỉ số tăng, báo khi có kỹ năng mới học được | Lên cấp nào cũng thấy; đang tự động thì không chặn trận kế |
| 2.5 | Bắt thú mò mẫm (Q4) | Lúc chọn mục tiêu hiện tỉ lệ bắt do server tính; quá thấp thì nhắc làm yếu trước | Tỉ lệ hiện bằng tỉ lệ server dùng |
| ~~2.6~~ | Có trứng không ấp được, đánh một mình (Q5) | Owner bỏ: ấp ở Điền Trang như hiện nay | — |
| 2.7 | Điện thoại ngang mất mục tiêu và bản đồ (Q6) | Một dòng mục tiêu gọn, bấm mở sổ | 844×390 không đè lên HUD, D-pad, chat |
| 2.9 | Owner yêu cầu thêm: lần dung hợp 1★ → 2★ đầu tiên có người dắt tay | Nhiệm vụ dung hợp đầu tặng một linh thú 1★ Lv 20 ghép được với linh thú khởi đầu | Cầm linh thú khởi đầu Lv 20 là ghép được ngay, không phải tự bắt và luyện con thứ hai |
| 2.8 | NPC không nhớ mình | Mỗi NPC giao việc có câu riêng: đang làm, vừa xong, sau khi xong. Làm trước 10 nhiệm vụ đầu | Quay lại nộp thì câu chào khác lần đầu |

### Đợt 3 — Nội dung

17 nhiệm vụ cho 200 cấp, việc cuối ở Mỏm Đá Gió. Thuộc P17: chờ owner duyệt `P17-story-draft.md`. Duyệt xong làm từng vùng, bắt đầu từ Đảo Ác Mộng.

### Đợt 4 — Chơi lại để nghiệm thu

1. Ba tài khoản mới, mỗi tài khoản một linh thú, chơi tới kinh thành; có dùng thuốc như người thường.
2. Đo: số lượt mỗi trận, số lần thua, lúc có linh thú thứ hai, lúc tới thành.
3. Go toàn bộ, vitest, e2e; ảnh 1280×720, 844×390, 390×844.
4. Owner chơi thử trên iPhone thật. Phần này máy không thay được.

**Mốc đạt:** không thua khi vào trận trên 80% máu và có dùng thuốc; không lúc nào phải tự đoán đi đâu; không còn mục nào ở Đợt 1 và 2.

## 2. Owner đã chốt (2026-12-24)

| # | Quyết định |
|---|---|
| Q1 | **Giữ ba thú lớn trên bệ.** Thêm lời thoại để người chơi hiểu: đây là thần thú 5★, trao lại hậu duệ của mình |
| Q1 bổ sung | **Mira nói thay ba thần thú**, thần thú đứng im (owner chốt 16:25 ngày 24/12 cho P17). Lý do: truyện cần linh thú im lặng cho tới lần đầu cất tiếng ở Rừng Sâu, xem [P17-02](../P17-campaign/P17-02-main-story.md) |
| Q2 | Hồi máu của quái giảm cùng tỉ lệ đàn |
| Q3 | Hiện rõ chỉ số tăng khi lên cấp, không đổi số |
| Q4 | Hiện % bắt lúc chọn mục tiêu |
| Q5 | **Không ấp sớm.** Trứng để tới Điền Trang như hiện nay (bỏ việc 2.6) |
| Q6 | Điện thoại ngang có một dòng mục tiêu gọn |
| Thêm | Nhiệm vụ dung hợp 1★ → 2★ đầu tiên tặng một linh thú 1★ Lv 20 hợp với linh thú khởi đầu |

## 3. Thứ tự và rủi ro

- Đợt 1 → Q1–Q6 → Đợt 2 → Đợt 4. Đợt 3 đi riêng theo P17.
- 2.3 đổi luật trận: chạy lại mô phỏng P15, test sức quái gác và chơi xuyên vùng trước khi commit. Áp cùng luật cho khiên và hồi theo lượt của quái, chỉ khi tỉ lệ nhỏ hơn 1.
- 1.4 và 2.6 đụng nhiệm vụ của tài khoản cũ: phải có test với save đang dở.
- `Battle.tsx` và `style.css` đang được phiên khác sửa: kéo bản mới nhất trước từng mục, commit nhỏ theo mục.
- Phát hành theo thứ tự ở `P16-closure.md`. Đợt này không thêm migration.
