#!/usr/bin/env python3
"""Pack garden-d chroma-key sprite sources with per-frame fixed pivots.

Allowed operations: crop source grid cells, key #FF00FF, nearest-neighbor point
placement/scale, shared palette reduction, G2 edge defringe, and atlas assembly.
No source pixel is manually painted, patched, or blended.
"""
from __future__ import annotations

import argparse
import json
import shutil
import sys
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage

ROOT = Path(__file__).resolve().parents[5]
GARDEN_D = ROOT / "art/src/hd2d/garden-d"
sys.path.insert(0, str(ROOT / "art/src/hd2d/garden-b/tools"))
from defringe import defringe_rgba, purple_edge_count_rgba  # noqa: E402

BUGS = ["bug-sau-xanh", "bug-bo-rua", "bug-oc-sen", "bug-buom-dem", "bug-dom-dom", "bug-ve-linh"]


def keyed(rgb: np.ndarray) -> np.ndarray:
    a = rgb.astype(np.int16)
    return (a[:, :, 0] >= 130) & (a[:, :, 2] >= 120) & (a[:, :, 1] <= 100) & (np.abs(a[:, :, 0] - a[:, :, 2]) <= 110)


def component_masks(mask: np.ndarray) -> list[np.ndarray]:
    labels, count = ndimage.label(mask, structure=np.ones((3, 3), dtype=np.uint8))
    sizes = np.bincount(labels.ravel(), minlength=count + 1)
    return [labels == i for i in range(1, count + 1) if sizes[i] > 0]


def source_cell(rgb: np.ndarray, row: int, col: int, cols: int, rows: int) -> dict:
    h, w = rgb.shape[:2]
    x0, x1 = int(col * w / cols), int((col + 1) * w / cols)
    y0, y1 = int(row * h / rows), int((row + 1) * h / rows)
    crop = rgb[y0:y1, x0:x1]
    alpha = ~keyed(crop)
    comps = component_masks(alpha)
    if not comps:
        raise ValueError(f"empty source cell row={row + 1}, col={col + 1}")
    body = max(comps, key=np.count_nonzero)
    # ImageGen sometimes leaks a few colored pixels onto a nominal cell edge.
    # Such edge-touching satellites are grid bleed, not animation content; omit
    # those source components rather than clipping the packed frame later.
    for comp in comps:
        if comp is body: continue
        yy,xx=np.where(comp)
        if yy.min()==0 or xx.min()==0 or yy.max()==crop.shape[0]-1 or xx.max()==crop.shape[1]-1:
            alpha[comp]=False
    by, bx = np.where(body)
    ybase = int(by.max())
    base = body & (np.indices(body.shape)[0] >= max(0, ybase - 2))
    px = float(np.where(base)[1].mean())
    all_y, all_x = np.where(alpha)
    return {"rgb": crop, "alpha": alpha, "body": body, "pivot": [px, float(ybase)],
            "rect": [x0, y0, x1, y1], "bounds": [int(all_x.min()), int(all_y.min()), int(all_x.max()), int(all_y.max())],
            "body_bounds": [int(bx.min()), int(by.min()), int(bx.max()), int(by.max())]}


def paste_points(canvas: np.ndarray, cell: dict, target_size: int, target_pivot: tuple[int, int], scale: float) -> tuple[np.ndarray, np.ndarray, list[int]]:
    src_y, src_x = np.where(cell["alpha"])
    px, py = cell["pivot"]
    tx = np.rint((src_x - px) * scale).astype(np.int32) + target_pivot[0]
    ty = np.rint((src_y - py) * scale).astype(np.int32) + target_pivot[1]
    body = cell["body"]; by, bx = np.where(body)
    body_tx = np.rint((bx - px) * scale).astype(np.int32) + target_pivot[0]
    body_ty = np.rint((by - py) * scale).astype(np.int32) + target_pivot[1]
    body_low = int(body_ty.max()); base_rows = body_ty >= max(0, body_low - 2)
    base_x = float(body_tx[base_rows].mean())
    shift = [int(np.rint(target_pivot[0] - base_x)), int(target_pivot[1] - body_low)]
    tx += shift[0]; ty += shift[1]; body_tx += shift[0]; body_ty += shift[1]
    inside = (tx >= 0) & (tx < target_size) & (ty >= 0) & (ty < target_size)
    if not inside.all():
        raise ValueError(f"packing would clip {int((~inside).sum())} opaque source pixels")
    canvas[ty, tx, :3] = cell["rgb"][src_y, src_x]
    canvas[ty, tx, 3] = 255
    body_mask = np.zeros((target_size, target_size), dtype=bool)
    body_mask[body_ty, body_tx] = True
    return body_mask, np.column_stack([tx, ty]), shift


def common_palette(atlas: np.ndarray, limit: int) -> np.ndarray:
    visible = atlas[:, :, 3] > 0
    src = Image.fromarray(atlas[:, :, :3][visible].reshape(1, -1, 3), "RGB")
    palette_img = src.quantize(colors=limit, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE)
    out = atlas.copy()
    for y0 in range(0, atlas.shape[0], 64):
        for x0 in range(0, atlas.shape[1], 256):
            h = min(64, atlas.shape[0] - y0); w = min(256, atlas.shape[1] - x0)
            block = atlas[y0:y0+h, x0:x0+w]
            quant = Image.fromarray(block[:, :, :3], "RGB").quantize(palette=palette_img, dither=Image.Dither.NONE).convert("RGB")
            px = np.asarray(quant).copy(); alpha = block[:, :, 3]
            px[alpha == 0] = 0
            out[y0:y0+h, x0:x0+w, :3] = px
    return out


def iou(a: np.ndarray, b: np.ndarray) -> float:
    union = np.count_nonzero(a | b)
    return float(np.count_nonzero(a & b) / union) if union else 1.0


def pack_bugs() -> dict:
    folder = GARDEN_D / "bugs"; cell_px = 64; pivot = (32, 56)
    records: dict[str, list[list[dict]]] = {}
    scales: dict[str, float] = {}
    # One uniform nearest-neighbor scale per species, preserving distinct size.
    for species in BUGS:
        candidates=sorted(folder.glob(f"raw-{species}-*.png"))
        raw_path=candidates[-1] if candidates else folder/f"raw-{species}-01.png"
        rgb = np.asarray(Image.open(raw_path).convert("RGB"))
        grid = [[source_cell(rgb, r, c, 4, 4) for c in range(4)] for r in range(3)]
        max_w = max(x["body_bounds"][2] - x["body_bounds"][0] + 1 for row in grid for x in row)
        max_h = max(x["body_bounds"][3] - x["body_bounds"][1] + 1 for row in grid for x in row)
        # Keep every body inside x=4..60 and y=8..56; effect pixels also constrain scale.
        max_left = max(x["pivot"][0] - x["bounds"][0] for row in grid for x in row)
        max_right = max(x["bounds"][2] - x["pivot"][0] for row in grid for x in row)
        max_up = max(x["pivot"][1] - x["bounds"][1] for row in grid for x in row)
        max_down = max(x["bounds"][3] - x["pivot"][1] for row in grid for x in row)
        scale = min(56 / max(max_w, max_h, 1), 28 / max(max_left, 1), 28 / max(max_right, 1),
                    48 / max(max_up, 1), 6 / max(max_down, 1))
        scales[species] = scale; records[species] = grid

    atlas = np.zeros((18 * cell_px, 4 * cell_px, 4), dtype=np.uint8)
    body_masks: dict[str, list[list[np.ndarray]]] = {}
    packing = {"source_grid": [4, 4], "atlas_grid": [4, 18], "target_cell_px": [64, 64],
               "target_pivot": list(pivot), "resampling": "nearest-neighbor point mapping", "clipped_pixels": 0,
               "species": {}}
    for si, species in enumerate(BUGS):
        grid = records[species]; body_masks[species] = []
        for r in range(3):
            masks=[]; row_meta=[]
            for c in range(4):
                cell=grid[r][c]; y0=(si*3+r)*cell_px; x0=c*cell_px
                target=np.zeros((cell_px,cell_px,4),dtype=np.uint8)
                mask,_,shift=paste_points(target,cell,cell_px,pivot,scales[species])
                atlas[y0:y0+cell_px,x0:x0+cell_px]=target; masks.append(mask)
                row_meta.append({"row":si*3+r+1,"frame":c+1,"source_rect":cell["rect"],"source_pivot":cell["pivot"],
                                 "target_pivot":list(pivot),"scale":round(scales[species],8),"source_bbox":cell["bounds"],
                                 "body_bbox":cell["body_bounds"],"pivot_translation_px":shift,"target_bbox":_bbox(target[:,:,3]>0)})
            body_masks[species].append(masks)
            packing["species"].setdefault(species,[]).extend(row_meta)

    before_colors=int(len(np.unique(atlas[:,:,:3][atlas[:,:,3]>0],axis=0)))
    before_purple=purple_edge_count_rgba(atlas)
    atlas,df=defringe_rgba(atlas)
    atlas=common_palette(atlas,60)
    atlas[atlas[:,:,3]==0,:3]=0
    final_path=folder/"bugs.png"
    if final_path.exists() and not (folder/"bugs-before-redraw.png").exists(): shutil.copy2(final_path,folder/"bugs-before-redraw.png")
    Image.fromarray(atlas,"RGBA").save(final_path)
    after_colors=int(len(np.unique(atlas[:,:,:3][atlas[:,:,3]>0],axis=0)))
    rows={}; pivot_rows={}; boxes={}
    for species in BUGS:
        rows[species]={};pivot_rows[species]=[];boxes[species]=[]
        for r in range(3):
            masks=body_masks[species][r]
            vals=[iou(masks[c],masks[(c+1)%4]) for c in range(4)]
            rows[species][["idle","crawl","caught"][r]]=vals
            for c,mask in enumerate(masks):
                bb=_bbox(mask)
                if bb:
                    px=float(np.mean(np.where(mask[max(0,bb[3]-2):bb[3]+1,:])[1]))
                    pivot_rows[species].append({"row":r+1,"frame":c+1,"x":px,"y":bb[3],"error_px":[px-pivot[0],bb[3]-pivot[1]]})
                    boxes[species].append({"row":r+1,"frame":c+1,"bbox":bb})
    all_ious=[v for byrow in rows.values() for row_name,vals in byrow.items() if row_name in {"idle","crawl"} for v in vals]
    pivot_bad=[x for species in pivot_rows.values() for x in species if abs(x["error_px"][0])>2 or abs(x["error_px"][1])>2]
    qa={"asset_id":"bugs","dimensions_px":list(Image.open(final_path).size),"species":BUGS,"attempts_by_species":{k:max([int(p.stem.rsplit("-",1)[1]) for p in folder.glob(f"raw-{k}-*.png")],default=1) for k in BUGS},
        "frame_count":72,"nonempty_frames":int(sum(np.any(atlas[y:y+64,x:x+64,3]>0) for y in range(0,atlas.shape[0],64) for x in range(0,atlas.shape[1],64))),
        "alpha_values":np.unique(atlas[:,:,3]).astype(int).tolist(),"hidden_rgb_nonzero":int(np.any(atlas[:,:,:3]!=0,axis=2)[atlas[:,:,3]==0].sum()),
        "colors_before_palette":before_colors,"colors_after_palette":after_colors,"palette_limit":60,
        "defringe":{"purple_edge_before":before_purple,"purple_edge_after":purple_edge_count_rgba(atlas),**df},
        "pivot_target":list(pivot),"pivot_measurements":pivot_rows,"pivot_failures":pivot_bad,"loop_body_iou":rows,
        "minimum_loop_iou":min(all_ious,default=0),"minimum_loop_threshold":0.85,"source_and_scale":packing,
        "checks":{"dimensions":Image.open(final_path).size==(256,1152),"nonempty_72":qa_nonempty(atlas,64,18,4),
                   "alpha_binary":set(np.unique(atlas[:,:,3]).tolist())<={0,255},"hidden_rgb_zero":int(np.any(atlas[:,:,:3]!=0,axis=2)[atlas[:,:,3]==0].sum())==0,
                   "colors_le_60":after_colors<=60,"pivot_error_le_2":not pivot_bad,"loop_iou_ge_085":min(all_ious,default=0)>=0.85},
        "all_pass":False}
    qa["all_pass"]=all(qa["checks"].values())
    (folder/"qa.json").write_text(json.dumps(qa,indent=2,ensure_ascii=False)+"\n")
    (folder/"packing.json").write_text(json.dumps(packing,indent=2,ensure_ascii=False)+"\n")
    _save_bug_previews(atlas,folder,body_masks)
    return qa


def _bbox(mask: np.ndarray):
    yy,xx=np.where(mask)
    return None if not len(xx) else [int(xx.min()),int(yy.min()),int(xx.max()),int(yy.max())]


def qa_nonempty(atlas, cell, rows, cols):
    return all(np.any(atlas[r*cell:(r+1)*cell,c*cell:(c+1)*cell,3]>0) for r in range(rows) for c in range(cols))


def _save_bug_previews(atlas: np.ndarray, folder: Path, body_masks):
    im=Image.fromarray(atlas,"RGBA")
    bg=Image.new("RGBA",im.size,(30,30,35,255));bg.alpha_composite(im)
    bg.resize((im.width*4,im.height*4),Image.Resampling.NEAREST).save(folder/"bugs-review-4x-dark.png")
    # 3×3-style animation inspection panel: first three idle frames per species.
    panel=Image.new("RGBA",(6*3*64,3*64),(30,30,35,255))
    for s in range(6):
        y=(s//2)*64;x=(s%2)*3*64
        for c in range(3):
            cell=im.crop((c*64,(s*3)*64,(c+1)*64,(s*3+1)*64))
            panel.alpha_composite(cell,(x+c*64,y))
    panel.save(folder/"bugs-loop-preview-3x3.png")
    panel.resize((panel.width*4,panel.height*4),Image.Resampling.NEAREST).save(folder/"bugs-loop-preview-4x.png")


def main():
    ap=argparse.ArgumentParser();ap.add_argument("--asset",choices=["bugs"],required=True)
    args=ap.parse_args()
    qa=pack_bugs() if args.asset=="bugs" else {}
    print(json.dumps({"asset":args.asset,"all_pass":qa.get("all_pass"),"checks":qa.get("checks"),
                      "minimum_loop_iou":qa.get("minimum_loop_iou"),"colors":qa.get("colors_after_palette"),"pivot_failures":len(qa.get("pivot_failures",[]))},ensure_ascii=False,indent=2))
    return 0 if qa.get("all_pass") else 2


if __name__=="__main__":raise SystemExit(main())
