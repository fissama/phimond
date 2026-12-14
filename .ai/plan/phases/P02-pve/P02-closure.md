# P02 — Closure (2026-11-27)

**Kết luận: ĐÓNG (đạt ở mức test tự động + duyệt art; owner miễn chơi thử tay và đo iPhone).** Code đã lên `origin/main` 2026-12-02 (owner push sau khi chạy `check.sh` + e2e chromium/webkit/iphone trên Mac; sửa test smoke chập chờn `d2212f3ee`). Owner xác nhận đóng 2026-12-14.

## Căn cứ

- **Code:** S01 (Phòng thủ, Hòa 50 lượt, thưởng theo cấp quái + hệ số đàn, đổi mục tiêu, mã lỗi tiếng Việt, reconnect), S02 (nhịp theo clip, chữ nổi, lý do trên nút), S03 (Tự động nhớ/tự dừng, ngừng vẽ 3D trong trận), tặng đòn đầu khi chọn pet (D10), 12 bảng hiệu ứng trận + 7 icon trạng thái. Chi tiết: [P02-verification.md](P02-verification.md), [P02-S01-spec.md](P02-S01-spec.md), [P02-S02-S03-spec.md](P02-S02-S03-spec.md).
- **Test (lần cuối trên HEAD 2026-11-26/27):** Go `go test ./...` toàn bộ đạt (character, transport, persistence, content, world, admin); vitest 60/60; Playwright 24 đạt / 3 bỏ qua (webkit), gồm 6 test `battle.spec.ts`. Mô phỏng 200 trận/ô: 3 pet khởi đầu thắng ~100% ở Bìa Rừng và Rừng Sâu.
- **Kiểm sprite 160 loài (D08):** 0 lỗi chặn. 26 cảnh báo → Claude duyệt theo uỷ quyền owner: chấp nhận 21 (nhún/nảy/bay là chủ ý, lệch ≤ ~5 px trên màn, hiệu ứng lửa/bụi), **căn chân 5 loài** (0012, 0026, 0028, 0044, 0045) qua Codex lô 2 (`34bdc1533`): chỉ tịnh tiến dọc, khớp SHA nguồn, Claude kiểm từng khung là dịch thuần; cập nhật `owner-atlas-selection-160.json` (giữ `previous_candidate_path/sha256`). Kết quả cuối: 0 lỗi, 0 `sink`, 23 cảnh báo đều thuộc nhóm đã chấp nhận (gồm nhịp chân hàng move của 0044/0045). [evidence/sprite-check-20261127-final.md](evidence/sprite-check-20261127-final.md).
- **Art:** 12 FX từ batch-07 (`tools/p02/install_battle_fx.py`), 7 icon trạng thái Codex lô 1 (`28773ec98`) — Claude duyệt và cài.

## Quyết định owner

D01–D10 ([P02-scope.md](P02-scope.md) §4.1). 2026-11-27: bỏ qua chơi thử tay và mở trận trên iPhone; đóng phase.

## Exit gate

| Điều kiện | Kết luận |
|---|---|
| Chạm quái → auto pet đầu vs 2–3 quái; xử lý quái chết/bị bắt; kết thúc trận | Đạt (e2e + unit) |
| Đủ bốn kết quả thắng/thua/chạy/bắt bằng UI thật | Đạt một phần (e2e thắng/chạy; unit thua/bắt/Hòa). Phần UI tay: owner miễn |
| Hit/miss/heal/status rõ trên wire thật | Đạt (chữ nổi, FX, icon; unit + e2e) |
| Duplicate request, lượt cũ, mất mạng trước/sau ack, đòn kết liễu | Đạt (Go transport + e2e) |
| Hướng/pivot đủ 160 loài | Đạt (0 lỗi; 5 loài đã căn; 21 chấp nhận) |
| R08 Low/Medium/High, đo mobile | Cơ chế đạt (ngừng vẽ 3D trong trận ở mọi mức). Đo iPhone: owner miễn → nợ N09 |
| Review gameplay đầu/giữa/cuối | Giữa phase: có (mô phỏng + e2e, [P02-review.md](P02-review.md) §2). Đầu/cuối bằng người chơi: owner miễn |

## Định hướng sau đóng (owner 2026-11-27)

Tóm tắt luật trận hiện hành và quyết định C1–C6 (độ khó qua cấp map + boss/map đặc biệt ở P15; quái thường giữ đơn giản để farm; party 3 người mỗi người 1 pet và kỹ năng đồng đội ở P07; Phòng thủ chỉ cho đánh tay): [combat-overview.md](../../../design/combat-overview.md).

## Chuyển tiếp (không chặn đóng)

| Việc | Nơi xử lý |
|---|---|
| Chơi thử tay toàn bộ trận đấu (nhịp ×1/×2, Phòng thủ, ngưỡng tự dừng 25%) | Playtest P05 |
| Đo trận trên iPhone Safari Low/High | Nợ N09 (P05) |
| Trận của Tiên Chưởng ~17 lượt (~35 s ở ×1); số Phòng thủ 50%/10% MP, hệ số đàn 1,0/1,3/1,6, vàng 8 + 2×cấp | P15 cân bằng |
| E2E `battle.spec.ts` trên WebKit/iPhone | P05 (cùng N11) |
| Kỹ năng nhắm đồng đội khi đánh một mình (nợ D27) | P07 |
| Trước push: chạy `sh tools/check.sh` + `npm run e2e` trên máy owner; `main` còn commit `wip(garden)` sẽ ra bản cùng lúc | **Xong 2026-12-02** — check.sh đạt (cổng art 0 lỗi), e2e smoke sửa chập chờn; push lên origin/main. Tag phát hành `v1.2.0` chưa thấy trên GitHub: kiểm `release-main` riêng (không thuộc P02) |
