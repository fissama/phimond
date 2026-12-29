# Quy trình nhánh và CI/CD

Owner chốt 2026-12-29. Bảo trì: [MAINTENANCE.md](MAINTENANCE.md).

```text
nhánh ngắn (p17/chuong-7)
   │  PR: `ci` phải xanh (Go, client, build, 2 bài e2e)
   ▼
 main ──► `main`: test, đóng gói ──► BẢN THỬ (khi biến STAGING = true)
                                        │  owner chơi thử; `e2e` đủ bộ mỗi đêm lúc 02:23
                                        ▼
                    nút 1 `release`: gắn vX.Y.Z cho đúng image đã thử, CHƯA đổi live
                                        ▼
                    nút 2 `rollout`: đưa web, server hoặc cả hai lên LIVE
```

Chọn trunk thay vì Git Flow vì game chỉ có một bản chạy; Git Flow hợp với sản phẩm nuôi nhiều phiên bản cùng lúc.

## Làm việc hằng ngày

1. Mỗi session một thư mục riêng: `git fetch && git worktree add ../phimond-wt/<tên> -b <nhánh> origin/main`.
2. Nhánh ngắn: `p17/…`, `fix/…`, `art/…`, sống 1–3 ngày. Việc dài thì gộp dần và giấu sau cờ tắt, như `GAME_PRESENCE`.
3. Mở PR, tiêu đề dạng `fix(client): …`, gộp kiểu squash. Số phiên bản tính từ các tiêu đề này: có `feat` thì tăng số giữa, còn lại tăng số cuối.
4. Migration chỉ thêm, không xoá hay đổi tên trong cùng bản.

## Phát hành

| Việc | Cách làm (GitHub → Actions) |
|---|---|
| Chốt một bản | `release` → Run workflow. Ghi chú bản nằm ở trang Releases |
| Đưa lên | `rollout` → nhập `vX.Y.Z`, chọn phần cần đổi |
| Lùi bản | `rollout` với số bản cũ |
| Sửa gấp | Nhánh từ tag đang live, sửa, chạy `release` với "Use workflow from" là nhánh đó, `rollout`, rồi đưa bản sửa về `main` |

- `rollout` **từ chối đưa server lên khi migration khác bản đang chạy**, trừ khi đánh dấu ô database. Lúc đó phải theo quy trình bảo trì.
- Đưa server lên là người chơi bị ngắt khoảng nửa phút (ước tính). Chỉ đổi web thì không ngắt ai.

## Các workflow

| File | Chạy khi | Đụng tới live? |
|---|---|---|
| `ci.yml` | Mở hoặc sửa PR | Không |
| `main.yml` | Gộp vào `main`, trừ khi chỉ đổi tài liệu, art nguồn, công cụ | Không |
| `e2e.yml` | Mỗi đêm, hoặc bấm tay | Không |
| `release.yml` | Bấm tay | Không |
| `rollout.yml` | Bấm tay (live), hoặc `main.yml` gọi (bản thử) | **Có** |
| `images.yml` | Hai workflow trên gọi | Không |

## Owner cần bật tay

- [ ] GitHub → Settings → Branches: bảo vệ `main` (bắt buộc PR, bắt buộc các check của `ci`, cấm force push). **Bật khi các session đang dở đã push xong.**
- [ ] GitHub → Settings → General: chỉ cho "Squash merging", lấy tiêu đề PR làm tiêu đề commit.
- [ ] Tuỳ chọn: Settings → Environments → `production` → Required reviewers, thêm một lần xác nhận trước khi lên live.
- [ ] Bản thử: 6 bước trong README của repo `phimond-infra`.

## Còn để sau

Sao lưu database hằng đêm; đưa ảnh sang CDN (image web đang 591 MB mỗi bản).
