# Bảng rơi (P19c, D31)

`drops.json`: `garden_seed_max_per_battle` (trần hạt vườn mỗi trận), `tables` (id → `entries`), `maps` (map id → danh sách bảng), `species` (loài → danh sách bảng). Mỗi quái **bị hạ** (không tính quái bị bắt) quay mọi entry của bảng gắn với map hiện tại và với loài của nó, bằng RNG của trận.

Entry: `item`, `chance_ppm` (phần triệu, 0–1.000.000), `qty` `[min, max]`, tùy chọn `foe_species`, `foe_level_min`, `foe_level_max`.

**Entry hạt vườn (G27):** thay `item` bằng `"garden_seed": {"window": W}`. Quái cấp L rơi hạt một cây ở `data/garden/crops.json` có `unlock_level` trong `[L−W, L]` (chọn đều bằng RNG của trận; cửa sổ rỗng thì dùng cây gần nhất bên dưới; không bao giờ vượt cấp quái). Hạt cộng thẳng vào `Character.Garden.Seeds` (cắt ở `rules.stack_max`), **không** vào túi, không gửi thư; nhân vật chưa có vườn (`Garden == nil`) không nhận và không bị tạo vườn. Không rơi khi bắt, thua, chạy, hòa, đấu trường. Tối đa `garden_seed_max_per_battle` hạt/trận. Kết quả trận có dòng "Hạt <tên cây> ×N". Hiện: 2% (`20000` ppm), 1 hạt, cửa sổ 3, cho Bìa Rừng (Lv1–5) và Rừng Sâu (Lv5–10); tỉ lệ để chỉnh trong dữ liệu.

Server **từ chối khởi động** nếu bảng rơi có: item không có nguồn `drop`; thuốc/seal/nguyên liệu/chia EXP/nhân EXP/mở rộng/vật liệu thần thú/reroll/tiện ích/đồ nhiệm vụ; **bản vẽ 5★ hoặc thần thú** (D23/D30). Entry hạt vườn bị từ chối nếu: `window` ngoài 0–100, thiếu `foe_level_min/max` hợp lệ, thiếu `garden_seed_max_per_battle` ≥ 1, không có vườn, hoặc có cấp quái trong khoảng không có cây nào để rơi. Tinh Thạch không phải item nên không thể rơi.

Thua, chạy, hòa, đấu trường: không rơi. Đồ rơi không vừa túi gộp vào một thư "Đồ chờ do túi đầy".

Hiện để trống: bản vẽ 1★–4★ (P20 chốt loài/tỉ lệ), sâu vườn, cường hoá trang bị 4★/5★ ở phòng bí mật (P14) sẽ thêm vào đây khi các phase đó có catalog. Bảng rơi không gửi cho client.

**Bản vẽ, nguyên liệu rèn (P19e E2/E3):** bảng `bp_<map>` (bản vẽ loài thường ≤ 4★ xuất hiện ở map) và `forge_t1` (nguyên liệu bậc 1, quái Lv1–20) đều **tỉ lệ 0** tới khi P20 (học công thức) / P14 (rèn) mở; chỉ cần sửa `chance_ppm`. Bản vẽ 5★/thần thú và nguyên liệu/đá bậc 4–5 bán vàng bị validator từ chối.
