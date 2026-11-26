# P19 — Checklist chơi thử (owner, khoảng 20–30 phút)

Ngày: 2026-11-18. Mục đích: kiểm tra P19a–d bằng tay trước khi push `main`. Ghi kết quả vào cột cuối, lỗi nào thì chụp màn hình và ghi bước bị lỗi; agent sẽ chép vào `P19-review.md` và viết `P19-closure.md`.

## 0. Chuẩn bị (chạy trên Mac)

> **Đừng chạy thử P19 trên database Aiven `phimond_reconstruction`** nếu đó cũng là database của bản đang chạy: `-migrate` sẽ áp migration 004 lên đó trước khi phát hành. Dùng MySQL cục bộ như dưới.

```sh
# 0.1 Kiểm tra tự động
sh tools/check.sh
cd apps/client && npm run e2e && cd ../..

# 0.2 MySQL 8 cục bộ (Docker Desktop) — cũng là lần thử đầu trên MySQL 8
docker run -d --name phimond-p19 -e MYSQL_ROOT_PASSWORD=p19local -p 3307:3306 mysql:8.0

# 0.3 Biến môi trường dùng chung (mật khẩu cục bộ, không phải prod)
export MYSQL_HOST=127.0.0.1 MYSQL_PORT=3307 MYSQL_USER=root MYSQL_PASSWORD=p19local \
       MYSQL_DATABASE=phimond_p19 MYSQL_TLS=false GAME_DATA_DIR=../../data

# 0.4 Build, tạo schema (001–004), chạy server
cd apps/game-server
go build -o /tmp/phimond-server ./cmd/server && go build -o /tmp/phimond-admin ./cmd/admin
/tmp/phimond-server -migrate                       # đợi khoảng 20 giây cho MySQL khởi động xong
GAME_ADDR=127.0.0.1:8090 /tmp/phimond-server > /tmp/p19-serve.log 2>&1 &
curl http://127.0.0.1:8090/healthz

# 0.5 Client
cd ../client && npm run dev                        # mở http://localhost:5180
```

Đăng ký tài khoản `p00_p19test`, tạo nhân vật ở ô 0, đi hết đoạn hướng dẫn đầu.

## 1. Túi đồ và quầy NPC (P19a)

| # | Làm gì | Kỳ vọng | Kết quả |
|---|---|---|---|
| 1.1 | Mở Túi đồ | Thấy “x/48 ô”, mỗi vật phẩm có viền màu độ hiếm | |
| 1.2 | Nói chuyện NPC bán hàng Bìa Rừng | Chỉ bán Bùa phong ấn và Thuốc | |
| 1.3 | Sang Thương Phố, mở NPC bán hàng | Có thêm Ẩn dược (ether) | |
| 1.4 | Phòng thú cưng | Bán nguyên liệu dung hợp (không còn bán Bùa Đồng Tâm bằng vàng) | |
| 1.5 | Mua 5 Thuốc, rồi bán lại 2 Thuốc ở quầy | Vàng cộng lại khoảng 25% giá mua, số Thuốc giảm đúng | |
| 1.6 | Bỏ 1 vật phẩm trong túi | Có hỏi xác nhận; bấm Hủy thì không mất | |
| 1.7 | Thử bán một vật phẩm khóa (mua từ Tiệm Tinh Thạch ở mục 3) | Không có nút bán / bị từ chối | |
| 1.8 | Thoát hẳn, đăng nhập lại | Túi, vàng giữ nguyên | |

## 2. Hòm thư (P19b)

Mở terminal mới, cùng biến môi trường ở 0.3:

```sh
cd apps/game-server
/tmp/phimond-admin grant --account p00_p19test --slot 0 --crystals 200 --item potion=3 \
  --item exp_share_30=1 --reason "Thử P19" --operator owner --grant-id p19_test_1            # chạy thử: chỉ in
/tmp/phimond-admin grant --account p00_p19test --slot 0 --crystals 200 --item potion=3 \
  --item exp_share_30=1 --reason "Thử P19" --operator owner --grant-id p19_test_1 --apply    # gửi thật
```

| # | Làm gì | Kỳ vọng | Kết quả |
|---|---|---|---|
| 2.1 | Sau lệnh chạy thử, xem game | Chưa có thư | |
| 2.2 | Sau lệnh `--apply` | Chấm đỏ báo thư trên HUD (có thể cần mở lại Túi đồ) | |
| 2.3 | Túi đồ → Hòm thư → Nhận | Có 200 Tinh Thạch, thêm 3 Thuốc và 1 Bùa Đồng Tâm 30′, thư chuyển sang đã nhận | |
| 2.4 | Chạy lại đúng lệnh `--apply` ở trên | CLI báo đã gửi rồi; game không có thư thứ hai | |
| 2.5 | Gửi thư thứ 2 (đổi `--grant-id p19_test_2`), bấm Nhận tất cả liên tục 2–3 lần | Chỉ nhận một lần | |
| 2.6 | `/tmp/phimond-admin mail --account p00_p19test --slot 0` | Liệt kê đúng các thư, trạng thái đã nhận | |

## 3. Tiệm Tinh Thạch, chia EXP, nhân EXP (P19c)

| # | Làm gì | Kỳ vọng | Kết quả |
|---|---|---|---|
| 3.1 | Túi đồ → Tiệm Tinh Thạch | 5 món: Bùa Đồng Tâm 30′ (8), Bùa Đồng Tâm 120′ (20), Song Tinh Đan (30), Tam Tinh Đan (50), Túi Càn Khôn (40) | |
| 3.2 | Mua Túi Càn Khôn, dùng | Túi thành x/56 ô, Tinh Thạch trừ 40 | |
| 3.3 | Có 3 pet trong đội (bắt thêm nếu cần), dùng Bùa Đồng Tâm 30′ (nhận từ thư ở 2.3) | Dòng hiệu ứng hiện thời gian còn lại | |
| 3.4 | Đánh thắng 1 trận | Cả 2 pet dự bị cũng nhận EXP bằng pet chính; nhật ký trận ghi chia EXP | |
| 3.5 | Đứng yên ngoài game 2 phút (thoát hẳn), vào lại | Thời gian còn lại gần như không giảm (chỉ tính khi online) | |
| 3.6 | Dùng Song Tinh Đan, đánh 1 trận | EXP gấp 2; **vàng không gấp** | |
| 3.7 | Dùng tiếp Tam Tinh Đan | Hiện Tam Tinh Đan đang chạy, Song Tinh Đan tạm dừng; EXP gấp 3, không phải gấp 5–6 | |
| 3.8 | Thử bán Bùa Đồng Tâm 120′ ở quầy NPC | Bị từ chối (vật phẩm khóa) | |

## 4. Kiểm tra cuối

| # | Làm gì | Kỳ vọng | Kết quả |
|---|---|---|---|
| 4.1 | Từ thư mục gốc repo: `python3 tools/p19/economy_report.py` (cùng biến môi trường; cần lệnh `mysql` trên Mac, không có thì bỏ qua) | Thấy 200 Tinh Thạch vào từ admin, số Tinh Thạch đã tiêu khớp các lần mua | |
| 4.2 | `grep -i "panic\|error" /tmp/p19-serve.log` | Không có panic | |
| 4.3 | Cảm nhận: túi, quầy, hòm thư có dễ hiểu không? Giá có quá rẻ/đắt? | Ghi nhận xét tự do | |

## Dọn dẹp

```sh
lsof -iTCP:8090 -sTCP:LISTEN -n -P | awk 'NR>1 {print $2}' | xargs -I{} kill {}
docker rm -f phimond-p19
```

Sau khi xong: gửi lại file này (đã điền cột Kết quả) cho agent. Nếu tất cả đạt, còn lại: truy vấn chỉ đọc `crystals <> 0` trên prod, sao lưu MySQL, rồi owner ra lệnh push.
