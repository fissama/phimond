# GD Seal Gate — ImageGen prompt log

ImageGen attempt 1 produced a 4×4 magenta-key sprite sheet at 1254×1254. The packer crops the generator's visible cell gutters (source rectangles are recorded in `qa.json`), keys the magenta hue, applies shared edge-only defringe, scales all frames with one nearest-neighbor factor, anchors the bottom center at pivot (128,240), and quantizes to one 48-color palette.

The intended rows are sealed f1–f4, breaking f1–f4, breaking f5–f8, and open f1–f4. Breaking is one 8-frame one-shot animation across rows 2–3.
