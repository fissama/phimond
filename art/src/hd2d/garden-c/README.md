# garden-c — kit K1

Generated assets are packed and measured with local generalized tools. The packer accepts grid, cell, canvas, pivot, and safe-area arguments; garden-b's v3 tools are unchanged.

For `bubble-thirsty`, the cell safety rule permits opaque pixels only through y=59 while the anchor is requested at y=60. The visible tail tip is placed at y=59, with the pivot one pixel below it.

## Client contract change — seeds G2

`seeds/final.png` now uses 4×6 cells of 96×96 px and anchor/pivot (48,84), replacing the prior 64×64 cells and (32,56) anchor. Any client sampling this atlas must update its cell dimensions and pivot together; retaining the old UV grid or anchor will crop and misplace seeds. `anim.json` and the garden-c manifest carry the new dimensions. This is a breaking art contract change; runtime/client code has not been changed in this task.

## FX-seat v2 — 2026-11-18

`fx-seat/final.png` replaces only the rejected `pot-seat`, `harvest-dirt`, and `soil-collar` rows. The `plant-dirt` and `water-splash` rows are pixel-identical to the preceding atlas. Every transient row is one-shot (`loop:false`). The atlas is ready for Claude review and remains `approved:false`; measured and visual evidence is in `fx-seat/qa.json` and `fx-seat/review.md`.
