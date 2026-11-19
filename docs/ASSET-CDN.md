# Asset qua CDN `salt.philand.io.vn` (AD6/AD7)

Từ v1.1.3 (hoặc bản chứa commit AD6), client tải ảnh/json/âm thanh **đã băm tên** từ `salt.philand.io.vn`: một bucket trên Garage (S3 tự host ở homelab, `s3.philand.io.vn`) đi qua Cloudflare. Tính năng **tắt mặc định**: chưa đặt biến repo `ASSET_BASE` thì CI build y như trước (mọi asset cùng origin `play.philand.io.vn`). Làm xong các bước dưới rồi mới đặt biến.

## Cách hoạt động

- `vite build` băm tên asset (`tên.<10 hex>.đuôi`, AD1). Khi build với `VITE_ASSET_BASE=https://salt.philand.io.vn/`, client tải texture, json, nhạc theo thứ tự **CDN → cùng origin (bản băm) → cùng origin (tên gốc)**. Image web **vẫn chứa đủ asset**, nên CDN lỗi thì game vẫn chạy, chỉ chậm hơn một nhịp.
- Ảnh UI trong CSS (khung, nút) vẫn lấy cùng origin ở giai đoạn này.
- CI (`release-main.yml`, bước *Upload assets to CDN*): build image web → chép file đã băm ra khỏi image → `aws s3 sync` lên bucket (chỉ file chưa có, **không xóa, không ghi đè**) với `Cache-Control: public, max-age=31536000, immutable` và đúng `Content-Type` → kiểm tra một trang atlas tải được từ CDN và có header CORS → mới push image và rollout. Bước này lỗi thì release dừng, production không đổi.
- File cũ không bị xóa: người đang chơi bản trước vẫn tải được file của bản đó. Bucket tăng dần (khoảng 54 MB lần đầu, sau đó chỉ thêm file đổi). Dọn file cũ là việc thủ công, hiếm khi cần.

## Thiết lập một lần

### 1. Garage (trên homelab)

Lệnh `garage` có thể là `docker exec <container-garage> /garage ...` tùy cách cài. Xem `garage.toml` để biết `s3_region` (thường `garage`) và cổng web (`[s3_web] bind_addr`, mặc định `3902`).

```sh
garage bucket create salt.philand.io.vn
garage bucket website --allow salt.philand.io.vn          # phục vụ công khai qua cổng web, KHÔNG liệt kê thư mục
garage key create phimond-assets-ci
garage bucket allow --read --write --owner salt.philand.io.vn --key phimond-assets-ci
garage key info phimond-assets-ci --show-secret           # lấy Key ID + Secret cho GitHub
```

Garage web chọn bucket theo header `Host`: tên bucket trùng đúng domain `salt.philand.io.vn` là đủ (không cần alias khác).

CORS (Three.js chỉ dùng được ảnh khác domain làm texture khi có CORS), chạy từ máy có `aws` CLI với key vừa tạo:

```sh
cat > /tmp/cors.json <<'J'
{"CORSRules":[{"AllowedOrigins":["https://play.philand.io.vn"],"AllowedMethods":["GET","HEAD"],"AllowedHeaders":["*"],"MaxAgeSeconds":86400}]}
J
AWS_ACCESS_KEY_ID=<key id> AWS_SECRET_ACCESS_KEY=<secret> AWS_DEFAULT_REGION=garage \
  aws s3api put-bucket-cors --bucket salt.philand.io.vn --cors-configuration file:///tmp/cors.json \
  --endpoint-url https://s3.philand.io.vn
```

### 2. Cloudflare

Tunnel `philand-01` là remote-managed (xem `DEPLOY-HOMELAB.md` rủi ro #8): sửa trên dashboard, không sửa file local.

1. **Public hostname**: Zero Trust → Networks → Tunnels → `philand-01` → Public Hostname → thêm `salt.philand.io.vn` → `http://localhost:3902` (cổng web Garage).
2. **Cache Rule** (Caching → Cache Rules): `http.host eq "salt.philand.io.vn"` → *Eligible for cache*, Edge TTL *Use cache-control header*. (Mặc định Cloudflare không cache `.json`; rule này cache cả json đã băm.)
3. **Chống nhúng trộm — mức 2** (Security → WAF → Custom rules), hành động *Block*:
   ```
   (http.host eq "salt.philand.io.vn" and http.referer ne "" and not starts_with(http.referer, "https://play.philand.io.vn/"))
   ```
   Cho phép Referer rỗng (một số trình duyệt/tiện ích riêng tư bỏ Referer; chặn luôn thì người chơi đó bị mất ảnh). Hệ quả: tải trực tiếp bằng curl không Referer vẫn được — mức này chỉ chặn trang web khác nhúng ảnh của mình.
4. **Giới hạn tốc độ — mức 3** (Security → WAF → Rate limiting rules): khi `http.host eq "salt.philand.io.vn"`, đếm theo IP, quá **400 request / 10 giây** thì *Block* 10 giây. Người chơi thật lần đầu vào game tải khoảng 30–100 file, nên ngưỡng này chỉ chặn bot tải hàng loạt. Gói Free giới hạn số rule và chu kỳ đếm; chỉnh theo gói hiện có.
5. **Mức 1 — không liệt kê**: Garage website không liệt kê thư mục, S3 API không cho đọc ẩn danh. Kiểm tra ở mục *Kiểm tra*.

### 3. GitHub (repo `fissama/phimond`, Settings → Secrets and variables → Actions)

| Loại | Tên | Giá trị |
|---|---|---|
| Variable | `ASSET_S3_ENDPOINT` | `https://s3.philand.io.vn` |
| Variable | `ASSET_S3_BUCKET` | `salt.philand.io.vn` |
| Variable | `ASSET_S3_REGION` | `s3_region` trong `garage.toml` (mặc định `garage`) |
| Secret | `ASSET_S3_KEY_ID` | Key ID của `phimond-assets-ci` |
| Secret | `ASSET_S3_SECRET` | Secret của `phimond-assets-ci` |
| Variable | `ASSET_BASE` | `https://salt.philand.io.vn/` — **đặt sau cùng**, khi mục *Kiểm tra* đã ổn. Đây là công tắc bật CDN |

## Kiểm tra

Trước khi đặt `ASSET_BASE` (thử bằng một file bất kỳ):

```sh
echo ok > /tmp/t.0123456789.json
AWS_ACCESS_KEY_ID=<id> AWS_SECRET_ACCESS_KEY=<secret> AWS_DEFAULT_REGION=garage \
  aws s3 cp /tmp/t.0123456789.json s3://salt.philand.io.vn/t.0123456789.json --endpoint-url https://s3.philand.io.vn \
  --content-type application/json --cache-control 'public, max-age=31536000, immutable'
curl -sI -H 'Origin: https://play.philand.io.vn' https://salt.philand.io.vn/t.0123456789.json
#   → 200, access-control-allow-origin: https://play.philand.io.vn, cache-control immutable
curl -s -o /dev/null -w '%{http_code}\n' https://salt.philand.io.vn/                     # → 404 (không liệt kê)
curl -s -o /dev/null -w '%{http_code}\n' https://s3.philand.io.vn/salt.philand.io.vn     # → 403 (không đọc ẩn danh)
curl -s -o /dev/null -w '%{http_code}\n' -H 'Referer: https://evil.example/' https://salt.philand.io.vn/t.0123456789.json   # → 403 (chặn nhúng)
```

Sau lần phát hành đầu có `ASSET_BASE`: mở game, tab Network → ảnh `hd2d/atlas/…webp` tải từ `salt.philand.io.vn`, cột *Remote address* là Cloudflare; tải lại trang thấy *(disk cache)*.

## Tắt CDN / sự cố

- **Tắt:** xóa biến `ASSET_BASE` rồi phát hành lại → client chỉ dùng cùng origin. Không cần đổi code.
- **CDN/Garage chết khi đang chạy:** client tự lùi về cùng origin (chậm hơn một nhịp ở mỗi ảnh nếu CDN treo thay vì từ chối ngay). Không cần rollback.
- **Release dừng ở bước Upload:** đọc log bước đó (key sai quyền, bucket chưa có, CORS thiếu, tunnel chưa trỏ). Production không bị đổi vì bước push image chưa chạy.

## Giai đoạn sau (chưa làm)

Khi CDN ổn định ≥ 2 tuần: bỏ asset khỏi image web (image chỉ còn JS/HTML, gỡ hẳn giới hạn 100 MB khi push qua Cloudflare), chuyển ảnh UI trong CSS sang CDN. Khi đó mất đường lùi cùng origin, nên chỉ làm khi CDN đã đáng tin.
