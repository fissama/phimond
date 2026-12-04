# P03 — Đặt vẽ art cho giao diện linh thú (Codex), 2026-12-04

Lý do: [đánh giá 2026-12-04](P03-pet-ui-review-20261204.md). Phần lớn lỗi sửa bằng code và bộ khung P03-UK sẵn có;
chỉ đặt vẽ những thứ chưa có. **Không vẽ lại khung bảng/nút/tab** (đã có `uk-*`).

## Quy cách chung (giống P03-UK, bắt buộc)

- Cỡ logic ×3 (`ui_scale: 3`), mỗi pixel art là khối 3×3 tuyệt đối, không khử răng cưa; thu nhỏ ×1/3 nearest phải sạch.
- Không chữ, không chữ số (trừ khi ghi rõ). Không glow/bloom, không bóng đổ ra ngoài.
- Nền trong suốt thật (alpha 0/255), riêng nền sân khấu (Sheet G) là ảnh đặc.
- Bảng màu: đồng-vàng cổ #C9A24A (sáng #F0D48A, tối #4A3512), mực đêm #141C30/#1E2A46, ngọc lục #2F5A4E, giấy dó #E9DDBF, son #9E2B25.
- Thư mục batch: `art/src/hd2d/p03-pet-ui/`, mỗi sheet `sheet-<chữ>/final.png`, cắt ra `<id>/final.png` đúng cỡ ×3,
  `manifest.json` cùng định dạng `p03-ui-kit/manifest.json` (`category`: `ui_sprite` hoặc `icon`, `kit: "p03-pet-ui"`,
  `px`, `logical_body`, `ui_scale: 3`, `slice: null`, `approved: false`, `status: "candidate"`). Claude nghiệm thu rồi bật approved.

**Tham chiếu đính kèm (gửi thẳng ảnh, không zip):**
1. `apps/client/public/ui/pet-card.png` — khung thẻ pet vàng đã duyệt (nền sân khấu nằm trong cửa sổ của khung này).
2. `apps/client/public/ui/uk-panel-jade.png`, `uk-inset.png`, `uk-slot.png` — chất liệu bộ khung chung.
3. `apps/client/public/ui/element_water.png`, `race_undead.png`, `stat_hp.png` — cỡ và nét icon hiện có.
4. `.ai/plan/phases/P03-pet-ui/review-20261204/before-pc-04-detail-top.jpg`, `before-pc-03-list-3.jpg` — hiện trạng cần sửa.

**Khối style dán đầu mỗi prompt:**

```text
Production UI art for Phimond, muted Octopath Traveler HD-2D pixel art. Every art pixel is an exact 3x3 block of screen pixels (no anti-aliasing, no stray single pixels) so the image downsamples cleanly by 1/3 nearest-neighbor. Same antique bronze-gold metal (#C9A24A, light #F0D48A, dark #4A3512) and the same restrained shading as references 1-3. No words, no letters, no digits, no glow/bloom, no cast shadows outside the asset. Each asset isolated on genuine transparent alpha with very wide gaps (except Sheet G backdrops, which are opaque), in EXACT order left-to-right, row by row, each in its own equal cell. Draw each asset at exactly 3x the logical size listed.
```

## Sheet G — Nền sân khấu theo hệ (7 asset, lưới 4×2, ô cuối trống)

Nền đặt trong cửa sổ thẻ pet (cửa sổ 104×128 logic), linh thú hoạt họa đứng ở 1/3 dưới. **Ảnh đặc, không viền**, góc vuông.
Cảnh rất mờ, tối dần ra mép (vignette vẽ bằng pixel, không gradient mịn), một mặt đất/bệ đá thấp ở 1/4 dưới để chân đặt lên.
Không có sinh vật, không có chữ. Độ sáng trung bình thấp để linh thú nổi lên.

| # | id | Cỡ logic | Mô tả |
|---|---|---|---|
| 1 | `pet-stage-fire` | 120×144 | Hang dung nham trầm, than hồng lác đác, bệ đá nứt đỏ |
| 2 | `pet-stage-water` | 120×144 | Hồ ngầm xanh thẫm, gợn sáng trên trần, bệ đá ướt |
| 3 | `pet-stage-earth` | 120×144 | Vách đất, rễ cây, bệ đá rêu nâu |
| 4 | `pet-stage-wind` | 120×144 | Đỉnh núi mây mỏng xanh ngọc nhạt, cỏ lay, bệ đá phẳng |
| 5 | `pet-stage-light` | 120×144 | Đền đá trắng ngà, tia sáng xiên mảnh, bệ đá chạm hoa văn |
| 6 | `pet-stage-dark` | 120×144 | Rừng đêm tím than, đom đóm nhỏ, bệ đá đen |
| 7 | `pet-stage-neutral` | 120×144 | Sân đá xám ấm của Triệu Linh Điện, vòng ấn mờ dưới chân |

## Sheet H — Hình bóng ô trang bị trống (6 asset, lưới 6×1)

Hình bóng mờ đặt giữa ô trang bị trống (`uk-slot` 44×44 logic). Nét đồng-vàng tối #4A3512 trên trong suốt, độ đậm ~60%
(vẽ bằng màu, không dùng alpha bán phần). Dễ nhận ra ở 24 px.

| # | id | Cỡ logic | Hình |
|---|---|---|---|
| 1 | `gear-empty-weapon` | 24×24 | Bộ vuốt/móng ba lưỡi |
| 2 | `gear-empty-armor` | 24×24 | Áo giáp ngực |
| 3 | `gear-empty-boots` | 24×24 | Một chiếc hài |
| 4 | `gear-empty-ring` | 24×24 | Chiếc nhẫn có mặt đá |
| 5 | `gear-empty-necklace` | 24×24 | Dây chuyền có mặt dây |
| 6 | `gear-empty-amulet` | 24×24 | Lá bùa giấy treo dây |

## Sheet I — Huy hiệu và icon nhỏ (12 asset, lưới 6×2)

| # | id | Cỡ logic | Mô tả |
|---|---|---|---|
| 1 | `badge-party-lead` | 24×24 | Huy hiệu khiên đồng-vàng có hai thanh kiếm chéo (con ra trận) |
| 2 | `badge-party-reserve` | 24×24 | Huy hiệu khiên bạc xỉn có túi hành trang (dự bị, mang theo) |
| 3 | `badge-home` | 24×24 | Huy hiệu mái nhà gỗ nhỏ (ở nhà, không mang theo) |
| 4 | `icon-gender-male` | 16×16 | Ký hiệu ♂ bằng kim loại xanh lam trầm (#4F7FB8) |
| 5 | `icon-gender-female` | 16×16 | Ký hiệu ♀ bằng kim loại hồng trầm (#C46A8E) |
| 6 | `icon-appraised` | 20×20 | Con mắt trong vòng ấn đồng-vàng, mở (đã giám định) |
| 7 | `icon-unappraised` | 20×20 | Cùng con mắt, nhắm, màu xỉn (chưa giám định) |
| 8 | `grade-medal-low` | 22×22 | Huy chương tròn trống ở giữa (để chữ D/C), viền sắt xám |
| 9 | `grade-medal-mid` | 22×22 | Như trên, viền đồng (B/A) |
| 10 | `grade-medal-high` | 22×22 | Như trên, viền vàng sáng (S/SS) |
| 11 | `grade-medal-perfect` | 22×22 | Như trên, viền vàng có 4 tia nhỏ ở 4 góc (Perfect) |
| 12 | `icon-more` | 20×20 | Ba chấm tròn đồng-vàng nằm ngang (nút mở thêm thao tác) |

Huy chương 8–11: **tâm trống** (code đặt chữ), đường kính tâm ≥ 12 px logic.

## Claude nghiệm thu

Kiểm khối 3×3, alpha sạch, cỡ đúng, đúng thứ tự; ghép thử vào thẻ pet ở 1280×720 và 390×844 (sân khấu không lấn
linh thú, hình bóng đọc được ở 24 px, huy chương đặt chữ không tràn). Món lỗi gửi lại prompt riêng cho món đó.
