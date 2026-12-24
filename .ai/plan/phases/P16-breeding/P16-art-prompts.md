# P16 — Đặt vẽ icon và hiệu ứng còn thiếu

**Đã giao, duyệt và cài 2026-12-24** (`art/src/hd2d/p16-breeding/`). Phần dưới giữ làm tham khảo.

Mỗi mục là một yêu cầu riêng, đính kèm trực tiếp ảnh tham chiếu, không gửi zip. Giao về `art/src/hd2d/p16-breeding/<id>/final.png`. Khi cài xong: bỏ trường `icon` mượn tạm của ba vật phẩm trong `data/items/items.json`.

**Tham chiếu chung:** icon `grade_reroll`, `synthesis_soul_5`, `egg-gold-blue` đang có trong game (cắt từ `apps/client/public/ui/`).

**Khối style dán đầu mỗi prompt:**

```text
Single inventory icon for Phimond, muted Octopath Traveler HD-2D pixel art. 256x256 canvas, genuine transparent alpha (0 or 255 only), subject centered with about 20 px margin, clean dark outline tinted by local color, 2-4 tone shading, warm key light from top-left-front with slightly cool shadow. Must read clearly at 32x32. Match material and pixel density of the attached references. No text, no letters, no frame, no glow, no cast shadow.
```

| id | Mô tả thêm vào sau khối style |
|---|---|
| `grade_reroll_one` | `Same washing stone family as reference 1, but a small faceted shard with exactly one bright polished facet, the other facets dull. It must be distinguishable from reference 1 by silhouette alone: narrow and pointed, not a round pebble.` |
| `egg_return` | `A folded antique paper talisman wrapped once around a small cream egg, tied with a thin red cord; the paper carries an abstract curl motif, not writing.` |
| `egg_split` | `An antique paper talisman torn cleanly down the middle, each half holding a small spirit flame, one jade green and one violet, leaning away from each other.` |

## Hiệu ứng nở

`hatch-burst`: một hàng 6 khung, mỗi khung 192×192 @3x (canvas 3456×576), nền trong suốt.

```text
Horizontal strip of exactly 6 equal frames, muted Octopath Traveler HD-2D pixel art, transparent background. A cream egg hatching: 1 intact egg, 2 first crack, 3 wide cracks with warm light leaking, 4 shell splitting in two, 5 shell pieces flying outward with sparkles, 6 only fading sparkles and a few shell chips on the ground. The egg stays on the same base line and center in every frame. No creature, no text, no bloom.
```
