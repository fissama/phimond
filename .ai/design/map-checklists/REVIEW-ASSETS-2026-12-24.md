# Claude duyệt đợt CODEX-ASSETS-2026-12-23 (137 dòng)

Gate 137/137, không trùng ảnh, đúng cỡ. Claude xem từng ảnh ngày 2026-12-24.

**Vào game đợt này** (`art/src/hd2d/batch-22-beach`): cổng vỏ sò, 6 decal, mốc Bờ Tây và Vực Hải Lam, nền trận Bãi biển và Sa Mạc.
**Đã vào game từ B4** (`batch-20-regions`): 68 ảnh cho tháp, mê cung, bang hội, đấu trường, bí cảnh, đồng cỏ.

**Cần vẽ lại (6), không ảnh nào đang chặn map:**

| Order | Ảnh | Lỗi |
|---|---|---|
| 49 | guild-backdrop-near | nhà lơ lửng: dưới chân còn dải trời xanh và vệt đen |
| 20 | city-roofline-mid | trời đen đặc thay vì trong suốt, lộ mép nối |
| 23, 24, 25 | tower-backdrop-mid / near / far-01 | lộ vạch nối dọc khi lặp; đang dùng trong tháp |
| 108 | arena2-backdrop-mid | vệt đen ở mép trên; đang dùng cho đấu trường (chưa mở) |

**Không dùng:** 72, 73, 74 (vụn quá thưa, gần như không thấy ở cỡ game), 84 (điểm ảnh to hơn hẳn các vật cùng kit), 13 (che kín trời, bản cũ hợp hơn), 21, 22 (sư tử cũ đẹp hơn).
**Để kho:** cổng tắt, dấu đích, FX và viền rời: engine tự làm. 01 (tiền cảnh biển) đạt, chưa có chỗ dùng. 15 (bia Ngã Tư) đã đặt làm mốc Hành Lang Rêu Biếc.

## Vẽ lại lượt 2 (Codex, `assets-2026-12-24-r01`) — duyệt 2026-12-24

| Order | Kết quả |
|---|---|
| 23, 24, 25 | Đạt, đã thay vào game |
| 108 | Đạt sau khi cắt còn 794 px đúng 4 nhịp cột (chỗ nối cũ có một vòm chồng mờ), đã thay vào game |
| 49 | Hết lỗi nhà lơ lửng; còn vệt xanh nhỏ trên mái ở chỗ nối. Để kho, chưa map nào dùng |
| 20 | Không dùng: ảnh là nguyên mặt tiền, bản mái nhà xa đang có trong game hợp hơn. Đóng, không vẽ nữa |
