# P19e — Closure (2026-12-02)

**Kết luận: ĐÓNG.** Mở rộng vật phẩm theo D36 đã vào game (E1) hoặc vào catalog chờ phase dùng tới (E2, E3). Commit cục bộ, **chưa push/phát hành**.

## Đã làm
| Đợt | Nội dung | Trạng thái |
|---|---|---|
| E1 | 30 vật phẩm dùng được ngay: thuốc HP/MP theo bậc và %, hồi sinh, 3 thuốc giải, Phù Nhất/Nhị Tinh (vàng), Phù Linh Ấn + 8 Phù Tộc (Tinh Thạch, ≤ 3★), Phù Hồi Thành, Phù Truyền Tống, Hộp Quà, Rương Linh Thú 1–4★ (4★ 1/ngày), Kim Tiền Phù, Phúc Duyên Phù | Chạy trong game, có quầy bán, có test |
| E2 | 160 bản vẽ (`bp_<species_id>`), icon theo 8 tộc, độ hiếm = sao loài. 1–4★ thường: nguồn rơi từ quái, nhãn `tradable_p08`; 5★ và 19 thần thú: chỉ event/admin, khóa, validator cấm rơi. Bảng rơi bản vẽ cho 2 map có quái, **tỉ lệ 0** | Có trong catalog, chưa dùng được (học công thức = P20) |
| E3 | 15 nguyên liệu rèn (Khoáng/Sinh vật/Linh khí × 5 bậc) + 5 đá cường hoá. Bậc 1–3: rơi/lò rèn bằng vàng; bậc 4–5: Tinh Thạch/rơi mật thất, khóa (validator chặn cứng). Bảng rơi bậc 1 cho quái Lv1–20, **tỉ lệ 0** | Có trong catalog, chưa dùng được (rèn/cường hoá = P14) |
| Icon | 112 icon (batch p19e-icons) | Đã đồng bộ client; `check_items.py`: 220 item, 0 lỗi, 0 cảnh báo |

Tỉ lệ rơi bản vẽ/nguyên liệu để 0 để người chơi không nhặt đầy túi món chưa có công dụng; P20/P14 bật tỉ lệ khi mở tính năng (chỉ sửa `data/drops/drops.json`).

## Chuyển sang phase khác
| Việc | Phase |
|---|---|
| Học công thức từ bản vẽ, tỉ lệ rơi bản vẽ, ngăn "Sổ bản vẽ", bán bản vẽ 5★ ở Tiệm Tinh Thạch | P20 |
| Hệ trang bị 6 ô (D36-3/4/6), rèn, cường hoá (tụt cấp từ +6, không vỡ), Bùa Bảo Hộ, phân giải; NPC Thợ Rèn bán bậc 1–3; bật tỉ lệ rơi nguyên liệu; quầy Tinh Thạch cho bậc 4–5 | P14 |
| Hồn Hợp Thành / Lá Chúc Phúc theo bậc (D36-8) — đổi luật dung hợp | P16/P20 |
| Đồ bang hội (D36-9) | P08 |
| Thẻ Đặt Tên, Thẻ Đổi Tên Nhân Vật, Sách Quên Kỹ Năng (+Bảo Toàn), Đá Tẩy Tư Chất, Chuồng Mở Rộng | P03 / P13 / P10 |
| Nguồn Tinh Thạch đều đặn (D36-11: nhiệm vụ ngày/tuần, mốc, thành tựu, xếp hạng) và chỉnh mọi giá/tỉ lệ | P15 |
| Trạm thuốc ở map Lv40+, gói 10 phù | khi P12 mở map cao |

Icon cho các việc trên đã có sẵn trong client.

## Kiểm chứng
- Container (Go 1.24, MariaDB 10.11): `go test -race ./...` + `go vet` đạt, gồm bộ MySQL/WebSocket; test mới `e1_items_test.go` (10) và `content/e2e3_catalog_test.go` (3). Client: typecheck, 61 vitest, build đạt.
- Playwright: E1 13 bước đạt; E2/E3: túi hiện đúng tên, icon theo tộc, nhãn độ hiếm, không có nút Dùng.
- **Chưa:** `sh tools/check.sh`, `npm run e2e` trên máy owner; MySQL 8/Aiven.

## Trước khi push (owner)
1. `sh tools/check.sh` và `npm run e2e`.
2. Backup MySQL. Đợt push gồm P19 + hạt vườn + P19e → có migration `004_mail`, trường save mới `shop_daily` (tương thích ngược).
3. Push lúc ít người online (kích hoạt release, ngắt kết nối).
