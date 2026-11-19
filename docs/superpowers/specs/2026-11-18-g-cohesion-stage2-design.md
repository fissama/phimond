# G-COHESION Chặng 2 — design

## Intent

Deliver the requested visual garden preview and measurable cohesion evidence, while preserving Claude-approved source art. Fix only the three FX-seat parts Claude rejected, then compose garden-a/b/c through the current browser preview.

## Goals

- Repaint pot-seat, harvest-dirt, and soil-collar by built-in ImageGen and package them with binary alpha, palette/key/defringe only; retain plant-dirt and water-splash.
- Measure ten mouth masks using the exact idle/wet threshold supplied by the owner.
- Extend `tools/garden_scene` and its JSON config for contact shadows, FX, additive lantern light, tier tint, pillar end-cover, and lifecycle preview controls.
- Complete `tools/measure_cohesion.py` C1–C8 with reportable JSON and screenshot evidence.

## Non-goals and constraints

- Do not alter Claude-approved pixels, garden-b files, approved seeds, or cap finals. Cap ends are legacy and pillars cover them. Never set `approved:true`.
- No hand painting or pixel patches; ImageGen creates FX art, and code only packs/keys/quantizes/defringes/measures/previews.
- Preserve current asset IDs and all specified thresholds.

## Approach

Use one sequential pipeline: replace only rejected FX rows, pack the atlas around unchanged approved rows, produce the application preview, and then implement/execute independent measurement gates. This follows the user's supplied order and keeps art provenance separate from renderer effects.

## Verification

Use saved visual previews plus QA JSON; run the browser shot command and full cohesion measurement. Any failed threshold is fixed through config/placement or documented with its measured blocker, without lowering thresholds. No commit or publish.
