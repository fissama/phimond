# Garden pot cohesion review (A6, G2)

Visual contact sheet: `pot-a6-inspection.png` (idle frame 1 for all ten pots, nearest-neighbor 2×). Read-only review; no garden-b image or manifest was changed.

## Measurements

Mouth mask follows the owner-provided rule exactly: compare idle frame 1 (atlas row 0, col 0) to wet frame 1 (row 1, col 0), compute Rec.709 luma on RGB, include pixels opaque in both frames where `abs(wet-idle)/max(idle,1) >= 0.15`, and restrict rows to 60–135 inclusive. Bbox and ratio are over the resulting pixel mask. Saturation is mean HSV saturation over all opaque idle-frame pixels.

| Pot | Mouth mask bbox (x0,y0–x1,y1) | W×H | H/W | Δ vs median | Idle saturation |
|---|---|---:|---:|---:|---:|
| pot-g1-tho-dao | 19,78–174,135 | 156×58 | 0.3718 | -1.0% | 0.7651 |
| pot-g1b-thung-tre | 23,65–167,135 | 145×71 | 0.4897 | +30.3% | 0.8000 |
| pot-g2a-gao-dua | 17,79–172,135 | 156×57 | 0.3654 | -2.7% | 0.7407 |
| pot-g2b-truc-dong | 17,69–172,135 | 156×67 | 0.4295 | +14.3% | 0.5335 |
| pot-g3a-can-moc | 38,95–145,135 | 108×41 | 0.3796 | +1.0% | 0.8559 |
| pot-g3b-sanh-nau | 20,101–170,135 | 151×35 | 0.2318 | -38.3% | 0.7357 |
| pot-g4a-lam-su | 22,77–172,135 | 151×59 | 0.3907 | +4.0% | 0.4127 |
| pot-g4b-linh-thach | 19,73–170,135 | 152×63 | 0.4145 | +10.3% | 0.3952 |
| pot-g5a-dong-co | 17,78–173,135 | 157×58 | 0.3694 | -1.7% | 0.3827 |
| pot-g5b-tinh-mach | 20,78–175,135 | 156×58 | 0.3718 | -1.0% | 0.6798 |

Median mouth-mask H/W = **0.3757**.

## Recommendation

Do not redraw pots solely from these color distances. Preserve each material’s existing hue family, then use the already planned per-tier engine tint (lower levels slightly warmer, deeper levels slightly cooler/darker) to separate the brown ceramic/wood families. Keep the bamboo and blue stone families near their current hue identity. Prioritize a small cooler shift for G2a relative to G5a, which are the closest measured pair (ΔE76 2.16), and distinguish G3b from G4a (4.74) with tier tint.

The supplied brightness-difference rule produced two >20% outliers: Thúng Tre +30.3% and Sành Nâu −38.3%. The mask reaches the y=135 crop boundary for nine pots, so these are exact contract measurements but may include material changes below the actual lip; per the user-defined metric they are listed as outliers. The 2× sheet shows intentional profile differences (dish, basket rim, coconut bowl, three bamboo bores, stump, ceramic pots); no pot was redrawn. Recommend keeping the outliers as flagged for Claude’s angle review and use tier tint only for color separation.
