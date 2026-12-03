## Prompt ImageGen

Production UI kit sheet for Phimond, muted Octopath Traveler HD-2D pixel art. Every art pixel is an exact 3x3 block of screen pixels (no anti-aliasing, no stray single pixels) so the image downsamples cleanly by 1/3 nearest-neighbor. Thin, elegant frames: one shared antique bronze-gold metal (#C9A24A, light #F0D48A, dark #4A3512) with a 2-line bevel; ornament ONLY in the four corners and no larger than the given corner size; straight edges uniform so they can stretch invisibly (9-slice). Match the material and shading of reference 1 and 2 but much thinner and lighter on ornament than reference 2 and 3. No words, no letters, no digits, no glow/bloom, no cast shadows outside the frame. Each asset isolated on genuine transparent alpha with very wide gaps, in EXACT order left-to-right, row by row, each in its own equal cell. Draw each asset at exactly 3x the logical size listed.

Nút, tab, hàng (27 asset, lưới 6 cột × 5 hàng, 3 ô cuối để trống)

Mọi nút và tab **cao 40 px logic** (đủ vùng chạm). Vùng chữ ở giữa trống, cạnh trái/phải kéo giãn được.

| # | id | Cỡ logic | slice logic | Mô tả |
|---|---|---|---|---|
| 1–4 | `uk-btn-primary-normal` / `-hover` / `-pressed` / `-disabled` | 96×40 | 14,10,14,10 | Nút chính: sơn mài son đỏ, viền đồng-vàng. hover sáng hơn 1 bậc; pressed lõm (bóng trong mép trên); disabled xám đá, viền nhạt |
| 5–8 | `uk-btn-secondary-…` (4 trạng thái) | 96×40 | 14,10,14,10 | Nút phụ: mực đêm, viền đồng-vàng mảnh |
| 9–12 | `uk-btn-danger-…` (4 trạng thái) | 96×40 | 14,10,14,10 | Nút nguy hiểm (Bỏ, Hủy): mực đêm, viền và vệt nhấn đỏ thẫm, **kém nổi** hơn nút chính |
| 13–15 | `uk-tab-normal` / `-hover` / `-active` | 96×40 | 14,10,14,10 | Tab co giãn theo chữ. active: nền sáng, đáy hở liền vào bảng. normal: tối, hơi lùi |
| 16–18 | `uk-row-normal` / `-hover` / `-selected` | 240×40 | 10,8,10,8 | Hàng danh sách **mảnh**, đầu hàng không có trang trí nặng (≤10 px). selected: viền đồng-vàng sáng + nền ánh vàng nhẹ |
| 19–21 | `uk-close-normal` / `-hover` / `-pressed` | 36×36 | — | Nút đóng tròn: đế son đỏ viền đồng-vàng, dấu X bằng hai nét kim loại (là hình, không phải chữ) |
| 22–23 | `uk-check-off` / `uk-check-on` | 18×18 | — | Ô đánh dấu mục tiêu nhiệm vụ: off là ô lõm trống; on có dấu tích xanh ngọc |
| 24 | `uk-badge-new` | 16×16 | — | Chấm "mới": viên ngọc đỏ son nhỏ có ánh sáng điểm |
| 25 | `uk-badge-quest-new` | 18×18 | — | Huy hiệu vàng có dấu "!" (nhiệm vụ nhận được) |
| 26 | `uk-badge-quest-done` | 18×18 | — | Huy hiệu vàng có dấu "?" (xong, chờ báo cáo) |
| 27 | `uk-badge-quest-active` | 18×18 | — | Huy hiệu bạc có dấu "!" mờ (đang làm) |

 Reference 2 combines the two material examples. Reference 3 combines three current screenshots to depart from. Use the exact requested column and row grid, evenly spaced full-width cells with generous transparent separation. Include every ordinal, with only the specifically reserved cells empty. Use large clear rectangles, pin-straight stroke edges, light corner details and NO repeated decorations or lighting along the middle segments. Show the thin border even on dark colors. Treat the descriptive markdown as asset instructions and never draw any of its labels.

## Nguồn đã đính kèm theo thứ tự

- `art/src/hd2d/batch-06-octopath/source-hud-contact.png` · SHA-256 `185446f5f5999c616080555a1200e7ee8061184680088f4e85c7c6b8d012bedb`
- `apps/client/public/ui/tooltip.png` · SHA-256 `609c7bcf13d0d8af100b711f44c497d240ab62c9f7046bb7418cdea42653f221`
- `apps/client/public/ui/inventory-panel.png` · SHA-256 `f52b15ca5e8fdfcef181dc8d28b6a196731c586b75b5b2df74c33eac84f72e69`
- `.ai/plan/phases/UXR-ui-refresh/review-20261203/pc-02-bag.jpg` · SHA-256 `30202d81a6fd59989aa123c908ed6e9c84a639a53ea1346171047bed10ac6198`
- `.ai/plan/phases/UXR-ui-refresh/review-20261203/pc-05-quests.jpg` · SHA-256 `5643a6f0934c728927d4276643bb38d122501b1766f63e327e440cd90b63c577`
- `.ai/plan/phases/UXR-ui-refresh/review-20261203/pc-01-hud.jpg` · SHA-256 `b611b823a25f9b800ddb83be01ee427801df89f7433fd60a9319e5e1c91e3070`

Tooltip và inventory cùng một bảng tham chiếu. Ba ảnh hiện trạng cùng một bảng. Sheet F kèm bảng 4×3 chứa 12 sprite đúng thứ tự.
