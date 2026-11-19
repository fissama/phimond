# fx-seat G-COHESION v2 review — 2026-11-18

Status: `ready_for_claude_review`, `approved:false`. Claude rejected pot-seat, harvest-dirt, and soil-collar in part; those three components were redrawn. plant-dirt and water-splash remain pixel-identical to the prior final.

## Visual review

Opened `review-4x-dark.png` (2048×2560), `review-4x-pivot.png`, and `review-v2-plants-in-tho-dao-4x.png`. Pot-seat reads as grounded brown soil puffs: frame 1 compact, frames 2–3 spread outward, frame 4 settles into small crumbs. Harvest-dirt uses brown clods with pale cream root filaments and retains visible debris in frame 4. Soil-collar reads as continuous raised mounds with an open central stem gap, not scattered dots. The three collars sit at the roots of Cà Chua, Bạc Hà, and Thanh Long in Thổ Đào. No detached magenta/purple fringe is visible.

## Measurements

- Atlas 512×640 RGBA; binary alpha; hidden RGB zero; 121 opaque colors total.
- Effect row colors: pot-seat 24, plant-dirt 4, harvest-dirt 23, water-splash 3; all four rows have 4 distinct nonempty frames, ≤24 colors/frame, and `loop:false`.
- Pot-seat frame widths: 68, 102, 112, 88 px. Frames 2 and 3 meet the ≥100 px spread requirement; frame 3 touches the 8 px safe-area boundary.
- Soil-collar sizes: S 56×14 px / 23 colors, M 92×18 px / 23 colors, L 128×20 px / 24 colors; pivot (64,96).
- New rows use magenta-hue chroma key followed by the shared edge-only defringe and foreground-only palette reduction. Purple edge pixels after: 0. No pixel painting or manual patches.
- Preserved-row checks: plant-dirt pixel-identical=true; water-splash pixel-identical=true.
- C7b root coverage in Thổ Đào: Cà Chua S 6/6 (100%), Bạc Hà M 42/42 (100%), Thanh Long L 65/65 (100%); all exceed 95%. Measured root widths: 6, 42, 74 px. Crop shadow center delta 0 px.
- ImageGen attempts: pot-seat 5/8, harvest-dirt 5/8, soil-collar 6/8.

`final.png`, `anim.json`, `qa.json`, and manifest SHA-256 are synchronized (`17abd85d471072c423a1666841543cfa780fa374916b017b155119b8e5f794f9`). Prior final is preserved at `final-before-v2.png`.


## 2026-11-19 — Claude-approved collar S/L v3 applied

Copied the approved candidate atlas over `final.png`; prior final is preserved at `final-before-collar-v3.png`. Only S changed relative to the current final (901 RGBA pixels in row 5, cell 1); M, L, and all effect rows are unchanged. S 56×19 px / 18 colors; M 92×18 / 23; L 128×15 / 15. Candidate QA passes all recorded checks.
