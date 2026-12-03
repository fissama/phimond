## Prompt ImageGen

Production UI kit sheet for Phimond, muted Octopath Traveler HD-2D pixel art. Every art pixel is an exact 3x3 block of screen pixels (no anti-aliasing, no stray single pixels) so the image downsamples cleanly by 1/3 nearest-neighbor. Thin, elegant frames: one shared antique bronze-gold metal (#C9A24A, light #F0D48A, dark #4A3512) with a 2-line bevel; ornament ONLY in the four corners and no larger than the given corner size; straight edges uniform so they can stretch invisibly (9-slice). Match the material and shading of reference 1 and 2 but much thinner and lighter on ornament than reference 2 and 3. No words, no letters, no digits, no glow/bloom, no cast shadows outside the frame. Each asset isolated on genuine transparent alpha with very wide gaps, in EXACT order left-to-right, row by row, each in its own equal cell. Draw each asset at exactly 3x the logical size listed.

HUD (13 asset, lưới 5 cột × 3 hàng, 2 ô cuối để trống)

| # | id | Cỡ logic | slice logic | Mô tả |
|---|---|---|---|---|
| 1 | `uk-unit-frame` | 160×72 | 10,10,10,10 | Khung cụm nhân vật/pet trên HUD, **có nền** mực đêm 80%, viền đồng-vàng mảnh, góc nhỏ |
| 2 | `uk-ring-l` | 64×64 | — | Vòng chân dung lớn (người chơi): vành đồng-vàng, lỗ tròn trong suốt Ø52 ở giữa |
| 3 | `uk-ring-s` | 40×40 | — | Vòng chân dung nhỏ (pet): lỗ tròn Ø32 |
| 4 | `uk-level-badge` | 24×24 | — | Huy hiệu cấp tròn: đế mực đêm, vành đồng-vàng, giữa trống để đặt số |
| 5 | `uk-bar-track` | 120×14 | 6,4,6,4 | Rãnh thanh máu rỗng: viền đồng mảnh 1–2 px, lòng tối |
| 6 | `uk-bar-fill-hp` | 16×8 | — (lặp x) | Ruột HP đỏ son, hàng trên cùng sáng hơn (ánh kim) |
| 7 | `uk-bar-fill-mp` | 16×8 | — (lặp x) | Ruột MP lam |
| 8 | `uk-bar-fill-xp` | 16×8 | — (lặp x) | Ruột EXP vàng kim |
| 9 | `uk-mapname-plate` | 200×32 | 24,8,24,8 | Bảng tên bản đồ: mực đêm, hai đầu bịt đồng-vàng thon |
| 10 | `uk-minimap-frame` | 160×120 | 10,10,10,10 | Khung bản đồ nhỏ, tâm trong suốt |
| 11 | `uk-chat-frame` | 240×72 | 10,8,10,8 | Khung chat **có nền** mực đêm alpha ~75%, viền đồng rất mảnh 1 px |
| 12 | `uk-chat-tab-normal` | 88×32 | 12,8,12,8 | Tab chat nhỏ, tối |
| 13 | `uk-chat-tab-active` | 88×32 | 12,8,12,8 | Tab chat đang chọn, sáng, đáy hở |

 Reference 2 combines the two material examples. Reference 3 combines three current screenshots to depart from. Use the exact requested column and row grid, evenly spaced full-width cells with generous transparent separation. Include every ordinal, with only the specifically reserved cells empty. Use large clear rectangles, pin-straight stroke edges, light corner details and NO repeated decorations or lighting along the middle segments. Show the thin border even on dark colors. Treat the descriptive markdown as asset instructions and never draw any of its labels.

## Nguồn đã đính kèm theo thứ tự

- `art/src/hd2d/batch-06-octopath/source-hud-contact.png` · SHA-256 `185446f5f5999c616080555a1200e7ee8061184680088f4e85c7c6b8d012bedb`
- `apps/client/public/ui/tooltip.png` · SHA-256 `609c7bcf13d0d8af100b711f44c497d240ab62c9f7046bb7418cdea42653f221`
- `apps/client/public/ui/inventory-panel.png` · SHA-256 `f52b15ca5e8fdfcef181dc8d28b6a196731c586b75b5b2df74c33eac84f72e69`
- `.ai/plan/phases/UXR-ui-refresh/review-20261203/pc-02-bag.jpg` · SHA-256 `30202d81a6fd59989aa123c908ed6e9c84a639a53ea1346171047bed10ac6198`
- `.ai/plan/phases/UXR-ui-refresh/review-20261203/pc-05-quests.jpg` · SHA-256 `5643a6f0934c728927d4276643bb38d122501b1766f63e327e440cd90b63c577`
- `.ai/plan/phases/UXR-ui-refresh/review-20261203/pc-01-hud.jpg` · SHA-256 `b611b823a25f9b800ddb83be01ee427801df89f7433fd60a9319e5e1c91e3070`

Tooltip và inventory cùng một bảng tham chiếu. Ba ảnh hiện trạng cùng một bảng. Sheet F kèm bảng 4×3 chứa 12 sprite đúng thứ tự.
