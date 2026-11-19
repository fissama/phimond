# Visual review — seeds

Inspected final atlas at native and enlarged view: six family rows read distinctly by seed form and accent hue; the soil mounds remain compact and consistent. Motion changes are subtle and silhouettes stay stable; no baked glow, shadow, or lettering observed. All four frames per family are distinct.

## Gate results

Measured from `measure_atlas.py`; see `qa.json` for full per-frame details. All applicable K1 checks pass.


## G2 candidate — raw-g2-02 — 2026-11-17
Repacked 24 connected components into 384×576, six rows of four 96×96 cells. Common scale 0.307374, pivot (48,84), safe area x/y 8–87. Opened the 4× dark preview: the outline reads as dark brown-red; no isolated magenta fringe is visible. Six seed families remain distinct, with no embedded pot.

Mechanical results: 8/8 pass. Alpha is binary; hidden RGB is zero; all 24 cells are nonempty and distinct; safe area passes; 58 total colors; minimum width 76 px; bottom pivot x error ≤0.50 px and y=84; each family row uses 10 colors; minimum adjacent-frame IoU 0.9601. Row previews, GIFs, dark preview and pivot preview were regenerated. Breaking contract from previous atlas: cell 64×64 → 96×96 and pivot (32,56) → (48,84); original retained as `final-before-g2.png`. Awaiting Claude review.
