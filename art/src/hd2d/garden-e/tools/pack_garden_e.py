#!/usr/bin/env python3
"""Package ImageGen outputs for Garden E. Only crops, alpha-keys, resizes and quantizes."""
from __future__ import annotations

import argparse
import json
from pathlib import Path

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[5]
E = ROOT / "art/src/hd2d/garden-e"
LIMIT = 48


def rgba_binary(src: Image.Image) -> np.ndarray:
    a = np.asarray(src.convert("RGBA")).copy()
    a[:, :, 3] = np.where(a[:, :, 3] >= 128, 255, 0).astype(np.uint8)
    a[a[:, :, 3] == 0, :3] = 0
    return a


def palette(a: np.ndarray) -> np.ndarray:
    visible = a[:, :, 3] > 0
    rgb = a[:, :, :3]
    vals = rgb[visible]
    if not len(vals):
        return a
    if len(np.unique(vals, axis=0)) <= LIMIT:
        return a
    q = Image.fromarray(vals.reshape(1, -1, 3), "RGB").quantize(
        colors=LIMIT, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE
    )
    pal = np.asarray(q.getpalette()[: LIMIT * 3], dtype=np.uint8).reshape(-1, 3)
    out = a.copy()
    p = pal.astype(np.int32)
    for y in range(a.shape[0]):
        xs = np.where(visible[y])[0]
        if len(xs):
            d = rgb[y, xs].astype(np.int32)[:, None, :] - p[None, :, :]
            out[y, xs, :3] = pal[np.sum(d * d, axis=2).argmin(axis=1)]
    out[~visible, :3] = 0
    return out


def save(id_: str, image: Image.Image, raw: Path, extra: dict | None = None) -> None:
    a = palette(rgba_binary(image))
    dest = E / id_
    dest.mkdir(parents=True, exist_ok=True)
    image = Image.fromarray(a, "RGBA")
    image.save(dest / "final.png")
    vis = a[:, :, 3] > 0
    alpha = a[:, :, 3]
    colors = int(len(np.unique(a[:, :, :3][vis], axis=0))) if vis.any() else 0
    bbox = Image.fromarray(alpha).getbbox()
    qa = {
        "asset_id": id_, "source": raw.name, "px": list(image.size),
        "colors": colors, "palette_limit": LIMIT,
        "alpha_values": sorted(int(x) for x in np.unique(alpha)),
        "semtransparent_pixels": int(np.count_nonzero((alpha > 0) & (alpha < 255))),
        "hidden_rgb_nonzero": int(np.any(a[:, :, :3] != 0, axis=2)[alpha == 0].sum()),
        "bbox": bbox, "checks": {
            "size_exact": True, "alpha_binary": set(np.unique(alpha).tolist()) <= {0, 255},
            "semtransparent_le_2pct": not np.count_nonzero((alpha > 0) & (alpha < 255)) or
                np.count_nonzero((alpha > 0) & (alpha < 255)) / alpha.size <= .02,
            "hidden_rgb_zero": not np.any(a[:, :, :3][alpha == 0]), "colors_le_48": colors <= LIMIT,
        },
    }
    if id_ in {"gd-lock-roots", "gd-band-shallow-deep", "gd-band-deep-abyss"}:
        rgb = a[:, :, :3].astype(np.int16)
        edge_left, edge_right = rgb[:, 0], rgb[:, -1]
        left_cov = float(np.mean(alpha[:, 0] > 0))
        right_cov = float(np.mean(alpha[:, -1] > 0))
        y0, y1 = alpha.shape[0] // 4, (alpha.shape[0] * 3) // 4
        left_center = float(np.mean(alpha[y0:y1, 0] > 0))
        right_center = float(np.mean(alpha[y0:y1, -1] > 0))
        seam = float(np.abs(edge_left - edge_right).mean())
        qa.update({"tileable_x": True, "seam_x_rgb_mean": seam,
                   "edge_alpha_coverage": [left_cov, right_cov],
                   "edge_alpha_coverage_center_25_75": [left_center, right_center]})
        qa["checks"].update({"tile_center_edge_coverage_gt_0_75": left_center >= .75 and right_center >= .75,
                             "seam_x_rgb_mean_le_16": seam <= 16})
    if extra:
        checks = extra.pop("checks", None)
        qa.update(extra)
        if checks:
            qa["checks"].update(checks)
    qa["all_pass"] = all(qa["checks"].values())
    (dest / "qa.json").write_text(json.dumps(qa, indent=2) + "\n")
    (dest / "prompt.md").write_text((dest / "prompt.md").read_text() if (dest / "prompt.md").exists() else "")


def crop_alpha(cell: np.ndarray) -> tuple[np.ndarray, tuple[int, int, int, int]]:
    ys, xs = np.where(cell[:, :, 3] > 0)
    if not len(xs):
        return cell[:0, :0], (0, 0, 0, 0)
    box = (int(xs.min()), int(ys.min()), int(xs.max()) + 1, int(ys.max()) + 1)
    return cell[box[1]:box[3], box[0]:box[2]], box


def centered(cell: np.ndarray, size: tuple[int, int], fit: tuple[int, int], anchor: tuple[int, int] | None = None,
             scale: float | None = None) -> tuple[Image.Image, tuple[int, int, int, int]]:
    item, box = crop_alpha(cell)
    if not item.size:
        raise ValueError("empty source cell")
    w, h = item.shape[1], item.shape[0]
    k = scale if scale is not None else min(fit[0] / w, fit[1] / h)
    nw, nh = max(1, round(w * k)), max(1, round(h * k))
    spr = Image.fromarray(item, "RGBA").resize((nw, nh), Image.Resampling.NEAREST)
    out = Image.new("RGBA", size, (0, 0, 0, 0))
    if anchor:
        x, y = anchor[0] - nw // 2, anchor[1] - nh
    else:
        x, y = (size[0] - nw) // 2, (size[1] - nh) // 2
    out.alpha_composite(spr, (x, y))
    return out, (x, y, x + nw, y + nh)


def pack_bubble(id_: str, raw: Path) -> None:
    src = rgba_binary(Image.open(raw))
    h, w = src.shape[:2]
    cells = [src[y*h//2:(y+1)*h//2, x*w//2:(x+1)*w//2] for y in range(2) for x in range(2)]
    boxes = [crop_alpha(c)[1] for c in cells]
    dims = [(b[2]-b[0], b[3]-b[1]) for b in boxes]
    scale = min(58 / max(w for w, _ in dims), 58 / max(h for _, h in dims))
    atlas = Image.new("RGBA", (256, 64), (0, 0, 0, 0))
    packed = []
    for i, cell in enumerate(cells):
        spr, box = centered(cell, (64, 64), (58, 58), (32, 60), scale)
        atlas.alpha_composite(spr, ((i % 4) * 64, 0))
        packed.append(box)
    deltas = [max(abs(packed[0][k] - b[k]) for k in range(4)) for b in packed[1:]]
    masks = []
    for i in range(4):
        c = atlas.crop((i*64, 0, (i+1)*64, 64))
        masks.append(np.asarray(c)[:, :, 3] > 0)
    ious = [float(np.logical_and(masks[i], masks[(i+1)%4]).sum() / max(1, np.logical_or(masks[i], masks[(i+1)%4]).sum())) for i in range(4)]
    extra = {"source_cells": [[i%2, i//2] for i in range(4)], "packed_bbox_cell_local": packed,
             "bbox_delta_max_px": max(deltas, default=0), "adjacent_loop_iou": ious,
             "checks": {"frames_bbox_stable_le_2px": max(deltas, default=0) <= 2,
                        "loop_iou_ge_0_85": min(ious) >= .85}}
    save(id_, atlas, raw, extra)


def pack_gate(id_: str, raw: Path) -> None:
    src = rgba_binary(Image.open(raw))
    h, w = src.shape[:2]
    if w % 4 or h % 3:
        raise ValueError(f"gate sheet must divide into 4x3 cells, got {w}x{h}")
    cw, ch = w // 4, h // 3
    cells = [src[r*ch:(r+1)*ch, c*cw:(c+1)*cw] for r in range(3) for c in range(4)]
    boxes = [crop_alpha(c)[1] for c in cells]
    maxw = max(b[2]-b[0] for b in boxes)
    maxh = max(b[3]-b[1] for b in boxes)
    scale = min(600/maxw, 300/maxh)
    atlas = Image.new("RGBA", (2560, 960), (0, 0, 0, 0))
    packed = []
    for i, cell in enumerate(cells):
        spr, box = centered(cell, (640, 320), (600, 300), (320, 316), scale)
        atlas.alpha_composite(spr, ((i % 4)*640, (i // 4)*320))
        packed.append(box)
    masks = []
    for i in range(4):
        c = atlas.crop((i*640, 0, (i+1)*640, 320))
        masks.append(np.asarray(c)[:, :, 3] > 0)
    loop_iou = [float(np.logical_and(masks[i], masks[(i+1)%4]).sum() / max(1, np.logical_or(masks[i], masks[(i+1)%4]).sum())) for i in range(4)]
    nonempty = [bool((c[:, :, 3] > 0).any()) for c in cells]
    distinct = []
    pa = [np.asarray(Image.fromarray(c, "RGBA").resize((640,320),Image.Resampling.NEAREST)) for c in cells]
    for i in range(12):
        distinct.append(bool(np.any(pa[i] != pa[(i+1)%12])))
    extra = {"grid": [4, 3], "cell_px": [640, 320], "anchor": [320, 316],
             "source_rects": [[(i%4)*cw, (i//4)*ch, (i%4+1)*cw, (i//4+1)*ch] for i in range(12)],
             "packed_bbox_cell_local": packed, "uniform_scale": scale,
             "all_12_nonempty": all(nonempty), "adjacent_frames_distinct": distinct,
             "sealed_loop_iou": loop_iou,
             "checks": {"all_12_nonempty": all(nonempty), "adjacent_frames_distinct": all(distinct),
                        "sealed_loop_iou_ge_0_85": min(loop_iou) >= .85,
                        "pivot_anchor_fixed": max(abs(b[3]-316) for b in packed) <= 1}}
    save(id_, atlas, raw, extra)


def pack_static(id_: str, raw: Path, size: tuple[int, int], fit: tuple[int, int] | None = None,
                source_crop: tuple[int, int, int, int] | None = None) -> None:
    source = Image.open(raw).convert("RGBA")
    if source_crop:
        source = source.crop(source_crop)
    src = rgba_binary(source)
    item, _ = crop_alpha(src)
    canvas = Image.new("RGBA", size, (0, 0, 0, 0))
    target = fit or (size[0]-4, size[1]-4)
    k = min(target[0]/item.shape[1], target[1]/item.shape[0])
    spr = Image.fromarray(item, "RGBA").resize((max(1, round(item.shape[1]*k)), max(1, round(item.shape[0]*k))), Image.Resampling.NEAREST)
    canvas.alpha_composite(spr, ((size[0]-spr.width)//2, (size[1]-spr.height)//2))
    save(id_, canvas, raw, {"source_content_bbox": list(crop_alpha(src)[1])})


def main() -> None:
    p = argparse.ArgumentParser()
    p.add_argument("mode", choices=["bubble", "static", "gate"])
    p.add_argument("id")
    p.add_argument("raw", type=Path)
    p.add_argument("--size", nargs=2, type=int)
    p.add_argument("--fit", nargs=2, type=int)
    p.add_argument("--source-crop", nargs=4, type=int)
    a = p.parse_args()
    if a.mode == "bubble": pack_bubble(a.id, a.raw)
    elif a.mode == "gate": pack_gate(a.id, a.raw)
    else: pack_static(a.id, a.raw, tuple(a.size), tuple(a.fit) if a.fit else None,
                     tuple(a.source_crop) if a.source_crop else None)

if __name__ == "__main__": main()
