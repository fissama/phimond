#!/usr/bin/env python3
"""Deterministically pack Garden F UI art; crop, binary alpha, nearest scale, palette only."""
from __future__ import annotations

import json
from pathlib import Path

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[5]
F = ROOT / "art/src/hd2d/garden-f"
LIMIT = 48

ASSETS = {
    "gd-ui-sheet": ((192, 192), "nine-slice", [56, 56, 56, 56], None),
    "gd-ui-sheet-title": ((384, 64), "three-slice-horizontal", [96, 0, 96, 0], None),
    "gd-ui-panel": ((128, 128), "nine-slice", [40, 40, 40, 40], None),
    "gd-ui-card": ((128, 128), "nine-slice", [32, 32, 32, 32], None),
    "gd-ui-card-ready": ((128, 128), "nine-slice", [32, 32, 32, 32], None),
    "gd-ui-card-locked": ((128, 128), "nine-slice", [32, 32, 32, 32], None),
    "gd-ui-btn": ((192, 192), "nine-slice-atlas-3v", [40, 24, 40, 24], (1, 3)),
    "gd-ui-btn-primary": ((192, 192), "nine-slice-atlas-3v", [40, 24, 40, 24], (1, 3)),
    "gd-ui-side": ((288, 96), "sprite-atlas-3h", None, (3, 1)),
    "gd-ui-topbar": ((384, 80), "nine-slice", [96, 40, 96, 40], None),
    "gd-ui-xpbar": ((256, 32), "nine-slice", [24, 16, 24, 16], None),
    "gd-ui-xpbar-fill": ((16, 16), "tile-horizontal", None, None),
    "gd-ui-hint": ((256, 56), "nine-slice", [28, 28, 28, 28], None),
    "gd-ui-badge": ((32, 32), "sprite", None, None),
    "gd-ui-close": ((96, 48), "sprite-atlas-2h", None, (2, 1)),
}


def threshold_rgba(image: Image.Image) -> np.ndarray:
    a = np.asarray(image.convert("RGBA")).copy()
    a[:, :, 3] = np.where(a[:, :, 3] >= 128, 255, 0).astype(np.uint8)
    a[a[:, :, 3] == 0, :3] = 0
    return a


def quantize_rgba(a: np.ndarray) -> tuple[np.ndarray, int]:
    visible = a[:, :, 3] > 0
    colors = np.unique(a[:, :, :3][visible], axis=0)
    if len(colors) <= LIMIT:
        return a, len(colors)
    q = Image.fromarray(colors.reshape(1, -1, 3), "RGB").quantize(
        colors=LIMIT, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE
    )
    palette = np.asarray(q.getpalette()[: LIMIT * 3], dtype=np.uint8).reshape(-1, 3)
    out = a.copy()
    src = a[:, :, :3]
    pal32 = palette.astype(np.int32)
    for y in range(a.shape[0]):
        xs = np.where(visible[y])[0]
        if len(xs):
            delta = src[y, xs].astype(np.int32)[:, None, :] - pal32[None, :, :]
            out[y, xs, :3] = palette[np.sum(delta * delta, axis=2).argmin(axis=1)]
    out[~visible, :3] = 0
    return out, int(len(np.unique(out[:, :, :3][visible], axis=0)))


def alpha_bbox(a: np.ndarray) -> tuple[int, int, int, int] | None:
    ys, xs = np.where(a[:, :, 3] > 0)
    if not len(xs):
        return None
    return int(xs.min()), int(ys.min()), int(xs.max() + 1), int(ys.max() + 1)


def crop_to_alpha(a: np.ndarray) -> tuple[np.ndarray, tuple[int, int, int, int]]:
    box = alpha_bbox(a)
    if box is None:
        raise ValueError("empty source image/cell")
    x0, y0, x1, y1 = box
    return a[y0:y1, x0:x1], box


def fit_cell(a: np.ndarray, cell_size: tuple[int, int], *, offset=(0, 0)) -> tuple[Image.Image, tuple[int, int, int, int]]:
    crop, _ = crop_to_alpha(a)
    cw, ch = cell_size
    h, w = crop.shape[:2]
    scale = min((cw - 4) / w, (ch - 4) / h)
    nw, nh = max(1, round(w * scale)), max(1, round(h * scale))
    sprite = Image.fromarray(crop, "RGBA").resize((nw, nh), Image.Resampling.NEAREST)
    cell = Image.new("RGBA", cell_size, (0, 0, 0, 0))
    x = (cw - nw) // 2 + offset[0]
    y = (ch - nh) // 2 + offset[1]
    cell.alpha_composite(sprite, (x, y))
    return cell, (x, y, x + nw, y + nh)


def split_grid(a: np.ndarray, cols: int, rows: int) -> list[np.ndarray]:
    h, w = a.shape[:2]
    return [a[r*h//rows:(r+1)*h//rows, c*w//cols:(c+1)*w//cols]
            for r in range(rows) for c in range(cols)]


def pack_atlas(id_: str, raw: Path, size: tuple[int, int], cols: int, rows: int, pressed_second=False):
    src = threshold_rgba(Image.open(raw))
    cw, ch = size[0] // cols, size[1] // rows
    cells = split_grid(src, cols, rows)
    boxes = [alpha_bbox(c) for c in cells]
    if any(b is None for b in boxes):
        raise ValueError(f"{id_}: empty source animation cell")
    maxw = max(b[2] - b[0] for b in boxes if b)
    maxh = max(b[3] - b[1] for b in boxes if b)
    scale = min((cw - 4) / maxw, (ch - 4) / maxh)
    packed = Image.new("RGBA", size, (0, 0, 0, 0))
    packed_boxes=[]
    for i, cell in enumerate(cells):
        crop, _ = crop_to_alpha(cell)
        h, w = crop.shape[:2]
        nw, nh = max(1, round(w*scale)), max(1, round(h*scale))
        sprite = Image.fromarray(crop,"RGBA").resize((nw,nh),Image.Resampling.NEAREST)
        dx = (cw-nw)//2
        dy = (ch-nh)//2
        if pressed_second and i == 1:
            dy += 2
        x, y = (i % cols)*cw + dx, (i//cols)*ch + dy
        packed.alpha_composite(sprite,(x,y)); packed_boxes.append([x%cw,y%ch,x%cw+nw,y%ch+nh])
    return packed, {"source_grid":[cols,rows],"cell_px":[cw,ch],"packed_bbox_cell_local":packed_boxes,"uniform_scale":scale}


def pack_one(id_: str) -> dict:
    size, kind, slice_px, grid = ASSETS[id_]
    d=F/id_; raw=d/"raw-01.png"
    if id_ in {"gd-ui-xpbar-fill", "gd-ui-card-locked"}:
        raw=d/"raw-02.png"
    if id_ == "gd-ui-btn-primary":
        raw=d/"raw-v3-05.png"
    if not raw.exists(): raise FileNotFoundError(raw)
    extra={"kind":kind}
    if grid:
        atlas, meta=pack_atlas(id_,raw,size,*grid,pressed_second=id_ in {"gd-ui-btn","gd-ui-btn-primary"})
        extra.update(meta)
    elif id_ == "gd-ui-xpbar-fill":
        rgb=Image.open(raw).convert("RGB").resize(size,Image.Resampling.NEAREST)
        atlas=rgb.convert("RGBA")
        extra["tile_horizontal_rgb_mean_seam"] = float(np.abs(np.asarray(atlas)[:,-1,:3].astype(np.int16)-np.asarray(atlas)[:,0,:3].astype(np.int16)).mean())
    else:
        src=threshold_rgba(Image.open(raw))
        crop, box=crop_to_alpha(src)
        cw,ch=size
        if id_ == "gd-ui-xpbar":
            # The narrow groove must occupy its full 256x32 contract; the
            # transparent channel is authored inside the frame, not around it.
            nw,nh=cw-4,ch-4
            scale=[nw/crop.shape[1],nh/crop.shape[0]]
        else:
            scale=min((cw-4)/crop.shape[1],(ch-4)/crop.shape[0])
            nw,nh=max(1,round(crop.shape[1]*scale)),max(1,round(crop.shape[0]*scale))
        spr=Image.fromarray(crop,"RGBA").resize((nw,nh),Image.Resampling.NEAREST)
        atlas=Image.new("RGBA",size,(0,0,0,0)); atlas.alpha_composite(spr,((cw-nw)//2,(ch-nh)//2))
        extra["source_content_bbox"]=list(box); extra["uniform_scale"]=scale
    a=np.asarray(atlas,dtype=np.uint8)
    a,colors=quantize_rgba(a)
    atlas=Image.fromarray(a,"RGBA")
    atlas.save(d/"final.png",optimize=True)
    alpha=a[:,:,3]
    visible=alpha>0
    checks={"size_exact":list(atlas.size)==list(size),"alpha_binary":set(np.unique(alpha).tolist())<={0,255},
            "hidden_rgb_zero":not np.any(a[:,:,:3][~visible]),"colors_le_48":colors<=LIMIT,"all_cells_nonempty":True}
    bbox=alpha_bbox(a)
    if grid:
        masks=[]; boxes=[]
        for i,c in enumerate(split_grid(a,*grid)):
            cb=alpha_bbox(c); boxes.append(cb)
            masks.append(c[:,:,3]>0)
        checks["all_cells_nonempty"]=all(b is not None for b in boxes)
        if id_ in {"gd-ui-btn","gd-ui-btn-primary","gd-ui-side","gd-ui-close"}:
            centers=[((b[0]+b[2])/2,(b[1]+b[3])/2) for b in boxes if b]
            deltas=[max(abs(centers[i][j]-centers[0][j]) for j in (0,1)) for i in range(1,len(centers))]
            extra["center_delta_px"]=deltas
            if id_ in {"gd-ui-side","gd-ui-close"}:
                checks["state_center_delta_le_2px"]=max(deltas,default=0)<=2
            else:
                # The pressed cell is intentionally lowered by 2px.
                checks["state_center_delta_le_2px_except_pressed"]=max([d for i,d in enumerate(deltas,1) if i!=1],default=0)<=2
        if id_ in {"gd-ui-btn","gd-ui-btn-primary"}:
            bboxes=[b for b in boxes if b]
            checks["button_silhouette_delta_le_2px"] = all(max(abs(b[k]-bboxes[0][k]) for k in (0,2))<=2 for b in bboxes[1:]) and all(max(abs(b[k]-bboxes[0][k]) for k in (1,3))<=4 for b in bboxes[1:])
    if slice_px:
        extra["slice"]=slice_px
        checks["slice_within_asset"]=slice_px[0]+slice_px[2]<=size[0] and slice_px[1]+slice_px[3]<=size[1]
    if id_=="gd-ui-xpbar":
        # Interior should remain transparent for engine-drawn fill.
        centerline=alpha[size[1]//2,24:size[0]-24]
        clear_ratio=float(np.mean(centerline==0))
        checks["xpbar_center_hollow"] = clear_ratio>=.90
        extra["centerline_transparency_ratio"]=clear_ratio
        extra["centerline_opaque_pixels"]=int(np.count_nonzero(centerline))
    if id_=="gd-ui-xpbar-fill":
        checks["horizontal_seam_rgb_mean_le_16"]=extra["tile_horizontal_rgb_mean_seam"]<=16
    qa={"asset_id":id_,"source":raw.name,"px":list(size),"colors":colors,"palette_limit":LIMIT,
        "alpha_values":sorted(int(v) for v in np.unique(alpha)),"semtransparent_pixels":int(np.count_nonzero((alpha>0)&(alpha<255))),
        "hidden_rgb_nonzero":int(np.count_nonzero(np.any(a[:,:,:3]!=0,axis=2)&~visible)),"bbox":bbox,
        "checks":checks,"all_pass":all(checks.values()),**extra}
    (d/"qa.json").write_text(json.dumps(qa,indent=2)+"\n")
    return qa


def main():
    results=[pack_one(i) for i in ASSETS]
    for q in results: print(q["asset_id"],"PASS" if q["all_pass"] else "FAIL",q["px"],q["colors"],q["checks"])


if __name__ == "__main__": main()
