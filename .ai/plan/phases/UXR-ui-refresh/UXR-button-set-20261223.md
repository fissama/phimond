# UXR — Bộ nút chung (2026-12-23)

Owner yêu cầu "hoàn thiện lại bộ button trên mọi giao diện". Ảnh trước/sau: [screens-20261223](screens-20261223/)
(nửa trái hoặc nửa trên là bản cũ).

## Trước đó

Bốn bộ nút lẫn nhau: vành xanh hoa văn (HUD, ×1 trong trận), vòng tối mảnh (Chọn/Trở về), dải mờ gần như vô hình
(nút phụ và nút khoá), gỗ/xanh ngọc (vườn). `.list .btn` rộng 100% làm nút "Nhận" chiếm hết hàng, chữ nhiệm vụ gãy từng từ.

## Bộ mới: `apps/client/src/ui/skinBtn.ts`

Mọi hình dáng và trạng thái của nút nằm ở file này và nạp sau cùng. File khác chỉ đặt vị trí, bề rộng.

| Loại | Lớp | Dùng cho |
|---|---|---|
| Chính | `.btn.primary` | việc chính của màn; dải vàng |
| Phụ | `.btn` | việc còn lại; phiến mực đêm, gạch kem ở đáy |
| Nguy hiểm | `.btn.danger` | xác nhận xoá, thả |
| Nhẹ | `.btn.quiet` | lùi, bỏ qua; `.quiet.danger` cho lối vào việc nguy hiểm |
| Hẹp / vuông | `.small` / `.ico` | trong hàng danh sách |
| Chọn một | `.seg > .btn`, `.f-stars > button` | đang chọn = gạch vàng có ngọc, chữ vàng |
| Tròn trên HUD | `.rbtn` | cùng một vòng với Chọn/Trở về |

Trạng thái giống nhau ở mọi loại: rê sáng lên, nhấn lún 1 px, khoá là phiến xám vẫn đọc được, bàn phím có viền vàng.
Vùng chạm tối thiểu 44 px; nút vẽ nhỏ hơn (D-pad, tab chat, ×1) được nới bằng `::after`, không đổi hình hay vị trí.
Chỉ dùng art `hdp-ui-oc` và icon đã duyệt, không có asset mới.

## Đổi về bố cục

- Menu quạt (chỉ khi mở) xếp hai cột trên màn dọc và màn thấp, vì mục cuối nằm dưới khung chat hoặc nút Chọn.
- Trận đấu trên màn dọc: mở bảng con thì bảng con thay chỗ hàng lệnh, không đẩy lệnh lên đè linh thú.
- Vườn: nút trong bảng và nút đóng dùng bộ chung; biển gỗ và cột nút bên phải giữ art riêng của vườn.
- Vị trí nút trên HUD không đổi.

## Kiểm

`npm run check`; `npx playwright test --project=chromium --workers=1`. `ui-gate` thêm: menu quạt không bị che, cài đặt, nhiệm vụ và
hồi phục của NPC, chữ không tràn nút, và đo **vùng chạm thật** (bỏ miễn trừ D-pad/tab chat/×1 trước đây).

## Còn nợ

- Vườn trên màn dọc: biển trên cùng chật, vàng bị che một phần (có từ trước).
- Thư, Tinh Thạch, Linh Viên trên HUD dùng icon vật phẩm trên nền xanh, chưa có hình minh hoạ riêng như 4 mục kia.
