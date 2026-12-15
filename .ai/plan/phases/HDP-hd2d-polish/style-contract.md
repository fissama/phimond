# HDP — Hợp đồng style HD-2D (R0)

Bổ sung cho STYLE BIBLE trong `.ai/design/hd2d-art-master-plan.md` (bible quy định **art vẽ**; file này quy định **engine
dựng cảnh**). Mọi thay đổi render phải giữ các điều dưới đây; mỗi lần đổi có ảnh trước/sau từ máy chụp cố định.

## Anchor
- Octopath Traveler I/II: field (thị trấn ban ngày, rừng), hộp thoại, trận đấu. Owner tự chụp, chỉ để học bố cục/ánh sáng,
  không đưa vào repo, không chép asset/font.
- Đi lệch có chủ ý: Phimond là MMO nhiều người, HUD đã chốt (xem `HDP-plan` §2); camera phải giữ vùng chơi đủ rộng trên
  điện thoại ngang.

## Ánh sáng
| Vai trò | Quy định |
|---|---|
| Nguồn chính | Luôn từ **trên-trái-phía trước**, kể cả giữa trưa. Giờ trong ngày chỉ đổi màu và độ dài bóng |
| Sprite | Nhận cùng ánh sáng với mặt đất: trong vệt nắng ấm (~1.1), trong bóng tối và ngả lạnh (~0.7–0.8 xanh tím) |
| Khối | Nửa thân phía nắng sáng hơn ~15%, phía kia tối hơn |
| Viền sáng | 1 dải mảnh ấm ở mép trên-trái; không thành viền trắng quanh cả hình |
| Đèn | Đèn lồng/lò lửa làm ửng nhân vật trong bán kính đèn; rõ khi đêm/trong nhà |

## Bóng
- Mọi nhân vật/NPC/linh thú có bóng **theo hình chính nó**, đổ về **sau-phải**, màu tối ngả xanh tím (không đen tuyền),
  dài hơn khi sáng sớm/chiều muộn. Mức Cao dùng shadow map thật; Thấp/Trung bình dùng bóng hình chiếu.
- Vẫn có bóng tiếp đất mềm dưới chân.

## Ống kính
- Tilt-shift: dải nét hẹp quanh tầm mắt người chơi (tâm ~0.46 chiều cao màn), mép trên/dưới mờ tới ~13–16 px ở 720p,
  điểm sáng nở thành đốm tròn. Tiền cảnh sát ống kính mờ đặc.
- Camera: phối cảnh, nhìn xuống 24–29°; preset `hd2d` (fov 30°, gần hơn) đang chờ owner chốt.

## Phối màu
- Ban ngày tương phản ~1.1, vùng tối ngả xanh tím, vùng sáng ngả ấm, tối góc rõ (vignette 0.5).
- Đêm: lạnh, đèn là nguồn sáng chính, bloom mạnh hơn.

## Mức đồ họa
- **Cao:** đủ bộ (shadow map, bloom, DOF 28 điểm).
- **Trung bình (mặc định):** sprite nhận sáng, bóng hình chiếu, bloom, DOF 18 điểm.
- **Thấp:** không hậu kỳ, sprite giữ màu gốc, vẫn có bóng hình chiếu (rẻ: 1 draw/nhân vật).

## Máy chụp so sánh
`apps/client/tests/look/look.spec.ts` + `playwright.look.config.ts`: sảnh, Bìa Rừng, Hoàng Môn, Quảng Trường; mỗi mức
đồ họa; giờ `day|dusk|night`; tuỳ chọn camera. Hướng dẫn chạy ở đầu file spec.
