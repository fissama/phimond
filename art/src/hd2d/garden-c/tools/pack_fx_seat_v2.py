#!/usr/bin/env python3
"""Pack three ImageGen FX components while copying the two retained rows unchanged."""
from __future__ import annotations

import hashlib
import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw

HERE = Path(__file__).resolve().parent
FX = HERE.parent / "fx-seat"
OUT = FX
OLD = Image.open(FX / "final.png").convert("RGBA")
KEY_COLOR = np.array([255, 0, 255], dtype=np.int16)
SAFE = (8, 8, 119, 119)  # FX content safe area; L collar is the explicit full-width exception.

sys.path.insert(0, str(HERE.parent.parent / "garden-b" / "tools"))
from defringe import defringe_rgba, purple_edge_count_rgba  # noqa: E402


def read_sheet(name: str) -> np.ndarray:
    return np.asarray(Image.open(FX / name).convert("RGB"))


def magenta_mask(rgb: np.ndarray) -> np.ndarray:
    # Key both the flat chroma and its magenta-hue anti-aliased fringe. These
    # effects have no legitimate purple palette colors, so hue-keying is safe.
    hsv = np.asarray(Image.fromarray(rgb.astype(np.uint8), "RGB").convert("HSV"))
    hue = hsv[:, :, 0].astype(np.float32) * (360.0 / 255.0)
    saturation = hsv[:, :, 1].astype(np.float32) / 255.0
    return (hue >= 270.0) & (hue <= 345.0) & (saturation > 0.2)


def four_panel_crops(name: str) -> list[tuple[np.ndarray, np.ndarray, tuple[int, int, int, int]]]:
    sheet = read_sheet(name)
    h, w = sheet.shape[:2]
    result = []
    for i in range(4):
        x0 = round(i * w / 4)
        x1 = round((i + 1) * w / 4)
        panel = sheet[:, x0:x1]
        mask = ~magenta_mask(panel)
        ys, xs = np.where(mask)
        if len(xs) == 0:
            raise ValueError(f"{name} panel {i + 1} is empty")
        box = (int(xs.min()), int(ys.min()), int(xs.max() + 1), int(ys.max() + 1))
        result.append((panel[box[1]:box[3], box[0]:box[2]], mask[box[1]:box[3], box[0]:box[2]], box))
    return result


def nearest(rgb: np.ndarray, mask: np.ndarray, size: tuple[int, int]) -> tuple[np.ndarray, np.ndarray]:
    im = Image.fromarray(rgb, "RGB").resize(size, Image.Resampling.NEAREST)
    mk = Image.fromarray(mask.astype(np.uint8) * 255).resize(size, Image.Resampling.NEAREST)
    return np.asarray(im), np.asarray(mk) > 0


def quantized_rgba(rgb: np.ndarray, mask: np.ndarray) -> tuple[np.ndarray, dict]:
    # Exclude keyed background from palette construction so chroma-key colors
    # cannot contaminate the resulting foreground palette.
    palette_input = rgb.copy()
    palette_input[~mask] = 0
    quant = np.asarray(Image.fromarray(palette_input, "RGB").quantize(colors=24, method=Image.Quantize.MEDIANCUT).convert("RGB"))
    rgba = np.dstack((quant, np.where(mask, 255, 0).astype(np.uint8)))
    rgba[~mask, :3] = 0
    rgba, defstats = defringe_rgba(rgba)
    rgba[rgba[:, :, 3] == 0, :3] = 0
    return rgba, defstats


def pack_effect(name: str, source_name: str, pivot_y: int) -> tuple[np.ndarray, dict]:
    crops = four_panel_crops(source_name)
    # Shared uniform scale per row: keep source pixel proportions and make the two largest puffs >=100px.
    max_w = max(x[0].shape[1] for x in crops)
    max_h = max(x[0].shape[0] for x in crops)
    scale = min(1.0, 112.0 / max_w, 76.0 / max_h)
    if name == "pot-seat":
        required = 100.0 / min(crops[1][0].shape[1], crops[2][0].shape[1])
        scale = max(scale, required)
        if max_w * scale > 112.0:
            raise ValueError("pot-seat 100px puff width cannot fit safely at a common scale")
    rgb = np.full((128, 512, 3), KEY_COLOR.astype(np.uint8), dtype=np.uint8)
    mask = np.zeros((128, 512), dtype=bool)
    meta = []
    for i, (crop, cmask, srcbox) in enumerate(crops):
        nw = max(1, round(crop.shape[1] * scale))
        nh = max(1, round(crop.shape[0] * scale))
        fitted, fm = nearest(crop, cmask, (nw, nh))
        x = i * 128 + 64 - nw // 2
        if name == "pot-seat":
            y = pivot_y - nh
        else:
            y = pivot_y - nh // 2
        local_x = x - i * 128
        if local_x < SAFE[0] or local_x + nw - 1 > SAFE[2] or y < SAFE[1] or y + nh - 1 > SAFE[3]:
            raise ValueError(f"{name} frame {i+1} outside v2 safe bounds: {(x, y, nw, nh)}")
        rgb[y:y + nh, x:x + nw] = fitted
        mask[y:y + nh, x:x + nw] = fm
        meta.append({"frame": i + 1, "source_panel_bbox": [*srcbox], "packed_bbox": [x, y, x + nw - 1, y + nh - 1], "pivot": [i * 128 + 64, pivot_y]})
    rgba, defstats = quantized_rgba(rgb, mask)
    return rgba, {"name": name, "source": source_name, "scale": scale, "pivot": [64, pivot_y], "frames": meta, "colors": int(len(np.unique(rgba[:, :, :3][rgba[:, :, 3] > 0], axis=0))), "defringe": defstats}


def pack_collar(source_name: str, panel_index: int, target_w: int, target_h: int, size: str) -> tuple[np.ndarray, dict]:
    sheet = read_sheet(source_name)
    h, w = sheet.shape[:2]
    x0 = round(panel_index * w / 3)
    x1 = round((panel_index + 1) * w / 3)
    panel = sheet[:, x0:x1]
    mask = ~magenta_mask(panel)
    ys, xs = np.where(mask)
    if len(xs) == 0:
        raise ValueError(f"empty soil-collar panel {panel_index + 1}")
    box = (int(xs.min()), int(ys.min()), int(xs.max() + 1), int(ys.max() + 1))
    crop = panel[box[1]:box[3], box[0]:box[2]]
    cmask = mask[box[1]:box[3], box[0]:box[2]]
    # v2 dimensions are explicit; nearest-neighbor fitting is packaging, not pixel painting.
    fitted, fm = nearest(crop, cmask, (target_w, target_h))
    if np.any(~fm.any(axis=0)) and fm.sum() == 0:
        raise ValueError("empty fitted collar")
    rgb = np.full((128, 128, 3), KEY_COLOR.astype(np.uint8), dtype=np.uint8)
    alpha = np.zeros((128, 128), dtype=bool)
    x = 64 - target_w // 2
    y = 96 - target_h
    if x < 0 or x + target_w > 128 or y < 8 or y + target_h > 120:
        raise ValueError(f"collar {size} outside canvas bounds")
    rgb[y:y + target_h, x:x + target_w] = fitted
    alpha[y:y + target_h, x:x + target_w] = fm
    rgba, defstats = quantized_rgba(rgb, alpha)
    return rgba, {"size": size, "source": source_name, "source_panel_bbox": [*box], "packed_bbox": [x, y, x + target_w - 1, y + target_h - 1], "target_width": target_w, "target_height": target_h, "pivot": [64, 96], "colors": int(len(np.unique(rgba[:, :, :3][rgba[:, :, 3] > 0], axis=0))), "defringe": defstats}


def save_row_preview(atlas: np.ndarray, row: int, name: str) -> None:
    cell = atlas[row * 128:(row + 1) * 128]
    strip = Image.fromarray(cell, "RGBA").resize((1024, 256), Image.Resampling.NEAREST)
    strip.save(OUT / f"preview-{name}.png")
    frames = []
    for i in range(4):
        im = Image.fromarray(cell[:, i * 128:(i + 1) * 128], "RGBA").resize((512, 512), Image.Resampling.NEAREST)
        bg = Image.new("RGBA", im.size, (30, 30, 35, 255)); bg.alpha_composite(im)
        frames.append(bg.convert("P", palette=Image.Palette.ADAPTIVE))
    frames[0].save(OUT / f"preview-{name}.gif", save_all=True, append_images=frames[1:], duration=150, loop=0)


def main() -> None:
    before = np.asarray(OLD)
    if before.shape != (640, 512, 4):
        raise ValueError(f"expected old fx-seat 512x640; got {before.shape[1]}x{before.shape[0]}")
    atlas = before.copy()
    # Keep plant-dirt and water-splash row bytes exactly as the previous final.
    old_plant = atlas[128:256].copy(); old_water = atlas[384:512].copy()
    rows = []
    for row, name, src, pivot_y in [
        (0, "pot-seat", "raw-g2v2-pot-seat-05.png", 96),
        (2, "harvest-dirt", "raw-g2v2-harvest-dirt-05.png", 68),
    ]:
        packed, meta = pack_effect(name, src, pivot_y)
        atlas[row * 128:(row + 1) * 128] = packed
        rows.append(meta)
    collars = []
    for i, (name, width, height) in enumerate([("S", 56, 16), ("M", 92, 18), ("L", 128, 20)]):
        packed, meta = pack_collar("raw-g2v2-soil-collar-07.png", i, width, height, name)
        atlas[512:640, i * 128:(i + 1) * 128] = packed
        collars.append(meta)
    assert np.array_equal(atlas[128:256], old_plant), "plant-dirt row changed"
    assert np.array_equal(atlas[384:512], old_water), "water-splash row changed"
    rgba = Image.fromarray(atlas, "RGBA")
    rgba.save(OUT / "candidate-v2.png")
    whole_colors = int(len(np.unique(atlas[:, :, :3][atlas[:, :, 3] > 0], axis=0)))
    row_info = []
    for row, name in enumerate(["pot-seat", "plant-dirt", "harvest-dirt", "water-splash"]):
        cell = atlas[row * 128:(row + 1) * 128]
        m = cell[:, :, 3] > 0
        colors = int(len(np.unique(cell[:, :, :3][m], axis=0)))
        frame_boxes = []
        for f in range(4):
            fm = cell[:, f * 128:(f + 1) * 128, 3] > 0
            yy, xx = np.where(fm)
            bbox = [int(xx.min()), int(yy.min()), int(xx.max()), int(yy.max())] if len(xx) else None
            frame_boxes.append(bbox)
        row_info.append({"name": name, "row": row, "frames": 4, "loop": False, "colors": colors, "frame_bboxes_local": frame_boxes, "pass_colors": colors <= 24, "pass_nonempty": all(x is not None for x in frame_boxes)})
        save_row_preview(atlas, row, name)
    collar_strip = Image.fromarray(atlas[512:640], "RGBA").resize((768, 384), Image.Resampling.NEAREST)
    collar_strip.save(OUT / "preview-soil-collar.png")
    collar_frames = []
    for i in range(3):
        tile = Image.fromarray(atlas[512:640, i * 128:(i + 1) * 128], "RGBA").resize((512, 512), Image.Resampling.NEAREST)
        bg = Image.new("RGBA", tile.size, (30, 30, 35, 255)); bg.alpha_composite(tile)
        collar_frames.append(bg.convert("P", palette=Image.Palette.ADAPTIVE))
    collar_frames[0].save(OUT / "preview-soil-collar.gif", save_all=True, append_images=collar_frames[1:], duration=350, loop=0)
    collar_info = []
    for i, meta in enumerate(collars):
        cell = atlas[512:640, i * 128:(i + 1) * 128]
        m = cell[:, :, 3] > 0
        yy, xx = np.where(m)
        bbox = [int(xx.min()), int(yy.min()), int(xx.max()), int(yy.max())]
        collar_info.append({**meta, "measured_bbox": bbox, "measured_width": int(xx.max() - xx.min() + 1), "measured_height": int(yy.max() - yy.min() + 1), "alpha_binary": set(np.unique(cell[:, :, 3]).tolist()) <= {0, 255}, "pass_dimensions": int(xx.max() - xx.min() + 1) == meta["target_width"] and 14 <= int(yy.max() - yy.min() + 1) <= 22 and 56 <= int(xx.max() - xx.min() + 1) <= 128})
    qa = {
        "asset_id": "fx-seat", "version": "v2-candidate-2026-11-18-03", "source_raw_sha256": {name: hashlib.sha256((FX / name).read_bytes()).hexdigest() for name in ["raw-g2v2-pot-seat-05.png", "raw-g2v2-harvest-dirt-05.png", "raw-g2v2-soil-collar-07.png"]},
        "size_px": [512, 640], "cell_px": [128, 128], "alpha_values": np.unique(atlas[:, :, 3]).tolist(), "alpha_binary": set(np.unique(atlas[:, :, 3]).tolist()) <= {0, 255}, "hidden_rgb_zero": bool(np.all(atlas[atlas[:, :, 3] == 0, :3] == 0)),
        "rows": row_info, "repacked_art_meta": rows, "soil_collar": collar_info, "preserved_rows_pixel_identical": {"plant-dirt": bool(np.array_equal(atlas[128:256], old_plant)), "water-splash": bool(np.array_equal(atlas[384:512], old_water))}, "total_opaque_colors": whole_colors, "defringe_final_purple_edge": purple_edge_count_rgba(atlas),
        "safe_bounds_v2": {"effects": [8, 8, 119, 119], "collars": "canvas-contained per explicit 56/92/128px width; L intentionally spans full cell width"}, "status": "candidate"
    }
    qa["C7b"] = {"four_effects_4_frames": len(row_info) == 4 and all(x["pass_nonempty"] for x in row_info), "colors_le24_each": all(x["pass_colors"] for x in row_info), "collar_dimensions": all(x["pass_dimensions"] for x in collar_info), "alpha_binary": qa["alpha_binary"], "hidden_rgb_zero": qa["hidden_rgb_zero"], "preserved_rows_pixel_identical": all(qa["preserved_rows_pixel_identical"].values()), "pass": all(x["pass_nonempty"] and x["pass_colors"] for x in row_info) and all(x["pass_dimensions"] for x in collar_info) and qa["alpha_binary"] and qa["hidden_rgb_zero"] and all(qa["preserved_rows_pixel_identical"].values())}
    (OUT / "qa-v2.json").write_text(json.dumps(qa, indent=2) + "\n")
    # Dark and pivot overlays, nearest-neighbor only.
    prev = Image.fromarray(atlas, "RGBA").resize((2048, 2560), Image.Resampling.NEAREST)
    dark = Image.new("RGBA", prev.size, (30, 30, 35, 255)); dark.alpha_composite(prev)
    dark.convert("RGB").save(OUT / "review-v2-4x-dark.png")
    grid = dark.copy(); d = ImageDraw.Draw(grid)
    for x in range(0, 2049, 512): d.line((x, 0, x, 2560), fill=(255, 255, 0, 255), width=2)
    for y in range(0, 2561, 512): d.line((0, y, 2048, y), fill=(255, 255, 0, 255), width=2)
    for row, pivot_y in enumerate([96, 64, 68, 64, 96]):
        frame_count = 3 if row == 4 else 4
        for col in range(frame_count):
            cx = col * 512 + 256; cy = row * 512 + pivot_y * 4
            d.ellipse((cx - 8, cy - 8, cx + 8, cy + 8), fill=(255, 255, 0, 255))
    grid.save(OUT / "review-v2-4x-pivot.png")
    anim = json.loads((OUT / "anim.json").read_text())
    for row in anim["rows"]:
        row["loop"] = False
        if row["name"] == "soil-collar":
            row["pivot"] = [64, 96]
    (OUT / "anim-v2.json").write_text(json.dumps(anim, indent=2) + "\n")
    print(json.dumps({"C7b": qa["C7b"], "rows": row_info, "collars": collar_info, "total_opaque_colors": whole_colors, "purple_edge": qa["defringe_final_purple_edge"]}, indent=2))


if __name__ == "__main__":
    main()
