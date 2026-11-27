# P02 — Review gameplay & game design

Theo master spec §2 "Review gameplay bắt buộc". Không đóng P02 khi §3 trống.

## 1. Review đầu phase

**Trạng thái:** chưa có người chơi thật. Khảo sát code ở [P02-scope.md](P02-scope.md) §2–3 và mô phỏng ở §2 dưới đây là giả thuyết/đo máy, không thay cho chơi thật.

Kịch bản owner cần chơi (local `tools/server.sh` hoặc bản deploy sau khi push; nay đã có S01–S03):

1. Tài khoản mới: chọn pet ở Triệu Linh Điện → Bìa Rừng → 10 trận (5 tay, 5 auto). Ghi thời gian mỗi trận, số lượt, số lần bấm nhầm/không hiểu lượt.
2. Rừng Sâu: 5 trận gặp 3 quái, thử chọn mục tiêu, skill `enemy_all`, bắt 1 con giữa trận.
3. Thua 1 trận có chủ đích → kiểm đường về.
4. Tải lại trang giữa trận, tắt mạng 10 giây giữa trận.
5. Đổi preset Low/High giữa hai trận.

Chỉ số: thời gian trận (x1, x2), thời gian chờ giữa lượt, tỉ lệ thắng auto, số lần chọn nhầm mục tiêu, lần nào không hiểu ai đánh ai.

| # | Kịch bản | Quan sát | Số đo | Ghi chú |
|---|---|---|---|---|

## 2. Review giữa phase

### Lần 1 — 2026-11-22, sau S01–S03 (agent, đo bằng mô phỏng server + e2e, không phải người chơi)

**Mô phỏng 200 trận mỗi ô** (engine thật, chính sách Tự động, pet khởi đầu đã nhận đòn tặng của nhiệm vụ đầu, encounter 2–3 quái thật):

| Map / cấp | Pet | Tự động: thắng · lượt TB | "Thủ khi MP < 20%" + Tự động |
|---|---|---|---|
| Bìa Rừng, Lv3 | Xích Ưng (0071) | 100% · 5,2 | 100% · 5,6 |
| Bìa Rừng, Lv3 | Tiên Chưởng (0021) | 100% · 16,6 | 99% · 27,0 |
| Bìa Rừng, Lv3 | Sa Hạt (0109) | 100% · 4,9 | 100% · 4,8 |
| Rừng Sâu, Lv7 | Xích Ưng | 100% · 5,2 | 100% · 5,5 |
| Rừng Sâu, Lv7 | Tiên Chưởng | 100% · 17,0 | 96% · 27,1 |
| Rừng Sâu, Lv7 | Sa Hạt | 100% · 5,0 | 100% · 4,8 |

Cùng mô phỏng nhưng **chưa nhận đòn tặng** (người mới đánh quái trước khi gặp Lio): Sa Hạt chỉ thắng **38%** ở Bìa Rừng Lv3 và **28%** ở Rừng Sâu Lv7 (21–22 lượt); hai pet kia vẫn 100%.

**Ước lượng thời gian trận Tự động ở ×1** (nhịp S02: ra đòn 440 ms, sát thương 380 ms, đuôi 450 ms, nghỉ auto 200 ms): Xích Ưng/Sa Hạt ≈ 15 s; Tiên Chưởng ≈ 35 s (×2 ≈ 18 s). Trước S02 (300 ms/sự kiện, nghỉ auto 600 ms) Tiên Chưởng ≈ 33 s — nhịp mới dài hơn ở mỗi đòn nhưng bù bằng nghỉ auto ngắn.

| # | Finding | Loại | Kết luận |
|---|---|---|---|
| R1 | Tiên Chưởng (vai tank) cần ~17 lượt/trận, gấp 3 hai pet kia; trận ≈ 35 s ở ×1 | Pacing | **Hoãn có chủ: P15** (đường cong quái/`pack_scale`, nợ D26). Owner xác nhận khi chơi có thấy dài không |
| R2 | Phòng thủ khi Tự động đang thắng chỉ kéo dài trận (tank +60% lượt) — đúng dự kiến: Phòng thủ là lệnh tay để hồi MP/chịu đòn, auto không dùng | Thiết kế | **Giữ** (D09); xem lại sau khi owner chơi |
| R3 | Người mới chọn Sa Hạt mà đánh quái trước khi nhận nhiệm vụ đầu ở Lio thì thua nhiều (38%) vì chỉ có đòn thường vật lý | Onboarding | **Chỉnh (2026-11-26, owner chọn a)**: tặng đòn đầu ngay khi chọn pet ở Triệu Linh Điện; nhiệm vụ Lio không tặng trùng (commit `c9460b888`) |
| R4 | Tất cả kết quả thưởng/lên cấp vẫn chỉ ở chat hệ thống, màn trận chỉ hiện Thắng/Thua rồi đóng | Luật UI 2026-11-02 | **Giữ** |
| R6 | Hiệu ứng trúng đòn chỉ có bảng vẽ cho lửa/nước/đất; phong/quang/ám/vô, hồi, buff, khiên, bắt, gục, chạy dùng CSS tạm | Art/tích hợp | **Chỉnh (2026-11-26)**: bộ batch-07 đã vẽ đủ — cài 12 bảng, chọn theo sự kiện (`fxFor`), commit `6db4bfb52` |
| R7 | 5 trạng thái (độc, bỏng, chậm, xui, suy nhược) và hồi/khiên chưa có icon, hiện chữ | Art | **Chỉnh (2026-11-27)**: Codex lô 1 nộp 7 icon (`28773ec98`), Claude duyệt và cài; icon trạng thái trên bảng đơn vị tăng lên 22 px cho dễ đọc |
| R5 | 26/160 loài có cảnh báo chân (nhảy chân idle/move hoặc lún dưới bóng khi ra đòn) | Art | **Chờ owner duyệt bảng ảnh** (`P02-closure-checklist.md`) |

## 3. Review cuối phase

So sánh trước/sau theo F01–F09; kết luận giữ / chỉnh / hoãn có lý do và phase đích.
