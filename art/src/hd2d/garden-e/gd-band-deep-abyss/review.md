# gd-band-deep-abyss — v2b visual review

Selected `raw-v2b-02.png` as the best available candidate. Inspected `preview.png` at native 4-tile width over the approved deep wall: the rock/root pattern repeats with no conspicuous vertical line at the joins and the jagged top/bottom remain irregular. QA: 512×128, 48 colors, binary alpha, 71.460% opaque, RGB seam mean 9.883, upper/lower longest runs 10/6 px. The edge-alpha comparator still reports 4/128 differing rows (its internal ≤3 check fails); this residual is disclosed for Claude review.

Status: ready_for_claude_review; `approved:false`.
