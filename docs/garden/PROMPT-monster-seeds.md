# Đề bài cho session items (P19): hạt giống rơi từ quái

Chủ dự án đã duyệt hướng (2026-11-27): quái bị hạ có thể rơi **hạt giống của Căn Mạch Linh Viên**. Bảng rơi ở `data/drops/drops.json` hiện để trống phần vườn (README ghi "hạt giống/sâu vườn (P16)"); P16 không còn là phase riêng, vườn đã làm xong ở `docs/garden/`. Việc này nằm trong phase items vì dùng hệ bảng rơi của P19c.

## Yêu cầu
1. **Cấp hạt ≈ cấp quái.** Quái cấp L rơi hạt cây có `unlock_level` trong cửa sổ `[L − 3, L]` (cây cấp vườn thấp hơn hoặc bằng cấp quái, không quá 3 cấp thấp hơn), chọn đều. Nếu cửa sổ rỗng (quái quá thấp/cao so với roster 60 cây ở `data/garden/crops.json`) thì dùng cây gần nhất bên dưới. Không rơi cây có `unlock_level` > cấp quái. Cây nào cũng có thể rơi dù người chơi chưa mở cấp vườn đó (hạt nằm trong kho tới khi đủ cấp).
2. **Tỉ lệ thấp để không thừa hạt.** Gợi ý khởi đầu 2% mỗi quái bị hạ (`20_000 ppm`), 1 hạt, không cộng dồn nhiều hạt/quái. Trần mỗi trận: tối đa 2 hạt vườn. Làm tham số trong dữ liệu, không hardcode. Mục tiêu: farm quái không biến thành nguồn hạt chính; mua hạt ở vườn vẫn là đường chính (hạt Lv1 giá 1 vàng, hạt Lv100 giá 16 vàng).
3. **Hạt vào thẳng Kho hạt của vườn** (`Character.Garden.Seeds[crop_id]`, trần `rules.stack_max` = 9999), **không chiếm túi**. Không thêm item mới vào `data/items`. Nếu nhân vật chưa từng xuống vườn (`Character.Garden == nil`) thì không rơi hạt vườn (không gửi thư, không tạo vườn).
4. **Cơ chế bảng rơi:** thêm loại entry mới, ví dụ `{ "garden_seed": {"window": 3}, "chance_ppm": 20000, "qty": [1,1], "foe_level_min": 1 }`, quay bằng RNG của trận như các entry khác (không quay khi bắt, thua, chạy, hòa, đấu trường). Validator `validateDrops` phải kiểm: `window` ≥ 0, `chance_ppm` hợp lệ, có ít nhất một cây trong roster cho mọi cấp quái trong khoảng entry áp dụng. Server từ chối khởi động nếu sai.
5. **Gắn vào map/loài:** gắn bảng cho các map có quái chiến đấu (xem `data/drops/drops.json` `maps`, và các map P01/P12 có quái) với `foe_level_min/max` theo cấp quái thực tế của map; không gắn cho phòng bí mật hay boss nếu thiết kế P19 cấm.
6. **Hiển thị:** kết quả trận có dòng "Nhận hạt <tên cây>" cùng các đồ rơi khác; không gửi bảng rơi/tỉ lệ cho client (giữ nguyên quy ước). Client vườn không cần sửa (tự đọc `seeds`).

## Kiểm
- Test Go: tỉ lệ ≈ `chance_ppm` trên số lần quay lớn; cấp hạt luôn trong cửa sổ; không rơi khi bắt/thua/arena; `Garden == nil` thì không rơi; kho đầy `stack_max` thì cắt trần.
- Test validator: bảng sai (window âm, cây không tồn tại, cấp quái không có cây) làm server từ chối khởi động.
- Giữ nguyên hành vi rơi hiện có (bản vẽ, đồ cường hóa); cập nhật `data/drops/README.md`, `P19-design.md` (§5.3, §8) và `docs/garden/DECISIONS.md` (G27).
- Không sửa `data/garden/*` (sinh bởi `tools/garden/garden_balance.py`) trừ khi cần thêm trường; nếu cần, sửa script và chạy lại.

## Không làm
Không đổi luật vườn (chín, tưới, sâu, đơn hàng); không thêm nguồn Tinh Thạch; không để hạt giao dịch được trước khi có hệ thống giao dịch (P08).
