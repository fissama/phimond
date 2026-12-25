# P17-S03 — Chương 3 "Ngọn Đèn Không Người Thắp": chơi thử và chỉnh

- **Ngày:** 2026-12-25. **Trạng thái:** chơi được từ đầu tới cuối, chờ owner chơi thử.
- **Nằm ở đâu:** Bãi biển, Lv10–15, nối ngay sau *Khảo Sát Viên* (cuối Chương 2).

## Chơi thử nhanh

Chạy devserver và client như thường, đăng ký tài khoản mới tên bắt đầu bằng `lv30chuong3` (vd `lv30chuong3a`).
Tài khoản đó vào thẳng Chương 3. Linh thú vẫn là Lv1, nên cần nuôi hoặc cấp thêm trước ba trận Lv10–11 và trận Lv15.
Chữ `chuongN` trong tên dùng được cho mọi chương sau này, chỉ có ở devserver.

| # | Nhiệm vụ | Cấp | Nơi | Có gì |
|---|---|---|---|---|
| 1 | Đàn Rồng Trên Cát | 10 | Bến Ngư Châu | Giữ yên 3 Dực Long (3 trận nhẹ), Nia chữa cả đội trước và sau |
| 2 | Hải Đăng Cũ | 11 | Bờ Đông | Trời tối dần, đèn nháy đúng nhịp tiếng huýt (F05, không ai nói ra) |
| 3 | Hai Trăm Bức Tranh | 12 | Bờ Tây | Xếp 5 bức theo năm; sai thì Sen nhắc rõ dần, không phạt |
| 4 | Cây Cầu Không Có | 13 | Bờ Tây | Gặp Dune lần 2 (D02, D05), xem tranh thiếu bóng nước (D04) |
| 5 | Đồng Vàng Biết Mơ | 14 | Đảo Phú Quý → Bến | Giấc mơ, trả đồng vàng cho Coda |
| 6 | Thứ Dưới Đáy Vực (bên lề) | 14 | Vực Hải Lam | Maro chỉ hướng sa mạc |
| 7 | Đêm Bão | 15 | Bến → Bờ Đông | Bão, trận Dực Long Đầu Đàn, che đèn |
| 8 | Gọi Đàn Hạ Cánh | 15 | Bến Ngư Châu | Huýt hai lần, rồng đáp xuống từng con |

Xong chương: tấm bạt còn trên hải đăng, năm con rồng ở lại bến, các NPC có câu nhắc lại chuyện cũ.

## Khác với tài liệu thiết kế

- Nhiệm vụ 1 làm ở **Bến Ngư Châu**, không phải Bờ Đông: Nia đứng ở bến, cốt truyện cũng tả rồng nằm ở bến.
- *Đồng Vàng*: Fenn đứng ở Đảo Phú Quý nên nhận ở đó.
- Nia chỉ có mặt ở hải đăng sau khi thắng trận, để thua thì vẫn về bến nhờ chữa được.

## Chỉnh ở đâu

- Lời, tranh, nhịp nghỉ: `data/story/scenes.json`. Cấp, thưởng, chỗ đứng, trận: `data/story/quests.json`.
- Trận: `battle.level`, `battle.scale` (rồng hoảng loạn 0,55–0,6; đầu đàn Lv15 hệ số 1,1).
- Màu đêm, màu bão, lượng mưa, nhịp đèn: `apps/client/src/render/storySky.ts`.
- Câu Sen nhắc khi xếp sai: `ORDER_HINTS` trong `apps/client/src/ui/StoryStage.tsx`.

## Thứ mới dùng lại được cho chương sau

Vật (`props`): `glow` đèn nháy theo nhịp · `sky` trời đêm/bão cả map · `land` rồng đáp hoặc đồ rơi · `up` treo cao ·
`until` còn tới khi nhiệm vụ khác xong · `calm` thú dữ quanh đó đậu yên.
Câu (`lines`): `do: "order"` xếp tranh · `show` giơ tranh · `fx`: `night` `storm` `calm` `land` `douse` `lift` `lift_end`.
Tranh (`pictures`) do mã ghép từ hình đã duyệt, không có hình vẽ mới nào.

## Còn yếu

- Dực Long Đầu Đàn trong trận trông giống con thường, chỉ khác tên và cấp.
- Tấm bạt mượn hình tấm buồm có sẵn.
- Tiếng mưa tổng hợp bằng mã, chưa ai nghe bằng tai.
- Chưa kiểm trên điện thoại thật; ảnh chụp ở khung 1280×720, 844×390, 390×844.
