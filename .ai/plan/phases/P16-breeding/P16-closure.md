# P16 — Closure (bản nháp, 2026-12-23)

**Kết luận: CHƯA ĐÓNG.** Phần làm được bằng code và test tự động đã xong. Chờ sửa đường phát hành (xem dưới) và owner chơi thử. Lượt soi khó tính: [review](P16-review-kho-tinh-20261224.md).

## Exit gate

| Điều kiện (master spec P16, [thiết kế](P16-design.md) §11) | Kết luận |
|---|---|
| Bảng thưởng, mọi ví dụ độ cộng, đổi chỗ bố mẹ, trần +99 | Đạt: `TestPlusBonusTable`, `TestPlusSameFormulaForStarUpAndReinforce` |
| Độ cộng chỉ nâng trần cấp | Đạt: `TestPlusRaisesLevelCapOnly` |
| Từ chối thì không mất gì (13 trường hợp ghép) | Đạt: `TestFusionRejectsWithoutCost` |
| 91 loài thường và 28 cặp thần thú đều ghép được | Đạt: `TestEveryTargetReachable` |
| Có Lá thì không tư chất nào dưới B | Đạt: `TestBlessingLeafFloorsGrades` |
| Trả về trứng rồi nở: chỉ mất cấp | Đạt: `TestReturnToEggKeepsEverythingButLevel` |
| Tách: bố mẹ y như trước khi ghép, kho đầy thì chờ thư | Đạt: `TestSplitReturnsExactParents`, `TestSplitOverflowGoesToMail` |
| Bấm dồn dập, gửi lại lệnh | Đạt trên MariaDB: `TestAttackConcurrentFuseAndSplitOnce`, `TestAttackConcurrentHatchOnce` |
| Mất kết nối ở mỗi bước | Đạt trên MariaDB: `TestAttackDisconnectAtEveryFusionStep`, 7 bước × 5 thời điểm cắt |
| Một bản vẽ dùng nhiều lần | Đạt: `TestSplitReturnsExactParents` ghép hai lần, bản vẽ còn nguyên |
| Vòng chơi qua giao diện thật | Đạt trên Chromium: `eggs.spec.ts`, `fusion.spec.ts`, `blueprint.spec.ts` |
| Mỗi nhân vật có nơi nuôi trồng riêng (P16-R01) | Đạt từ trước: Căn Mạch Linh Viên |
| Bản đang chạy có P16, CI xanh | **Chưa:** chưa phát hành |
| Owner chơi thử, gồm iPhone/Safari | **Chưa** |

## Vì sao chưa phát hành được

Phát hiện 2026-12-24: workflow `release-main` **hỏng ở mọi lần push từ 2026-12-02** (lần 6–20). Bản đang chạy vẫn là `v1.1.1` (2026-11-19); P14, P15, P19, P20 và P16 đều chưa tới người chơi. Nguyên nhân: bước Build images tự dừng khi một thư mục ảnh vượt 90 MB (`hd2d` 138 MB, `pets` 255 MB khi đo với bản P16).

Bản sửa có sẵn ở nhánh `fix/release-layers`, đo với bản build P16: 6/10 phần, mỗi phần ≤ 80 MB. **Gộp nhánh đó là phát hành cả đợt hơn một tháng**, nên làm theo đúng thứ tự:

1. Dump DB: `mysqldump --single-transaction phimond_reconstruction > phimond-truoc-dot-lon.sql`. Từ `v1.1.1` lên thẳng bản này có migration `004_mail` và nhiều lần đổi định dạng save, không lùi lại được.
2. `git merge fix/release-layers` vào `main`, push.
3. Có image mới thì chạy lại job migrate **trước khi** server mới nhận người chơi (`docs/DEPLOY-HOMELAB.md`, mục "Phát hành các bản sau"). Thiếu bảng thì server không Ready và game ngừng.

## Sau khi phát hành

1. `curl -s https://play.philand.io.vn/api/content` có `special_recipes`.
2. Đăng nhập một nhân vật cũ: linh thú, túi, trang bị còn đủ.
3. Ghép một cặp, ấp, tách bằng tài khoản thử.

## Chuyển phase khác

| Việc | Nơi |
|---|---|
| Chặng tới lần ghép đầu dài, dư vàng, chỉnh M và số mũ | P04/P05 |
| Trao đổi trứng, quyền tách đi kèm | P08 |
