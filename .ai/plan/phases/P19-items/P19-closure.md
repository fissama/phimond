# P19 — Closure (2026-11-26)

**Kết luận: ĐÓNG (đạt ở mức test tự động; owner đã miễn chơi thử tay trên máy thật).** Code P19a–d đã commit cục bộ, **chưa push/phát hành**.

## Căn cứ
- Go `go test -race ./...` + `go vet` đạt; bộ MySQL (MariaDB 10.11) đạt 4/4 lần chạy liên tiếp, gồm 6 test đối kháng exactly-once/đồng thời. Client `npm run check` (typecheck + vitest 39 + build) đạt. `check_items.py` 0 lỗi. `load_gameplay_test.mjs` 7/7. `build_maps.py --check` đạt.
- Playwright tự động: 24 mục (19/11) + bài "người chơi khó tính" (22/11, chạy lại 26/11 sau khi đổi quầy): tiếng Việt, túi đầy, spam mua, điện thoại 390×844.
- Chi tiết lỗi đã sửa: `P19-adversarial-report-20261122.md`. 26/11 thêm: chia/nhân EXP **chỉ bán bằng Tinh Thạch** (`exp_share_30` = 8, bỏ bán 300 vàng); sửa data race `pingInterval` (test keepalive).

## Quyết định owner chốt
- Không cần chơi thử tay/máy thật. "Bỏ hết cả chồng": giữ nguyên. "Nhận tất cả" bỏ qua thư lỗi: đồng ý.

## Chưa kiểm chứng / chuyển tiếp (không chặn đóng)
| Việc | Phase/nơi xử lý |
|---|---|
| Chưa chạy `sh tools/check.sh` đầy đủ và `npm run e2e` thật trên máy owner (máy không có Go; đã chạy từng phần trong container trên HEAD cũ hơn) | Trước khi push |
| MySQL 8/Aiven thật, thiết bị thật | Trước khi push / P02 đo iPhone |
| 4 công cụ cũ (`smoke`, `latency`, `load_gameplay`, `e2e_gameplay_full`) gọi `shop.buy` thiếu `npc_id` (bot phải đi tới NPC); smoke thiếu `terms:true` | Việc nhỏ riêng |
| ~~5 icon vật phẩm mới~~ — **xong 2026-11-27** (batch-19-p19-items, `check_items.py` 0 cảnh báo; file `public/ui` ra bản khi push) | — |
| Giá Tinh Thạch (8/20/30/50/40) là giá giữ chỗ; P15 đo thu nhập để chỉnh | P15 |
| Trước push: backup MySQL, `crystals<>0` trên prod, migration `004_mail`; push gây release + ngắt người chơi | Owner ra lệnh |
