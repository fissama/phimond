# fx-big prompt

Built-in ImageGen prompt for `raw-01.png`: five-row sprite atlas for water-rain, harvest-glow, pot-upgrade-flare, level-up-ring, and tileable spirit-motes; 8 source columns per row on magenta. Requested hard pixel clusters, warm gold and pale green, no subjects/text.

Packing: fixed 8×5 source grid -> 192×192 nearest-neighbor cells, exact magenta-key mask, shared 32-color palette, edge-only `defringe_rgba`. The raw ImageGen output is retained for audit.
