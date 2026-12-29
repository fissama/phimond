# P16 — Closure (bản nháp, cập nhật 2026-12-24)

**Kết luận: CHƯA ĐÓNG.** Code, art, test tự động và diễn tập nâng cấp từ `v1.1.1` đã xong. Chỉ còn hai việc của owner: chơi thử và phát hành. Lượt soi khó tính: [review](P16-review-kho-tinh-20261224.md).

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
| Tẩy không kéo tư chất xuống ngoài ý muốn (owner 2026-12-24) | Đạt: `TestRerollNeverLosesGrades` |
| Quà ấp trứng đầu tiên (owner 2026-12-24) | Đạt: `TestFirstHatchGift` |
| Người chơi cũ từ `v1.1.1` không mất gì | Đạt: `TestUpgradeFromV111KeepsEverything`, diễn tập trên MariaDB (dưới) |
| Mỗi nhân vật có nơi nuôi trồng riêng (P16-R01) | Đạt từ trước: Căn Mạch Linh Viên |
| Bản đang chạy có P16, CI xanh | **Chưa:** chưa phát hành |
| Owner chơi thử, gồm iPhone/Safari | **Chưa** |

## Vì sao chưa phát hành được

Phát hiện 2026-12-24: workflow `release-main` **hỏng ở mọi lần push từ 2026-12-02** (lần 6–20). Bản đang chạy vẫn là `v1.1.1` (2026-11-19); P14, P15, P19, P20 và P16 đều chưa tới người chơi. Nguyên nhân: bước Build images tự dừng khi một thư mục ảnh vượt 90 MB (`hd2d` 138 MB, `pets` 255 MB khi đo với bản P16).

Bản sửa có sẵn ở nhánh `fix/release-layers`. Đo lại 2026-12-24 với `main` hiện tại: 8/10 phần, mỗi phần ≤ 80 MB (bản build 580 MB). Còn 2 phần trống, khoảng 150 MB ảnh nữa thì phải thêm dòng `COPY`.

## Diễn tập nâng cấp (2026-12-24, sandbox)

Tạo 16 tài khoản bằng chính mã server `v1.1.1` trên MariaDB có migration 001–003, chạy `-migrate`, rồi đăng nhập qua WebSocket bằng server mới.

- Còn đủ: 160 loài với nhiều cấp và độ cường hoá, linh thú đã rời tay (vào kho lưu), túi, vàng, Tinh Thạch, nhiệm vụ, vị trí ở cả 11 map cũ, ô nhân vật nháp.
- `-migrate` chạy hai lần liền: lần hai không đổi gì.
- **Tìm ra và đã sửa:**
  1. Quên migrate thì server vẫn mở và `/healthz` vẫn 200, nhưng hòm thư, quà tràn túi và xoá tài khoản lỗi ngầm. Nay server từ chối khởi động và ghi rõ cách sửa.
  2. Linh thú đời đầu bị coi là hồ sơ cũ mỗi lần nạp lại, nên server khởi động lại là trận đang đánh bị huỷ. Nay trận giữ nguyên, kể cả trận dở từ `v1.1.1`.
- Chưa diễn tập được: MySQL thật của homelab, Harbor, ArgoCD.

## Phát hành: làm đúng thứ tự

> **Đã thay bằng [docs/RELEASE-v1.2.0.md](../../../../docs/RELEASE-v1.2.0.md) (2026-12-28).** Phần dưới có hai chỗ sai: ArgoCD không tự tạo lại job migrate, và `git merge` thường bị CI từ chối vì tiêu đề commit.

**Gộp `fix/release-layers` rồi push là phát hành cả đợt hơn một tháng.** Save đã nâng không lùi lại được; muốn quay lại phải khôi phục từ dump.

1. Kiểm sổ migration trên DB thật (003 từng phải vá tay). Phải có đúng ba dòng, checksum bắt đầu như sau; lệch thì dừng, vì `-migrate` sẽ từ chối:

   ```sql
   SELECT version, LEFT(checksum, 8) FROM phimond_reconstruction.schema_migrations;
   -- 001_initial.sql 9c27d7b3 · 002_character_slots.sql db28931d · 003_account_recovery.sql e64a6113
   ```
2. Dump DB: `mysqldump --single-transaction phimond_reconstruction > phimond-truoc-dot-lon.sql`, mở file xem có dữ liệu.
3. `git merge fix/release-layers` vào `main`, `git push origin main`, chờ workflow `release-main` xanh.
4. Chạy lại job migrate: `kubectl -n phimond delete job phimond-migrate`, để ArgoCD tạo lại hoặc apply `jobs/migrate-job.yaml` trong `phimond-infra`, xem log tới dòng `ready`. Trước lúc này pod server mới sẽ khởi động lại liên tục với lỗi "chưa có migration 004_mail.sql": đúng như thiết kế.
5. Pod server chưa tự lên thì `kubectl -n phimond rollout restart deploy/phimond-server`.

## Sau khi phát hành

1. `curl -s https://play.philand.io.vn/api/content` có `special_recipes`.
2. Đăng nhập một nhân vật cũ: linh thú, túi, trang bị còn đủ.
3. Ghép một cặp, ấp, tách bằng tài khoản thử.

## Chuyển phase khác

| Việc | Nơi |
|---|---|
| Chặng tới lần ghép đầu dài, dư vàng, chỉnh M và số mũ | P04/P05 |
| Trao đổi trứng, quyền tách đi kèm | P08 |
