# P02 — Checklist đóng phase

- **Cập nhật:** 2026-11-22. **Kết luận hiện tại: CHƯA ĐÓNG ĐƯỢC.** Phần code và test tự động đã xong; còn những mục chỉ owner làm được và phụ thuộc P19.

## 1. Exit gate (master spec §6 P02)

| Điều kiện | Trạng thái | Bằng chứng / việc còn lại |
|---|---|---|
| Chạm quái → auto pet đầu vs 3 quái, xử lý quái đã chết/bị bắt, điều kiện kết thúc | **Đạt (tự động)** | e2e "Tự động thắng 2–3 quái"; unit đổi mục tiêu D07, bắt nhiều quái, Hòa 50 lượt |
| Chơi bằng UI thật đủ bốn kết quả thắng/thua/chạy/bắt | **Một phần** | e2e có thắng, chạy; unit có thua, bắt, Hòa. **Owner chơi đủ 4 kết quả** (`P02-review.md` §1) |
| Thấy rõ hit/miss/heal/status trên wire thật | **Đạt (cơ chế)** | Chữ nổi + nhịp theo clip (S02), unit `battlePlayback`. **Owner xác nhận đọc được** |
| Test duplicate request, stale turn, disconnect trước/sau ack, finishing blow | **Đạt** | Go transport A5/A6/A8, e2e tải lại giữa trận + lượt cũ |
| Không còn bug hướng/pivot ở bộ pet alpha (D08: đủ 160 loài) | **Chờ owner** | 0 lỗi chặn; **26 loài cảnh báo** cần owner xem 8 bảng ảnh và chốt (chấp nhận / vẽ lại / chỉnh neo) |
| R08 combat ở Low/Medium/High, đo VFX mobile web | **Một phần** | Màn trận ngừng vẽ 3D ở mọi mức (e2e). **Đo trên iPhone 17 Pro Max Safari: owner** (gộp nợ N09) |
| Review gameplay đầu / giữa / cuối phase (R06) | **Chưa** | Mới có review tự động; cần owner chơi và kết luận giữ/chỉnh/hoãn |
| P19 đóng trước | **Chưa** | P19 còn chờ owner chơi thử/closure; 37+ commit local chưa push |

## 2. Việc owner cần làm (theo thứ tự)

1. **Chạy test trên Mac:** `cd apps/game-server && go test ./...` (có `persistence` mà máy làm việc không chạy được), `cd apps/client && npx playwright test --project=chromium`.
2. **Chơi thử ~15 trận** theo `P02-review.md` §1 (local `tools/server.sh` hoặc bản deploy sau khi push), có dùng Phòng thủ, Tự động, bắt 1 con giữa đàn, thua 1 trận, tải lại giữa trận. Ghi cảm nhận nhịp ×1/×2 và ngưỡng tự dừng 25%.
3. **Duyệt 8 bảng ảnh** `Claude outputs/p02/sprites/sheet-01…08.png`, nhất là 26 loài trong `evidence/sprite-check-20261122.md`.
4. **Mở trên iPhone (Safari):** một trận ở Low và High, xem có giật khi phát đòn.
5. Quyết định push (`main` = phát hành P19 + P02 + vườn ngầm wip).

## 3. Nợ đề xuất (nếu owner chấp nhận đóng có nợ)

| ID | Việc | Phase đích |
|---|---|---|
| P02-N01 | Chỉnh neo chân theo từng khung cho các loài "nhảy chân" nếu owner coi là lỗi | P05 (polish) |
| P02-N02 | VFX theo hệ còn dùng CSS (phong/quang/ám/vô) | art + P05 |
| P02-N03 | WebKit/iPhone e2e cho `battle.spec.ts` | P05 (cùng N11) |
| P02-N04 | Cân bằng số: Phòng thủ 50%/10% MP, hệ số đàn 1,0/1,3/1,6, vàng 8 + 2×cấp | P15 |
