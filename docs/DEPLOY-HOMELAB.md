# Triển khai Phimond lên homelab (k3s + Harbor + ArgoCD)

Luồng: nút `release` (repo `fissama/phimond`) → test → build 2 image lên Harbor → tag `vX.Y.Z`; rồi nút `rollout` →
bump tag trong `fissama/phimond-infra` → ArgoCD (Application `phimond`) rollout vào namespace `phimond` → Traefik → Cloudflare Tunnel.

| Thành phần | Image | Ghi chú |
|---|---|---|
| Server Go | `harbor.philand.io.vn/phimond/phimond-server:vX.Y.Z` | `apps/game-server/Dockerfile`, cổng 8090, **1 bản sao, Recreate** |
| Web (client Vite) | `harbor.philand.io.vn/phimond/phimond-web:vX.Y.Z` | `deploy/web/Dockerfile`, nginx không root, cổng 8080, 2 bản sao |

> **Phimond là hệ thống độc lập**, chỉ dùng chung hạ tầng với philandz trên cùng homelab:
> k3s cluster, ArgoCD instance (ns `argocd`), Harbor instance, MySQL instance, Cloudflare tunnel `philand-01`.
> Ranh giới cô lập: namespace k8s `phimond`, Harbor project `phimond`, database `phimond_reconstruction`,
> user MySQL `phimond`, repo GitOps `fissama/phimond-infra`, host `play.philand.io.vn`.

Một host, cùng origin: `/` → web, `/api` và `/ws` → server. Domain mặc định `play.philand.io.vn`
(đổi trong `server-deployment.yaml` (`GAME_ALLOWED_ORIGINS`, `GAME_PUBLIC_URL`) và `ingress.yaml`).

## Vì sao server chỉ 1 bản sao
Phiên đăng nhập, nhân vật online và giới hạn tốc độ nằm trong bộ nhớ tiến trình. Hai bản sao sẽ lệch trạng thái.
Hệ quả: mỗi lần rollout server **ngắt kết nối người chơi** vài giây, nên workflow bỏ qua thay đổi chỉ về tài liệu/manifest/art nguồn.

## Thiết lập một lần

### Repo GitOps riêng: `fissama/phimond-infra`

Manifest k8s **không** nằm trong repo code. Lý do: repo code có `.git` ~5,8 GB và tree HEAD ~7,1 GB blob
(`apps/game-web/art-src` 3,5 GB / 15.588 file, `apps/game-client` 2,95 GB / 29.549 file).
ArgoCD **không hỗ trợ sparse-checkout** (chỉ CI mới có), nên trỏ thẳng vào repo code sẽ khiến
repo-server phải `git clone --depth 1` ~7 GB và fetch lại mỗi commit.

| Repo | Nội dung | Phạm vi |
|---|---|---|
| `fissama/phimond` | code server + client + `deploy/web` (Dockerfile, nginx.conf) | public |
| `fissama/phimond-infra` | **nguồn chân lý duy nhất** của manifest: `deploy/phimond/*` + `deploy/argocd/phimond.yaml` | public |

ArgoCD đọc repo public → **không cần repo credential** trong ArgoCD.

### Các bước thiết lập

1. **Harbor**: tạo project `phimond` + robot account `phimond-ci` (quyền push + pull, chỉ trong project `phimond`).
   Tên đầy đủ để `docker login` là `robot$phimond+phimond-ci` (Harbor 2.14 gắn tên robot theo `<project>+<robot>`).
   Robot này là credential CI duy nhất của Phimond — không dùng `admin` của Harbor.
   Lưu ý: Harbor **bỏ qua** trường `secret` khi tạo robot qua API → phải `PATCH /api/v2.0/robots/{id}` để set secret sau,
   hoặc lấy secret trả về lúc POST.
2. **GitHub Secrets** của repo `fissama/phimond`: `HARBOR_HOST` (`harbor.philand.io.vn`), `HARBOR_USER` (`robot$phimond+phimond-ci`),
   `HARBOR_PASS` (mật khẩu robot), `INFRA_DEPLOY_KEY` (private key SSH) + `INFRA_KNOWN_HOSTS`.
   Bật branch protection cho `main` (chặn force push).
   - **Deploy key SSH** (không dùng PAT): tạo keypair ed25519, đăng ký public key làm **deploy key (write)** trên `fissama/phimond-infra`,
     rồi lưu private key + `known_hosts` (3 host key của github.com, lấy từ `GET /meta`) vào 2 secret trên.
     Blast radius đúng 1 repo; không cần copy/paste token cá nhân, không lộ quyền repo khác.
     Workflow clone bằng `git@github.com:${INFRA_REPO}.git` với `GIT_SSH_COMMAND` trỏ vào `~/.ssh/id_deploy`.
   - Harbor robot đặt tên đầy đủ theo Harbor 2.14: `robot$<project>+<robot>` (ở đây `robot$phimond+phimond-ci`).
3. **Repo `fissama/phimond-infra`**: **nguồn chân lý duy nhất** của manifest k8s — `deploy/phimond/*.yaml`,
   `deploy/phimond/jobs/migrate-job.yaml`, `deploy/argocd/phimond.yaml`.
   Manifest **không** nằm trong repo code (thư mục `deploy/homelab/` đã dọn khỏi `fissama/phimond`).
   Mọi thay đổi hạ tầng của Phimond đều commit ở repo này, không đụng `philandz/infra`.
4. **Namespace riêng `phimond`**: cần Secret `harbor-pull` trong namespace này (SealedSecret như `philandz/infra`'s
   `deploy/bootstrap/`, tạo lại cho namespace `phimond`) và Secret `phimond-env`.
5. **Secret `phimond-env`**: tạo bằng `kubeseal` (cert công khai lấy từ `kube-system/sealed-secrets-key*`), commit SealedSecret
   vào `phimond-infra/deploy/phimond/sealed-env.yaml`. Không commit giá trị thật. Dùng **database MỚI**
   (`phimond_reconstruction`) và user chỉ có quyền trên database đó.
   - `MYSQL_HOST=10.42.0.1` — địa chỉ `cni0` của node trong cụm k3s, không đổi theo router (trước 2026-12-29 là IP LAN) (MySQL container `philand.mysql` publish `0.0.0.0:3306`).
     IP này do DHCP cấp và **đã đổi 1 lần (2026-11-19): `.11` → `.9`**. Xem Rủi ro #3.
   - `MYSQL_TLS=false` — MySQL 8.4.7 có `require_secure_transport=OFF`.

   **Seal lại khi đổi giá trị.** Chỉ đổi **đúng khóa cần đổi**, không giải mã các khóa còn lại
   (`MYSQL_PASSWORD`, `MYSQL_USER`…) và không cần private key:
   ```sh
   echo -n '10.42.0.1' | kubeseal --raw --cert ~/phimond-sealed-cert.pem \
     --namespace phimond --name phimond-env --from-file=/dev/stdin
   ```
   Nếu kubeseal không nhận `/dev/stdin`: ghi giá trị (không xuống dòng) ra file tạm rồi `--from-file=<file>`,
   xoá file sau đó. Thay **duy nhất** dòng `MYSQL_HOST:` trong `phimond-infra/deploy/phimond/sealed-env.yaml`
   bằng giá trị mới (giữ nguyên thụt lề), rồi commit + push `phimond-infra` để ArgoCD sync.
6. **GAME_TRUSTED_PROXIES**: mặc định `10.42.0.0/16` (dải pod k3s). Traefik pod IP `10.42.0.4` → nằm trong dải này, giữ nguyên.
   Xác minh bằng `kubectl -n kube-system get pods -o wide | grep traefik`.
7. **Cloudflare Tunnel** (dùng chung tunnel `philand-01`): thêm vào `/etc/cloudflared/config.yml` trên homelab
   ```
   - hostname: play.philand.io.vn
     service: http://127.0.0.1:30958     # cùng upstream Traefik như v2.philand.io.vn
   ```
   rồi `sudo systemctl restart cloudflared`. Cần SSH vào `philand-01` (chạy `cloudflared access login` trước nếu bị `bad handshake`).
   Cập nhật cả bản mirror `philandz/scripts/cloudflared_config.yml` trong repo `philandz/infra`.
   Tạo bản ghi DNS `play.philand.io.vn` trỏ về Cloudflare (các host hiện có dùng A record proxy).
8. Áp Application: `ssh philand-01 'sudo k3s kubectl apply -f phimond.yaml'` (file từ `phimond-infra/deploy/argocd/`).

## Lần phát hành đầu (v1.0.0)
1. Bảo đảm commit đầu của `main` là commit đã kiểm tra, rồi `git push origin main`. Workflow chạy test, tạo tag `v1.0.0` (khi chưa có tag nào),
   build và push image, bump infra.
2. **Trước khi server khởi động lần đầu: tạo database và chạy migration** (không hoàn tác được):
   - Dump nếu database đã tồn tại: `mysqldump --single-transaction phimond_reconstruction > phimond-YYYYMMDD.sql`.
   - `kubectl apply -f deploy/phimond/jobs/migrate-job.yaml` rồi `kubectl -n phimond logs -f job/phimond-migrate`.
     Binary `-migrate` tự tạo database riêng và áp 001, 002, 003 theo thứ tự. Migration 003 chưa từng chạy trên MySQL thật,
     theo dõi log kỹ.
   - Pod server chưa Ready đến khi database có đủ bảng; cứ chạy migrate trước rồi `kubectl -n phimond rollout restart deploy/phimond-server`.
3. ArgoCD sync tự động. Kiểm tra: `kubectl -n phimond get pods`, `kubectl -n phimond logs deploy/phimond-server`.

## Phát hành các bản sau
Push `main` với commit `<type>(<scope>): <subject>` (feat|fix|docs|style|refactor|perf|test|chore|ci|build|deploy|art).
Version: có `!` hoặc `BREAKING CHANGE` → major, có `feat` → minor, còn lại → patch (tính trên mọi commit từ tag trước).
Có migration mới: dump, xóa job cũ (`kubectl -n phimond delete job phimond-migrate`), chạy lại job, rồi để server rollout.

## Kiểm tra sau deploy
- `curl -s https://play.philand.io.vn/healthz` → `ok`. **Đây là nginx tĩnh** (`deploy/web/nginx.conf` có
  `location = /healthz { return 200 "ok\n"; }`), **không phản ánh trạng thái game server** — web sống thì `/healthz` vẫn 200.
- `curl -s https://play.philand.io.vn/api/content | head -c 200` → JSON (server). **Đây mới là kiểm tra game server.**
  - `503` + body `no available server` → server **không Ready** (xem Rủi ro #3).
- Mở game, đăng ký tài khoản thử, tạo nhân vật, vào game, rồi xóa tài khoản thử bằng chức năng xóa tài khoản của game.
- Mở `/hd2d/assets.json`, một vài PNG (`/hd2d/walker-boy.run.png`) không 404.
- **Để yên trong game 2–3 phút** xem WebSocket có bị rớt không (xem Rủi ro).

## Quay lại bản cũ
- Đổi tag image về bản trước trong `fissama/phimond-infra` (`git revert` commit `chore(deploy): update phimond ...`); ArgoCD tự rollout.
- Database chỉ đi tiến: quay lại image cũ không hoàn tác migration. Muốn hoàn tác dữ liệu phải khôi phục từ dump.

## Rủi ro đã biết
1. **WebSocket và Cloudflare**: Cloudflare ngắt kết nối WebSocket im lặng sau khoảng 100 giây. Server và client hiện **không có ping/heartbeat**
   (chưa xác minh game có gửi dữ liệu định kỳ khi đứng yên). Nếu bị rớt, cần thêm ping 30 giây ở server hoặc client (thay đổi mã, cần phát hành riêng).
2. **Kích thước repo**: `.git` ~11 GB, tree HEAD ~37 GB (22.673 file theo dõi; `art/` chiếm phần lớn, 17.042 file).
   Workflow dùng `sparse-checkout` + `filter: blob:none` (chỉ lấy `apps/game-server`, `apps/client`, `packages`, `data`, `migrations`, `deploy`) để CI không tải art nguồn.
   ArgoCD **không** có sparse-checkout → manifest phải nằm ở repo riêng `fissama/phimond-infra` (đã tách), nếu không ArgoCD sẽ clone ~7 GB.
   Nếu thêm thư mục mới mà Dockerfile cần, phải thêm vào `sparse-checkout`.
3. **IP homelab do DHCP** — đã hết phụ thuộc từ 2026-12-29: `MYSQL_HOST` là `10.42.0.1`. Trước đó trỏ IP LAN; IP đổi từ `.9` sang `.3` làm live sập khoảng 4 tuần mà không ai biết (pod khởi động lại 8.068 lần).
   Phần dưới giữ lại để nhận ra triệu chứng nếu gặp lại.
   Mất điện hoặc hết hạn DHCP là IP đổi → server không kết nối được MySQL.

   **Triệu chứng thật (đã gặp 2026-11-19):**
   - Pod `phimond-server` ở `CrashLoopBackOff` (server `log.Fatal` ngay khi `persistence.Open` lỗi → `main.go` thoát).
   - Log server: `database is not a marked Phimond schema; refusing access` — **không phải** DB sai schema, mà là
     `verifyMarker` quyền truy cập **nhầm MySQL ở IP cũ** (IP cũ trỏ sang MySQL của host khác).
   - Site: `/api/*` và `/ws` trả `503` với body `no available server` (Traefik không có endpoint Ready).
     `/healthz` vẫn trả `200` vì đó là nginx tĩnh — **không dùng `/healthz` để kết luận server sống**.

   **Xử lý:**
   ```sh
   ssh philand-01 'ip -4 addr show wlp1s0'                       # 1. IP LAN hiện tại
   ssh philand-01 'sudo k3s kubectl -n phimond patch secret phimond-env \
     -p "{\"data\":{\"MYSQL_HOST\":\"$(echo -n 10.42.0.1 | base64)\"}}" --type=merge'   # 2. sửa tạm
   ssh philand-01 'sudo k3s kubectl -n phimond rollout restart deploy/phimond-server'     # 3. restart
   ```
   Bản sửa tạm ở bước 2 **có thể bị controller/ArgoCD ghi đè về giá trị trong SealedSecret** → phải seal lại
   trong `phimond-infra` (xem mục "Secret `phimond-env`") để giá trị mới được đồng bộ bền vững.

   **Khuyến nghị:** đặt DHCP reservation trên router cho homelab để IP LAN cố định, hết phụ thuộc thủ công.
4. **Image do CI build, không build thử cục bộ** (môi trường phát triển không có Docker). Đã build/push qua CI nhiều lần
   (v1.0.0 → v1.1.1), nên rủi ro build cơ bản đã được kiểm chứng. Phần còn lại là **giới hạn kích thước layer qua Cloudflare** (xem Rủi ro #13).
5. **Dockerfile.dockerignore** riêng cho web và server; `.dockerignore` gốc cũ không bị thay đổi.
6. **Server Go**: `go test ./...` chạy trong CI mỗi lần phát hành (job `test`) — đây là cổng kiểm tra chính, đã xanh ở mọi bản phát hành.
7. **Đây là hệ thống độc lập**: mọi thay đổi trong `phimond-infra` chỉ ảnh hưởng namespace `phimond`. Không được đụng service của philandz
   (`philandz`, `philand`, `philand-sandbox` namespace) hay repo `philandz/infra`.
8. **Cloudflare Tunnel `philand-01` là remote-managed**: Cloudflare đẩy config từ dashboard (`version=N`) và **ghi đè** file local
   `/etc/cloudflared/config.yml`. File local chỉ là **mirror** — sửa file + `systemctl restart` **không có tác dụng**
   (cloudflared vẫn nạp config cũ từ xa). Muốn thêm hostname phải sửa ở dashboard
   (Zero Trust → Networks → Tunnels → philand-01 → Public Hostname) hoặc qua API:
   ```
   PUT https://api.cloudflare.com/client/v4/accounts/<accountID>/cfd_tunnel/<tunnelID>/configurations
   Authorization: Bearer <apiToken lấy từ /root/.cloudflared/cert.pem>
   body: {"config":{"ingress":[...]},"source":"cloudflare"}
   ```
   Bắt buộc: rule cuối cùng phải là catch-all (`http_status:404`, không có `hostname`).
   DNS vẫn tạo bằng `cloudflared tunnel route dns philand-01 <host>`.
9. **Traefik v3 không còn đọc annotation `kubernetes.io/ingress.class`**: Ingress phải có `spec.ingressClassName: traefik`
   (giống `philandz/infra`'s `deploy/gateway/ingress.yaml`). Thiếu nó → Ingress không được Traefik nhận → **mọi request trả 404**
   dù pod đã Running.
10. **Migration SQL không được chứa `;` trong comment**: `bootstrap.go` tách câu lệnh bằng `strings.Split(file, ";")`,
    nên một `;` trong comment sẽ cắt sai giữa comment và câu lệnh → MySQL báo `Error 1064`.
    `migrations/003_account_recovery.sql` dòng 1 đã dính lỗi này; lần phát hành đầu phải vá tay trong DB
    (chạy 3 câu DDL còn lại + `INSERT` vào `schema_migrations` với checksum sha256 đúng của file trong image).
    **Trước khi viết migration mới: không dùng `;` trong comment, và chạy thử `-migrate` trên DB thật.**
11. **ArgoCD hiển thị `Progressing` + `resources: null`** cho mọi app trên cluster này (kể cả `web`, `gateway` đang chạy tốt).
    Đây là hành vi có sẵn của ArgoCD v3.2.5 trên k8s 1.34, **không phải** lỗi của Phimond — kiểm tra `kubectl get pods` thay vì tin
    trạng thái health của ArgoCD.
12. **Thêm hostname mới phải làm cả 4 nơi**: (1) Ingress có `ingressClassName`, (2) remote config của tunnel (dashboard/API),
    (3) DNS (`cloudflared tunnel route dns`), (4) bản mirror `philandz/scripts/cloudflared_config.yml` trong repo `philandz`.
13. **Harbor nằm sau Cloudflare → mỗi layer image phải < 100 MB**: khi `docker push`, mỗi layer là 1 request PUT nguyên khối;
    quá giới hạn của Cloudflare sẽ bị từ chối bằng **`413 Payload Too Large`** và CI fail ở step *Build and push images*
    (đã xảy ra lần phát hành v1.1.1 đầu tiên, 2026-11-18).
    `deploy/web/Dockerfile` đã tách bản build thành **một layer cho mỗi thư mục** (`hd2d`, `ui`, `battle`, `pets`, `audio`)
    và **tự chặn** ngay trong build nếu một thư mục vượt 90 MB. Khi art lớn lên và gate này báo lỗi → **phải tách thêm layer**
    (thêm `COPY` cho thư mục con) hoặc giảm kích thước ảnh, chứ không nới ngưỡng.
14. **Commit bump của CI đổi cả `jobs/migrate-job.yaml`**: cùng một lần bump tag image trong `phimond-infra`, image của
    Job migrate cũng đổi theo. Job **không sửa được template** → nếu ArgoCD báo lỗi ở Job thì xoá để tạo lại:
    ```sh
    kubectl -n phimond delete job phimond-migrate
    ```
    Chỉ làm khi bản phát hành **có** migration mới (bản không có migration thì Job không cần chạy lại).
