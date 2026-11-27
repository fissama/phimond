# P19e — Prompt vẽ icon vật phẩm mở rộng (gửi Codex)

Ngày: 2026-11-27. Theo quyết định D36 (`P19e-item-expansion-proposal.md` §9). 10 vật phẩm hiện có **đã có icon**, file này chỉ vẽ phần mới.

## Quy cách chung (giống batch-09 và batch-19)

- Mỗi icon 256×256 RGBA, nền trong suốt thật (alpha 0/255), lề alpha ≥ 16 px, cùng cỡ thị giác với `apps/client/public/ui/potion.png`.
- Đọc rõ ở 32×32. **Không chữ, không chữ số**, không khung trang trí, không glow/bloom, không bóng đổ.
- Ô túi đã tô màu độ hiếm, icon không cần viền màu. Bậc/sao phân biệt bằng **chất liệu, màu và số dấu sao nhỏ** (dấu sao không phải chữ số).
- Tránh nhầm: `capture_seal` là bùa giấy; `currency_crystal` (Tinh Thạch) là tinh thể — **không vẽ nguyên liệu nào thành mảnh tinh thể giống tiền Tinh Thạch**.
- Màu bậc dùng chung: 1★ đồng/nâu · 2★ sắt/lục · 3★ bạc/lam · 4★ huyền thiết/tím · 5★ vàng kim/đỏ son · thần thú: đỏ thắm + vàng.

Đính kèm làm tham chiếu (đúng thứ tự) cho **mọi** sheet:
1. `art/src/hd2d/batch-09-octopath/contact-sheet.png` (style icon đã duyệt)
2. `art/src/hd2d/batch-19-p19-items/source-sheet.png` (icon P19 đã duyệt)
3. `apps/client/public/ui/potion.png` (cỡ, độ dày viền)

Khối style dán **đầu mỗi prompt**:

```text
Production asset sheet for Phimond, muted Octopath Traveler HD-2D pixel art. Match reference 1 and 2 icon style exactly: crisp large color clusters, 2–4 shade steps, dark hue-tinted contours, top-left warm highlights and cool shadows. Muted antique gold, parchment, patinated bronze, celadon, indigo, vermilion. Reference 3 only calibrates icon size, outline weight and shading, NOT content. No words, no labels, no digits, no scenery, no glow/bloom, no cast shadows, no ornament frames. Each icon isolated on genuine transparent alpha with very wide clear gaps, centered in equal square cells. Readable silhouette at 32x32. Do not connect objects. EXACT order left-to-right, row by row. All icons same optical size.
```

Mỗi sheet trả một PNG (ví dụ 5×4 → 1280×1024). Lệch icon nào thì sửa riêng icon đó, giữ ảnh gốc.

---

## Sheet A — Hồi phục, phù vàng, tiện ích (5 cột × 4 hàng, 20 icon)

```text
Create exactly 20 icons in 5 columns x 4 rows.
Row 1:
1 potion_mid: small round clay jar with a reishi-mushroom-cap lid, amber paste visible at the rim.
2 potion_high: one deep-red jade pill resting in a tiny open box with a gold rim.
3 potion_pct: white snow-lotus flower, a pale blue pill nestled in its center.
4 potion_full: one large antique-gold pill in an open red lacquer box lined with silk.
5 ether_mid: tall slim blue glass vial with a dewdrop-shaped stopper.
Row 2:
6 ether_high: crescent-moon-shaped silver flask holding pale violet liquid.
7 revive: small bronze incense burner with three incense sticks and a soft curl of grey smoke (no glow).
8 cure_dot: bundle of green herbs tied with twine.
9 cure_control: one pale-jade pill on a small round lotus leaf.
10 cure_all: folded paper medicine sachet with a sprig of herbs tucked under its string.
Row 3:
11 seal_one_star: parchment talisman strip with a red geometric seal and ONE small gold star mark near the top.
12 seal_two_star: the same parchment talisman with a blue border and TWO small gold star marks.
13 town_scroll: rolled scroll tied with red cord, a tiny pagoda emblem on the outer roll.
14 teleport_scroll: rolled scroll tied with blue cord, a swirling compass-rose emblem on the outer roll.
15 smoke_bomb: round dark clay ball with a short twisted fuse.
Row 4:
16 gift_box: red lacquer gift box with an antique-gold ribbon bow.
17 rename_pet: small wooden name tag on a cord, a paw print carved on it.
18 rename_char: small wooden name tag on a cord with a tiny calligraphy brush tucked beside it.
19 grade_reroll: smooth oval river stone with swirling muted rainbow veins.
20 pet_storage_10: small wooden stable gate with a straw roof.
```

## Sheet B — Phù Tộc và nguyên liệu dung hợp theo bậc (5 × 4, 20 icon)

Phù Tộc cùng dáng với nhau (bùa viền tím, khác hình tộc ở giữa). Hồn Hợp Thành giữ lõi tinh thể tím như `synthesis_soul` hiện có, bậc khác nhau bằng **giá đỡ kim loại**; Lá Chúc Phúc giữ lá xanh như `blessing_leaf`, bậc khác nhau bằng gân lá.

```text
Create exactly 20 icons in 5 columns x 4 rows.
Rows 1–2, icons 1–8: the same violet-bordered parchment talisman with a jade bead at the top; only the ink emblem in the center changes:
1 seal_beast: broad paw print. 2 seal_bird: single feather. 3 seal_demon: pair of curved horns. 4 seal_dragon: dragon head silhouette with horns.
5 seal_insect: beetle with antennae. 6 seal_plant: two-leaf sprout. 7 seal_spirit: curling wisp. 8 seal_undead: wrapped bandage loop.
9 seal_spirit_ink: violet talisman with a jade bead and a swirl sigil (general spirit seal).
10 synthesis_soul_2: violet spirit crystal held in a small bronze claw mount.
Row 3:
11 synthesis_soul_3: the same violet crystal in a silver claw mount.
12 synthesis_soul_4: the same violet crystal in an antique-gold claw mount.
13 synthesis_soul_5: two violet crystals side by side in an ornate gold mount.
14 synthesis_soul_myth4: crimson crystal in a gold claw mount.
15 synthesis_soul_myth5: two crimson crystals in an ornate gold mount with small jade beads.
Row 4:
16 blessing_leaf_2: green healing leaf with a single dewdrop.
17 blessing_leaf_3: two green leaves crossed, silver veins.
18 blessing_leaf_4: one larger leaf with gold veins.
19 blessing_leaf_5: gold-veined leaf with a small white lotus bud at its stem.
20 blessing_leaf_myth: crimson leaf with gold veins and a lotus bud (used for both mythic tiers, tinted in game).
```

> Ghi chú: hàng 2 ô 9 là Phù Linh Ấn (`seal_spirit_ink` → id game `seal_spirit`); ô 7 Phù Tộc Linh đổi id thành `seal_race_spirit` khi nhập để không trùng. Thần thú 5★ của Lá Chúc Phúc dùng chung hình ô 20, khác viền độ hiếm.

## Sheet C — Rương, bang hội, tiện ích Tinh Thạch (5 × 3, 15 icon)

```text
Create exactly 15 icons in 5 columns x 3 rows.
Row 1:
1 pet_chest_1: small plain wooden chest with a carved paw emblem.
2 pet_chest_2: the same chest with dark iron bands.
3 pet_chest_3: the same chest with silver bands and corners.
4 pet_chest_4: the same chest with antique-gold bands, corners and lock.
5 guild_license: bronze command token plaque with a small banner hanging below.
Row 2:
6 guild_expand: two bronze command tokens linked by a red cord.
7 guild_emblem: carved square stone stamp seal with a red tassel.
8 guild_rename: small hanging banner flag with a calligraphy brush across it.
9 guild_summon: small bronze hand bell with a red cord.
10 skill_forget: closed old book with a faded cover and a torn page edge.
Row 3:
11 skill_forget_safe: the same old book with a jade clasp and gold corners.
12 enhance_guard: small shield-shaped jade amulet on a red cord.
13 gold_charm: short stack of ancient square-holed coins tied with red string.
14 luck_charm: red endless-knot charm with a gold bead and tassel.
15 enhance_guard_alt: leave this cell EMPTY transparent.
```

## Sheet D — Nguyên liệu rèn và đá cường hoá (5 × 4, 20 icon)

Cột = bậc 1★→5★. Hàng = loại.

```text
Create exactly 20 icons in 5 columns x 4 rows. Columns go from tier 1 (plain) to tier 5 (richest).
Row 1 (ore / metal):
1 ore_1: rough copper ore chunk. 2 ore_2: dark iron ingot. 3 ore_3: silver ingot with a faint blue tint. 4 ore_4: black iron ingot with violet-tinted edges. 5 ore_5: rough meteorite metal chunk with gold veins.
Row 2 (hide / scale):
6 hide_1: rough brown hide rolled and tied. 7 hide_2: folded tanned leather with stitching. 8 hide_3: small cluster of teal scales. 9 hide_4: one large bronze-green dragon scale. 10 hide_5: one large antique-gold scale with a vermilion edge.
Row 3 (spirit essence, NOT crystal shards):
11 essence_1: small corked glass vial of pale dust. 12 essence_2: three small round pale-blue beads. 13 essence_3: one round jade orb. 14 essence_4: violet orb held in a bronze claw. 15 essence_5: white-gold orb held in a gold claw.
Row 4 (enhancement stones):
16 enh_1: flat copper-tinted whetstone. 17 enh_2: flat silver whetstone. 18 enh_3: platinum whetstone with a thin gold inlay line. 19 enh_4: faceted antique-gold gem in a simple gold setting. 20 enh_5: faceted gold gem with a vermilion core in an ornate gold setting.
```

## Sheet E — Bản vẽ pet theo 8 tộc + dải màu sao (5 × 3, 14 icon)

Client ghép: cuộn tộc (ô 1–8) + dải sao (ô 9–14) chồng **đúng vị trí**. Dải sao phải nằm ở góc dưới-phải; cuộn để trống góc đó.

```text
Create exactly 14 icons in 5 columns x 3 rows; leave the last cell empty.
Icons 1–8: the same half-unrolled parchment blueprint scroll, tilted slightly, with an ink line drawing of a creature emblem on the open part; keep the LOWER-RIGHT quarter of each cell empty.
1 bp_race_beast: paw and fanged beast head. 2 bp_race_bird: bird with spread wings. 3 bp_race_demon: horned demon mask. 4 bp_race_dragon: coiled dragon.
5 bp_race_insect: beetle. 6 bp_race_plant: flowering vine. 7 bp_race_spirit: floating wisp spirit. 8 bp_race_undead: hooded wrapped figure.
Icons 9–14: ONLY a small wax seal with a short ribbon, drawn in the LOWER-RIGHT quarter of its cell, nothing else in the cell:
9 bp_star_1: grey-silver seal and ribbon. 10 bp_star_2: green. 11 bp_star_3: blue. 12 bp_star_4: violet. 13 bp_star_5: antique gold. 14 bp_star_myth: crimson seal with gold ribbon.
```

## Sheet F1 — Trang bị 1★–3★ (6 cột × 3 hàng, 18 icon)

Cột = ô: Vũ khí · Giáp · Giày · Nhẫn · Dây chuyền · Bùa hộ mệnh. Trang bị cho **linh thú**, không phải người.

```text
Create exactly 18 icons in 6 columns x 3 rows. These are gear pieces for monster pets, not humans.
Columns (same in every row): 1 weapon = clawed fang-blade guard that straps on a paw; 2 armor = small armored barding vest; 3 boots = pair of paw boots / leg wraps; 4 ring = ring; 5 necklace = necklace with a pendant; 6 amulet = flat hanging amulet tag.
Row 1 tier 1: copper and plain brown leather. Row 2 tier 2: dark iron and dark leather, green cloth trim. Row 3 tier 3: silver and teal scale, blue gem accents.
Each row must look clearly richer than the row above.
```

## Sheet F2 — Trang bị 4★–5★ (6 × 2, 12 icon)

```text
Create exactly 12 icons in 6 columns x 2 rows. Same six gear columns as before (weapon claw guard, armored barding vest, paw boots, ring, pendant necklace, amulet tag), for monster pets.
Row 1 tier 4: black iron with violet trim and violet gems. Row 2 tier 5: antique gold and meteorite metal with vermilion trim and red-gold gems.
Same silhouettes per column as the previous gear sheet, clearly more ornate.
```
(đính kèm thêm ảnh Sheet F1 đã duyệt làm tham chiếu thứ 4 để giữ dáng)

---

## Bảng id ↔ tên (để nhập vào game)

| Sheet | id | Tên |
|---|---|---|
| A | potion_mid · potion_high · potion_pct · potion_full | Cao Linh Chi · Đan Huyết Ngọc · Tuyết Liên Đan · Hoàn Nguyên Đan |
| A | ether_mid · ether_high | Lộ Thủy Tinh · Nguyệt Hoa Lộ |
| A | revive · cure_dot · cure_control · cure_all | Hoàn Hồn Hương · Giải Độc Thảo · Thanh Tâm Hoàn · Bách Giải Tán |
| A | seal_one_star · seal_two_star | Phù Nhất Tinh · Phù Nhị Tinh |
| A | town_scroll · teleport_scroll · smoke_bomb · gift_box | Phù Hồi Thành · Phù Truyền Tống · Khói Độn · Hộp Quà Sự Kiện |
| A | rename_pet · rename_char · grade_reroll · pet_storage_10 | Thẻ Đặt Tên · Thẻ Đổi Tên Nhân Vật · Đá Tẩy Tư Chất · Chuồng Mở Rộng |
| B | seal_race_<tộc> ×8 · seal_spirit | Phù Tộc · Phù Linh Ấn |
| B | synthesis_soul_2…5, _myth4, _myth5 | Hồn Hợp Thành bậc 2★–5★, Thần Thú 4★/5★ |
| B | blessing_leaf_2…5, _myth4/_myth5 (chung hình) | Lá Chúc Phúc bậc 2★–5★, Thần Thú |
| C | pet_chest_1…4 | Rương Linh Thú 1★–4★ |
| C | guild_license · guild_expand · guild_emblem · guild_rename · guild_summon | Bang Hội Lệnh · Lệnh Mở Rộng Bang · Ấn Đổi Huy Hiệu · Thẻ Đổi Tên Bang · Phù Triệu Tập |
| C | skill_forget · skill_forget_safe · enhance_guard · gold_charm · luck_charm | Sách Quên Kỹ Năng · … Bảo Toàn · Bùa Bảo Hộ Cường Hoá · Kim Tiền Phù · Phúc Duyên Phù |
| D | ore_1…5 · hide_1…5 · essence_1…5 | Quặng Đồng…Thiên Thạch Kim · Da Thô…Thần Lân · Bụi Linh Khí…Thiên Hồn Ngọc |
| D | enh_1…5 | Đá Mài Đồng · Đá Mài Bạc · Đá Mài Bạch Kim · Ngọc Hoàng Kim · Ngọc Thiên Kim |
| E | bp_race_<tộc> ×8 · bp_star_1…5, bp_star_myth | lớp cuộn bản vẽ · lớp dải sao |
| F1/F2 | gear_<weapon\|armor\|boots\|ring\|necklace\|amulet>_<1…5> | trang bị 6 ô × 5 bậc (P14) |

Tổng: 20 + 20 + 14 + 20 + 14 + 18 + 12 = **118 icon**. Ưu tiên gửi: **A, B** (đợt E1) → C → D, E → F1, F2 (P14).
Nhập vào game giống batch-19: mỗi sheet một thư mục `art/src/hd2d/batch-2x-p19e-<tên>/`, cắt ô, `manifest.json`, thêm vào `tools/p01/sync_client_assets.py`.

---

## Kết quả lượt 1 (2026-11-27) và phần vẽ lại

Đã nhận 101 icon (sheet A, B, C, D trừ `enh_1–3`, F1, F2) → `art/src/hd2d/p19e-icons/<id>/final.png`, đã đồng bộ vào `apps/client/public/ui/`.

Cần vẽ lại:
1. **Sheet E** — cuộn bản vẽ bị **đứt mảng** (thấy đường cắt dọc/ngang trong thân cuộn, hình tộc bị cụt), cuộn nhỏ và dồn góc trên-trái; dải sao ghép vào nằm tách rời cuộn. Lỗi do yêu cầu cũ "để trống góc dưới-phải của ô". Luật mới: cuộn **chiếm gần hết ô**, dải sao **đè lên góc dưới-phải của tờ giấy** (vùng giấy đó để trống, không có nét mực).
2. **`enh_1`–`enh_3`** (sheet D hàng 4) — đá mài dạng thanh dài trông giống thỏi kim loại `ore_2`/`ore_3` ở 32×32. Đổi dáng.

Prompt vẽ lại (dán sau khối style chung, đính kèm 3 ảnh tham chiếu như cũ + `art/src/hd2d/p19e-icons/sheet-D/final.png` làm tham chiếu 4 cho hàng đá):

```text
Create exactly 17 icons in 5 columns x 4 rows; leave the last 3 cells empty.
Icons 1–8: ONE continuous, unbroken half-unrolled parchment blueprint scroll, drawn large so it fills most of the square cell (about 85% of the width), centered, slightly tilted, with a red cord at the rolled end. On the open sheet an ink line drawing of a creature emblem sits in the UPPER-LEFT two-thirds of the paper; the LOWER-RIGHT corner area of the paper stays blank paper with no ink. Same scroll silhouette, size and position in all 8 cells; only the emblem changes. No seams, no cut lines, no tiling.
1 bp_race_beast: fanged beast head with a paw print. 2 bp_race_bird: bird with spread wings. 3 bp_race_demon: horned demon mask. 4 bp_race_dragon: coiled dragon.
5 bp_race_insect: beetle. 6 bp_race_plant: flowering vine. 7 bp_race_spirit: floating wisp spirit. 8 bp_race_undead: hooded wrapped figure.
Icons 9–14: ONLY a round wax seal with a short two-tail ribbon, about 30% of the cell wide, placed so it lands ON the blank lower-right corner of the scroll from icons 1–8 when the two images are stacked (center of the seal at about 72% across and 72% down the cell). Nothing else in the cell.
9 bp_star_1: grey-silver. 10 bp_star_2: green. 11 bp_star_3: blue. 12 bp_star_4: violet. 13 bp_star_5: antique gold. 14 bp_star_myth: crimson seal with gold ribbon.
Icons 15–17: enhancement whetstones that must NOT look like metal ingots or bars: each is a rounded oval sharpening stone resting on a small wooden base, with a few drops of water on top.
15 enh_1: copper-brown stone. 16 enh_2: pale silver-grey stone. 17 enh_3: white platinum stone with a thin gold inlay ring around it.
```

Tự kiểm: chồng mỗi dải sao (9–14) lên mỗi cuộn (1–8) → dải nằm trọn trên vùng giấy trống, không đè nét mực, không lòi ra ngoài cuộn. Lưu `art/src/hd2d/p19e-icons/sheet-E2/final.png`.

## Kết quả lượt 2 (2026-11-27)

Sheet E2: nhận **8 cuộn bản vẽ** (`bp_race_*`) và **3 đá mài** (`enh_1`–`enh_3`). Tổng đã vào game: **112 icon**.

Dải sao `bp_star_*` **không dùng**: để không đè nét mực, Codex thu dải còn 24 px (~9% ô), ở 32×32 chỉ còn ~3 px, không đọc được màu. Thay bằng màu độ hiếm của ô túi (đã có sẵn): bản vẽ có độ hiếm = sao loài, nên ô túi tự tô màu theo sao. Đúng yêu cầu owner "icon theo 8 tộc, màu theo cấp sao" mà không cần ghép lớp. Ảnh dải sao giữ trong `art/` (status `unused`) nếu sau này cần.
