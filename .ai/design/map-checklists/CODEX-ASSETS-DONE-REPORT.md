# CODEX Assets Done Report — 2026-12-23

## Summary

- CSV rows: **137**
- `DONE_CANDIDATE`: **130**
- `BEST_EFFORT`: **6**
- `SKIP_OWNER`: **1**
- Candidate path check: **all non-SKIP_OWNER best_candidate files exist**
- Gate: `python3 .ai/design/map-checklists/codex-tools/assets_gate.py` returned `ASSETS_GATE_PASS` at 137/137 on the first final run. A second final run is being performed after report creation.

## BEST_EFFORT

- Order 20 `REDRAW-city-roofline-mid` (3 attempts): 3 real attempts; best still too much full facade, seam MAE 42.4. Candidate: `.ai/design/map-checklists/handoffs/art-submit-2026-11-12/p01/REDRAW-city-roofline-mid/assets-2026-12-23-r01/candidate.png`
- Order 32 `NEW-maze-backdrop-mid` (3 attempts): 3 attempts; best still has repeated arch cadence, edge MAE 14.4. Candidate: `.ai/design/map-checklists/handoffs/art-submit-2026-11-12/maze/NEW-maze-backdrop-mid/assets-2026-12-23-r02/candidate.png`
- Order 33 `NEW-maze-backdrop-near` (3 attempts): 3 attempts; best still has cadence, seam MAE 23.6. Candidate: `.ai/design/map-checklists/handoffs/art-submit-2026-11-12/maze/NEW-maze-backdrop-near/assets-2026-12-23-r01/candidate.png`
- Order 70 `NEW-battlefield-decal-02` (3 attempts): 3 genuine image_gen attempts; retained compact scrape has low contrast/thin branches at 1x; check again in round 2. Candidate: `.ai/design/map-checklists/handoffs/art-submit-2026-11-12/battlefield/NEW-battlefield-decal-02/assets-2026-12-23-r01/candidate.png`
- Order 73 `NEW-battlefield-decal-05` (4 attempts): Best of 4 generations: branching crack decal remains thin/sparse at 1x; second-round review needed. Candidate: `.ai/design/map-checklists/handoffs/art-submit-2026-11-12/battlefield/NEW-battlefield-decal-05/assets-2026-12-23-r01/candidate.png`
- Order 88 `NEW-dungeon-decal-07` (3 attempts): Three real generations; best is chipped paving cluster after red-fringe cleanup. Remaining issue: 4x light/dark and style metric audit pending. Candidate: `.ai/design/map-checklists/handoffs/art-submit-2026-11-12/dungeon/NEW-dungeon-decal-07/assets-2026-12-23-r02/candidate.png`

## SKIP_OWNER

- Order 18 `REDRAW-gd-trunk-seg-02`: Owner đã bỏ biến thể 02: không vẽ. (intentionally no candidate file).

## Contact sheets

- `arena2`: `handoffs/review-flat/CODEX-ASSETS-2026-12-23-arena2.png`
- `astral`: `handoffs/review-flat/CODEX-ASSETS-2026-12-23-astral.png`
- `battlefield`: `handoffs/review-flat/CODEX-ASSETS-2026-12-23-battlefield.png`
- `beach`: `handoffs/review-flat/CODEX-ASSETS-2026-12-23-beach.png`
- `crossroads`: `handoffs/review-flat/CODEX-ASSETS-2026-12-23-crossroads.png`
- `desert`: `handoffs/review-flat/CODEX-ASSETS-2026-12-23-desert.png`
- `dungeon`: `handoffs/review-flat/CODEX-ASSETS-2026-12-23-dungeon.png`
- `garden`: `handoffs/review-flat/CODEX-ASSETS-2026-12-23-garden.png`
- `guild`: `handoffs/review-flat/CODEX-ASSETS-2026-12-23-guild.png`
- `maya`: `handoffs/review-flat/CODEX-ASSETS-2026-12-23-maya.png`
- `maze`: `handoffs/review-flat/CODEX-ASSETS-2026-12-23-maze.png`
- `minigame`: `handoffs/review-flat/CODEX-ASSETS-2026-12-23-minigame.png`
- `nightmare`: `handoffs/review-flat/CODEX-ASSETS-2026-12-23-nightmare.png`
- `p01`: `handoffs/review-flat/CODEX-ASSETS-2026-12-23-p01.png`
- `tomb`: `handoffs/review-flat/CODEX-ASSETS-2026-12-23-tomb.png`
- `tower`: `handoffs/review-flat/CODEX-ASSETS-2026-12-23-tower.png`

## Scope notes

- The arena2 source brief says several old-plan props, decals and FX are not visible in source images. Their candidate prompts/QA record palette-based interpretations where completed.
- HSV/HF comparisons are marked not measured in individual QA where no measurement was performed.
- No assets were installed into runtime paths; no commit or push was made.
