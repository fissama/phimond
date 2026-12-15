# P14 — Closure (2026-12-15)

**Kết luận: ĐÓNG (owner chốt 2026-12-15; đạt ở mức test tự động + soát ảnh).** Owner chưa chơi thử tay; chuyển sang playtest P05. Chưa push.

## Căn cứ

- **Code:** 6 ô trang bị (vũ khí, giáp, giày, nhẫn, dây chuyền, bùa hộ mệnh), đồ 1–5★ chỉ mặc cho linh thú đúng sao; rèn, cường hoá +10 (từ +6 trượt thì tụt, không vỡ, có đá bảo hộ), phân giải ở Thợ Rèn Gorun (Thương Phố); món chưa mặc chiếm 1 ô túi; đồ về túi hoặc qua thư khi linh thú bị thả, làm nguyên liệu hay dung hợp. Chi tiết: [P14-design.md](P14-design.md), [handoff 2026-12-02](handoff-20261202.md).
- **Bổ sung 2026-12-15 (quyết định owner):** dòng chính kiểu % có thêm phần cộng thẳng nhỏ để đồ thấy được ở cấp thấp.
  - `data/gear/gear.json`: `stars[].main_add` = 2/4/6/9/12, nhân trọng số dòng và `main_add_mult` (HP 8, MP 4), tăng theo cấp cường hoá như dòng chính.
  - Ví dụ: Vuốt Đồng 1★ = Tấn công +2 +5%, Phép +2 +5%; Dây chuyền 1★ = HP +16 +5%, MP +4 +2,5%; vũ khí 5★ +10 = +18 +27%.
  - Áp theo P11 F04: (chỉ số + cộng thẳng) × (1 + %). Đồ đã rèn tự nhận số mới khi nạp nhân vật (chỉ số suy từ catalog).
  - UI gộp dòng: "Tấn công +2 +5%".
- **Test (2026-12-15, trên nhánh gồm cả P15):** Go `-race` + MySQL toàn bộ đạt (gồm 10 test trang bị, 3 test song song MySQL/WebSocket); `npm run check` đạt (vitest 78/78); e2e chromium toàn bộ 29 đạt, 3 bỏ qua (gồm `gear.spec.ts`).

## Quyết định owner

| Ngày | Quyết định |
|---|---|
| 2026-12-02 | Phạm vi P14 theo D36 (6 ô, đồ N★ cho pet N★) |
| 2026-12-15 | Thêm phần cộng thẳng nhỏ cho dòng chính % (chọn thay vì giữ chỉ cộng %) |
| 2026-12-15 | Đóng P14 |

## Chuyển tiếp (không chặn đóng)

| Việc | Nơi xử lý |
|---|---|
| Chơi thử tay vòng rèn → cường hoá → mặc | Playtest P05 |
| Cân bằng số (giá rèn, tỉ lệ cường hoá, main_add, tỉ lệ rơi nguyên liệu) | P15/P19 (số nằm trong `data/gear/gear.json`) |
| Hình bóng ô trang bị trống (sheet H) | Art Codex batch `p03-pet-ui` |
