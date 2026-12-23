# UXR — Lượt soi của người chơi khó tính (2026-12-23)

Owner: "làm hoàn thiện nhất có thể để người chơi khó tính cũng không thể chê". Cách làm: chụp 42 màn × 3 cỡ
(1280×720, 844×390, 390×844), ghi mọi điểm chê, sửa, chụp lại. Ảnh trước/sau: [screens-20261223b](screens-20261223b/).

| Chê | Sửa |
|---|---|
| Trận đấu: hàng lệnh che thanh HP của mình (điện thoại); bảng kỹ năng che linh thú (máy tính) | Dời chỗ đứng; đã đo 1v1 và 3v3 ở ba cỡ |
| Trong trận không biết kỹ năng làm gì | Dòng dưới tên ghi sức mạnh và mục tiêu |
| Mô tả kỹ năng là ghi chú thiết kế ("AoE, 0.45×MAG, tier farm") | 98 mô tả tiếng Việt ở `src/game/skillText.ts`; số lấy từ data, test đối chiếu |
| Dịch vụ NPC: tiêu đề lệch, màn trống, sprite tí hon | Chung khung `Screen` với lò rèn; chân dung và lời NPC ở cột phải |
| Hồi phục không cho biết đội đang thiếu gì | Hiện HP/MP từng con; "0 vàng" thành "miễn phí" |
| Điện thoại ngang: nút chọn linh thú khởi đầu và nút Tạo tài khoản bị khuất | Nút bám đáy bảng; đăng ký hai cột |
| Chọn/tạo nhân vật khung xanh phẳng, lạc với đăng nhập | Dùng khung và ô nhập của đăng nhập |
| Vườn màn dọc gần như đen, chậu 27 px | Phóng cảnh, kéo ngang được, chậu khoảng 100 px; nền rễ phủ hết màn; cột nút có nền gỗ |
| Vườn dùng ba họ chữ | Một họ chữ với toàn game |
| Thông báo đè tên khu vực; tên map dài đè hoa văn và thẻ linh thú | Xếp dưới nhau; tên dài tự nhỏ lại |
| "đã chọn bạn!.", "hồi mp", dấu hỏi chữ hoa bị xén, tên món cắt cụt trông giống nhau | Đã sửa |
| D-pad chạm khung chat (màn dọc) | Thu nhỏ hình, vị trí giữ nguyên, vùng chạm vẫn từ 44 px |

Không đổi số cân bằng, server hay data.

## Kiểm

`tests/e2e/ui-fit.spec.ts` (nút chính trong tầm nhìn, thanh máu không bị che, vườn, chữ kỹ thuật), `tests/unit/skillText.test.ts`.

## Chờ art

- 2 icon menu: [UXR-menu-icons-prompt.md](UXR-menu-icons-prompt.md).
- Icon kỹ năng và chân dung NPC còn lại: Codex đang vẽ theo `HDP-nonmap-prompt.md`. Tạm dùng icon hệ và hình đứng; cài vào là tự thay.
