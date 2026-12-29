# Quy trình nhánh và CI/CD

Lập 2026-12-29. **Đề xuất, chờ owner chốt.** Lập kế hoạch cho sau `v1.2.0`; riêng bước 1 nên làm trước.

## 1. Vấn đề hiện nay

| Vấn đề | Hậu quả đã gặp |
|---|---|
| Push `main` là lên live | Muốn lưu code lên GitHub cũng phải cân nhắc |
| Nhiều session cùng sửa một thư mục, cùng nhánh `main` | Làm trùng việc (Đợt 2 làm hai lần), dính file dở của nhau |
| CI đỏ từ 2026-12-02 mà vẫn push tiếp | Không ai còn nhìn CI, 207 commit dồn lại một lần phát hành |
| Không có bản thử | Bản mới gặp MySQL thật lần đầu ngay trên live |
| Migration chạy tay | Dễ quên, dễ sai thứ tự |
| `main` không được bảo vệ | Ai cũng force push được |

## 2. Chọn mô hình nào

| Mô hình | Hợp khi | Với Phimond |
|---|---|---|
| Git Flow (`develop`, `release/*`, `hotfix/*`, `main`) | Phải nuôi nhiều phiên bản cùng lúc | Thêm nhánh dài ngày và merge hai chiều, trong khi game chỉ có một bản chạy |
| **Trunk + bản thử + bấm nút phát hành** | Một bản chạy, cập nhật thường xuyên | **Khuyến nghị** |
| Push là lên live (hiện nay) | Có test rất dày, lùi được dễ | Không hợp: server khởi động lại là ngắt người chơi, save không lùi được |

Nguồn tham khảo: [Atlassian: trunk-based development](https://www.atlassian.com/continuous-delivery/continuous-integration/trunk-based-development), [Splunk: so sánh hai mô hình](https://www.splunk.com/en-us/blog/learn/trunk-based-development-vs-gitflow.html), [GitHub: environments](https://docs.github.com/actions/managing-workflow-runs-and-deployments/managing-deployments/managing-environments-for-deployment).

## 3. Luồng đề xuất

```text
nhánh ngắn (p17/chuong-7)
   │  PR: Go, client, e2e rút gọn phải xanh
   ▼
 main ──► build image MỘT lần ──► BẢN THỬ (tự động, DB riêng)
                                     │  owner chơi thử, e2e đầy đủ mỗi đêm
                                     ▼
                              bấm "Phát hành" + duyệt
                                     │  đúng image đã thử, không build lại
                                     ▼
                                   LIVE, gắn tag vX.Y.Z
```

**Nhánh**
- `main` luôn chạy được. Không push thẳng, vào bằng PR (squash).
- Nhánh ngắn: `p17/…`, `fix/…`, `art/…`. Sống 1–3 ngày. Việc dài hơn thì gộp dần và giấu sau cờ tắt, như `GAME_PRESENCE`.
- **Mỗi session một `git worktree` riêng**, dùng chung `.git` nên không phải chép lại kho. Hết cảnh dính file dở của nhau.
- Sửa gấp: tạo nhánh từ tag đang live, sửa, thử, phát hành `vX.Y.Z+1`, rồi cherry-pick về `main`.

**Phiên bản:** `vMAJOR.MINOR.PATCH`. Tag chỉ gắn khi lên live. Ghi chú bản tự gom từ tiêu đề commit.

**Migration**
- Chỉ thêm, không xoá hay đổi tên trong cùng bản. Muốn xoá thì bản sau mới xoá.
- Tự chạy bằng job `PreSync` của ArgoCD, sau bước sao lưu tự động. Chỉ an toàn khi migration thuộc loại thêm; đã thử server cũ chạy bình thường trên DB đã thêm bảng.
- PR có file trong `migrations/` hoặc đổi định dạng save phải ghi loại cập nhật (B hay C trong [MAINTENANCE.md](MAINTENANCE.md)).

**Bản thử**
- Namespace `phimond-staging`, database `phimond_staging`, tên miền riêng, chỉ owner vào được (Cloudflare Access).
- Chạy trên cùng homelab nên không tốn thêm tiền; tốn thêm khoảng 0,5–1 GB RAM.
- Đây cũng là nơi thử nhiều người chơi, đúng quyết định "bật trên bản thử trước" của owner.

**Duyệt lên live:** dùng Environment `production` của GitHub với người duyệt là owner. Kho công khai nên tính năng này dùng miễn phí.

## 4. Lộ trình

| Bước | Việc | Khi nào |
|---|---|---|
| **1** | Tách phát hành khỏi push: job `release` chỉ chạy khi bấm nút. Bật bảo vệ `main` chống force push | **Trước `v1.2.0`** |
| 2 | Phát hành `v1.2.0` theo [RELEASE-v1.2.0.md](RELEASE-v1.2.0.md) | |
| 3 | Dựng bản thử, `main` tự lên bản thử | Ngay sau `v1.2.0` |
| 4 | Build một lần, đưa đúng image đó lên live | Cùng bước 3 |
| 5 | PR bắt buộc, mỗi session một worktree, ghi vào `AGENTS.md` | Cùng bước 3 |
| 6 | Sao lưu DB hằng đêm và migration tự động | Sau khi bản thử ổn |
| 7 | Đưa ảnh sang CDN để image web nhẹ đi (đang 591 MB mỗi bản) | Khi thấy build chậm |

Muốn chắc hơn thì làm bước 3 trước bước 2: `v1.2.0` được thử trên MySQL thật trước khi lên live, đổi lại phát hành muộn hơn.

## 5. Owner cần làm tay

- GitHub: bật bảo vệ `main`, tạo Environment `production`.
- MySQL: tạo database và user cho bản thử.
- Cloudflare: thêm tên miền bản thử và khoá Access.
