# Cập nhật game và chế độ bảo trì

Lập 2026-12-29. **Thiết kế, chưa code.** Đi cùng [RELEASE-PROCESS.md](RELEASE-PROCESS.md) và [RELEASE-v1.2.0.md](RELEASE-v1.2.0.md).

## 1. Có làm được zero downtime không?

Hiện trạng (đọc code và đo 2026-12-29):

- Server tắt và mở lại mất khoảng 0,05 giây (đo ở sandbox, chưa có người chơi đang nối). Khi tắt, server ghi hết dữ liệu đang giữ.
- Phiên đăng nhập và trận đang đánh nằm trong database, nên khởi động lại không bắt đăng nhập lại.
- Client đã tự nối lại, chờ tăng dần tới 30 giây.
- Web chạy 2 pod thay nhau, nên cập nhật web không làm gián đoạn.
- Phần chậm là Kubernetes: tắt pod cũ, tải image, chờ `readinessProbe` (5 giây). Ước tính 10–30 giây, chưa đo trên homelab.

| Cách | Người chơi thấy | Đánh giá |
|---|---|---|
| Hai server chạy song song, chuyển dần | Không gián đoạn | **Chưa nên.** Nhân vật đang chơi, bãi quái chung, chat nằm trong bộ nhớ một tiến trình. Hai server cùng ghi một nhân vật là mất đồ. Phải viết lại lớp trạng thái |
| **Khởi động lại nhanh** | Chữ "Đang kết nối…" vài chục giây rồi chơi tiếp | **Dùng cho đa số bản cập nhật** |
| **Bảo trì có báo trước** | Đếm ngược, rồi màn bảo trì | **Dùng khi đổi dữ liệu lớn** |

## 2. Ba loại cập nhật

| Loại | Khi nào | Cách làm |
|---|---|---|
| **A. Chỉ web/ảnh** | Không đổi server | Không báo trước. Client hiện nút "Có bản mới, tải lại" |
| **B. Server thường** | Không có migration, hoặc migration chỉ thêm bảng/cột | Báo trước 5 phút, khởi động lại nhanh |
| **C. Bảo trì** | Đổi cách lưu nhân vật, migration sửa dữ liệu, đổi hạ tầng | Báo trước, đóng cửa, sao lưu, kiểm thử, mở cửa |

`v1.2.0` là loại C: gộp hơn một tháng thay đổi và save đã nâng thì không lùi được.

## 3. Chế độ bảo trì

### Người chơi thấy gì

| Lúc | Trong game | Người chưa đăng nhập |
|---|---|---|
| Từ khi đặt lịch | Dải thông báo trên đầu: "Bảo trì lúc 02:00, dự kiến 30 phút" | Cùng thông báo, vẫn vào được |
| Còn 10, 5, 1 phút | Thêm một dòng ở chat hệ thống, đồng hồ đếm ngược | Như trên |
| Còn 1 phút | Không mở trận mới; trận đang đánh vẫn đánh tiếp | Không vào được nữa |
| Tới giờ | Lưu nhân vật, đưa về màn bảo trì | Màn bảo trì: lý do, giờ dự kiến mở, tự kiểm lại mỗi 20 giây |
| Mở lại | Màn bảo trì tự tải bản mới. Trận dở còn nguyên | Vào bình thường |

### Cách hoạt động

Một nguồn duy nhất: ConfigMap `phimond-status`, chứa file `status.json`:

```json
{ "state": "soon", "starts_at": "2027-01-05T19:00:00Z", "ends_at": "2027-01-05T19:30:00Z",
  "message": "Cập nhật v1.2.0", "testers": ["tai_khoan_test"], "min_client": "1.2.0" }
```

`state` là `open`, `soon` hoặc `closed`. Không có file thì coi như `open`, nên lỗi cấu hình không tự đóng game.

- **Web (nginx)** trả file này ở `/status.json` nhưng **bỏ trường `testers`**: công cụ ghi hai file, `public.json` cho web và `status.json` cho server. Web vẫn sống khi server tắt, nên người chơi luôn thấy màn bảo trì thay vì lỗi kết nối.
- **Server** đọc lại file mỗi 5 giây: gửi thông báo qua WebSocket, chặn trận mới ở phút cuối. Tới giờ thì lưu, đóng kết nối bằng mã riêng `4503` và từ chối đăng nhập, đăng ký, chọn nhân vật. Chỉ tài khoản trong `testers` được vào.
- **Client** gửi kèm phiên bản. Thấp hơn `min_client` thì server báo "Có bản mới, hãy tải lại trang". Hiện chưa có bước này, nên tab mở sẵn có thể chạy code cũ với server mới.
- ConfigMap **không nằm trong `phimond-infra`**, nếu không ArgoCD sẽ kéo nó về giá trị cũ. Kubernetes cần tới khoảng 1–2 phút để đưa giá trị mới vào pod, nên đặt lịch trước ít nhất 5 phút.

**Điểm lợi nhất là `testers`:** owner vào kiểm bản mới khi cửa còn đóng. Có lỗi thì lùi mà không ai mất tiến độ.

### Lệnh vận hành

Script `tools/ops/maintenance.sh`, chạy trên `philand-01`:

```sh
maintenance.sh soon  --at '2027-01-06 02:00' --minutes 30 --message 'Cập nhật v1.2.0'
maintenance.sh close --testers phi_test      # đóng ngay
maintenance.sh open
maintenance.sh status
```

## 4. Quy trình một lần bảo trì (loại C)

| Giờ | Việc |
|---|---|
| Trước 24 giờ | `soon`. Đăng thông báo ở kênh cộng đồng |
| Trước 1 giờ | Image mới đã nằm trên Harbor. Tạm dừng ArgoCD |
| T | Cửa tự đóng. Xem log: không còn người chơi, dữ liệu đã ghi |
| T+2 phút | Tắt server, sao lưu DB, kiểm file |
| T+5 | Chạy migration |
| T+7 | Server mới lên, **cửa vẫn đóng**. Tài khoản test kiểm: nhân vật cũ đủ đồ, một trận, thư, vườn, iPhone |
| T+20 | Đạt thì `open`. Không đạt thì khôi phục dump, lên lại bản cũ, `open`. **Không ai mất tiến độ** |
| T+30 | Theo dõi log. Chậm giờ thì sửa `ends_at` để người chơi thấy giờ mới |

Các mốc phút là dự kiến, chưa diễn tập trên homelab.

## 5. Áp dụng cho v1.2.0

Bản đang chạy `v1.1.1` chưa có tính năng này, nên lần đầu:

- **Không báo trong game được.** Phải báo ở kênh ngoài (nhóm, fanpage).
- **Vẫn có màn bảo trì và chặn đăng nhập**, nếu đưa tính năng vào `v1.2.0` trước khi phát hành. Đổi thứ tự bước C của [RELEASE-v1.2.0.md](RELEASE-v1.2.0.md): đặt `closed` → đưa **web** mới lên trước để hiện màn bảo trì → tắt server → sao lưu → migrate → đưa server mới lên → kiểm bằng tài khoản test → `open`.
- Người đang mở tab bản cũ sẽ thấy "Mất kết nối" tới khi tải lại trang.

## 6. Việc phải làm

| # | Việc | Nơi |
|---|---|---|
| M1 | Đọc `status.json`, chặn đăng nhập, đóng kết nối `4503`, cho `testers` vào | Server |
| M2 | Màn bảo trì, dải báo trước, đếm ngược, nút "Có bản mới" | Client |
| M3 | Gửi và kiểm phiên bản client | Client, server |
| M4 | `location = /status.json`, gắn ConfigMap (tuỳ chọn) vào hai deployment | `deploy/web`, `phimond-infra` |
| M5 | `maintenance.sh` | `tools/ops` |
| M6 | Test: đóng giữa trận rồi mở lại, tester vào được, file hỏng, giờ lệch múi | Go, e2e |
| M7 | Giảm thời gian loại B: `readinessProbe` 1 giây, tải image trước khi tắt pod cũ | `phimond-infra` |
