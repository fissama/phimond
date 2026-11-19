# P19 — Review gameplay và game design (R06)

Theo master spec §2 "Review gameplay và game design bắt buộc ở mọi phase". Câu hỏi R06: người chơi có hiểu **công dụng, nguồn farm, chi phí, độ hiếm** của vật phẩm và **lợi ích EXP share** không?

## 1. Review đầu phase — 2026-11-17

**Build:** v1.1.0 (tag `v1.1.0`, commit `main` 699551c24). **Reviewer:** agent Opus, **chỉ đọc code và dữ liệu**. **Giới hạn:** trong phiên này mình **chưa chơi thử** trên https://play.philand.io.vn hay client local, nên chưa có số đo (thời gian trận, vàng/giờ, số lần mở túi). Các finding dưới đây là phân tích luồng từ code; owner cần chơi lại đoạn đầu game để xác nhận trước khi đóng phần review đầu.

| # | Finding | Loại | Bằng chứng | Đề xuất | Kết luận |
|---|---|---|---|---|---|
| F01 | Túi chỉ có số lượng và nút Dùng; không mô tả, không độ hiếm, tên item trong catalog là tiếng Anh | Thiếu thiết kế | `data/items/items.json`, `Overlays.tsx` dòng ~222–246 | Catalog v2 có `name_vi/desc_vi/rarity`; túi hiển thị đủ | Chỉnh ở P19a |
| F02 | Mọi NPC shop bán toàn bộ catalog, kể cả nguyên liệu dung hợp ở Bìa Rừng ⇒ "mua ở đâu" không có ý nghĩa | Lựa chọn thiết kế chưa tốt | `shop.buy` chỉ kiểm `near(c,"shop")`; client lọc `price > 0` | Quầy theo NPC (D35) | Chỉnh ở P19a |
| F03 | Quái chỉ cho EXP + vàng ⇒ farm thiếu mục tiêu ngoài cấp | Thiếu nội dung | `battle_action.go` nhánh `win/capture` | Bảng rơi bản vẽ 1★–4★ + hạt/sâu (D31), tỉ lệ do P20/P16 | Chỉnh ở P19c, nội dung chờ P20/P16 |
| F04 | Healer miễn phí ⇒ thuốc ít giá trị ngoài trận | Lựa chọn thiết kế | `rules.json heal_cost: 0` | Owner giữ miễn phí (D35) để người mới không kẹt | Giữ |
| F05 | Học công thức dung hợp = 30 vàng theo id, không có item, ngược thiết kế D23 | Mâu thuẫn spec/code | `apply.go` `recipe.learn` | Giữ tạm tới P20 (D35) | Hoãn sang P20 |
| F06 | Không có giới hạn túi ⇒ không có khái niệm "túi đầy" mà hòm thư cần | Thiếu thiết kế | `Inventory map[string]int` | Túi theo ô (D32) | Chỉnh ở P19a |
| F07 | Trường `crystals` tồn tại nhưng không dùng, người chơi không thấy | Nợ kỹ thuật | `character.go` | Thành Tinh Thạch (D29) | Chỉnh ở P19a (số dư) và P19b/c (nguồn/shop) |
| F08 | EXP chỉ vào pet đầu ⇒ luyện pet mới nở phải đưa nó ra trận ở map thấp, đúng thiết kế "luyện lại" nhưng chậm | Đúng thiết kế, cần item | `petXP(p, xp)` chỉ cho pet ra trận | EXP share (D33) | Chỉnh ở P19c |
| F09 | Với D33 (100% cho cả 3, không giới hạn chênh cấp) và đường cong `L × 25`, pet Lv1 có thể lên ~Lv21 sau một trận 3 quái Lv100 | Rủi ro pacing | Tính từ `rules.json` | P15 chỉnh đường cong / hệ số theo chênh cấp với quái; chỉ bật bán trên prod sau playtest | Hoãn có chủ: P15 |
| F10 | Nguồn vàng vườn ngầm (P16) không trần theo ngày; sink lớn hiện chỉ là học/nâng kỹ năng | Rủi ro kinh tế | Quyết định owner 2026-11-06, P13-closure | Sổ nguồn/tiêu (P19c) để P15/P16 đo | Hoãn có chủ: P15/P16 |
| F11 | Chưa có thông báo rơi đồ nào; khi có phải ở chat hệ thống, không trong màn hình trận | Ràng buộc UI đã chốt | Quyết định owner 2026-11-02 | Event `item_gain` → chat hệ thống | Áp ở P19c |

**Mục tiêu trải nghiệm cho P19:**
1. Mở túi là biết mỗi món làm gì, mua/kiếm ở đâu, hiếm cỡ nào.
2. Biết mỗi NPC bán gì mà không phải thử từng NPC.
3. Không bao giờ mất đồ vì túi đầy; luôn có thông báo đồ đi đâu.
4. Hiểu EXP share: bật lúc nào, còn bao lâu, pet nào đang được kéo.

**Chỉ số cần đo khi có lát cắt chơi được:** thời gian trận và số trận/giờ ở Bìa Rừng, Rừng Sâu; vàng/giờ; số lần mở túi/shop trong 20 phút đầu; số lần bị từ chối "túi đầy"; thời gian kéo pet Lv1 → Lv20 có và không có EXP share.

## 2. Review giữa phase

Làm sau mỗi bước P19a/P19b/P19c có bản chơi được (local hoặc prod khi owner phát hành). Mẫu:

**Lần 1 — 2026-11-17, sau khi triển khai P19a–d (agent, không phải playtest người thật).** Bằng chứng là test tự động và một lần chạy server thật với MariaDB 10.11 cục bộ (không phải MySQL 8 của Aiven), client điều khiển bằng script WebSocket, không mở trình duyệt. Chưa có số đo cảm nhận người chơi.

| Bước | Kịch bản | Quan sát | Số đo | Tuning | Kết luận |
|---|---|---|---|---|---|
| P19a | Mua ở Bìa Rừng/Phòng thú cưng, mua khi túi đầy, bán, bỏ, nạp save v1.0.0/v1.1.0 | Mỗi NPC đúng quầy; túi đầy từ chối, không trừ tiền, không tốn RNG; bán 25%; save cũ nạp nguyên vẹn, 500 thuốc = 6 ô | Nhân vật mới dùng 4/48 ô | Chưa | Giữ |
| P19b | Quest khi túi đầy → thư; admin CLI chạy thử/gửi/gửi lại; nhận thư; gửi lại cùng request_id; nhận song song | Thư bắt buộc nhận được tạo; CLI không gửi trùng; retry trả state cũ; hai lệnh song song chỉ một thành công; rollback không để lại thư; xoá tài khoản có thư vẫn chạy | — | Chưa | Giữ |
| P19c | Mua Bùa Đồng Tâm bằng Tinh Thạch, dùng, ngắt kết nối; bảng rơi 100% (test); nhân 2 + nhân 3 | Đồng hồ dừng khi đóng phiên (đã thấy trong DB); dự bị nhận 100% EXP; nhân 3 không cộng nhân 2; đồ rơi dư vào thư gộp | Còn 7.199.996 ms sau khi ngắt | Chưa | Giữ; **chỉ bán chia/nhân EXP trên prod sau khi owner chơi thử** (F09) |
| P19d | Pet bố mẹ chờ thư (giả lập P16) | Không vào đội, không ra trận; nhận thư giữ nguyên level; không nhân bản | — | — | Giữ |

Việc còn lại cho review giữa/cuối phase: owner chơi thử trên trình duyệt (túi, quầy, hòm thư, Tiệm Tinh Thạch, chia EXP); đo thời gian kéo pet Lv1 → Lv20 có/không chia EXP ở Rừng Sâu; xem icon trống của 5 item mới có làm khó hiểu không.

## 3. Review cuối phase

Chơi lại toàn bộ đoạn đầu game từ tài khoản sạch + một nhân vật cũ v1.1.0. So sánh trước/sau theo F01–F11; mỗi finding kết luận **giữ / chỉnh / hoãn** có lý do và phase đích. Không đóng P19 khi phần này trống.

## Chơi thử tự động 2026-11-19

Xem `P19-playtest-result-20261119.md`: 24 mục đạt, 2 lỗi client đã sửa (chấm thư khi online, nhật ký Tinh Thạch). Chờ owner chơi thử tay trước khi đóng phase.
