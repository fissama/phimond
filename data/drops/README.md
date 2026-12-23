# Bảng rơi (P19c, D31)

`drops.json`: `garden_seed_max_per_battle` (trần hạt vườn mỗi trận), `tables` (id → `entries`), `maps` (map id → danh sách bảng), `species` (loài → danh sách bảng). Mỗi quái **bị hạ** (không tính quái bị bắt) quay mọi entry của bảng gắn với map hiện tại và với loài của nó, bằng RNG của trận.

Entry: `item`, `chance_ppm` (phần triệu, 0–1.000.000), `qty` `[min, max]`, tùy chọn `foe_species`, `foe_level_min`, `foe_level_max`.

**Entry hạt vườn (G27):** thay `item` bằng `"garden_seed": {"window": W}`. Quái cấp L rơi hạt một cây ở `data/garden/crops.json` có `unlock_level` trong `[L−W, L]` (chọn đều bằng RNG của trận; cửa sổ rỗng thì dùng cây gần nhất bên dưới; không bao giờ vượt cấp quái). Hạt cộng thẳng vào `Character.Garden.Seeds` (cắt ở `rules.stack_max`), **không** vào túi, không gửi thư; nhân vật chưa có vườn (`Garden == nil`) không nhận và không bị tạo vườn. Không rơi khi bắt, thua, chạy, hòa, đấu trường. Tối đa `garden_seed_max_per_battle` hạt/trận. Kết quả trận có dòng "Hạt <tên cây> ×N". Hiện: 2% (`20000` ppm), 1 hạt, cửa sổ 3, cho Bìa Rừng (Lv1–5) và Rừng Sâu (Lv5–10); tỉ lệ để chỉnh trong dữ liệu.

Server **từ chối khởi động** nếu bảng rơi có: item không có nguồn `drop`; thuốc/seal/nguyên liệu/chia EXP/nhân EXP/mở rộng/vật liệu thần thú/reroll/tiện ích/đồ nhiệm vụ; **bản vẽ 5★ hoặc thần thú** (D23/D30). Entry hạt vườn bị từ chối nếu: `window` ngoài 0–100, thiếu `foe_level_min/max` hợp lệ, thiếu `garden_seed_max_per_battle` ≥ 1, không có vườn, hoặc có cấp quái trong khoảng không có cây nào để rơi. Tinh Thạch không phải item nên không thể rơi.

Thua, chạy, hòa, đấu trường: không rơi. Đồ rơi không vừa túi gộp vào một thư "Đồ chờ do túi đầy".

**Entry bản vẽ ngẫu nhiên (P20):** thay `item` bằng `"blueprint_star": N` (1–4). Trúng thì ra đều một loài thường N★, không phụ thuộc loài hay tộc của quái. Sao phải đúng nhóm map: field Lv1–40 rơi 1★, field Lv41–60 rơi 2★ (server chặn khi khởi động; tháp và mật thất thêm khi dựng map). Bảng `blueprint_1` dùng chung cho 11 map đang chạy: 1,5% (`15000` ppm). Tỉ lệ các nhóm sau: `.ai/plan/phases/P20-recipe/P20-scope.md` §2.

**Nguyên liệu rèn (P19e E3):** bảng `forge_t1` (bậc 1, quái Lv1–20). Bản vẽ 5★/thần thú và nguyên liệu/đá bậc 4–5 bán vàng bị validator từ chối. Sâu vườn, cường hoá trang bị 4★/5★ ở phòng bí mật thêm vào đây khi có catalog. Bảng rơi không gửi cho client.
