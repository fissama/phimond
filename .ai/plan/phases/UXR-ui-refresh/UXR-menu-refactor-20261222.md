# UXR — Làm lại màn túi đồ, trang bị, thợ rèn, cửa hàng (2026-12-22)

Owner yêu cầu: "Review lại giao diện HUD của trang bị, túi vật phẩm và refactor cho giống game HD-2D hướng Octopath,
dễ sử dụng, đẹp và thực tế; HUD hiện tại ở mọi chỗ nhìn rất tạm bợ". Bố cục HUD ngoài đồng **không đổi** (owner đã khoá).

Ảnh trước/sau: [screens-20261222](screens-20261222/) (nửa trái hoặc nửa trên là bản cũ).

## 1. Vì sao bản cũ trông tạm bợ

1. Khung trắng 1 px quanh mọi thứ, như bản phác thảo.
2. Ba bộ khung lẫn nhau: nút đỏ/vàng cũ, khung ảnh linh thú, bộ Octopath mới.
3. Thợ Rèn có tới 4 hàng tab chồng nhau; hộp thoại đổi kích thước theo tab.
4. Túi chỉ có ô icon, phải bấm từng ô mới biết tên.
5. Mặc đồ không thấy chỉ số thay đổi thế nào.
6. Điện thoại ngang: nút hành động bị cắt khỏi màn. Điện thoại dọc: bảng chi tiết nhìn xuyên xuống dưới.
7. Chữ là font hệ thống; thẻ tên khu vực đè lên túi đồ.

## 2. Bản mới

| Màn | Thay đổi | Mã |
|---|---|---|
| Khung chung | Toàn màn hình, tên màn + ví + tab + gợi ý phím; mũi tên/WASD, Q/E đổi tab, Enter xác nhận, Esc đóng | `src/ui/Screen.tsx`, `menu.css` |
| Túi đồ (I) | Danh sách có tên và số lượng; lọc, xếp; nút đổi sang **lưới** (nhớ lựa chọn) | `Bag.tsx` |
| Trang bị (U, màn mới) | Linh thú → 6 ô → món mặc được → chỉ số trước/sau; "Mặc bộ tốt nhất" | `Equip.tsx` |
| Thợ Rèn | Một hàng tab: Rèn, Cường hoá, Phân giải, Mua, Bán; giá vàng nằm trên nút | `Forge.tsx`, `Shop.tsx` |
| Menu chính | Lệnh bên trái, đội hình bên phải | `MainMenu.tsx` |
| Linh thú, nhiệm vụ, thư, cài đặt, dịch vụ NPC | Bỏ khung hộp, dùng chung nền, nút và dải chọn | `menu.css`, `skinOc.ts` |

Font thân chữ: Alegreya 500/700 (OFL, `public/fonts/alegreya/OFL.txt`), đủ dấu tiếng Việt, khoảng 120 KB.
Dải chọn vàng và con trỏ dùng lại art `hdp-ui-oc` đã duyệt; không vẽ asset mới.

## 3. Lỗi tìm thấy và đã sửa

- **MP cộng thẳng từ Dây chuyền hiện trên món nhưng server không cộng** (`character/stats.go`; test `TestNecklaceFlatMPCounts`).
- **Chuồng Mở Rộng** không có nút Dùng trong túi.
- Thẻ tên khu vực vẽ đè lên màn đang mở.
- Bấm giữ nút lóe lại khung xanh cũ.
- Điện thoại ngang: menu quạt dài hơn màn, Nhiệm vụ và Cài đặt nằm ngoài tầm bấm.

### Vòng 2, sau khi owner xem ảnh (cùng ngày)

- Màn Trang bị: hai dải vàng ở hai cột đè nhau. Nay chỉ cột **đang điều khiển** có dải vàng (`on`), cột kia giữ vạch
  vàng mảnh (`held`). Thêm màn nhiều cột thì theo đúng luật này.
- Điện thoại ngang: đủ 6 ô, nút "Mặc bộ tốt nhất" không che Bùa hộ mệnh. Điện thoại dọc: dải linh thú chỉ còn hình.
- Mỗi chỉ số của món nằm gọn một cụm, không ngắt giữa chừng. Nâng cấp bị làm tròn mất thì ghi rõ
  ("Tấn công +0,75%: chưa đủ để tròn thêm 1 điểm").
- Chi tiết linh thú: "Kháng trạng thái" không còn bị cắt. Linh thú, Nhiệm vụ, Hòm thư, Cài đặt dùng chung lề với Túi đồ.
- `gear.spec.ts` kiểm ở 3 cỡ màn: đúng một dải vàng, ô không bị nút che, chữ không bị cắt hay bị nhãn đè.

### Vòng 3, chơi thử với server thật (cùng ngày)

Chơi từ tài khoản mới: nhận thư, túi gần đầy, rèn, cường hoá, mua bán, mặc đồ, bằng chuột và phím. Tìm ra và đã sửa:

| # | Lỗi | Cách sửa |
|---|---|---|
| 1 | Hòm thư có quà thì chữ gãy từng từ, nút Nhận đè quà | Viết lại thành màn đầy đủ (`Mail.tsx`): danh sách thư, quà có tên và số lượng, nhận xong sang thư kế |
| 2 | Thông báo bị ẩn dưới màn mới; rèn, mua, mặc, cường hoá im lặng | Lớp `Toasts` nằm ngoài HUD; `game/notice.ts` gộp sự kiện server thành một câu. Cường hoá báo tại chỗ, có hiệu ứng và âm |
| 3 | Mũi tên tự mặc đồ (và có thể tự dùng phù) | Hàng bấm-là-làm dùng `<Row act>`: mũi tên chỉ đưa tới, Enter mới làm |
| 4 | Chưa mặc gì vẫn ghi "Đang mặc bộ tốt nhất" | "Chưa có đồ để mặc" |
| 5 | Esc đóng hết; Esc trong ô nhập không tác dụng | `goOverlay`/`openOverlay`/`backOverlay` + `useBack`; có nút lùi trên màn cho điện thoại |
| 6–8 | Tiêu đề bị cắt, chỉ số dính nhau, số vàng xếp dọc, gợi ý phím ngoài màn | `menu.css` |
| 9 | Chấm đỏ khắp túi sau khi nhận nhiều đồ | Quá 8 món mới thì thay bằng câu "Có N món mới" |
| 10 | Đồ cùng tên không phân biệt được | Dòng chỉ số dưới tên; mũi tên xanh khi hơn món linh thú trong đội đang mặc |

Quy ước khi thêm màn mới: mở màn con bằng `goOverlay`, mở từ cảnh hoặc phím tắt bằng `openOverlay`; tầng con (hỏi lại,
chi tiết) gọi `useBack`; hàng thực hiện ngay một việc phải có `act`.
Mỗi lỗi có kiểm tra tương ứng trong `tests/e2e/menu-play.spec.ts` (ảnh ở `test-results/menu-play/`).

## 4. Cách kiểm tra lại

```bash
cd apps/client && npm run check
npx playwright test --project=chromium --workers=1   # gồm gear.spec (cả luồng chỉ dùng bàn phím) và ui-gate 4 cỡ màn
cd ../game-server && go test -race ./...
```

Kết quả 2026-12-22 (môi trường sandbox): vitest 87 đạt; e2e 31 đạt, 3 bỏ qua (vòng 2: lượt chạy song song có 2 test quá giờ do máy ảo chậm — `garden:75`, `smoke:179`; chạy lại riêng đều đạt); ui-gate không lỗi ở 1280×720, 1024×768,
390×844, 844×390; Go race kèm MySQL đạt.

Kết quả vòng 3: vitest 96 đạt; e2e chạy một luồng 32 đạt, 3 bỏ qua, 0 rớt (15 phút). Server không đổi ở vòng 3.

## 5. Còn nợ

- Điện thoại ngang: D-pad 30 px, tab chat 24 px, nút tốc độ trận 34 px, nhỏ hơn chuẩn chạm 44 px. Có từ trước; ui-gate
  đang bỏ qua có ghi chú vì HUD do owner khoá bố cục.
- HUD ngoài đồng và thanh lệnh trong trận vẫn dùng khung cũ (nút tròn, nút ×1 xanh, khung bo tròn).
- Icon chỉ số và nền màn là bản dùng lại, chưa có art riêng. Lớp nền là cảnh game làm tối.
- Chưa có người chơi thật thử; mọi kiểm tra là tự động và nhìn ảnh.
