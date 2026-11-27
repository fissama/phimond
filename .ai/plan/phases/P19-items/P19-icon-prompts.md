# P19 — Prompt vẽ icon cho 5 vật phẩm mới

Ngày: 2026-11-18. Trạng thái: **đã vẽ và đưa vào game 2026-11-27** (`art/src/hd2d/batch-19-p19-items/`, `check_items.py` 0 cảnh báo). Phần dưới giữ làm hồ sơ.

## Quy cách (giống Batch 09)

- Mỗi icon một file `final.png` **256×256 RGBA**, nền trong suốt thật, lề alpha ≥ 8 px, cùng kích thước thị giác với `potion.png`, `ether.png`, `synthesis_soul.png`.
- Đọc rõ ở 32×32. Không chữ, không số, không khung trang trí, không glow/bloom, không bóng đổ.
- Tên file runtime = id item: `apps/client/public/ui/<id>.png` (client gọi `uiUrl(item.id)`).
- Ô túi đã tô màu độ hiếm, nên icon **không** cần viền màu độ hiếm.

| id | Tên tiếng Việt | Độ hiếm | Ý tưởng hình |
|---|---|---|---|
| `exp_share_30` | Bùa Đồng Tâm (30 phút) | 2 | Bùa đồng hình hai vòng lồng nhau, dây đỏ, tua xanh ngọc |
| `exp_share_120` | Bùa Đồng Tâm (120 phút) | 3 | Cùng dáng bùa trên nhưng bằng vàng, giữa có ngọc tím, tua vàng (nhìn là biết bản “xịn” hơn) |
| `exp_boost_x2_60` | Song Tinh Đan | 3 | Hai viên đan tròn màu vàng nhạt, mỗi viên khắc một ngôi sao nhỏ, đặt trên đĩa sứ men ngọc |
| `exp_boost_x3_60` | Tam Tinh Đan | 4 | Ba viên đan đỏ son ánh vàng xếp tam giác, mỗi viên một ngôi sao, cùng đĩa sứ |
| `bag_slots_8` | Túi Càn Khôn (+8 ô) | 3 | Túi vải rút dây màu chàm, thêu hoa văn mây vàng, miệng túi hé |

Lưu ý tránh nhầm: `capture_seal` đã là bùa giấy, nên Bùa Đồng Tâm phải là **bùa kim loại**, không phải giấy. Song/Tam Tinh Đan khác nhau bằng **số viên và màu**, không dùng chữ số.

## Prompt (một tờ 5 icon, 5 cột × 1 hàng)

Đính kèm làm tham chiếu (đúng thứ tự): `art/src/hd2d/batch-09-octopath/contact-sheet.png` (style icon đã duyệt), rồi `apps/client/public/ui/potion.png` và `apps/client/public/ui/synthesis_soul.png` (cỡ và độ dày viền).

```text
Production asset sheet for Phimond, muted Octopath Traveler HD-2D pixel art. Match reference 1 icon style exactly: crisp large color clusters, 2–4 shade steps, dark hue-tinted contours, top-left warm highlights and cool shadows. Muted antique gold, parchment, patinated bronze, celadon, indigo. Reference 2 and 3 only calibrate icon size, outline weight and shading, NOT content. No words, no labels, no digits, no scenery, no glow/bloom, no cast shadows, no ornament frames. Each icon isolated on genuine transparent alpha with very wide clear gaps, centered in equal square cells. Readable silhouette at 32x32. Do not connect objects. EXACT order left-to-right. Create exactly 5 icons in 5 columns x 1 row.
1 exp_share_30: bronze charm of two interlocked rings on a short red cord with a jade-green tassel (metal, not paper).
2 exp_share_120: the same interlocked-ring charm in antique gold with a small violet gem at the center and a gold tassel; same silhouette as icon 1, clearly richer.
3 exp_boost_x2_60: two round pale-gold elixir pills, each with a tiny engraved star, resting on a small celadon porcelain dish.
4 exp_boost_x3_60: three round vermilion-and-gold elixir pills in a triangle, each with a tiny engraved star, on the same celadon dish.
5 bag_slots_8: indigo cloth drawstring pouch embroidered with gold cloud swirls, mouth slightly open, cord tied in a bow.
All icons same optical size.
```

Nếu GPT làm lệch một icon, sửa riêng icon đó (image edit), giữ lại ảnh gốc làm bằng chứng như Batch 09.

## Đưa vào game (sau khi owner duyệt hình)

1. Tạo `art/src/hd2d/batch-19-p19-items/` với mỗi id một thư mục: `final.png`, `raw-01.png`, `prompt.md` (prompt + SHA256 tham chiếu), `review.md`.
2. Tạo `manifest.json` cùng dạng Batch 09: mỗi mục `{"id": "<id>", "category": "icon", "file": "<id>/final.png", "px": [256,256], "approved": true, "status": "approved"}`.
3. Thêm `"batch-19-p19-items"` vào danh sách batch UI trong `tools/p01/sync_client_assets.py` (dòng có `batch-06-octopath … batch-10-octopath`), chạy `python3 tools/p01/sync_client_assets.py`.
4. Kiểm tra: `python3 tools/p19/check_items.py` → 0 cảnh báo icon; mở túi đồ và Tiệm Tinh Thạch xem ở cỡ thật.
5. Commit: ảnh nguồn trong `art/` và script `tools/` không ra bản; file trong `apps/client/public/ui/` **có** ra bản khi push, nên gộp vào đợt phát hành P19.
