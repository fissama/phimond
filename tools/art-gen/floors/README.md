# Bộ vẽ sàn và viền bằng code (Claude)

Owner chốt 2026-12-22: Claude vẽ **sàn + viền** bằng code; Codex vẽ mốc map, vật trang trí, cây lá, nền xa.

- `mat.py`: lớp vật liệu sàn (phiến đá, gạch, ô, vảy, phân tầng, cuội, rêu, cỏ, lá, nứt). Lưới 256×256 lặp 4 cạnh, phóng nearest ×2 thành 512×512; đèn trên-trái; 33–48 màu.
- `edge.c` + `edges.py`: viền 512×128 dựng khối đá 3D (raymarch), lặp ngang, alpha nhị phân, lề 8 px. Kiểu 0 = bờ đá, 1 = đống đá, 2 = gờ đất thấp.
- `kits6.py`, `kits7.py`: sàn, mặt vách, mặt bờ dùng thật trong game cho Sa Mạc + Bãi biển và Mỏm Đá Gió (chép vào `art/src/hd2d/region-floors`).
- `kits1..5.py`: công thức từng asset (seed + bảng màu). Đổi màu hay mật độ thì sửa ở đây.
- `run.py <kits1|2|3|4|5> [lọc tên]`: vẽ ra `/tmp/art/fl/` và bảng xem `/tmp/art/<kit>.png`.
- `qa.py /tmp/art/fl`: đo số màu, alpha, mép nối, tương quan giữa các sàn. `scene.py`: thử góc camera game.

Cần Python 3 (numpy, scipy, Pillow; `scene.py` thêm opencv) và một trình biên dịch C. Chạy trong thư mục này:

    mkdir -p /tmp/art && for k in 1 2 3 4 5; do python3 run.py kits$k; done && python3 qa.py /tmp/art/fl
