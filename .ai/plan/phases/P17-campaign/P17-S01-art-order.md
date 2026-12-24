# P17-S01 — Đơn vẽ Chương 1–2 (gửi Codex)

- **Ngày:** 2026-12-24. Bốn món, vẽ được ngay, không phải đợi code.
- **Không cần vẽ:** Dune (`npc-maze_dune.png`), Ezra (`npc-pal_advisor.png`), vòng sáng huýt sáo (làm bằng code).
- **Chung cho mọi món:** theo STYLE BIBLE trong `.ai/design/hd2d-art-master-plan.md`. PNG RGBA nền trong suốt thật, alpha 0 hoặc 255, 33–48 màu, sáng từ trên-trái-trước, không bóng đổ, không hào quang, không chữ nướng sẵn. Lề trong suốt ít nhất 8 px. Đính kèm ảnh trực tiếp, không gửi zip.
- **Nộp vào:** `art/src/hd2d/p17-s01/<tên>/`, kèm prompt đã dùng. Claude xem 4× rồi mới cài.

## 1. `city-king-statue` — tượng Vua Lập Thành

- **Cỡ:** 256×320, chân bệ ở đáy, canh giữa.
- **Đính kèm:** `city-statue.png` (chất đá và bệ), `city-lion-fountain.png` (độ chi tiết), `npc-gate_captain.png` (cỡ hạt pixel).

```text
HD-2D pixel-art statue prop for Phimond, matching the attached references in stone colour, pixel density, outline weight and top-left warm key light. Weathered pale sandstone statue on a low square plinth. A young man in a simple travelling cloak, no crown, relaxed stance, one hand raised with two fingers touching his lips as if about to whistle, looking slightly up. Beside his leg sits a small stone dragon hatchling, cat-sized, head tilted up at him, its jaw resting on the toe of his boot. The plinth has a blank, worn-smooth nameplate. Gentle and friendly mood, not heroic. The two raised fingers must read clearly at one third size. Transparent background, no ground shadow, no text.
```

**Kiểm:** thu còn một phần ba vẫn thấy hai ngón tay trên miệng. Rồng nhỏ, không oai.

## 2. `story-cold-egg` — quả trứng lạnh trong ổ sói

- **Cỡ:** 160×128, đáy ổ ở mép dưới.
- **Đính kèm:** một icon trứng đang dùng trong game, một prop đất rừng của kit forest.

```text
HD-2D pixel-art prop for Phimond, matching the attached references in pixel density and outline. A single pale blue-grey egg with a faint frost bloom on the shell, half buried in a shallow nest of dry leaves, moss and tufts of grey wolf fur, worn smooth by many animals lying around it. The egg is clearly not from a wolf and clearly cold. Forest floor palette for the nest, cool shell as the only cold colour. Three-quarter top view for a camera looking down 24 degrees. Transparent background, no glow, no shadow.
```

**Kiểm:** đặt lên sàn Rừng Sâu thấy ngay, không nhầm với đá.

## 3. `story-wolf-tracks` — vết chân sói đi vòng

- **Cỡ:** 256×160, decal nằm phẳng, mép tan dần bằng các mảng rời.
- **Đính kèm:** một decal đất của kit forest.

```text
Flat ground decal, HD-2D pixel art, matching the attached decal in palette and pixel density. Many overlapping wolf paw prints pressed into bare forest soil, forming part of a circular path walked again and again, grass flattened along it. Irregular broken edges, no hard rectangle. Seen from above for a camera looking down 24 degrees. Muted browns and greens, readable but quiet. Transparent background.
```

**Kiểm:** đọc ra "đi vòng quanh", không phải "đi ngang qua".

## 4. `icon-story-cold-egg` — icon nhật ký nhiệm vụ

- **Cỡ:** 256×256, đọc rõ ở 32 px.
- **Đính kèm:** hai icon vật phẩm đang dùng cùng bộ, và bản đã duyệt của món số 2.

```text
Item icon in the exact style of the attached Phimond icons: same outline, lighting, framing and pixel density. The same pale blue-grey frosted egg, wrapped loosely in an old green wool scarf. Centred, fills about 80 percent of the canvas, readable at 32 pixels. Transparent background, no frame, no text.
```

**Kiểm:** đặt cạnh icon trứng thường ở 32 px vẫn phân biệt được.
