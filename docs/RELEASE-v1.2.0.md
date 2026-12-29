# Kế hoạch phát hành v1.2.0

Lập 2026-12-28, sửa 2026-12-29 theo quy trình bấm nút và bảo trì. **Chưa chạy bước nào.** Thay cho phần "Phát hành" trong `P16-closure.md`; nền tảng chung ở [DEPLOY-HOMELAB.md](DEPLOY-HOMELAB.md).

- Bản đang chạy: `v1.1.1` (2026-11-19). Bản mới: toàn bộ `main` từ đó, 207 commit. CI tự tính ra `v1.2.0`.
- **Lần này không báo trước trong game được**, vì `v1.1.1` chưa có tính năng đó. Phải báo ở kênh ngoài.
- **CHẶN PHÁT HÀNH, 2026-12-29:** không phát hành từ `13810ade6` (bản đang ở GitHub). Diễn tập 48 nhân vật do chính server `v1.1.1` tạo: 42 trên 47 nhân vật đã tạo xong bị hỏng việc lưu, sau đó đổi đội hình, mua, gặp quái đều báo lỗi. Đã sửa ở `fc6f994df`, chi tiết ở [P06-S04](../.ai/plan/phases/P06-shared-world/P06-S04-load.md).
- **Bản đã kiểm lại 2026-12-29: `61c94dd9f`.** Go `-race` với MariaDB, `go vet`, tsc, 296 unit, build đều đạt. E2E Chromium 77 đạt, 3 bỏ qua, 1 ca vườn quá giờ khi máy chạy dồn và đạt khi chạy riêng. Diễn tập nâng cấp 48/48 nhân vật đạt. Cây của PR `ci/release-flow` (gồm bản đó) cũng đã diễn tập lại, xem mục 2.
- **Trước khi phát hành commit khác:** chạy lại test và `tools/release/upgrade/run.sh v1.1.1` với một MySQL thử. Ở D2, cho nhân vật cũ **đi vài bước, chờ 5 giây, rồi mua một món**.
- Có hai migration mới: `004_mail`, `005_social`. Cả hai chỉ thêm bảng.

## 1. Rà nhánh

| Nhánh | Tình trạng | Làm gì |
|---|---|---|
| `main` | GitHub và máy khớp nhau tại `13810ade6` lúc rà | Nguồn phát hành |
| `fix/release-layers` | 1 commit, chỉ có trên máy | Đã nằm trong PR `ci/release-flow`. Xoá được sau khi gộp |
| `feat/auto-care`, `p04-dot1`, `p04-dot1-nut` (GitHub), `p16-breeding` (máy) | Mọi commit đã có trong main | Xoá được |
| `p04-dot2` (GitHub) | Bản trùng của Đợt 2, main đã dùng bản khác | **Không gộp.** Xoá được |
| `backup-before-split`, `backup/pre-restructure-20261113` (máy) | Bản lưu art trước khi tách repo | Giữ |

## 2. Đã kiểm trên đúng cây sẽ phát hành (`13810ade6` + `fix/release-layers`)

| Việc | Kết quả |
|---|---|
| Go toàn bộ với `-race`, `go vet` | Đạt |
| Client: tsc, 295 unit, build | Đạt |
| E2E Chromium | 78 đạt, 3 bỏ qua. 4 ca trong số đó đạt ở lượt chạy riêng: 1 ca vườn quá giờ khi máy chạy dồn, 3 ca truyện (Chương 4–6) bị ngắt giữa chừng |
| Chia ảnh web | 591 MB thành 8/10 phần, phần lớn nhất 80 MB (Cloudflare chặn từ 100 MB). Còn chỗ khoảng 200 MB |
| Server mới trên DB chưa migrate | Từ chối khởi động, ghi rõ thiếu `005_social.sql` |
| Migrate từ DB `v1.1.1` | Dưới 1 giây; chạy lại lần hai không đổi gì |
| Server **cũ** chạy trên DB đã migrate | Bình thường, 8/8 tài khoản đủ dữ liệu |
| Tài khoản cũ vào server mới | 8/8 đủ: linh thú, vàng, túi, vị trí |
| Khôi phục từ dump rồi chạy lại server cũ | 8/8 đủ |
| **2026-12-29, trên cây của PR `ci/release-flow`:** 48 nhân vật `v1.1.1` nhiều tình huống, chơi trọn vòng trên bản mới (`tools/release/upgrade`) | 7 lượt cuối không lỗi. Lượt đầu có 1 lần đăng nhập lỗi 500 do nhiều người đăng nhập cùng lúc khoá chéo nhau trong MySQL; đã sửa, có test |
| Đóng gói Docker hai image trên GitHub | Đạt, web 8/10 phần, tối đa 80 MB |

Diễn tập bằng MariaDB 10.11, tài khoản tạo bởi chính server `v1.1.1` nhưng còn ít tiến độ. **Chưa thử được:** MySQL 8.4 thật, Harbor, ArgoCD, iPhone.

## 3. Bẫy phải tránh

1. **Server dùng chiến lược `Recreate`: pod cũ bị tắt trước, không được giữ lại chờ pod mới.** Đưa server mới lên trước khi migrate thì game sập tới lúc migrate xong. Nút `rollout` chặn trường hợp này.
2. **ArgoCD không chạy job migrate** (thư mục `jobs/` nằm ngoài đường dẫn đồng bộ). Dùng `migrate.sh`. `P16-closure.md` ghi "để ArgoCD tạo lại" là sai.
3. **PR của `phimond-infra` làm server live khởi động lại ngay khi gộp.** Chỉ gộp ở bước C2.
4. **`/healthz` ở tên miền là của nginx**, luôn xanh. Kiểm server bằng `/api/content`.

## 4. Các bước

Lệnh `k` chạy trên `philand-01`:

```sh
ssh philand-01
alias k='sudo k3s kubectl'
```

### A. Chuẩn bị (không ảnh hưởng người chơi)

- [ ] A1. Chơi thử bản này trên iPhone thật: vào game, một trận, khoá màn hình 1 phút rồi mở lại.
- [ ] A2. Các session khác ngừng gộp vào `main` tới khi xong bước B.
- [x] A3. IP LAN đã đổi, live sập; 2026-12-29 chuyển `MYSQL_HOST` sang `10.42.0.1` và live chạy lại. Cần gộp PR `fix/mysql-host` của `phimond-infra` trước bước C2.
- [x] A4. (166 GB) Đĩa còn ít nhất 5 GB: `df -h /`.
- [x] A5. (đúng, 2026-12-29) Sổ migration trên DB thật có đúng ba dòng dưới đây. Lệch thì **dừng**, vì `-migrate` sẽ từ chối.

  ```sql
  SELECT version, LEFT(checksum, 8) FROM phimond_reconstruction.schema_migrations;
  -- 001_initial.sql 9c27d7b3 · 002_character_slots.sql db28931d · 003_account_recovery.sql e64a6113
  ```

### B. Đóng gói image (game vẫn chạy bản cũ)

- [ ] B1. Gộp PR `ci/release-flow` vào `main`, chọn **Create a merge commit** (riêng lần này, để `main` trên máy kéo về được nguyên vẹn; nhánh có cả commit của session khác, gồm bản sửa `fc6f994df`). Các PR sau dùng squash.
- [ ] B2. GitHub → Actions → `release` → Run workflow. Xanh thì có tag `v1.2.0` và hai image trên Harbor; live chưa đổi gì.
- [ ] B3. Chép hai script lên máy chủ: `scp tools/ops/{maintenance,migrate}.sh philand-01:`.
- [ ] B4. Báo người chơi ở kênh ngoài: giờ bảo trì, dự kiến 1 giờ.

### C. Chuyển bản (chọn lúc vắng)

- [ ] C1. Đóng cửa. Bản cũ chưa hiểu lệnh này, nhưng web và server mới sẽ đọc ngay khi lên:

  ```sh
  ./maintenance.sh close --minutes 60 --message 'Cập nhật v1.2.0' --testers TEN_TAI_KHOAN_CUA_BAN
  ```
- [ ] C2. Gộp PR `feat/maintenance-staging` của `phimond-infra`, rồi chạy `rollout`: version `v1.2.0`, phần `web`. Mở trang phải thấy màn bảo trì.
- [ ] C3. Tạm dừng ArgoCD và tắt server cũ để dữ liệu được ghi hết (chỉ lần này; từ bản sau server tự đóng cửa):

  ```sh
  k -n argocd patch application phimond --type merge -p '{"spec":{"syncPolicy":{"automated":null}}}'
  k -n phimond scale deploy/phimond-server --replicas=0
  k -n phimond wait --for=delete pod -l app=phimond-server --timeout=90s
  ```
- [ ] C4. Sao lưu, rồi kiểm file. Dòng cuối phải là `Dump completed`, và số dòng `INSERT INTO` cho `characters` phải từ 1 trở lên:

  ```sh
  P=$(k -n phimond get secret phimond-env -o jsonpath='{.data.MYSQL_PASSWORD}' | base64 -d)
  F=phimond-truoc-v1.2.0-$(date +%Y%m%d-%H%M).sql
  docker exec -e MYSQL_PWD="$P" philand.mysql mysqldump -h127.0.0.1 -u phimond --single-transaction --no-tablespaces \
    --set-gtid-purged=OFF phimond_reconstruction > "$F"
  tail -1 "$F"; grep -c 'INSERT INTO `characters`' "$F"; ls -lh "$F"
  ```

  Chép thêm một bản ra máy khác: `scp 'philand-01:phimond-truoc-*.sql' ~/`.
- [ ] C5. `./migrate.sh v1.2.0`. Cuối cùng phải có chữ `ready` và `xong`. Sổ migration phải thêm `004_mail.sql 9b75ff4f` và `005_social.sql 53ac824a`.
- [ ] C6. Chạy `rollout`: version `v1.2.0`, phần `server`, **đánh dấu ô database**. Rồi bật lại ArgoCD:

  ```sh
  k -n argocd patch application phimond --type merge -p '{"spec":{"syncPolicy":{"automated":{"prune":true,"selfHeal":true}}}}'
  k -n argocd annotate application phimond argocd.argoproj.io/refresh=normal --overwrite
  k -n phimond get deploy -o wide -w            # chờ server ở v1.2.0 và đủ pod, rồi Ctrl+C
  ```
- [ ] C7. **Cửa vẫn đóng.** Vào `https://play.philand.io.vn/?thu` bằng tài khoản thử, làm D1–D5.
- [ ] C8. Đạt thì `./maintenance.sh open`.

### D. Kiểm (D1–D5 khi cửa còn đóng)

- [ ] D1. `curl -s https://play.philand.io.vn/api/content | grep -o special_recipes | head -1` in ra `special_recipes`.
- [ ] D2. Đăng nhập một nhân vật cũ, **đi vài bước, chờ 5 giây, rồi mua một món**: linh thú, túi, vàng, vị trí còn đủ.
- [ ] D3. Ô nhân vật trống: tạo mới, chọn linh thú, đánh một trận, nói chuyện với Lio.
- [ ] D4. Mở Hòm thư, vườn, Dung hợp. Đứng yên 3 phút xem có rớt mạng không.
- [ ] D5. Mở thử trên iPhone.
- [ ] D6. Xem log server và số lần pod khởi động lại sau 1 giờ và sau 1 ngày.

## 5. Đường lùi

| Lúc phát hiện lỗi | Làm gì | Mất gì |
|---|---|---|
| Trước C5 | `rollout` phần `web` với `v1.1.1`, rồi bật lại ArgoCD | Không mất gì |
| Sau C5, cửa chưa mở | `rollout` cả hai với `v1.1.1`, đánh dấu ô database, bật lại ArgoCD. Chỉ khôi phục DB nếu tài khoản thử đã chơi bản mới | Không ai mất gì |
| Đã mở cửa | `close`, đợi `còn 0 kết nối`, tạm dừng ArgoCD và tắt server (C3), khôi phục dump, `rollout` cả hai với `v1.1.1`, bật lại ArgoCD | **Mọi tiến độ từ lúc mở cửa** |

`v1.1.1` không hiểu lệnh đóng cửa, nên lùi về bản đó là game mở lại ngay.

Server cũ vẫn mở được save mới, nhưng nó không biết trứng, trang bị, thư và truyện của bản mới, nên lần ghi sau có thể làm mất. Đừng lùi image mà bỏ qua bước khôi phục.

Vì mức cuối đắt, nên kiểm kỹ phần D trước khi mở cửa. Sau đó sửa tiếp bằng `v1.2.1`.

Khôi phục (server đã tắt, vẫn trong phiên SSH có `$P` và `$F`):

```sh
docker exec -e MYSQL_PWD="$P" philand.mysql mysql -h127.0.0.1 -u phimond \
  -e 'DROP DATABASE phimond_reconstruction; CREATE DATABASE phimond_reconstruction CHARACTER SET utf8mb4 COLLATE utf8mb4_bin'
docker exec -i -e MYSQL_PWD="$P" philand.mysql mysql -h127.0.0.1 -u phimond phimond_reconstruction < "$F"
```

## 6. Owner cần chốt

**Q1. Push `main` có tự lên live không?** Đã chốt 2026-12-29: không, lên live bằng nút.

**Q2. Nhiều người chơi (thấy nhau, chat, bạn bè: `GAME_PRESENCE`).** Owner đã chốt bật trên bản thử trước, và manifest bản thử đã bật sẵn.
- (a) **Khuyến nghị:** phát hành `v1.2.0` với phần này tắt (mặc định), ổn 2–3 ngày thì bật trên live vào lúc vắng. Bật hay tắt chỉ là một dòng env trong `phimond-infra`.
- (b) Dựng bản thử trước (README của `phimond-infra`), thử ở đó rồi mới bật trên live.

Chưa có lệnh cấm chat và màn duyệt báo xấu, nên trước khi bật cần có người đọc bảng `chat_reports`.
