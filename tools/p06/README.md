# Đo tải thế giới chung (P06)

Hai công cụ, đều đi qua đúng giao thức WebSocket công khai:

| Công cụ | Dùng khi |
|---|---|
| `presence_load.mjs` | Thử nhanh việc thấy nhau và chat với máy chủ thử (dữ liệu trong bộ nhớ) |
| `apps/game-server/cmd/loadtest` | Đo đủ: đi, đánh trận, mua bán, chat trên MySQL thật, mạng chậm, rớt mạng; đối chiếu vàng và đồ với database khi xong |

`loadtest` tự tạo tài khoản thẳng trong database, nên **chỉ chạy khi tên database bắt đầu bằng `phimond_load`**. Không bao giờ trỏ vào database của người chơi.

## Chạy

Từ `apps/game-server`, với một MySQL riêng để thử:

```bash
export MYSQL_HOST=127.0.0.1 MYSQL_USER=... MYSQL_PASSWORD=... MYSQL_DATABASE=phimond_load
go run ./cmd/server -migrate
GAME_ADDR=127.0.0.1:8290 GAME_PRESENCE=1 GAME_METRICS=1 go run ./cmd/server > /tmp/srv.log 2>&1 &

go run ./cmd/loadtest -server 127.0.0.1:8290 -log /tmp/srv.log -users 50 -profile mixed -for 2m
```

| Tham số | Ý nghĩa |
|---|---|
| `-profile hot` | Cả nhóm đi lại trong một map, 10 người đánh trận tại đó |
| `-profile mixed` | 40% đi, 40% đánh trận, 20% mua bán và đổi đội hình |
| `-profile battle` | Ai cũng đánh trận |
| `-rtt 150ms -jitter 30ms` | Mạng giả lập; `-rtt 0` để tắt |
| `-reconnect 10` | 10 người cứ khoảng 20 giây lại rớt mạng rồi vào lại |
| `-slow 3` | Thêm 3 kết nối đứng yên và không đọc tin |
| `-pid <số>` | Đo CPU và RAM của máy chủ (chỉ Linux, cùng máy) |

Ngâm hai giờ theo gate P06: `-users 50 -reconnect 5 -for 2h`. Nên chạy `loadtest` ở máy khác với máy chủ để không tranh CPU.

## Đọc kết quả

- `loi` phải bằng 0, `sai_so_sach` phải rỗng.
- `tu_choi_dung_luat` không phải lỗi: quái vừa bị người khác giành, linh thú đang bị trói.
- `tra_loi_ms` đã gồm mạng giả lập. `server.xu_ly` là thời gian máy chủ tự xử lý.
- `checkpoint_age` khoảng 2 giây là đúng thiết kế: vị trí đi lại được gom và lưu 2 giây một lần.
