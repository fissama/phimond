# phimond-admin — cấp quà vào hòm thư (P19, D34)

Công cụ dòng lệnh tối thiểu để owner (hoặc agent vận hành) gửi vật phẩm, vàng, Tinh Thạch, pet vào **hòm thư** của một nhân vật. Không có back office ở bản này; back office sau sẽ gọi cùng hàm `persistence.GrantMail`.

## An toàn

- **Mặc định chạy thử**: chỉ in người nhận và đính kèm. Phải thêm `--apply` mới gửi.
- Mỗi lệnh có `grant id` (tự sinh nếu thiếu, in ra). Chạy lại cùng `--grant-id` **không gửi lần hai** (khóa `admin:<grant-id>` duy nhất).
- `--reason` và `--operator` bắt buộc; ghi vào bảng `admin_grants` cùng transaction với thư.
- Chỉ vật phẩm có nguồn `admin` trong `data/items/items.json` mới gửi được.
- Trần mỗi lệnh: Tinh Thạch 1.000, vàng 100.000, mỗi vật phẩm 999, 3 pet. Vượt trần cần `--force`.
- Chỉ thêm dòng thư; không sửa dữ liệu nhân vật, nên người chơi đang online vẫn an toàn. Người chơi tự bấm Nhận trong game (Menu → Hòm thư).
- Không gửi đồ cho người chơi thật khi đang thử nghiệm: dùng tài khoản test `p00_*`.

## Chạy

Cùng biến môi trường MySQL như server (`MYSQL_HOST`, `MYSQL_PORT`, `MYSQL_USER`, `MYSQL_PASSWORD`, `MYSQL_DATABASE`/`GAME_DB_NAME`, `MYSQL_TLS`…) và `GAME_DATA_DIR` (mặc định `../../data`). Không in mật khẩu ra log.

```sh
cd apps/game-server && go build -o /tmp/phimond-admin ./cmd/admin
# Trong image server: /usr/local/bin/phimond-admin (GAME_DATA_DIR=/data đã đặt sẵn)

# Chạy thử rồi gửi thật
phimond-admin grant --account p00_test --slot 0 --item potion=10 --crystals 20 \
  --reason "Bồi thường lỗi 2026-12-02" --operator owner --grant-id comp_20261202_p00test
phimond-admin grant --account p00_test --slot 0 --item potion=10 --crystals 20 \
  --reason "Bồi thường lỗi 2026-12-02" --operator owner --grant-id comp_20261202_p00test --apply

# Tặng pet (tạo lúc người chơi nhận thư)
phimond-admin grant --character <id> --pet species_0071:1 --reason "Quà" --operator owner --apply

# Hàng loạt: file JSON là mảng, mỗi mục bắt buộc grant_id
phimond-admin grant --file grants.json --operator owner          # chạy thử
phimond-admin grant --file grants.json --operator owner --apply

# Xem hòm thư
phimond-admin mail --account p00_test --slot 0
```

`grants.json`:

```json
[{ "grant_id": "ev_20261201_a", "account": "p00_test", "slot": 0, "items": {"potion": 5}, "crystals": 10, "reason": "Quà ra mắt" }]
```
