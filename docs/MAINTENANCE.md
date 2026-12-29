# Cập nhật game và bảo trì

Owner chốt 2026-12-29: **không làm zero downtime, cập nhật theo hướng bảo trì.** Nhân vật đang chơi, bãi quái và chat nằm trong bộ nhớ một server, hai server cùng ghi một nhân vật sẽ mất đồ.

## Chọn cách cập nhật

| Loại | Khi nào | Cách làm |
|---|---|---|
| **A. Chỉ web/ảnh** | Không đổi server | `rollout` phần `web`. Người đang chơi thấy "Game có bản mới, Tải lại" |
| **B. Server thường** | Không có migration, không đổi cách lưu nhân vật | Báo trước 5–10 phút bằng `soon`, `rollout`, rồi `open` |
| **C. Bảo trì đầy đủ** | Có migration, đổi cách lưu nhân vật, đổi hạ tầng | Quy trình bên dưới |

## Người chơi thấy gì

| Lúc | Thấy |
|---|---|
| Đã báo trước | Dải trên đầu màn hình có giờ và đếm ngược, kể cả ở màn đăng nhập. Nhắc lại ở mốc 10, 5, 1 phút, kèm dòng ở chat |
| Phút cuối | Dải đỏ. Không mở trận mới; trận đang đánh vẫn đánh tiếp |
| Tới giờ | Nhân vật được lưu, chuyển sang màn "Game đang bảo trì" có giờ dự kiến mở. Không ai đăng nhập, đăng ký hay đổi tài khoản được |
| Mở lại | Trang tự tải bản mới và vào lại đúng nhân vật. Trận dở còn nguyên |

Quá giờ dự kiến thì cửa vẫn đóng, chỉ mở khi có lệnh `open`.

## Lệnh

Chạy trên `philand-01`, trong thư mục có hai file `tools/ops/*.sh`:

```sh
./maintenance.sh soon  --at '2027-01-06 02:00' --minutes 30 --message 'Cập nhật v1.3.0' --testers phi_test
./maintenance.sh close --minutes 30 --testers phi_test   # đóng ngay
./maintenance.sh open
./maintenance.sh status                                  # các pod đã nhận lệnh chưa
```

- Mỗi lệnh ghi đè toàn bộ lệnh trước, nên phải ghi lại `--testers` mỗi lần. Muốn dời giờ mở thì chạy lại `close` với `--minutes` mới.
- Pod nhận lệnh sau khoảng 1–2 phút, nên `soon` bắt báo trước ít nhất 5 phút.
- **Tài khoản thử** vào bằng `https://play.philand.io.vn/?thu` khi cửa đang đóng.

## Quy trình bảo trì đầy đủ (loại C)

| Lúc | Việc |
|---|---|
| Trước 24 giờ | Bấm `release` để chốt bản. `soon --at … --testers …`. Đăng ở kênh cộng đồng |
| Tới giờ | Cửa tự đóng. `status` phải hiện `đã đóng cửa, còn 0 kết nối` |
| +2 phút | Sao lưu database, kiểm file (lệnh ở [RELEASE-v1.2.0.md](RELEASE-v1.2.0.md), bước C4) |
| +5 | `./migrate.sh vX.Y.Z` |
| +7 | `rollout` cả hai, đánh dấu ô database. **Cửa vẫn đóng** |
| +10 | Vào `?thu` kiểm: nhân vật cũ đủ đồ, một trận, thư, vườn, iPhone |
| Đạt | `open` |
| Không đạt | Khôi phục bản sao lưu, `rollout` số bản cũ, `open`. **Người chơi không mất gì** |

Các mốc phút là dự kiến, chưa diễn tập trên homelab.

## Cách hoạt động

- `maintenance.sh` ghi ConfigMap `phimond-status`. Nó cố ý không nằm trong `phimond-infra`, nếu không ArgoCD kéo nó về giá trị cũ.
- Web phục vụ phần công khai ở `/status.json`, sống cả khi server tắt. Server đọc `GAME_STATUS_FILE` mỗi giây (`apps/game-server/internal/transport/gate.go`), báo bằng tin `maintenance` rồi đóng kết nối (mã `4503`) và chặn mọi đường API có thể ghi dữ liệu.
- Không có file thì mở cửa. File hỏng thì giữ trạng thái gần nhất.
- Client (`apps/client/src/state/gate.ts`) hỏi mỗi 60 giây, 20 giây khi sắp bảo trì, 15 giây khi đang đóng, và so `/version.json` để biết có bản mới.
- Test: `gate_test.go`, `gate.test.ts`, `maintenance.spec.ts`.
