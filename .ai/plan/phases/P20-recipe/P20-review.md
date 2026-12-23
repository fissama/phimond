# P20 — Review gameplay (R07)

- **Ngày:** 2026-12-23. **Người review:** Claude, bằng test tự động trên server thử, ảnh chụp và số liệu mô hình. **Chưa có người chơi tay**; owner chốt đóng phase 2026-12-23 ([closure](P20-closure.md)).
- **Kịch bản:** `apps/client/tests/e2e/blueprint.spec.ts` (học từ túi, danh mục, nâng sao ở Haru, chuỗi nhiệm vụ Lv20 tới pet 2★); ảnh danh mục ở 1280×720, 1024×768, 390×844, 844×390.
- **Số đo:** thời gian săn ở [scope §2–3](P20-scope.md), tính bằng `tools/p20/blueprint_sources.py`.

## Kết luận từng điểm

| # | Quan sát | Kết luận | Làm ở đâu |
|---|---|---|---|
| F01 | Vòng đầu chơi trọn được trên map đang chạy: Lv20 → nhiệm vụ → bản vẽ 2★ → học → dung hợp ra pet 2★ | **Giữ** | — |
| F02 | Bản vẽ, công thức đã học và phí mỗi lần được tách rõ: học mất 1 bản, bàn dung hợp chỉ hỏi pet, vàng, Hồn Hợp Thành | **Giữ** | — |
| F03 | Mọi loài thường 2★–5★ đều có loài cùng tộc kém một sao: không công thức nào bị kẹt | **Giữ** | — |
| F04 | Bản vẽ 1★ rơi khoảng 0,4 giờ một bản nhưng **chưa dùng được** cho tới khi có cường hoá. Người chơi nhặt nhiều mà chưa thấy lợi; giao diện chỉ mới báo "bản sau" | **Hoãn**, là điểm yếu nhất hiện tại | P16, ưu tiên cường hoá 1★ |
| F05 | Tới khi có map Lv41+, mỗi nhân vật chỉ có một bản vẽ 2★ (từ nhiệm vụ) | **Hoãn** | P12/P01 dựng Di Tích Cổ, Tinh Không |
| F06 | Chưa có sự kiện nào nên chưa ai có 5★. Cốt truyện chính **không nên** bắt buộc pet 5★, vì người bỏ lỡ sự kiện sẽ kẹt | **Hoãn**, ràng buộc cho người soạn truyện | P04/P17 |
| F07 | Sự kiện phát cùng một món cho mọi người. Ai đã học loài đó thì nhận bản trùng: khóa, không bán được, chỉ bỏ đi | **Hoãn**, xử lý trước sự kiện thứ hai (ví dụ cho chọn, hoặc rút loài chưa học) | Khi soạn sự kiện 5★ |
| F08 | Thiết kế P16 thu Hồn Hợp Thành 5★ bằng Tinh Thạch, mà Tinh Thạch cũng chỉ từ sự kiện/admin/mốc và danh sách mốc còn trống. Có bản vẽ 5★ vẫn có thể không đủ phí | **Hoãn**, quà sự kiện 5★ nên kèm đủ Tinh Thạch | P16/P15 |
| F09 | Danh mục chưa báo "đã đủ hai con bố mẹ" (R06); hiện phải tới bàn dung hợp mới thấy | **Hoãn** | P16, khi làm lại bàn dung hợp |

## Đã sửa trong lượt review

- Điều kiện `created_before` của sự kiện bị bỏ qua im lặng, quà sẽ gửi cho mọi người. Nay server từ chối khởi động nếu dùng.
- Tiệm Tinh Thạch, mốc không còn được phép cấp bản vẽ 5★/thần thú (P20-D10).

## Chơi tay (chuyển P05)

Owner chơi tay trên bản đã phát hành: nhân vật Lv20 đi hết chuỗi "Dấu Khắc Trên Cát" → "Rễ và cành", săn một lúc ở một map 1★, xem danh mục trên iPhone.
