# P17-S05 — Đơn vẽ cốt truyện, gộp mọi món còn thiếu (gửi Codex)

- **Ngày:** 2026-12-28. **Còn 8 món:** B2 và 7 món LÔ C. Chương 3–6 đang chơi được; món nào xong thì Claude cài vào.
- **Đã duyệt và cài, không vẽ lại:** A1, A2, A3, A4, A5, B1 và LÔ D (A5 cài cùng Chương 7).
- **Nộp vào:** `art/src/hd2d/<batch>/<tên>/` gồm `final.png`, `raw-01.png`, `prompt.md`, `review.md`. Để `approved: false`. Claude xem rồi mới cài.
- **Luật chung:** theo STYLE BIBLE trong `.ai/design/hd2d-art-master-plan.md`. Vẽ bằng công cụ tạo ảnh, **cấm dựng hình bằng code**. Alpha chỉ 0 hoặc 255, không sót màu nền tách ở mép, không chữ. Đính kèm trực tiếp ảnh tham chiếu, không gửi zip.
- **Thứ tự:** LÔ A, B, C, D. Xong mỗi lô thì dừng báo. Gặp giới hạn lượt vẽ thì ghi lại đang ở món nào.
- Ảnh tham chiếu nằm ở `apps/client/public/hd2d/`, trừ khi ghi khác.

**Đã duyệt 2026-12-28, không vẽ lại:** `npc-fish_free`, `bust-fish_free` (Bako). Đã cài vào game cùng dải đứng thở dựng bằng code, nên **bỏ món B1**.

---

## LÔ A — Năm món cho Chương 4–7 · `batch-25-p17-story/`

### A1. `story-giant-track` — dấu chân khổng lồ trên đá (Chương 5)

- 320×224, nhìn từ trên xuống, nằm bẹt trên mặt đất. Đang mượn hình khe nứt.
- **Đính kèm:** `windrock-decal-rock-fissure-01.png` (chất đá, độ sâu), `story-wolf-tracks.png` (cách vẽ dấu chân trong game).

```text
HD-2D pixel-art ground decal for Phimond, matching the attached references in pixel density, outline weight and shading. One single colossal ancient dragon footprint pressed deep into solid grey mountain rock, seen from directly above. Three broad long toes with claw tips pointing right and one rounded heel on the left, clearly a living creature's foot and not a crack. The rock inside the print is smoothly sunken and slightly darker, the rim is raised and worn round by centuries of wind, with a little dust and two or three tiny tufts of dry grass caught inside. A light source from the top left leaves the upper-left inner wall in cool shadow and the lower-right rim catching warm light. The surrounding rock fades out irregularly to full transparency with a clean pixel edge. Transparent background, alpha 0 or 255 only, 24-40 colours, no text, no glow, no blood, no creature.
```

**Kiểm:** thu còn 160 px ngang vẫn nhận ra bàn chân ba ngón, không lẫn với vết nứt.

### A2. `npc-hulu_kids` — hai đứa trẻ Hồ Lô thổi bầu (Chương 4)

- 192×192, đáy chân ở y = 183, canh giữa quanh x = 96. Trẻ con nên thấp: đứa lớn cao 112–120 px, đứa nhỏ 92–100 px. Tối đa 48 màu.
- **Đính kèm:** `npc-desert_fenwick.png` (người cùng bộ lạc, chất vải), `npc-west_free.png` (tỉ lệ và cỡ hạt pixel), `desert-hulu-gourd-pavilion.png` (hình quả bầu).

```text
HD-2D pixel-art character sprite for Phimond, matching the attached references in pixel density, outline weight and shading. Two desert tribe children standing side by side as one sprite. The older one, a girl of about ten with short braids and a faded teal scarf, blows into a dried bottle gourd held in both hands, cheeks puffed, eyes closed with effort. The younger one, a boy of about six in an oversized sand-coloured tunic, holds a smaller gourd just away from his mouth and looks up at her, trying to copy. Bare dusty feet, simple rope belts with a tiny gourd charm. Lively and warm, modest everyday clothes. Front three-quarter view, all feet visible on one ground line, the two figures slightly overlapping but both silhouettes readable. Clean pixel clusters, dark hue-tinted outline, 3-4 tone ramps, warm key light from top-left-front. Plain flat #FF00FF background for clean removal. No text, no ground shadow, no music notes, no frame.
```

### A3. `story-tienlinh-pier` — cầu ván của Đảo Tiễn Linh (Chương 6)

- 640×288. Đang mượn một vũng nước nhuộm màu.
- **Đính kèm:** `nightmare-backdrop-far.png` (màu biển, sương tím), `fishing-boat-02.png` (thuyền sẽ đậu cạnh, để so cỡ), `nightmare_island_despair_land-landmark-01.png` (chất đá và rêu của đảo).

```text
HD-2D pixel-art scene prop for Phimond, matching the attached references in pixel density, outline weight and palette. A very old, enormously wide wooden boarding ramp on the shore of a forgotten harbour, seen from a camera looking down 24 degrees. The ramp is about ten times wider than any person needs, built from thick grey weathered planks, running from a cracked mossy stone quay on the right down into still dark violet-blue sea water on the left. Two tall mooring posts wrapped in rotten rope stand at the front corners, one with an empty iron lantern hook. The planks are worn into shallow hollows by countless large animal feet. Gentle flat ripples touch the ramp, a thin line of pale foam at the edge. Empty, quiet, dignified, not frightening. The left side of the water and the outer edge of the stone end in an irregular clean pixel edge so the prop can sit on game ground. Transparent background, alpha 0 or 255 only, 33-48 colours, warm key light from the top left. No boat, no people, no animals, no text, no glow, no fog.
```

**Kiểm:** đặt `fishing-boat-02` lên mép nước bên trái phải thấy cầu ván rộng quá khổ so với con thuyền.

### A4. `npc-maze_dune` — thêm chỉ xanh vào giày Dune (sửa hình cũ)

- Hồ sơ nhân vật ghi giày phải của Dune là da nâu **khâu chỉ xanh**, hình đang dùng không có. Đây là nửa đầu của manh mối ở A5.
- Nộp `final.png` 192×192. **Chỉ được khác hình cũ ở chiếc giày bên trái ảnh** (chân phải của ông).
- **Đính kèm:** `npc-maze_dune.png` (sửa từ chính ảnh này).

```text
Edit the attached sprite. Change only one thing: the low brown shoe on the man's right foot, which is the shoe on the LEFT side of the image. Give it plain soft brown leather with clearly visible bright blue thread stitching along the top seam and around the toe seam, readable as small blue pixels at normal size. The wrapped cloth above it stays. The other shoe, dark and mismatched, stays exactly as it is, with no blue anywhere on it. Every other pixel of the character, the outline, the size and the position must remain identical. Transparent background, no text, no glow.
```

**Kiểm:** ở cỡ gốc 192 px nhìn ra chấm chỉ xanh trên đúng một chiếc giày. Chồng lên hình cũ, ngoài chiếc giày ấy không lệch pixel nào.

### A5. `story-kings-shoe` — chiếc giày của vua (Chương 7, manh mối bắt buộc)

**ĐÃ XONG 2026-12-29.** Yêu cầu sửa, để tra lại: Bản nộp đầu dáng giày, da và vết răng đều đạt, nhưng chỉ khâu ra màu nâu xám: cả ảnh có 0 pixel xanh. Giữ nguyên bản đó, chỉ đổi màu chỉ. Nộp đè `final.png`, thêm `raw-02.png`.

- **Đính kèm:** `art/src/hd2d/batch-25-p17-story/story-kings-shoe/final.png`, `art/src/hd2d/batch-25-p17-story/npc-maze_dune/final.png` (lấy đúng sắc xanh trên chiếc giày bên trái ảnh).

```text
Edit the first attached image. Change only one thing: the colour of the sewing thread. Every dashed stitch on the shoe, along the toe seam, the side seam, the lace panel and the heel seam, is currently a dull brownish grey. Recolour all of these stitches to a clear bright cobalt blue in three tones, about #6387F3 for lit stitches, #4A58A4 for middle tones and #42456E in shadow, the same blue as the stitching on the shoe at the left side of the second attached image. The stitches must be clearly blue at normal size and still blue when the image is reduced to 96 px wide. Keep the leather, the brown laces, the tooth marks, the outline, the shape, the size and the position exactly the same, pixel for pixel. Transparent background, alpha 0 or 255 only, no text, no glow.
```

**Kiểm bằng cách đo, không ước chừng:** ít nhất 60 pixel có kênh xanh dương lớn hơn kênh đỏ từ 30 trở lên. Ngoài đường chỉ không lệch pixel nào.

Prompt vẽ lần đầu, để tra lại:

- 256×192.
- Vẽ **sau** A4. **Đính kèm:** `final.png` của A4. Chiếc giày nâu ở bên trái ảnh (chân phải của ông) chính là chiếc còn lại của đôi này: cùng da nâu, cùng chỉ xanh.

```text
HD-2D pixel-art story item for Phimond, matching the attached reference in pixel density, outline weight and shading. One single old left shoe lying on its side on nothing, seen in three-quarter view with the toe pointing left. Soft brown leather, low ankle height, plain and practical, made for walking long distances and not for a palace. The seams are sewn with bright blue thread that is still clearly visible. It must look like the exact partner of the brown blue-stitched shoe on the left side of the attached image. The heel edge and the tongue have a neat row of very small round tooth marks, old and polished smooth, as if a small young animal loved to chew it. Three hundred years old but carefully kept: creased, dry, a little dust in the folds, not rotten. Clean pixel clusters, dark hue-tinted outline, 3-4 tone ramps, warm key light from top left. Transparent background, alpha 0 or 255 only, 24-40 colours, at least 10 px clear margin. No second shoe, no jewels, no gold, no text, no ground shadow, no glow.
```

**Kiểm:** thu còn 96 px ngang vẫn thấy ba thứ: da nâu, chỉ xanh, hàng vết răng nhỏ.

---

## LÔ B — Bako thở và tấm biển trống

### B1. `npc-fish_free.idle` · `batch-24-p17-ch3/`

- 768×192, bốn khung 192×192 xếp ngang. Khung 1 **giống từng pixel** `npc-fish_free/final.png` đã duyệt.
- **Đính kèm:** `art/src/hd2d/batch-24-p17-ch3/npc-fish_free/final.png`, `npc-west_free.idle.png` (mẫu nhịp thở đang dùng).

```text
Four-frame horizontal breathing idle sheet of exactly the attached old fisherman, same pixels, same colours, same size and same foot position in every frame. Frame 1 is identical to the attached sprite. Frame 2: chest, shoulders and hat rise by one pixel. Frame 3: highest point, two pixels, the fishing line sways one pixel to the right. Frame 4: back down to one pixel, the line sways back. Feet, creel strap contact and the bottom of the rod never move. Plain flat #FF00FF background. No new details, no text, no shadow.
```

### B2. `story-blank-plaque` · `p17-s01/`

- 160×112. Prompt và ảnh đính kèm có sẵn ở mục "Prompt: `story-blank-plaque`" trong [P17-S01-guide.md](P17-S01-guide.md).

---

## LÔ C — Tranh của Sen và hải đăng · `batch-24-p17-ch3/`

Prompt, kích thước, ảnh đính kèm lấy ở [P17-S02-art-order.md](P17-S02-art-order.md), LÔ 2 và LÔ 3, với hai thay đổi:

- **Bỏ món 9 `sen-painting-dune`.** Trong game người được vẽ cạnh Dune là chính người chơi, nên bức này do game tự ghép.
- `sen-painting-0` chỉ để chốt bố cục. Game dùng `sen-painting-1` tới `sen-painting-5`.

Còn lại 7 món: `sen-painting-0` tới `sen-painting-5`, và `lighthouse-covered`.

---

## LÔ D — đã xong 2026-12-28

`batch-23-people` đủ 74/74, Claude duyệt và cài hết (gồm `bust-maze_dune`). Không vẽ lại.
