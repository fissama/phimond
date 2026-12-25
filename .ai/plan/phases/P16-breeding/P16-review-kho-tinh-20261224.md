# P16 — Chơi lại với con mắt khó tính (2026-12-24)

Claude chơi trọn vòng qua giao diện thật (tự động, Chromium), soi ảnh ở 1280×720, 932×430, 390×844 và chê từng bước. Đây **không thay** được người thật chơi trên iPhone.

## Đã chê và đã sửa

| Người chơi sẽ chê | Đã sửa |
|---|---|
| "Ghép hai con nuôi mấy tiếng mà chỉ hiện dòng chữ" | Hai bố mẹ trượt vào nhau, loé sáng, trứng hiện ra |
| "Nở trứng chán" | Hiệu ứng vỡ vỏ 6 khung (Codex vẽ), linh thú hiện ra ở khung vỏ tách |
| "Ghép xong yếu đi à? Có đáng không?" | Hiện trước chỉ số khi luyện lại tới cùng cấp, so với con đang có |
| "Ghép nhầm con đang ra trận!" | Danh sách ghi Ra trận / Dự bị / mặc đồ; câu hỏi lại nói rõ con nào đang trong đội, trứng nở ra Lv 1, và nếu sẽ hết sạch linh thú |
| "Tẩy 20 lần phải mở lại 20 lần, không biết lên hay xuống" | Ở nguyên màn tẩy, mỗi tư chất đổi hiện ▲ ▼ kèm bậc cũ, còn bao nhiêu đá |
| "Bắt 10 trứng phải giám định 10 lần" | Nút giám định cả loạt |
| "Con vừa nở chiếm chỗ, phải tự đi cất" | Nút Cất về kho ngay lúc nở |
| "Thiếu đồ thì mua ở đâu?" | Nói rõ bán ở đâu, có nút tới Tiệm Tinh Thạch |
| "Ghép xong lại phải đóng bảng, tự tìm chỗ ấp" | Nút Tới chỗ ấp, nhân vật tự đi |
| "Học 40 công thức, cái nào ghép được?" | Công thức đủ bố mẹ lên đầu |
| "Bấm Esc hai lần mà bảng không đóng" | Lỗi thật ở mọi màn: lần Esc thứ hai bị nuốt. Sửa ở `useBack.ts`, có test |
| Phím mũi tên không tới được ô chọn và ô Lá | Đã tới được |
| Bấm đúp nút Ghép ra lỗi tiếng Anh | Chặn bấm đúp; ba câu lỗi hay gặp đổi sang tiếng Việt |
| Tên trong kho không ghi độ cộng; đội trống mà bảo đi chọn bệ đá | Đã sửa |

### Vòng hai: người chơi lâu năm (22 công thức, 19 linh thú, 15 trứng) và chơi chỉ bằng bàn phím

| Người chơi sẽ chê | Đã sửa |
|---|---|
| "Đội đủ 3 thì không tẩy, không tách được trứng" | Tẩy và tách được bất kể đội đủ hay không |
| "20 trứng, bấm từng quả mới biết quả nào ngon" | Mỗi hàng ghi tư chất cao nhất (vd 3 SS, 1 A); trứng quý đứng đầu |
| "Lỡ ghép mất con tư chất xịn" | Danh sách bố mẹ ghi tư chất từng con |
| "Bấm mũi tên là chọn luôn, không dùng phím được" | Mũi tên chỉ đưa tới, Enter mới chọn; chọn xong tự sang ô kế rồi tới nút Ghép |
| Tên dài đè lên hàng dưới ở điện thoại ngang | Một dòng, dài thì có dấu ba chấm |

Có test: `fusion.spec.ts` "Kho đầy: nhiều công thức, nhiều trứng, chỉ dùng bàn phím".

Đã chạy cho vòng hai:
- Trên `main` `e313b8f02`: e2e Chromium toàn bộ 50 đạt, 3 bỏ qua, 0 hỏng; Go `-race` có MariaDB đạt.
- Ghép tiếp với `main` `55a1e7db9` (map Lv25+): 223 vitest, Go toàn bộ đạt; e2e chạy lại các luồng P16 và cổng giao diện, 13/13 đạt. Chưa chạy lại toàn bộ e2e trên mốc này.
- Chưa thử trên iPhone/Safari thật.

### Vòng ba: hai điểm thiết kế owner chốt 2026-12-24

| Người chơi sẽ chê | Đã sửa |
|---|---|
| "Mấy ngày đầu nuôi lâu quá" | Nhiệm vụ ấp trứng đầu tiên tặng 2 bùa Chia EXP 120 phút và 1 thuốc nhân 2 EXP 60 phút (owner chọn tặng cả hai loại, số lượng ít; chỉnh ở `data/quests/quests.json`, `first_hatch`) |
| "Tẩy ra tệ hơn, mất luôn bộ cũ" | Đá Tẩy Đơn không hơn thì giữ bậc cũ; Đá Tẩy Tư Chất cho chọn bộ cũ hay bộ mới |
| Điện thoại ngang không thấy hết sáu tư chất lúc tẩy | Đủ sáu trong khung, có test |

Đã chạy cho vòng ba, trên `main` `935a5c558`: e2e Chromium toàn bộ 52 đạt, 3 bỏ qua, 0 hỏng; Go `-race` có MariaDB đạt, gồm mất mạng giữa lúc tẩy và chọn; 238 vitest. Ghép tiếp với `c0908a9ca` (P04 Đợt 1): Go, vitest và e2e phần P16 chạy lại. Test: `TestRerollNeverLosesGrades`, `TestFirstHatchGift`, `fusion.spec.ts`, `eggs.spec.ts`. Lúc nộp nhiệm vụ, thông báo nay ghi rõ tên từng món thưởng thay cho "Nhận vật phẩm thưởng".

### Vòng bốn: chơi trọn vòng bằng cảm ứng, có nhân Safari (2026-12-24)

`p16-journey.spec.ts` chơi như người mới trên điện thoại ngang và dọc: chỉ chạm, đi theo nút dẫn đường, nhận việc, ấp, nộp, dùng bùa, tẩy, tải lại trang giữa lúc chọn, ghép, ấp con 2★. Cùng vòng đó (trừ phần nhiệm vụ) chạy trên WebKitGTK 2.52 ở 932×500 và 440×990: trọn vòng, không lỗi JavaScript. Đây là nhân của Safari, không phải iPhone thật.

| Người chơi sẽ chê | Đã sửa |
|---|---|
| Điện thoại dọc: "Giữ bộ cũ" và "Lấy bộ mới" lệch hai hàng, to nhỏ khác nhau | Ngang hàng, bằng nhau ở mọi cỡ màn |
| "Tới chỗ ấp" dừng ở lời chào, phải bấm thêm "Ấp trứng" | Mở thẳng ổ ấp |
| Điện thoại ngang: nở trứng bị cắt mất dòng cấp và chỗ ở, hai nút xếp chồng | Hiện trọn, hai nút chung hàng |
| Kết quả ghép: dòng cuối bị cắt nửa chữ | Rút gọn câu |

Icon Đá Tẩy Đơn, Phù Hoàn Noãn, Phù Phân Linh: duyệt, cắt sát hình rồi cài.

## Vẫn có thể bị chê (là quyết định thiết kế, không phải lỗi)

1. Tới lần ghép đầu khoảng 3,7 giờ chơi khi có Chia EXP, 7,8 giờ nếu không. Quà ấp trứng phủ 4 giờ Chia EXP và 1 giờ nhân 2, ước tính còn dưới 3 giờ kể từ lúc nhận (tính tay, chưa mô phỏng): P04/P05.
2. Dư vàng ở giai đoạn đầu, phí 2★–3★ không đáng kể: P04.
3. Bùa đã bật thì chạy cả lúc đứng yên hay làm vườn, người mới dễ phí.
4. Muốn ấp phải có chỗ trống trong đội: đúng P16-D06, đã giảm phiền bằng nút Cất về kho.
