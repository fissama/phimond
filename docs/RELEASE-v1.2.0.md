# Kế hoạch phát hành v1.2.0

Lập 2026-12-28. **Chưa chạy bước nào.** Thay cho phần "Phát hành" trong `P16-closure.md`; nền tảng chung ở [DEPLOY-HOMELAB.md](DEPLOY-HOMELAB.md).

- Bản đang chạy: `v1.1.1` (2026-11-19). Bản mới: toàn bộ `main` từ đó, 207 commit. CI tự tính ra `v1.2.0`.
- **Cập nhật 2026-12-29:** nếu làm chế độ bảo trì trước khi phát hành thì bước C đổi thứ tự theo [MAINTENANCE.md](MAINTENANCE.md) mục 5, và owner kiểm phần D khi cửa còn đóng. Q1 xem [RELEASE-PROCESS.md](RELEASE-PROCESS.md).
- **CHẶN PHÁT HÀNH, 2026-12-29:** không phát hành từ `13810ade6` (bản đang ở GitHub). Diễn tập 48 nhân vật do chính server `v1.1.1` tạo: 42 trên 47 nhân vật đã tạo xong bị hỏng việc lưu, sau đó đổi đội hình, mua, gặp quái đều báo lỗi. Đã sửa ở `fc6f994df`, chi tiết ở [P06-S04](../.ai/plan/phases/P06-shared-world/P06-S04-load.md).
- **Bản đã kiểm lại 2026-12-29: `61c94dd9f`.** Go `-race` với MariaDB, `go vet`, tsc, 296 unit, build đều đạt. E2E Chromium 77 đạt, 3 bỏ qua, 1 ca vườn quá giờ khi máy chạy dồn và đạt khi chạy riêng. Diễn tập nâng cấp 48/48 nhân vật đạt. **Chưa gồm** `fix/release-layers` và mọi commit sau `61c94dd9f`.
- **Trước khi phát hành commit khác:** chạy lại test và `tools/release/upgrade/run.sh v1.1.1` với một MySQL thử. Ở D2, cho nhân vật cũ **đi vài bước, chờ 5 giây, rồi mua một món**.
- Có hai migration mới: `004_mail`, `005_social`. Cả hai chỉ thêm bảng.

## 1. Rà nhánh

| Nhánh | Tình trạng | Làm gì |
|---|---|---|
| `main` | GitHub và máy khớp nhau tại `13810ade6` lúc rà | Nguồn phát hành |
| `fix/release-layers` | 1 commit, **chỉ có trên máy**, ghép vào main không xung đột | **Đưa vào main ở bước B2** |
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

Diễn tập bằng MariaDB 10.11, tài khoản tạo bởi chính server `v1.1.1` nhưng còn ít tiến độ. **Chưa thử được:** MySQL 8.4 thật, build Docker thật, Harbor, ArgoCD, iPhone.

## 3. Bẫy phải tránh

1. **`git merge fix/release-layers` trơn sẽ làm CI dừng.** CI bắt tiêu đề commit theo dạng `fix(...): ...`, còn merge mặc định tạo `Merge branch ...`. Dùng `cherry-pick`.
2. **Gộp xong thì mọi lần push code lên `main` đều tự lên live.** Trước giờ bước đóng gói hỏng nên vô tình chặn hộ. Nhiều session cùng commit vào `main`, nên cần quyết định Q1.
3. **Server dùng chiến lược `Recreate`: pod cũ bị tắt trước, không được giữ lại chờ pod mới.** Để CI tự rollout trước khi migrate thì game sập tới lúc migrate xong. Vì vậy phải tạm dừng ArgoCD.
4. **ArgoCD không chạy job migrate** (thư mục `jobs/` nằm ngoài đường dẫn đồng bộ). Phải apply tay. `P16-closure.md` ghi "để ArgoCD tạo lại" là sai.
5. **`/healthz` ở tên miền là của nginx**, luôn xanh. Kiểm server bằng `/api/content`.

## 4. Các bước

Lệnh `k` chạy trên `philand-01`:

```sh
ssh philand-01
alias k='sudo k3s kubectl'
```

### A. Chuẩn bị (không ảnh hưởng người chơi)

- [ ] A1. Chơi thử bản này trên iPhone thật: vào game, một trận, khoá màn hình 1 phút rồi mở lại.
- [ ] A2. Các session khác ngừng push `main` tới khi xong bước D. Có commit code mới sau `13810ade6` thì chạy lại test trước.
- [ ] A3. IP LAN còn đúng `192.168.1.9` không: `ip -4 addr show wlp1s0`. Khác thì sửa secret trước (DEPLOY-HOMELAB, rủi ro 3).
- [ ] A4. Đĩa còn ít nhất 5 GB: `df -h /`.
- [ ] A5. Sổ migration trên DB thật có đúng ba dòng dưới đây. Lệch thì **dừng**, vì `-migrate` sẽ từ chối.

  ```sql
  SELECT version, LEFT(checksum, 8) FROM phimond_reconstruction.schema_migrations;
  -- 001_initial.sql 9c27d7b3 · 002_character_slots.sql db28931d · 003_account_recovery.sql e64a6113
  ```

### B. Đóng gói image (game vẫn chạy bản cũ)

- [ ] B1. Tạm dừng ArgoCD tự triển khai, rồi xem lại đã dừng thật:

  ```sh
  k -n argocd patch application phimond --type merge -p '{"spec":{"syncPolicy":{"automated":null}}}'
  k -n argocd get application phimond -o jsonpath='{.spec.syncPolicy}'; echo   # không còn chữ automated
  ```
- [ ] B2. Trên máy phát triển, đưa bản gỡ chặn vào `main` và push:

  ```sh
  git fetch origin && git cherry-pick fix/release-layers && git push origin main
  ```
- [ ] B3. Chờ `release-main` xanh trên GitHub Actions. Phải có tag `v1.2.0` và commit `update phimond to v1.2.0` ở `phimond-infra`. CI đỏ thì dừng ở đây: live chưa đổi gì.

### C. Chuyển bản (game nghỉ vài phút, chọn lúc vắng)

- [ ] C1. Tắt server để dữ liệu được ghi hết:

  ```sh
  k -n phimond scale deploy/phimond-server --replicas=0
  k -n phimond wait --for=delete pod -l app=phimond-server --timeout=90s
  ```
- [ ] C2. Sao lưu, rồi kiểm file. Dòng cuối phải là `Dump completed`, và số dòng `INSERT INTO` cho `characters` phải từ 1 trở lên:

  ```sh
  read -rsp 'Mat khau MySQL: ' P; echo
  F=phimond-truoc-v1.2.0-$(date +%Y%m%d-%H%M).sql
  docker exec -e MYSQL_PWD="$P" philand.mysql mysqldump -u phimond --single-transaction --no-tablespaces \
    --set-gtid-purged=OFF phimond_reconstruction > "$F"
  tail -1 "$F"; grep -c 'INSERT INTO `characters`' "$F"; ls -lh "$F"
  ```

  Chép thêm một bản ra máy khác: `scp 'philand-01:phimond-truoc-*.sql' ~/`.
- [ ] C3. Chạy migration bằng image mới:

  ```sh
  k -n phimond delete job phimond-migrate --ignore-not-found
  curl -fsS https://raw.githubusercontent.com/fissama/phimond-infra/main/deploy/phimond/jobs/migrate-job.yaml -o migrate.yaml
  grep image: migrate.yaml                      # phải là v1.2.0
  k apply -f migrate.yaml
  k -n phimond wait --for=condition=complete job/phimond-migrate --timeout=180s
  k -n phimond logs job/phimond-migrate         # phải có chữ "ready"
  ```

  Sổ migration phải thêm `004_mail.sql 9b75ff4f` và `005_social.sql 53ac824a`.
- [ ] C4. Bật lại ArgoCD. Nó tự đưa server và web lên `v1.2.0`:

  ```sh
  k -n argocd patch application phimond --type merge -p '{"spec":{"syncPolicy":{"automated":{"prune":true,"selfHeal":true}}}}'
  k -n argocd annotate application phimond argocd.argoproj.io/refresh=normal --overwrite
  k -n phimond get deploy -o wide -w            # chờ cả hai ở v1.2.0 và đủ pod, rồi Ctrl+C
  k -n phimond logs deploy/phimond-server | tail
  ```

### D. Kiểm sau khi lên

- [ ] D1. `curl -s https://play.philand.io.vn/api/content | grep -o special_recipes | head -1` in ra `special_recipes`.
- [ ] D2. Đăng nhập một nhân vật cũ: linh thú, túi, vàng, vị trí còn đủ.
- [ ] D3. Tài khoản mới: chọn linh thú, đánh một trận, nói chuyện với Lio.
- [ ] D4. Mở Hòm thư, vườn, Dung hợp. Đứng yên 3 phút xem có rớt mạng không.
- [ ] D5. Mở thử trên iPhone.
- [ ] D6. Xem log server và số lần pod khởi động lại sau 1 giờ và sau 1 ngày.

## 5. Đường lùi

| Lúc phát hiện lỗi | Làm gì | Mất gì |
|---|---|---|
| Trước C3 | `k -n phimond scale deploy/phimond-server --replicas=1`, để ArgoCD tiếp tục dừng | Không mất gì |
| Sau C3, chưa ai vào bản mới | Revert commit `update phimond to v1.2.0` trong `phimond-infra`, rồi làm C4. Không cần khôi phục DB | Không mất gì |
| Đã có người chơi bản mới | Tạm dừng ArgoCD (B1), tắt server (C1), khôi phục dump, revert `phimond-infra`, rồi làm C4 | **Mọi tiến độ từ lúc C2** |

Server cũ vẫn mở được save mới, nhưng nó không biết trứng, trang bị, thư và truyện của bản mới, nên lần ghi sau có thể làm mất. Đừng lùi image mà bỏ qua bước khôi phục.

Vì mức cuối đắt, nên quyết định lùi hay không trong 30 phút đầu, lúc owner đang kiểm phần D. Sau đó sửa tiếp bằng `v1.2.1`.

Khôi phục (server đã tắt, vẫn trong phiên SSH có `$P` và `$F`):

```sh
docker exec -e MYSQL_PWD="$P" philand.mysql mysql -u phimond \
  -e 'DROP DATABASE phimond_reconstruction; CREATE DATABASE phimond_reconstruction CHARACTER SET utf8mb4 COLLATE utf8mb4_bin'
docker exec -i -e MYSQL_PWD="$P" philand.mysql mysql -u phimond phimond_reconstruction < "$F"
```

## 6. Owner cần chốt

**Q1. Sau lần này, push `main` có tự lên live không?**
- (a) **Khuyến nghị:** chuyển sang bấm nút. Push chỉ chạy test; muốn phát hành thì vào Actions → `release-main` → Run workflow. Thêm một dòng ở job `release`: `if: github.event_name == 'workflow_dispatch'`. Làm trước B2, và ở B3 bấm Run workflow.
- (b) Giữ như thiết kế cũ: mỗi lần push code là một lần game khởi động lại.

**Q2. Nhiều người chơi (thấy nhau, chat, bạn bè: `GAME_PRESENCE`).** Owner đã chốt bật trên bản thử trước, nhưng manifest hiện chỉ có bản live.
- (a) **Khuyến nghị:** phát hành `v1.2.0` với phần này tắt (mặc định), ổn 2–3 ngày thì bật trên live vào lúc vắng. Bật hay tắt chỉ là một dòng env trong `phimond-infra`.
- (b) Dựng bản thử riêng: thêm namespace, database và tên miền.

Chưa có lệnh cấm chat và màn duyệt báo xấu, nên trước khi bật cần có người đọc bảng `chat_reports`.
