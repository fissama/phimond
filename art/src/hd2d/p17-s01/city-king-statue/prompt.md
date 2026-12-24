# Image generation record

- Tool: Codex built-in `image_gen` (one image per asset; no paid API).
- Raw outputs are kept byte-for-byte as `raw-NN.png`. `candidate.png` was made only by crop/nearest resize, binary alpha cleanup/background extraction, and palette reduction.

## Attached reference images (actual tool inputs)

- `apps/client/public/hd2d/city-statue.png` — SHA-256 `08f3e6e6e486638546ce9e7f87a173354a5660a674dbb597544d7a012cfb82a1`
- `apps/client/public/hd2d/city-lion-fountain.png` — SHA-256 `4877584d4275ae5e28b23ccbde7b2fb854cc5f3d39d0b779dc77a3bd94833d06`
- `apps/client/public/hd2d/npc-gate_captain.png` — SHA-256 `4a027e76ec054df27e3b6e916f8123a1068e0f16f0a01d33f6e1368fcb6602fd`

## Prompts and attempts

### Attempt 1 → `raw-01.png` (selected)

> Use case: game sprites. Asset: standalone Phimond HD-2D pixel-art statue prop. Create one centered vertical asset on a genuinely transparent background, canvas ratio 4:5 for a final 256x320 PNG. Attached image 1 is a stone statue and plinth reference for pale weathered sandstone material only; do not copy its spear-bearing figure. Image 2 is a reference for sandstone pixel detail and finish only. Image 3 is a reference for pixel density and outline weight only; do not copy the captain's outfit or identity. Subject: a weathered pale sandstone statue of a young man in a simple travelling cloak, no crown, no weapon, relaxed friendly stance. He looks slightly upward. One hand is raised with exactly two clear fingers touching his lips as if about to whistle; make this gesture readable when the asset is reduced to one third. Beside his leg sits a small, cute, cat-sized stone dragon hatchling with its head tilted up and jaw resting on the toe of his boot. The figure and dragon stand on a low square plinth with a blank worn-smooth nameplate. Composition: full statue and plinth, centered, plinth base 8 pixels above the canvas bottom, no cropping, no more than 8 pixels transparent safety margin at the base and ample side margin. Style: crisp intentional pixel-art clusters on a consistent grid, rich but restrained detail, 33–48 distinct colors, 2–4 tones per material, dark hue-matched outlines, warm key light from upper-left-front with cool shadow tones. Avoid gradients, painterly smoothing, blur, anti-aliased edges, ground shadow, glow, text, symbols, extra objects, heroic pose, spear, crown, or any background.
