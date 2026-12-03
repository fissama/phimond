# UXR bước 2 — Đặt vẽ bộ khung giao diện chung (P03-UK) và chân dung NPC

Ngày: 2026-12-03. Thuộc P03-R07. Bối cảnh: [chấm lại UXR](UXR-closeout-20261203.md), ảnh hiện trạng ở `review-20261203/`.

## Vì sao vẽ lại

Giao diện hiện tại dùng **ảnh nguyên tấm có ô chữ vẽ sẵn**, mỗi bảng một bộ khung khác nhau: túi da nâu, nhiệm vụ cuộn giấy, pet ngọc, hộp thoại CSS navy. Nội dung bên trong lại là ô CSS xanh, nên nhìn như ghép từ nhiều game. Hậu quả:
- chữ tràn khỏi ô (tên nhân vật, "Lv/HP" ở thẻ pet, tab "Nguyên liệu");
- viền hoa văn dày ăn mất chỗ;
- chân dung NPC là sprite đi lại toàn thân, rất nhỏ, khó nhìn.

Bộ mới là **một bộ mảnh ghép 9-slice viền mỏng**. Code ghép các mảnh quanh nội dung, nên khung tự giãn theo chữ, và mọi bảng dùng chung một bộ, chỉ đổi màu nền (surface).

## Quy cách chung (bắt buộc, áp cho mọi sheet)

- **Kích thước logic:** mỗi asset có cỡ logic (đơn vị = 1 px CSS). File `final.png` = cỡ logic **×3** (`ui_scale: 3`). Mỗi pixel art là **khối 3×3 tuyệt đối**: không khử răng cưa, không pixel lẻ, không nửa khối. Thu nhỏ ×1/3 kiểu nearest phải ra ảnh sạch.
- **Viền mỏng:** viền bảng 10–12 px logic. Hoa văn **chỉ ở 4 góc**, mỗi góc ≤ 12×12 px logic. Cạnh là đường đều (2 nét đồng-vàng cổ có vát sáng/tối), kéo giãn không lộ.
- **9-slice:** vùng góc theo đúng `slice` [trái, trên, phải, dưới] (px logic). Phần cạnh giữa và tâm phải lặp hoặc kéo giãn được, không có chi tiết riêng. Tâm trong suốt, trừ khi ghi "có nền".
- **Không chữ, không chữ số, không ký tự**, trừ dấu "!" và "?" ở huy hiệu nhiệm vụ.
- Không glow/bloom, không bóng đổ ra ngoài khung.
- **Nền trong suốt thật** (alpha chỉ 0 hoặc 255, riêng lớp nền mờ của chat/HUD được phép alpha ~75%).
- **Style:** Octopath HD-2D trầm, cùng chất liệu với UI đã duyệt.
  - Bảng màu chung: đồng-vàng cổ #C9A24A (sáng #F0D48A, tối #4A3512), mực đêm #141C30 / #1E2A46, giấy dó #E9DDBF, da nâu #5A3A22, ngọc lục #2F5A4E, son đỏ #9E2B25.
  - Mọi khung dùng **cùng một chất kim loại đồng-vàng**, chỉ khác nền.

**Tham chiếu đính kèm cho mọi sheet:**
1. `art/src/hd2d/batch-06-octopath/source-hud-contact.png`: chất liệu, độ đậm viền UI đã duyệt.
2. `apps/client/public/ui/tooltip.png` và `apps/client/public/ui/inventory-panel.png`: màu và chất đồng-vàng (KHÔNG sao chép hoa văn dày).
3. `.ai/plan/phases/UXR-ui-refresh/review-20261203/pc-02-bag.jpg`, `pc-05-quests.jpg`, `pc-01-hud.jpg`: hiện trạng cần sửa (khung dày, nhiều bộ khung lẫn nhau). **Vẽ KHÁC những cái này.**

**Khối style dán đầu mỗi prompt:**

```text
Production UI kit sheet for Phimond, muted Octopath Traveler HD-2D pixel art. Every art pixel is an exact 3x3 block of screen pixels (no anti-aliasing, no stray single pixels) so the image downsamples cleanly by 1/3 nearest-neighbor. Thin, elegant frames: one shared antique bronze-gold metal (#C9A24A, light #F0D48A, dark #4A3512) with a 2-line bevel; ornament ONLY in the four corners and no larger than the given corner size; straight edges uniform so they can stretch invisibly (9-slice). Match the material and shading of reference 1 and 2 but much thinner and lighter on ornament than reference 2 and 3. No words, no letters, no digits, no glow/bloom, no cast shadows outside the frame. Each asset isolated on genuine transparent alpha with very wide gaps, in EXACT order left-to-right, row by row, each in its own equal cell. Draw each asset at exactly 3x the logical size listed.
```

## Cách giao

- Thư mục batch: `art/src/hd2d/p03-ui-kit/`.
- Mỗi sheet có một ảnh nguồn ở `sheet-<chữ>/final.png`.
- Cắt từng asset ra `<id>/final.png` theo đúng cỡ ×3.
- `manifest.json` cùng định dạng `p19e-icons/manifest.json`. Mỗi asset ghi:
  - `id`, `category` (`ui_9slice` cho mảnh ghép, `ui_sprite` cho ảnh đơn và nền lặp), `kit: "p03-ui-kit"`, `file`;
  - `px` (cỡ thật của final.png), `logical_body`, `ui_scale: 3`;
  - `slice` (px **của final.png**, tức logic ×3) hoặc `null`;
  - `tileable` (`none`/`x`/`y`/`xy`), `frames`, `source_refs`;
  - `"approved": false`, `"status": "candidate"`. Claude nghiệm thu rồi mới bật approved.
- **Với mỗi asset 9-slice**, kèm `<id>/stretch-preview.png`: ghép thử ở 3 cỡ (nhỏ, vừa, rất rộng). Nền lặp kèm ảnh ghép 3×3 ô.
- Lỗi ở asset nào thì sửa riêng asset đó, giữ ảnh gốc của các asset đạt.

---

## Sheet A — Khung bảng và nền (12 asset, lưới 4 cột × 3 hàng)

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

## Sheet B — Nút, tab, hàng (27 asset, lưới 6 cột × 5 hàng, 3 ô cuối để trống)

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

## Sheet C — Ô vật phẩm (9 asset, lưới 5 cột × 2 hàng, ô cuối để trống)

Ô 52×52 logic. Tâm có nền giếng tối (để icon nổi). Viền độ hiếm là **lớp phủ riêng**, tâm trong suốt, đè lên ô.

| # | id | Mô tả |
|---|---|---|
| 1 | `uk-slot` | Ô thường: giếng lõm mực đêm, viền đồng mảnh 2 px |
| 2 | `uk-slot-hover` | Như trên, viền sáng hơn |
| 3 | `uk-slot-selected` | Viền đồng-vàng sáng 3 px, 4 góc có mấu nhỏ |
| 4 | `uk-slot-locked` | Ô tối hơn, ổ khóa đồng nhỏ ở giữa |
| 5 | `uk-rim-r1` | Viền độ hiếm Thường: xám bạc, 2 px |
| 6 | `uk-rim-r2` | Khá: xanh lục ngọc |
| 7 | `uk-rim-r3` | Hiếm: lam |
| 8 | `uk-rim-r4` | Quý: tím, góc có mấu |
| 9 | `uk-rim-r5` | Huyền thoại: vàng kim, góc có mấu và 4 tia nhỏ (không glow) |

## Sheet D — HUD (13 asset, lưới 5 cột × 3 hàng, 2 ô cuối để trống)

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

## Sheet E — Hộp thoại NPC (6 asset, lưới 3 cột × 2 hàng)

| # | id | Cỡ logic | slice logic | Mô tả |
|---|---|---|---|---|
| 1 | `uk-dialog-frame` | 192×112 | 14,14,14,14 | Khung hộp thoại dưới màn, **có nền** mực đêm 92%, viền đồng-vàng 2 nét, góc hoa văn ≤14×14 |
| 2 | `uk-dialog-name` | 160×32 | 20,8,20,8 | Bảng tên NPC gắn mép trên-trái hộp thoại, nền son đỏ trầm viền đồng-vàng |
| 3 | `uk-dialog-portrait` | 136×136 | — | Khung chân dung vuông bo góc nhẹ, viền đồng-vàng, lỗ trong suốt 120×120 |
| 4 | `uk-dialog-choice-normal` | 200×40 | 14,10,14,10 | Lựa chọn hội thoại: mực đêm, đầu trái có mũi tên kim loại nhỏ (hình) |
| 5 | `uk-dialog-choice-hover` | 200×40 | 14,10,14,10 | Như trên, sáng hơn, mũi tên vàng sáng |
| 6 | `uk-dialog-next` | 16×16, 2 khung | — | Mũi tên "tiếp" tam giác đồng-vàng, 2 khung nhích xuống 2 px. Giao `frames: 2` ghép ngang (final 96×48) |

## Sheet F — Chân dung bán thân NPC (12 asset, lưới 4 cột × 3 hàng)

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

---

## Claude nghiệm thu thế nào

Kiểm máy:
- mọi pixel art là khối 3×3, thu ×1/3 nearest ra ảnh sạch;
- alpha đúng (0/255, trừ nền chat/HUD ~75%);
- cỡ đúng bảng; slice ghép thử không lộ đường nối;
- nền lặp liền 4 cạnh.

Kiểm mắt: lắp vào HUD, túi đồ, nhiệm vụ, hộp thoại ở 1280×720 và 390×844 qua `ui-gate`; khung tự giãn với tên dài, HP 5 chữ số, tab "Nguyên liệu".

Asset nào không đạt sẽ trả kèm lý do cụ thể để vẽ lại riêng asset đó.
