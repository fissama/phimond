## Prompt ImageGen

Production UI kit sheet for Phimond, muted Octopath Traveler HD-2D pixel art. Every art pixel is an exact 3x3 block of screen pixels (no anti-aliasing, no stray single pixels) so the image downsamples cleanly by 1/3 nearest-neighbor. Thin, elegant frames: one shared antique bronze-gold metal (#C9A24A, light #F0D48A, dark #4A3512) with a 2-line bevel; ornament ONLY in the four corners and no larger than the given corner size; straight edges uniform so they can stretch invisibly (9-slice). Match the material and shading of reference 1 and 2 but much thinner and lighter on ornament than reference 2 and 3. No words, no letters, no digits, no glow/bloom, no cast shadows outside the frame. Each asset isolated on genuine transparent alpha with very wide gaps, in EXACT order left-to-right, row by row, each in its own equal cell. Draw each asset at exactly 3x the logical size listed.

Khung bảng và nền (12 asset, lưới 4 cột × 3 hàng)

| # | id | Cỡ logic | slice logic | Mô tả |
|---|---|---|---|---|
| 1 | `uk-panel` | 96×96 | 12,12,12,12 | Khung bảng chính, viền 12 px, 2 nét đồng-vàng vát, góc có hoa văn nhỏ ≤12×12. Tâm trong suốt |
| 2 | `uk-panel-title` | 192×36 | 28,10,28,10 | Bảng tên đặt trên mép trên khung: dải mực đêm, hai đầu bịt đồng-vàng thon. Vùng giữa trống để đặt chữ cao 20 px |
| 3 | `uk-surface-leather` | 128×128 | — (lặp xy) | Nền da nâu ấm, vân rất nhẹ, liền mạch 4 cạnh (túi đồ, tiệm) |
| 4 | `uk-surface-parchment` | 128×128 | — (lặp xy) | Nền giấy dó sáng, sợi giấy nhẹ, liền mạch (nhiệm vụ). Đủ sáng cho chữ nâu đậm |
| 5 | `uk-surface-jade` | 128×128 | — (lặp xy) | Nền ngọc lục trầm, vân đá rất nhẹ, liền mạch (linh thú) |
| 6 | `uk-surface-night` | 128×128 | — (lặp xy) | Nền mực đêm #141C30→#1E2A46, nhiễu rất nhẹ, liền mạch (hệ thống, hộp thoại, HUD) |
| 7 | `uk-inset` | 48×48 | 6,6,6,6 | Giếng lõm đặt trên mọi nền: viền trong tối 1–2 px, ánh sáng mép dưới-phải. Tâm có nền đen 55% |
| 8 | `uk-divider-h` | 64×6 | — (lặp x) | Đường chia ngang mảnh: 1 nét đồng-vàng + 1 nét tối |
| 9 | `uk-divider-v` | 6×64 | — (lặp y) | Như trên, dọc |
| 10 | `uk-tooltip` | 64×64 | 10,10,10,10 | Khung tooltip/bảng chi tiết, **có nền** mực đêm đặc. Viền đồng-vàng 1 nét, góc ≤10×10 |
| 11 | `uk-scroll-track` | 10×64 | 0,8,0,8 | Rãnh thanh cuộn tối, hai đầu bo |
| 12 | `uk-scroll-thumb` | 10×32 | 0,8,0,8 | Con trượt đồng-vàng, có rãnh cầm giữa |

 Reference 2 combines the two material examples. Reference 3 combines three current screenshots to depart from. Use the exact requested column and row grid, evenly spaced full-width cells with generous transparent separation. Include every ordinal, with only the specifically reserved cells empty. Use large clear rectangles, pin-straight stroke edges, light corner details and NO repeated decorations or lighting along the middle segments. Show the thin border even on dark colors. Treat the descriptive markdown as asset instructions and never draw any of its labels.

## Nguồn đã đính kèm theo thứ tự

- `art/src/hd2d/batch-06-octopath/source-hud-contact.png` · SHA-256 `185446f5f5999c616080555a1200e7ee8061184680088f4e85c7c6b8d012bedb`
- `apps/client/public/ui/tooltip.png` · SHA-256 `609c7bcf13d0d8af100b711f44c497d240ab62c9f7046bb7418cdea42653f221`
- `apps/client/public/ui/inventory-panel.png` · SHA-256 `f52b15ca5e8fdfcef181dc8d28b6a196731c586b75b5b2df74c33eac84f72e69`
- `.ai/plan/phases/UXR-ui-refresh/review-20261203/pc-02-bag.jpg` · SHA-256 `30202d81a6fd59989aa123c908ed6e9c84a639a53ea1346171047bed10ac6198`
- `.ai/plan/phases/UXR-ui-refresh/review-20261203/pc-05-quests.jpg` · SHA-256 `5643a6f0934c728927d4276643bb38d122501b1766f63e327e440cd90b63c577`
- `.ai/plan/phases/UXR-ui-refresh/review-20261203/pc-01-hud.jpg` · SHA-256 `b611b823a25f9b800ddb83be01ee427801df89f7433fd60a9319e5e1c91e3070`

Tooltip và inventory cùng một bảng tham chiếu. Ba ảnh hiện trạng cùng một bảng. Sheet F kèm bảng 4×3 chứa 12 sprite đúng thứ tự.
