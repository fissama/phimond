from __future__ import annotations

import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT.parent / "garden-b" / "tools"))
from defringe import defringe_rgba, purple_edge_count_rgba

RAW = ROOT / "gd-seal-gate" / "raw-01.png"
OUT = ROOT / "gd-seal-gate"
SRC_BOUNDS = [(3, 310), (316, 623), (629, 936), (943, 1251)]
CELL = 256
PIVOT = (128, 240)


def key_magenta(rgb: np.ndarray) -> np.ndarray:
    f = rgb.astype(np.float32) / 255.0
    r, g, b = f[:, :, 0], f[:, :, 1], f[:, :, 2]
    hi, lo = np.max(f, axis=2), np.min(f, axis=2)
    d = hi - lo
    h = np.zeros_like(hi)
    nz = d > 1e-6
    mr = nz & (hi == r)
    mg = nz & (hi == g)
    mb = nz & (hi == b)
    h[mr] = ((g[mr] - b[mr]) / d[mr] % 6) * 60
    h[mg] = ((b[mg] - r[mg]) / d[mg] + 2) * 60
    h[mb] = ((r[mb] - g[mb]) / d[mb] + 4) * 60
    sat = np.divide(d, hi, out=np.zeros_like(d), where=hi > 1e-6)
    return (h >= 270) & (h <= 345) & (sat > 0.2)


def bbox(mask: np.ndarray) -> tuple[int, int, int, int]:
    ys, xs = np.where(mask)
    return int(xs.min()), int(ys.min()), int(xs.max() + 1), int(ys.max() + 1)


def iou(a: np.ndarray, b: np.ndarray) -> float:
    union = int(np.count_nonzero(a | b))
    return float(np.count_nonzero(a & b) / union) if union else 1.0


sheet = Image.open(RAW).convert("RGB")
if sheet.size != (1254, 1254):
    raise SystemExit(f"unexpected raw size {sheet.size}; update source-cell bounds before packing")
src = np.asarray(sheet)
frames: list[np.ndarray] = []
rects = []
edge_before = edge_after = 0
max_w = max_h = 0
for row in range(4):
    for col in range(4):
        x0, x1 = SRC_BOUNDS[col]
        y0, y1 = SRC_BOUNDS[row]
        tile = src[y0:y1, x0:x1].copy()
        alpha = (~key_magenta(tile)).astype(np.uint8) * 255
        rgba = np.dstack([tile, alpha])
        rgba[alpha == 0, :3] = 0
        # Keep all non-key pieces inside each cell, including detached fragments
        # from the breaking sequence; only the fixed cell gutters are excluded.
        mask = alpha > 0
        if not mask.any():
            raise SystemExit(f"empty source frame row={row} col={col}")
        x, y, xx, yy = bbox(mask)
        rgba = rgba[y:yy, x:xx]
        rects.append([x0 + x, y0 + y, x0 + xx, y0 + yy])
        max_w = max(max_w, xx - x)
        max_h = max(max_h, yy - y)
        rgba, stats = defringe_rgba(rgba)
        edge_before += stats["purple_edge_before"]
        edge_after += stats["purple_edge_after"]
        frames.append(rgba)

scale = min(224 / max_w, 224 / max_h)
packed = []
for rgba in frames:
    h, w = rgba.shape[:2]
    nw, nh = max(1, round(w * scale)), max(1, round(h * scale))
    resized = np.asarray(Image.fromarray(rgba, "RGBA").resize((nw, nh), Image.Resampling.NEAREST))
    cell = np.zeros((CELL, CELL, 4), dtype=np.uint8)
    ox = round(PIVOT[0] - nw / 2)
    oy = PIVOT[1] - nh
    if ox < 8 or oy < 8 or ox + nw > CELL - 8 or oy + nh > CELL - 1:
        raise SystemExit(f"packed component out of safe area: {(ox, oy, nw, nh)}")
    cell[oy:oy + nh, ox:ox + nw] = resized
    cell[cell[:, :, 3] == 0, :3] = 0
    packed.append(cell)

# One shared nearest-color palette, with no dithering to keep crisp pixel clusters.
visible = np.concatenate([f[f[:, :, 3] > 0, :3] for f in packed], axis=0)
palette = Image.fromarray(visible.reshape(1, -1, 3)).quantize(colors=48, method=Image.Quantize.MEDIANCUT)
atlas = np.zeros((CELL * 4, CELL * 4, 4), dtype=np.uint8)
for i, frame in enumerate(packed):
    row, col = divmod(i, 4)
    alpha = frame[:, :, 3]
    quantized = np.asarray(Image.fromarray(frame[:, :, :3]).quantize(palette=palette, dither=Image.Dither.NONE).convert("RGB")).copy()
    quantized[alpha == 0] = 0
    y, x = row * CELL, col * CELL
    atlas[y:y + CELL, x:x + CELL, :3] = quantized
    atlas[y:y + CELL, x:x + CELL, 3] = alpha

Image.fromarray(atlas, "RGBA").save(OUT / "final.png")
dark = np.zeros((CELL * 4, CELL * 4, 4), dtype=np.uint8)
dark[:, :, :3] = (30, 30, 35)
dark[:, :, 3] = 255
for i in range(16):
    row, col = divmod(i, 4)
    y, x = row * CELL, col * CELL
    src_cell = atlas[y:y + CELL, x:x + CELL]
    a = src_cell[:, :, 3:4].astype(np.uint16)
    dst = dark[y:y + CELL, x:x + CELL, :3]
    dst[:] = ((src_cell[:, :, :3].astype(np.uint16) * a + dst.astype(np.uint16) * (255 - a)) // 255).astype(np.uint8)
Image.fromarray(dark, "RGBA").resize((CELL * 16, CELL * 16), Image.Resampling.NEAREST).save(OUT / "review-4x-dark.png")
row_specs = [
    {"name": "sealed", "row": 0, "frames": 4, "fps": 4, "loop": True},
    {"name": "breaking", "rows": [1, 2], "frames": 8, "fps": 8, "loop": False},
    {"name": "open", "row": 3, "frames": 4, "fps": 4, "loop": True},
]
anim = {"id": "gd-seal-gate", "file": "final.png", "size_px": [1024, 1024], "cell_px": [256, 256], "grid": [4, 4], "pivot": list(PIVOT), "animations": row_specs}
(OUT / "anim.json").write_text(json.dumps(anim, indent=2) + "\n")

masks = [f[:, :, 3] > 0 for f in [atlas[r * CELL:(r + 1) * CELL, c * CELL:(c + 1) * CELL] for r in range(4) for c in range(4)]]
loop_ious = {
    "sealed": [iou(masks[i], masks[(i + 1) % 4]) for i in range(4)],
    "open": [iou(masks[12 + i], masks[12 + (i + 1) % 4]) for i in range(4)],
}
pivot_offsets = []
for i, mask in enumerate(masks):
    ys, xs = np.where(mask)
    pivot_offsets.append([float((xs.min() + xs.max()) / 2 - PIVOT[0]), int(ys.max() - PIVOT[1] + 1)])
colors = int(len(np.unique(atlas[atlas[:, :, 3] > 0, :3], axis=0)))
qa = {
    "asset_id": "gd-seal-gate", "source": "raw-01.png", "source_size": list(sheet.size),
    "source_rects_xyxy": rects, "packed_scale": scale, "pivot": list(PIVOT),
    "dimensions_px": [1024, 1024], "cell_px": [256, 256], "frames": 16,
    "colors": colors, "alpha_values": np.unique(atlas[:, :, 3]).astype(int).tolist(),
    "alpha_binary": set(np.unique(atlas[:, :, 3]).tolist()) <= {0, 255},
    "hidden_rgb_nonzero": int(np.any(atlas[:, :, :3] != 0, axis=2)[atlas[:, :, 3] == 0].sum()),
    "defringe": {"purple_edge_before": edge_before, "purple_edge_after": edge_after},
    "loop_iou": loop_ious, "loop_iou_min": min(min(v) for v in loop_ious.values()),
    "pivot_offsets_xy": pivot_offsets, "pivot_max_abs_px": float(max(max(abs(v) for v in p) for p in pivot_offsets)),
}
qa["checks"] = {
    "dimensions": list(atlas.shape[1::-1]) == [1024, 1024], "frames": len(masks) == 16,
    "nonempty": all(bool(m.any()) for m in masks), "distinct": len({m.tobytes() for m in masks}) == 16,
    "colors_le_48": colors <= 48, "alpha_binary": qa["alpha_binary"], "hidden_rgb_zero": qa["hidden_rgb_nonzero"] == 0,
    "loop_iou_ge_0_85": qa["loop_iou_min"] >= 0.85, "pivot_within_2px": qa["pivot_max_abs_px"] <= 2,
}
qa["pass"] = all(qa["checks"].values())
(OUT / "qa.json").write_text(json.dumps(qa, indent=2) + "\n")
print(json.dumps(qa, indent=2))
