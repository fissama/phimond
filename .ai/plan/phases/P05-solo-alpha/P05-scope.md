# P05 — Bản chơi đơn hoàn chỉnh: phạm vi và việc chờ owner

Cập nhật 2026-12-28. Luật gốc: [master spec, P05](../../PHIMOND_MASTER_SPEC.md). Trạng thái: **mở phần không cần chờ quyết định**.

## Đã làm

- **Cài lên màn hình chính** (một phần của P05-R08): có tên, biểu tượng và chế độ mở không thanh địa chỉ. Trên iPhone: Safari → Chia sẻ → Thêm vào MH chính. Biểu tượng dùng lại ảnh `ui/app-icon.png`, phóng từ 256 lên 512; cần bản vẽ gốc lớn hơn trước khi phát hành.
  - Trên iPhone, bản cài có thể giữ đăng nhập tách khỏi Safari, nên lần đầu mở có thể phải đăng nhập lại. Chưa thử trên máy thật.
  - Chưa có chơi khi mất mạng: máy chủ quyết định mọi thứ nên không cần.

## Làm được tiếp, không chờ quyết định

1. Đo Thấp và Cao trên cùng cảnh (`?bench=1`), chứng minh Thấp nhẹ hơn thật.
2. Chạy bộ e2e trên WebKit. Phải chạy trên máy owner, sandbox không tải được WebKit.
3. Rà bàn phím ảo che ô nhập, nút quay lại và cỡ chữ ở màn cài đặt.

## Chỉ owner làm được

- Chơi một vòng trên iPhone thật: tải trang, đánh trận, khoá màn hình 1 phút rồi mở lại, đổi sang app khác rồi quay về.
- Mời 2–3 người chưa từng chơi thử 30 phút (P05-R05, R06).

## Câu cần owner chốt

1. **Điện thoại cầm dọc.** Hiện chơi được cả dọc và ngang.
   - (a) Giữ cả hai. **Khuyến nghị**, vì khoá xoay không làm được đều trên iPhone.
   - (b) Nhắc người chơi xoay ngang.
2. **Âm thanh.** Liệt kê những thao tác còn thiếu tiếng rồi owner chọn nguồn, hay để tới cuối phase? Khuyến nghị: để cuối, sau khi có người chơi thử.
