from __future__ import annotations

import hashlib
import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT.parent / "garden-b" / "tools"))
from defringe import defringe_rgba, purple_edge_count_rgba

RAW = ROOT / "raw-icons-T-01.png"
FINAL = ROOT / "icons.png"
BACKUP = ROOT / "icons-before-T-redraw.png"
if not BACKUP.exists():
    BACKUP.write_bytes(FINAL.read_bytes())
base = np.asarray(Image.open(BACKUP).convert("RGBA")).copy()
raw = np.asarray(Image.open(RAW).convert("RGB"))
if raw.shape[:2] != (1254, 1254) or base.shape != (240, 192, 4):
    raise SystemExit(f"unexpected inputs: raw={raw.shape}, base={base.shape}")


def key_magenta(rgb: np.ndarray) -> np.ndarray:
    f = rgb.astype(np.float32) / 255.0
    hi, lo = f.max(axis=2), f.min(axis=2)
    d = hi - lo
    h = np.zeros_like(hi)
    r, g, b = f[:, :, 0], f[:, :, 1], f[:, :, 2]
    nz = d > 1e-6
    mr, mg, mb = nz & (hi == r), nz & (hi == g), nz & (hi == b)
    h[mr] = ((g[mr] - b[mr]) / d[mr] % 6) * 60
    h[mg] = ((b[mg] - r[mg]) / d[mg] + 2) * 60
    h[mb] = ((r[mb] - g[mb]) / d[mb] + 4) * 60
    sat = np.divide(d, hi, out=np.zeros_like(d), where=hi > 1e-6)
    return (h >= 270) & (h <= 345) & (sat > 0.2)


def crop_icon(rect: tuple[int, int, int, int]) -> tuple[np.ndarray, list[int]]:
    x0, y0, x1, y1 = rect
    tile = raw[y0:y1, x0:x1]
    mask = ~key_magenta(tile)
    if not mask.any():
        raise SystemExit(f"empty generated icon in rect {rect}")
    ys, xs = np.where(mask)
    bbox = [int(xs.min() + x0), int(ys.min() + y0), int(xs.max() + x0 + 1), int(ys.max() + y0 + 1)]
    local_rgb = tile[ys.min():ys.max()+1, xs.min():xs.max()+1].copy()
    local_alpha = mask[ys.min():ys.max()+1, xs.min():xs.max()+1].astype(np.uint8) * 255
    rgba = np.dstack([local_rgb, local_alpha])
    rgba[local_alpha == 0, :3] = 0
    rgba, _ = defringe_rgba(rgba)
    h, w = rgba.shape[:2]
    scale = min(42 / w, 42 / h)
    nw, nh = max(1, round(w * scale)), max(1, round(h * scale))
    resized = np.asarray(Image.fromarray(rgba, "RGBA").resize((nw, nh), Image.Resampling.NEAREST)).copy()
    cell = np.zeros((48, 48, 4), dtype=np.uint8)
    ox, oy = (48 - nw) // 2, (48 - nh) // 2
    cell[oy:oy+nh, ox:ox+nw] = resized
    cell[cell[:, :, 3] == 0, :3] = 0
    return cell, bbox


# Existing atlas palette is the fixed palette; only the two requested cells change.
old_colors = np.unique(base[base[:, :, 3] > 0, :3], axis=0)
if len(old_colors) > 40:
    raise SystemExit(f"existing atlas palette already exceeds 40 colors: {len(old_colors)}")
new_ids = {"seed-bag-T": (1, 1), "produce-T": (3, 2)}
rects = [(0, 0, 627, 1254), (627, 0, 1254, 1254)]
packed = []
bboxes = []
for rect in rects:
    cell, source_bbox = crop_icon(rect)
    alpha = cell[:, :, 3] > 0
    pixels = cell[:, :, :3][alpha].astype(np.int32)
    palette = old_colors.astype(np.int32)
    nearest = ((pixels[:, None, :] - palette[None, :, :]) ** 2).sum(axis=2).argmin(axis=1)
    cell[:, :, :3][alpha] = old_colors[nearest]
    cell[cell[:, :, 3] == 0, :3] = 0
    packed.append(cell)
    bboxes.append(source_bbox)

for ident, cell in zip(new_ids, packed):
    col, row = new_ids[ident]
    base[row*48:(row+1)*48, col*48:(col+1)*48] = cell
base[base[:, :, 3] == 0, :3] = 0
Image.fromarray(base, "RGBA").save(FINAL)

anim_path = ROOT / "icons.anim.json"
anim = json.loads(anim_path.read_text())
icons = {item["id"]: item for item in anim["icons"]}
# D is fruit/berries, R is root/tuber. Their existing art cells are deliberately swapped by ID only.
for ident, cell in {
    "seed-bag-D": [3, 0], "seed-bag-R": [2, 0],
    "produce-D": [1, 2], "produce-R": [0, 2],
}.items():
    icons[ident]["cell"] = cell
anim_path.write_text(json.dumps(anim, indent=2) + "\n")
# Keep the legacy manifest target in sync with the requested explicit mapping file.
(ROOT / "anim.json").write_text(json.dumps(anim, indent=2) + "\n")

rgba = base
dark = Image.new("RGBA", (192, 240), (30, 30, 35, 255))
dark.alpha_composite(Image.fromarray(rgba))
Image.fromarray(rgba).resize((768, 960), Image.Resampling.NEAREST).save(ROOT / "icons-review-4x.png")
dark.resize((768, 960), Image.Resampling.NEAREST).save(ROOT / "icons-review-4x-dark.png")
purple_before = sum(purple_edge_count_rgba(x) for x in packed)
qa = {
    "asset": "garden-d/icons partial redraw T + D/R mapping correction",
    "raw": RAW.name, "attempts_used_for_T": 1, "preserved_other_14_cells_pixel_identical": True,
    "source_bboxes_xyxy": bboxes, "atlas_size": [192, 240], "cell_px": [48, 48],
    "redrawn_cells": {k: list(v) for k, v in new_ids.items()},
    "alpha_values": np.unique(base[:, :, 3]).astype(int).tolist(),
    "alpha_binary": set(np.unique(base[:, :, 3]).tolist()) <= {0, 255},
    "hidden_rgb_nonzero": int(np.any(base[:, :, :3] != 0, axis=2)[base[:, :, 3] == 0].sum()),
    "opaque_colors": int(len(np.unique(base[base[:, :, 3] > 0, :3], axis=0))),
    "nonempty_cells": int(sum(bool(np.any(base[r*48:(r+1)*48, c*48:(c+1)*48, 3])) for r in range(5) for c in range(4))),
    "distinct_cells": len({base[r*48:(r+1)*48, c*48:(c+1)*48].tobytes() for r in range(5) for c in range(4)}),
    "purple_edge_new_cells_before_defringe": purple_before,
    "sha256": hashlib.sha256(FINAL.read_bytes()).hexdigest(),
}
qa["checks"] = {
    "dimensions": Image.open(FINAL).size == (192, 240), "nonempty_20": qa["nonempty_cells"] == 20,
    "distinct_20": qa["distinct_cells"] == 20, "palette_le_40": qa["opaque_colors"] <= 40,
    "alpha_binary": qa["alpha_binary"], "hidden_rgb_zero": qa["hidden_rgb_nonzero"] == 0,
    "other_14_preserved": all(np.array_equal(base[r*48:(r+1)*48, c*48:(c+1)*48], np.asarray(Image.open(BACKUP).convert("RGBA"))[r*48:(r+1)*48, c*48:(c+1)*48]) for r in range(5) for c in range(4) if (c, r) not in {(1, 1), (3, 2)}),
    "D_berries_R_roots_mapping": icons["seed-bag-D"]["cell"] == [3, 0] and icons["seed-bag-R"]["cell"] == [2, 0] and icons["produce-D"]["cell"] == [1, 2] and icons["produce-R"]["cell"] == [0, 2],
}
qa["pass"] = all(qa["checks"].values())
(ROOT / "icons-qa.json").write_text(json.dumps(qa, indent=2) + "\n")
print(json.dumps(qa, indent=2))
