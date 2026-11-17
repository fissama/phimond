# Bảng rơi (P19c, D31)

`drops.json`: `tables` (id → `entries`), `maps` (map id → danh sách bảng), `species` (loài → danh sách bảng). Mỗi quái **bị hạ** (không tính quái bị bắt) quay mọi entry của bảng gắn với map hiện tại và với loài của nó, bằng RNG của trận.

Entry: `item`, `chance_ppm` (phần triệu, 0–1.000.000), `qty` `[min, max]`, tùy chọn `foe_species`, `foe_level_min`, `foe_level_max`.

Server **từ chối khởi động** nếu bảng rơi có: item không có nguồn `drop`; thuốc/seal/nguyên liệu/chia EXP/nhân EXP/mở rộng/vật liệu thần thú/reroll/tiện ích/đồ nhiệm vụ; **bản vẽ 5★ hoặc thần thú** (D23/D30). Tinh Thạch không phải item nên không thể rơi.

Thua, chạy, hòa, đấu trường: không rơi. Đồ rơi không vừa túi gộp vào một thư "Đồ chờ do túi đầy".

Hiện để trống: bản vẽ 1★–4★ (P20 chốt loài/tỉ lệ), hạt giống/sâu vườn (P16), cường hoá trang bị 4★/5★ ở phòng bí mật (P14) sẽ thêm vào đây khi các phase đó có catalog. Bảng rơi không gửi cho client.
