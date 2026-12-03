## Prompt ImageGen

Production portrait sheet for Phimond, muted Octopath Traveler HD-2D pixel art. Every art pixel is an exact 3x3 block (no anti-aliasing) so it downsamples cleanly by 1/3. 12 waist-up character portraits in 4 columns x 3 rows, each in an equal square cell, each figure turned three-quarters to the viewer's RIGHT, friendly neutral expression, warm top-left light and cool shadows, crisp dark hue-tinted outline, 2-4 shade steps per material. Keep each character's identity (hair, outfit colors, accessories, silhouette) exactly as in its attached in-game sprite reference, with clearer facial detail. Genuine transparent background, no frame, no text, no glow, no cast shadow, no scenery. Head at least 24 px from the top of its cell, torso touching the bottom edge. EXACT order left-to-right, row by row.

Chân dung bán thân NPC (12 asset, lưới 4 cột × 3 hàng)

- Mỗi chân dung **128×128 logic** (final 384×384). Khối 3×3 như trên.
- Vẽ từ thắt lưng trở lên, xoay 3/4 nhìn sang **phải** (về phía chữ thoại), biểu cảm trung tính-thân thiện.
- Ánh sáng chung: trên-trái ấm, bóng lạnh. Nền trong suốt. Đầu cách mép trên ≥8 px logic, thân chạm mép dưới.
- **Giữ đúng nhận dạng** (tóc, màu áo, phụ kiện) theo sprite trong game `apps/client/public/hd2d/npc-<id>.png`, đính kèm làm tham chiếu cho từng NPC. Chi tiết mặt rõ hơn sprite, cùng bảng màu.
- Hàng 1:
  1. `bust-summoner_mira` (Triệu Linh Sư Mira)
  2. `bust-forest_guide` (Kiểm Lâm Lio)
  3. `bust-bia_shop` (Tiểu Thương Wen)
  4. `bust-bia_skill` (Thợ Săn Rowan)
- Hàng 2:
  5. `bust-gate_captain` (Thị Vệ Trưởng Karn)
  6. `bust-trainer_elin` (Huấn Luyện Viên Elin)
  7. `bust-sq_healer` (Y Sư Selka)
  8. `bust-sq_board` (Quản Sự Nhiệm Vụ Tessa)
- Hàng 3:
  9. `bust-mk_general` (Chủ Tạp Hóa Bao)
  10. `bust-pet_shop` (Chủ Tiệm Linh Thú Pomi)
  11. `bust-sq_skill` (Sư Phụ Kỹ Năng Doran)
  12. `bust-sq_pillar` (Trụ Sư Orsa)

Category `ui_sprite`, `kit: "p03-npc-bust"`. Prompt riêng cho sheet F, thay khối style chung:

```text
Production portrait sheet for Phimond, muted Octopath Traveler HD-2D pixel art. Every art pixel is an exact 3x3 block (no anti-aliasing) so it downsamples cleanly by 1/3. 12 waist-up character portraits in 4 columns x 3 rows, each in an equal square cell, each figure turned three-quarters to the viewer's RIGHT, friendly neutral expression, warm top-left light and cool shadows, crisp dark hue-tinted outline, 2-4 shade steps per material. Keep each character's identity (hair, outfit colors, accessories, silhouette) exactly as in its attached in-game sprite reference, with clearer facial detail. Genuine transparent background, no frame, no text, no glow, no cast shadow, no scenery. Head at least 24 px from the top of its cell, torso touching the bottom edge. EXACT order left-to-right, row by row.
```
 Reference 4 is the ordered 4x3 matrix of the exact in-game sprites. Do not show its labels. Draw twelve waist-up figures, facing right, aligned in that same grid. Use exactly 4 columns x 3 rows.

## Nguồn đã đính kèm theo thứ tự

- `art/src/hd2d/batch-06-octopath/source-hud-contact.png` · SHA-256 `185446f5f5999c616080555a1200e7ee8061184680088f4e85c7c6b8d012bedb`
- `apps/client/public/ui/tooltip.png` · SHA-256 `609c7bcf13d0d8af100b711f44c497d240ab62c9f7046bb7418cdea42653f221`
- `apps/client/public/ui/inventory-panel.png` · SHA-256 `f52b15ca5e8fdfcef181dc8d28b6a196731c586b75b5b2df74c33eac84f72e69`
- `.ai/plan/phases/UXR-ui-refresh/review-20261203/pc-02-bag.jpg` · SHA-256 `30202d81a6fd59989aa123c908ed6e9c84a639a53ea1346171047bed10ac6198`
- `.ai/plan/phases/UXR-ui-refresh/review-20261203/pc-05-quests.jpg` · SHA-256 `5643a6f0934c728927d4276643bb38d122501b1766f63e327e440cd90b63c577`
- `.ai/plan/phases/UXR-ui-refresh/review-20261203/pc-01-hud.jpg` · SHA-256 `b611b823a25f9b800ddb83be01ee427801df89f7433fd60a9319e5e1c91e3070`
- `apps/client/public/hd2d/npc-summoner_mira.png` · SHA-256 `dd58808e0f475b5a22cb7d7bd061d7dc473fb190e6975c46b2e8d0f2c2d94a5a`
- `apps/client/public/hd2d/npc-forest_guide.png` · SHA-256 `620d64206e4eeda0aa396488e72511cd6d4dc314a0a59477ed381a435bf6d715`
- `apps/client/public/hd2d/npc-bia_shop.png` · SHA-256 `e550654fa627c922e4d1c30b82001cc64bd831642b90c909ea7deaa2d7e70921`
- `apps/client/public/hd2d/npc-bia_skill.png` · SHA-256 `4dd6c16bb90d5cd62f6077540325bb6b761ad10a300b14e3c22fc82f0e782085`
- `apps/client/public/hd2d/npc-gate_captain.png` · SHA-256 `4a027e76ec054df27e3b6e916f8123a1068e0f16f0a01d33f6e1368fcb6602fd`
- `apps/client/public/hd2d/npc-trainer_elin.png` · SHA-256 `93eadafcccd1838cfaf466bb32e53f1feb7b59ffa468a2f8981cc02e2a2ad25a`
- `apps/client/public/hd2d/npc-sq_healer.png` · SHA-256 `67ba70a0bc8430e48e56e6e965b592cb08aa1c3c227b8c1d0adde37f987884e3`
- `apps/client/public/hd2d/npc-sq_board.png` · SHA-256 `778ffe0f5ebaa1f36dafbf15bbbf5fbed3d7c923c349448fca7ffd2cc1ccf334`
- `apps/client/public/hd2d/npc-mk_general.png` · SHA-256 `0a5a9fb4e0214d98465db5def563c56e4e0648873a0fb3f8f39523e9eeb0903e`
- `apps/client/public/hd2d/npc-pet_shop.png` · SHA-256 `b3121abb2d7195be60ce5ceb92c7680853daa333c1a4b15d461127e2168cca62`
- `apps/client/public/hd2d/npc-sq_skill.png` · SHA-256 `5da75eda734e4c5f4bb0dc9a8f205637626534cdf6f4217224ae058f2abcaa0e`
- `apps/client/public/hd2d/npc-sq_pillar.png` · SHA-256 `e42666e6569809a2db1e7041ded1c81470937db4ffb5d845830bc3bdeafec021`

Tooltip và inventory cùng một bảng tham chiếu. Ba ảnh hiện trạng cùng một bảng. Sheet F kèm bảng 4×3 chứa 12 sprite đúng thứ tự.
