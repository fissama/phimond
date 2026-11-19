# G-COHESION Stage 2 Implementation Plan

> **For agentic workers:** execute inline per the user's explicit continue/no-questions instruction; do not commit.

**Goal:** Deliver FX-seat v2, scene preview, A6 measurements, and full C1–C8 evidence without altering approved art.

**Architecture:** Built-in ImageGen produces three rejected FX components; the existing pack pipeline combines them with the untouched plant-dirt/water-splash rows. A JSON-driven browser renderer composes the scene, and a Python audit measures source assets and rendered output.

**Tech Stack:** Built-in ImageGen, Python/Pillow/NumPy/SciPy, Node.js, Playwright/Chromium.

**Spec:** `.ai/design/gpt-redo/26-garden-cohesion-prompt.md` and `.ai/design/gpt-redo/27-garden-cohesion-continue.md`.

## Global Constraints

- No approved asset pixels, garden-b files, or approved seeds are changed.
- FX art from ImageGen only; code can crop, key, nearest-pack, quantize, defringe, measure, and render previews.
- Preserve approved plant-dirt/water-splash; do not set `approved:true` or lower thresholds.
- Deprecated caps remain untouched and pillars cover their ends.

## Review Focus

- FX row packing must leave preserved rows pixel-identical — verify row hashes.
- Atlas alpha/safe-zone and per-effect color counts must pass C7b.
- All pots and plants use manifest anchors/pivots and no visible overlap.
- Light overlays must not introduce baked sprite pixels or exceed C8 dark-area threshold.
- Cohesion reports must mark genuinely unmeasurable gates incomplete/red, never silently pass them.

---

### Task 1: A6 pot mouth measurements

**Files:** Modify `art/src/hd2d/garden-a/GARDEN-POT-A6-REVIEW-G2.md`; append `PROGRESS-CODEX.md`.

- [x] Use exact brightness-difference mask in rows 60–135 for all 10 pots.
- [x] Record bbox, W×H, H/W, saturation, median deviation, and >20% outliers.

### Task 2: FX-seat v2

**Files:** Create raw images and `art/src/hd2d/garden-c/tools/pack_fx_seat_v2.py`; update FX atlas metadata, QA, previews, review, and manifest.

- [ ] Generate pot-seat, harvest-dirt, and S/M/L soil-collar with ImageGen.
- [ ] Pack with unchanged plant-dirt and water-splash rows; preserve their pixel hashes.
- [ ] Verify C7b geometry, colors, binary alpha, safe region, and visual previews.

### Task 3: Scene renderer and config

**Files:** Modify `tools/garden_scene/index.html`, `server.mjs`, `garden_scene.config.json`, and `shot.mjs`.

- [ ] Read dimensions, anchors, and pivot metadata from manifests/anim metadata.
- [ ] Add configurable shadows, collars, roots/pillars/decor, lantern additive light, vignette, per-tier grade, and FX controls.
- [ ] Keep caps out of the active composition and use pillars to cover ledge endpoints.
- [ ] Generate three scene states and a 4× detail shot.

### Task 4: Cohesion audit C1–C8

**Files:** Complete `tools/measure_cohesion.py`; create QA JSON and report under `docs/garden/screens-g2/`.

- [ ] Implement per-gate asset and scene measurements using current approved manifest entries.
- [ ] Run all garden-a/b/c; red gates stay explicit with evidence.
- [ ] Correct only scene config/placement/art candidates, not thresholds.

### Task 5: Final review

- [ ] Open before/after and output shots, inspect FX and cap-cover composition.
- [ ] Re-audit manifest hashes and ensure approved source images are unchanged.
- [ ] Append per-item progress rows and report measured blockers.
