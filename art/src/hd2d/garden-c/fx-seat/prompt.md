# fx-seat G2

Built-in ImageGen prompt from A7: pixel-art rows for pot-seat dust, plant-dirt, harvest-dirt, water-splash, plus soil-collar S/M/L; flat magenta background, no pot/plant baked into transient FX. Source `art/src/hd2d/garden-c/fx-seat/raw-g2-02.png` SHA-256 `f2d48fe803a94d9789ac8a1ed404b18b8fba7af3577b23a8e3fc49ccbd9af8e9`. Packaged using connected source ROI crop, chroma-key, nearest-neighbor scale, per-effect palette reduction (≤24), defringe; no pixel drawing or patching.


## G-COHESION v2 partial redraw — 2026-11-18

Only the rejected `pot-seat`, `harvest-dirt`, and `soil-collar` components were regenerated with built-in ImageGen. `plant-dirt` and `water-splash` stayed pixel-identical. The packer chroma-keys magenta hue contamination before palette reduction, then applies the shared edge-only defringe; no pixel painting or manual patches.

- pot-seat raw: `raw-g2v2-pot-seat-05.png`, SHA-256 `a44bffd31187b13643a032545bb9792ae09add4b78c0f137c70c431f3a47ea89` (attempt 5/8).
- harvest-dirt raw: `raw-g2v2-harvest-dirt-05.png`, SHA-256 `901d88ee44fac0ddb00b3f690aa34979a51ac44d3ac4f4240c9e1e15343365c3` (attempt 5/8).
- soil-collar raw: `raw-g2v2-soil-collar-07.png`, SHA-256 `f23c317224395a254b625dd63dd601138580f5cf92352cda0480d057ba260431` (attempt 6/8).

The raw strips use #FF00FF chroma background. The packing script performs crop, key, nearest-neighbor fit, palette reduction, alpha packing, and shared defringe only.

Foreground-only palette reduction was used after chroma-keying; shared defringe then reports 0 purple-edge pixels. The pot-seat uniform scale is constrained to x=8..119, producing 102/112 px for the two spreading frames.
