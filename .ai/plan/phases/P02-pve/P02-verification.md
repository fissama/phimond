# P02 — Bằng chứng kiểm tra S01–S03

- **Ngày chạy:** 2026-11-22. **Người chạy:** Claude (máy làm việc riêng, không phải máy owner).
- **Mã nguồn:** `main` local `53c742dae` (S01 `489ff242d…6ac08ff74`, S02/S03 `7cd9b1645…53c742dae`), trên nền v1.1.1 + P19 + vườn ngầm wip (chưa push). Lần chạy cuối trên đúng HEAD này: Go toàn bộ PASS, vitest 58/58, e2e 24 passed / 3 skipped.
- **Môi trường:** Go 1.24.7 (repo yêu cầu 1.25 — chạy với `go 1.24` trong bản sao, module lấy từ mã nguồn GitHub đúng phiên bản trong `go.mod`), Node + vitest, Playwright 1.56 trên Chrome hệ thống (SwiftShader, không GPU), `cmd/devserver` (kho trong bộ nhớ).
- **Chưa phải bằng chứng:** chơi thử người thật, Safari/iPhone, MySQL thật. Xem [P02-closure-checklist.md](P02-closure-checklist.md).

## 1. Server Go — `go test ./...`

| Gói | Kết quả | Ghi chú |
|---|---|---|
| `internal/character` | PASS | Có test mới: Phòng thủ (giảm 50%, đi trước quái nhanh, hồi MP, ngủ thì không thủ), Hòa ở lượt 50 và save cũ lượt 120, thưởng theo cấp + hệ số đàn (5 ca + luật cũ), đổi mục tiêu khi B chết vì phản đòn |
| `internal/transport` | PASS | Có test mới `battle_live_test.go`: A5 gửi lại cùng `request_id` không trừ Phù lần hai; A6 lượt cũ → mã `turn_stale` + câu tiếng Việt, khung lỗi không mã giữ dạng cũ; A8 lệnh kết thúc gửi lại sau mất ack không ghi thêm lịch sử/thưởng |
| `internal/content`, `world`, `cmd/admin` | PASS | |
| `internal/persistence` | PASS | (lần chạy đầu thiếu thư mục `migrations/` trong bản sao; chạy lại trên HEAD `53c742dae` đủ thư mục: PASS) |

`go vet` sạch cho `character`, `transport`. 135 test PASS trong hai gói chính.

## 2. Client — `npm run typecheck && npm test`

- `tsc --noEmit`: sạch.
- vitest: **58/58** (HEAD cuối; 57 trước khi gộp commit vườn ngầm), gồm `battlePlayback.test.ts` mới (sát thương ở khung chạm của clip, kết quả sau đuôi chờ FX, thưởng không chiếm nhịp, ×2 chia đôi, chữ nổi Hụt/trạng thái/khiên/Phòng thủ/đổi mục tiêu).

## 3. E2E Playwright (Chromium) — toàn bộ `tests/e2e`

**24 passed, 3 skipped** (skip = test chỉ chạy webkit/iPhone), 5,9 phút. Trong đó `battle.spec.ts` mới, 6 test:

| Test | Chứng minh |
|---|---|
| Phòng thủ: một chạm, không chọn mục tiêu, hồi MP, sang lượt 2 | A1 (UI), D09 |
| Tải lại trang giữa trận: đúng trận, đúng lượt, đúng HP, chơi tiếp | A7, R05 resume, nợ N11 phần trận |
| Lệnh lượt cũ: mã `turn_stale` + "Lượt này đã qua…", UI không kẹt | A6, A9 |
| Tự động nhớ sang trận sau, chạm Dừng lưu tắt | D04 |
| Nút Bắt/Phòng thủ bật đúng khi đến lượt | R04 (một phần) |
| R08: trong trận không vẽ lại cảnh 3D, rời trận vẽ lại | R08 (cơ chế; số đo thiết bị là của owner) |

Các test cũ có trận (chạm quái → chạy, chọn mục tiêu nhiều quái, Tự động thắng 2–3 quái nhận nhiệm vụ, học kỹ năng rồi dùng trong trận) và toàn bộ smoke/garden/bench vẫn PASS sau S01–S03.

## 4. Kiểm sprite 160 loài (D08)

`python3 tools/p02/check_battle_sprites.py` trên máy owner (art/pets/redraws, 160 atlas khớp danh sách đã duyệt): **0 lỗi chặn, 26 loài cảnh báo, 132 mục thông tin**. Báo cáo: [evidence/sprite-check-20261122.md](evidence/sprite-check-20261122.md) (+ `.json`). Bảng ảnh 8 tấm ở `Claude outputs/p02/sprites/` (không đưa vào git, sinh lại bằng lệnh trên).

## 5. Không kiểm được ở đây

- Safari/iPhone, webkit (máy làm việc không tải được trình duyệt Playwright).
- MySQL thật (devserver dùng kho trong bộ nhớ).
- Cảm nhận nhịp trận, độ dễ hiểu — cần owner chơi (`P02-review.md` §1).
