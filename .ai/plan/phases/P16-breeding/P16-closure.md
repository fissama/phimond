# P16 — Closure (bản nháp, 2026-12-23)

**Kết luận: CHƯA ĐÓNG.** Phần làm được bằng code và test tự động đã xong. Chờ ba việc: owner sao lưu DB, phát hành, owner chơi thử.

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

## Trước khi phát hành

Không cần migration SQL. Nhưng khi nạp nhân vật, server mới đổi định dạng save; quay lại image cũ sẽ làm mất trứng và bố mẹ đã lưu. Vì vậy dump DB trước:

```sh
mysqldump --single-transaction phimond_reconstruction > phimond-20261223.sql
```

Lỗi sau phát hành thì sửa tiến lên; chỉ khôi phục dump khi chấp nhận mất tiến độ từ lúc dump.

## Sau khi phát hành

1. `curl -s https://play.philand.io.vn/api/content` có `special_recipes`.
2. Đăng nhập một nhân vật cũ: linh thú, túi, trang bị còn đủ.
3. Ghép một cặp, ấp, tách bằng tài khoản thử.

## Chuyển phase khác

| Việc | Nơi |
|---|---|
| Ba icon, hiệu ứng nở | Codex, [prompt](P16-art-prompts.md) |
| Chặng tới lần ghép đầu dài, dư vàng, chỉnh M và số mũ | P04/P05 |
| Trao đổi trứng, quyền tách đi kèm | P08 |
