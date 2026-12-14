# P02 — PvE auto: một pet đấu ba quái

- **Mở:** 2026-11-18 (owner: "start P02"). **Cập nhật:** 2026-11-22.
- **Trạng thái:** **ĐÓNG 2026-11-27** — [P02-closure.md](P02-closure.md). Owner miễn chơi thử tay và đo iPhone (chuyển P05/N09). Đã lên `origin/main` 2026-12-02; xác nhận lại 2026-12-14 (không còn việc mở trong phase).
- **Master spec:** [§6 P02](../../PHIMOND_MASTER_SPEC.md#p02--pve-auto-một-pet-đấu-ba-quái), R01–R08.
- **Phụ thuộc trước exit:** P01 (đóng có nợ 2026-11-13), P11 (đóng), P13 (đóng), **P19 (chưa đóng)**. P02 không được đóng trước P19.
- **Về thứ tự code với P19:** code P02 viết trên `main` local đã có sẵn 4 commit P19a–d, nên không chồng sửa; nhưng **push `main` sẽ phát hành cả P19 lẫn P02** (CI tự gắn tag + deploy). Không push khi owner chưa OK. *(Đã push 2026-12-02.)*

## Tài liệu

| File | Nội dung |
|---|---|
| [P02-scope.md](P02-scope.md) | Khảo sát hiện trạng so với R01–R08, quyết định D01–D09, sprint |
| [P02-S01-spec.md](P02-S01-spec.md) | S01: lệnh trận, Phòng thủ, Hòa 50 lượt, thưởng theo cấp + hệ số đàn, đổi mục tiêu, mã lỗi, reconnect |
| [P02-S02-S03-spec.md](P02-S02-S03-spec.md) | S02: nhịp phát theo clip, chữ nổi, lý do trên nút. S03: Tự động nhớ/tự dừng, kiểm 160 loài, R08 |
| [P02-verification.md](P02-verification.md) | Bằng chứng test (Go, vitest, Playwright) S01–S03 |
| [P02-review.md](P02-review.md) | Review gameplay bắt buộc (đầu/giữa/cuối phase) |
| [P02-closure-checklist.md](P02-closure-checklist.md) | Exit gate từng mục: đạt / chờ owner / nợ |
| [P02-codex-art-prompt.md](P02-codex-art-prompt.md) | Đề bài Codex: 7 icon trạng thái; căn khung pet nhảy chân/lún bóng |
| [evidence/](evidence/) | Báo cáo kiểm sprite 160 loài |

## Chạy lại kiểm tra

```bash
# Server (trên Mac có Go 1.25)
cd apps/game-server && go test ./...
# Client
cd apps/client && npm run typecheck && npm test
# E2E trận đấu (server thật trong bộ nhớ, 2 cặp cổng 8097/5187 và 8098/5188)
cd apps/client && npx playwright test tests/e2e/battle.spec.ts --project=chromium
# Kiểm sprite đủ 160 loài (cần art/pets/redraws trên máy) → bảng ảnh + report
python3 tools/p02/check_battle_sprites.py            # ra "Claude outputs/p02/sprites/"
```
