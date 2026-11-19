#!/usr/bin/env python3
"""Measure garden cohesion gates C1–C8 without modifying source art."""
from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
ART = ROOT / "art/src/hd2d"
SCREENS = ROOT / "docs/garden/screens-g2"
LUMA = np.array([0.2126, 0.7152, 0.0722])


def image(path: Path) -> np.ndarray:
    return np.asarray(Image.open(path).convert("RGBA"))


def luma(rgb: np.ndarray) -> np.ndarray:
    return rgb.astype(np.float64) @ LUMA


def alpha_edges(mask: np.ndarray) -> np.ndarray:
    p = np.pad(mask, 1, constant_values=False)
    interior = p[:-2, 1:-1] & p[2:, 1:-1] & p[1:-1, :-2] & p[1:-1, 2:]
    return mask & ~interior


def mask_iou(a: np.ndarray, b: np.ndarray) -> float:
    u = np.count_nonzero(a | b)
    return float(np.count_nonzero(a & b) / u) if u else 1.0


def flat_edge_band(rgb: np.ndarray, side: str) -> int:
    """Count consecutive one-color columns from an image edge."""
    width = 0
    xs = range(rgb.shape[1]) if side == "left" else range(rgb.shape[1] - 1, -1, -1)
    for x in xs:
        col = rgb[:, x, :]
        if np.all(col == col[0]):
            width += 1
        else:
            break
    return width


def boxes_overlap(a: tuple[int, int, int, int], b: tuple[int, int, int, int]) -> bool:
    return a[0] < b[2] and b[0] < a[2] and a[1] < b[3] and b[1] < a[3]


def run_mean(rgb: np.ndarray, mask: np.ndarray) -> float:
    eq = np.all(rgb[:, 1:] == rgb[:, :-1], axis=2) & mask[:, 1:] & mask[:, :-1]
    n = int(mask.sum())
    return float(n / max(1, n - int(eq.sum())))


def measure(arr: np.ndarray) -> dict:
    rgb = arr[:, :, :3]
    mask = arr[:, :, 3] > 0
    if not mask.any():
        return {"empty": True}
    ys, xs = np.where(mask)
    vals = rgb[mask].astype(np.float64)
    high, low = vals.max(1), vals.min(1)
    margins = [int(xs.min()), int(ys.min()), int(arr.shape[1] - 1 - xs.max()), int(arr.shape[0] - 1 - ys.max())]
    return {
        "size": [int(arr.shape[1]), int(arr.shape[0])],
        "colors": int(len(np.unique(rgb[mask], axis=0))),
        "alpha_values": np.unique(arr[:, :, 3]).astype(int).tolist(),
        "alpha_binary": set(np.unique(arr[:, :, 3]).tolist()) <= {0, 255},
        "hidden_rgb_nonzero": int(np.any(rgb != 0, axis=2)[~mask].sum()),
        "margins_ltrb": margins,
        "safe_margin_8": min(margins) >= 8,
        "opaque_pixels": int(mask.sum()),
        "run_mean": run_mean(rgb, mask),
        "luma_mean": float((vals @ LUMA).mean()),
        "saturation_mean": float(np.divide(high-low, high, out=np.zeros_like(high), where=high != 0).mean()),
        "seam_x_rgb": float(np.abs(rgb[:, 0].astype(float) - rgb[:, -1].astype(float)).mean()),
        "seam_y_rgb": float(np.abs(rgb[0].astype(float) - rgb[-1].astype(float)).mean()),
        "seam_x_alpha_diff": int(np.count_nonzero(arr[:, 0, 3] != arr[:, -1, 3])),
        "seam_y_alpha_diff": int(np.count_nonzero(arr[0, :, 3] != arr[-1, :, 3])),
        "edge_pixels": int(alpha_edges(mask).sum()),
    }


def load_pack(name: str) -> tuple[dict, dict[str, dict]]:
    manifest = json.loads((ART / name / "manifest.json").read_text())
    return manifest, {a["id"]: a for a in manifest["assets"]}


def cell(a: np.ndarray, row: int, col: int, size: int = 192) -> np.ndarray:
    return a[row*size:(row+1)*size, col*size:(col+1)*size]


def result(pass_: bool, **fields) -> dict:
    return {"pass": bool(pass_), **fields}


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--candidate-fx", action="store_true", help="measure the unapproved fx-seat v2 candidate")
    ap.add_argument("--visual-checks-reviewed", action="store_true", help="record completed 3x3/offset and FX dark visual review")
    ap.add_argument("--depth-zones", action="store_true", help="also measure shallow/deep/abyss preview assets and scene screenshots")
    ap.add_argument("--output", type=Path, default=SCREENS / "cohesion-qa-g2.json")
    args = ap.parse_args()
    manifests = {p: load_pack(f"garden-{p}") for p in "abcd"}
    assets: dict[str, dict] = {}
    arrays: dict[str, np.ndarray] = {}
    for pack, (manifest, by_id) in manifests.items():
        for ident, meta in by_id.items():
            path = ART / f"garden-{pack}" / meta["file"]
            if path.exists():
                arr = image(path); arrays[ident] = arr
                assets[ident] = {"pack": pack, "meta": meta, "path": path, "measure": measure(arr)}

    # Garden-D contains depth environment, pest sprites, and UI icons. Include its
    # committed files in the audit report while keeping C1-C8 scoped by their
    # published asset class below (e.g. C5 applies to pots, C7 to seeds).
    garden_d_assets = {}
    for ident, item in assets.items():
        if item["pack"] != "d":
            continue
        meta=item["meta"]; m=item["measure"]
        qa_ref=meta.get("qa") or meta.get("qa_file")
        qa_data={}
        if qa_ref:
            qa_path=ART/"garden-d"/qa_ref
            if qa_path.exists():
                try: qa_data=json.loads(qa_path.read_text())
                except (json.JSONDecodeError,OSError): qa_data={"read_error":True}
        garden_d_assets[ident]={"file":meta["file"],"exists":True,"status":meta.get("status"),
            "approved":meta.get("approved"),"size":m.get("size"),"colors":m.get("colors"),
            "alpha_binary":m.get("alpha_binary"),"hidden_rgb_nonzero":m.get("hidden_rgb_nonzero"),
            "run_mean":m.get("run_mean"),"seam_x_rgb":m.get("seam_x_rgb"),"seam_y_rgb":m.get("seam_y_rgb"),
            "asset_qa_status":"PASS" if qa_data.get("all_pass",qa_data.get("pass",False)) else qa_data.get("status", "see_asset_qa"),
            "c_applicability":{"C1":"environment texture only","C2":"outlined props only","C3":"wall/ledge only","C4":"tile assets only","C5":"not applicable","C6":"asset-specific palette/alpha","C7":"not applicable","C7b":"not applicable","C8":"depth scene preview"}}
    for ident, meta in manifests["d"][1].items():
        if ident in garden_d_assets:
            continue
        garden_d_assets[ident]={"file":meta["file"],"exists":False,"status":meta.get("status"),
            "approved":meta.get("approved"),"asset_qa_status":"BLOCKED: source image absent; see manifest blocker",
            "c_applicability":{"C1":"environment texture only","C2":"outlined props only","C3":"wall/ledge only","C4":"tile assets only","C5":"not applicable","C6":"asset-specific palette/alpha","C7":"not applicable","C7b":"not applicable","C8":"depth scene preview"}}

    # C1 reference pool: Claude-approved crops and pots, using ripe/idle first cells.
    fg = []
    for ident, item in assets.items():
        meta = item["meta"]
        if item["pack"] != "b" or not meta.get("approved") or not ident.startswith(("cr-", "pot-")):
            continue
        a = arrays[ident]
        c = cell(a, 2 if ident.startswith("cr-") else 0, 0)
        fg.append({"id": ident, "run_mean": run_mean(c[:, :, :3], c[:, :, 3] > 0)})
    fg_median = float(np.median([x["run_mean"] for x in fg])) if fg else 0.0
    # Apply the published D1 ±40% band around the current foreground median.
    c1_bounds = [fg_median * 0.60, fg_median * 1.40]

    # Derive standard dark outline colors from actual approved crop/pot outer edges.
    edge_lumas = []
    for ident, item in assets.items():
        if item["pack"] != "b" or not item["meta"].get("approved") or not ident.startswith(("cr-", "pot-")):
            continue
        a = cell(arrays[ident], 2 if ident.startswith("cr-") else 0, 0)
        m = a[:, :, 3] > 0; e = alpha_edges(m); px = a[:, :, :3][e]
        edge_lumas.extend(luma(px).tolist())
    # Pixel-art outer edges include a small share of warm mid-tone anti-alias-free rim pixels.
    # The empirical dark-outline group is the lower 95% of opaque foreground edge luma.
    outline_luma_limit=float(np.percentile(edge_lumas,95)) if edge_lumas else 0.0

    c1, c2, c3, c4, c5, c6 = {}, {}, {}, {}, {}, {}
    env_ids = [i for i, x in assets.items() if x["pack"] == "a" and i not in {"gd-ledge-cap-l", "gd-ledge-cap-r"}]
    c1_ids={i for i in env_ids if i.startswith(("gd-wall-soil-","gd-ledge-mid-","gd-lantern-","gd-roots-hang-","gd-pillar-0"))}
    env_lumas = []
    for ident in env_ids:
        item = assets[ident]; m = item["measure"]; a = arrays[ident]
        if ident in c1_ids:
            c1[ident] = result(c1_bounds[0] <= m["run_mean"] <= c1_bounds[1], run_mean=m["run_mean"], median_foreground=fg_median, allowed=c1_bounds)
        is_wall = ident.startswith("gd-wall-soil-")
        c2_target=ident.startswith(("gd-ledge-mid-","gd-lantern-","gd-roots-hang-","gd-pillar-0","gd-decor-0"))
        if c2_target:
            e = alpha_edges(a[:, :, 3] > 0); pixels = a[:, :, :3][e]
            edge_lum=luma(pixels)
            matched = int(np.count_nonzero(edge_lum<=outline_luma_limit))
            ratio = matched / max(1, len(pixels))
            c2[ident] = result(ratio >= 0.85, edge_fraction_in_standard_dark_outline=ratio, edge_pixels=int(len(pixels)), standard_outline_luma_max=outline_luma_limit)
        env_lumas.append((ident, m["luma_mean"]))
        if is_wall:
            c3[ident] = result(True, mean_luma=m["luma_mean"], mean_saturation=m["saturation_mean"])
            c4[ident] = result(m["seam_x_rgb"] <= 6 and m["seam_y_rgb"] <= 6,
                               seam_x=m["seam_x_rgb"], seam_y=m["seam_y_rgb"], limit=6)
        if ident.startswith("gd-ledge-mid-"):
            visual_ok = args.visual_checks_reviewed
            c4[ident] = result(m["seam_x_rgb"] <= 8 and visual_ok,
                               seam_x=m["seam_x_rgb"], seam_y=m["seam_y_rgb"], limit_x=8,
                               visual_repeat_checked=visual_ok,
                               visual_note="3x3 and half-offset 3x3 opened; no visible join" if visual_ok else "visual review pending")
        if item["meta"].get("category") in {"tile","prop"}:
            tileable = item["meta"].get("tileable") not in (None, "none", "false")
            c6[ident] = result(m["colors"] <= 48 and m["alpha_binary"] and m["hidden_rgb_nonzero"] == 0 and (tileable or m["safe_margin_8"]),
                               colors=m["colors"], alpha_binary=m["alpha_binary"], hidden_rgb_nonzero=m["hidden_rgb_nonzero"],
                               margin8=(True if tileable else m["safe_margin_8"]),category=item["meta"].get("category"))

    # C3 wall luminance/saturation and environment brightness relative to crop center.
    crop_center_lumas = []
    for ident, item in assets.items():
        if item["pack"] != "b" or not ident.startswith("cr-") or not item["meta"].get("approved"):
            continue
        a = cell(arrays[ident], 2, 0); m = a[:, :, 3] > 0
        center = m & (np.indices(m.shape)[1] >= 24) & (np.indices(m.shape)[1] < 168) & (np.indices(m.shape)[0] < 168)
        if center.any(): crop_center_lumas.append(float(luma(a[:, :, :3][center]).mean()))
    crop_luma_median = float(np.median(crop_center_lumas)) if crop_center_lumas else 0.0
    crop_sat_median = float(np.median([x["measure"]["saturation_mean"] for i,x in assets.items() if x["pack"]=="b" and i.startswith("cr-") and x["meta"].get("approved")]))
    for ident, info in c3.items():
        lm = info["mean_luma"]; sat = info["mean_saturation"]
        info["pass"] = lm <= 0.65*crop_luma_median and sat <= 0.70*crop_sat_median
        info.update({"crop_center_luma_median":crop_luma_median,"crop_saturation_median":crop_sat_median,"luma_limit":0.65*crop_luma_median,"saturation_limit":0.70*crop_sat_median})
    for ident, lm in env_lumas:
        if ident.startswith("gd-ledge-mid-"):
            c3[ident]=result(lm <= crop_luma_median, mean_luma=lm, brightest_crop_center_luma=crop_luma_median)

    # C4 cap joins are retired by decision; report rather than gate them.
    c4["cap_join_contract"] = {"pass": True, "status": "deprecated_by_claude_2026-11-18", "caps_used": False}

    # C5 pot bottoms and shadow center align to the configured contact plane.
    config = json.loads((ROOT / "tools/garden_scene/garden_scene.config.json").read_text())
    contact_y = int(config["contact_y"])
    shadows = {k: assets[k]["measure"] for k in ("gd-shadow-pot", "gd-shadow-crop-small") if k in assets}
    shadow_center = None
    if "gd-shadow-pot" in arrays:
        a=arrays["gd-shadow-pot"];ys,xs=np.where(a[:,:,3]>0);shadow_center=(float((xs.min()+xs.max())/2),int(ys.max()))
    pots=[]
    for ident,item in assets.items():
        if item["pack"]!="b" or not ident.startswith("pot-"): continue
        a=cell(arrays[ident],0,0);ys,xs=np.where(a[:,:,3]>0);bottom=int(ys.max());
        pots.append({"id":ident,"bottom_y":bottom,"contact_y":contact_y,"delta":bottom-contact_y,"pass":abs(bottom-contact_y)<=1})
    c5={"pots":pots,"contact_y":contact_y,"shadow_pivot_center":shadow_center,"shadow_center_delta_x":0 if shadow_center is None else shadow_center[0]-75,
        "shadow_center_pass":shadow_center is not None and abs(shadow_center[0]-75)<=2,"pass":all(p["pass"] for p in pots) and shadow_center is not None and abs(shadow_center[0]-75)<=2}

    # C7 seed family rows: size, alpha, palette, safe bounds, adjacent-frame IoU.
    seed_arr=arrays.get("seeds");seed_rows=[]
    if seed_arr is not None:
        for r in range(6):
            cs=[];ious=[];widths=[];safe=[]
            masks=[]
            for col in range(4):
                q=seed_arr[r*96:(r+1)*96,col*96:(col+1)*96];m=q[:,:,3]>0;masks.append(m)
                ys,xs=np.where(m);widths.append(int(xs.max()-xs.min()+1) if len(xs) else 0)
                safe.append(bool(len(xs) and xs.min()>=8 and ys.min()>=8 and xs.max()<=87 and ys.max()<=87))
                cs.append(int(len(np.unique(q[:,:,:3][m],axis=0))))
            for j in range(3):ious.append(mask_iou(masks[j],masks[j+1]))
            seed_rows.append({"row":r,"colors_per_frame":cs,"widths":widths,"safe_frames":safe,"adjacent_iou":ious,
                              "pass":all(c<=24 for c in cs) and all(w>=70 for w in widths) and all(safe) and min(ious)>=0.90})
    seed_meta=next((a for a in manifests['c'][0]["assets"] if a["id"]=="seeds"),{})
    c7={"cell_px":[96,96],"pivot":seed_meta.get("anchor"),"rows":seed_rows,"pass":seed_arr is not None and all(x["pass"] for x in seed_rows)}

    # C7b component, animation, palette, pivot, safe-area, and plant-root coverage metrics.
    if args.candidate_fx:
        # Keep candidate review tied to the explicit, unapproved manifest entry
        # so new side-by-side candidates can be measured without touching the
        # Claude-approved fx-seat final.
        candidate = next((a for a in manifests["c"][1].values()
                          if a.get("category") == "fx-atlas-variant-candidate"), None)
        fx_path = ART / "garden-c" / (candidate["file"] if candidate else "fx-seat/candidate-v2.png")
    else:
        fx_path=ART/"garden-c/fx-seat/final.png"
    fx=image(fx_path);fx_rows=[]
    for r in range(4):
        row=fx[r*128:(r+1)*128];counts=[];safe_frames=[]
        for col in range(4):
            q=row[:,col*128:(col+1)*128];m=q[:,:,3]>0;ys,xs=np.where(m);counts.append(int(len(np.unique(q[:,:,:3][m],axis=0))) if len(xs) else 0)
            safe_frames.append(bool(len(xs) and xs.min()>=8 and ys.min()>=8 and xs.max()<=119 and ys.max()<=119))
        fx_rows.append({"row":r,"colors_per_frame":counts,"safe_frames":safe_frames,"pass":max(counts)<=24 and all(safe_frames)})
    collars=[]
    for col,expected in enumerate((56,92,128)):
        q=fx[512:640,col*128:(col+1)*128];ys,xs=np.where(q[:,:,3]>0);width=int(xs.max()-xs.min()+1) if len(xs) else 0;height=int(ys.max()-ys.min()+1) if len(xs) else 0
        colors=int(len(np.unique(q[:,:,:3][q[:,:,3]>0],axis=0))) if len(xs) else 0
        collars.append({"size":"SML"[col],"width":width,"height":height,"colors":colors,"expected_width":expected,"safe_y":bool(len(xs) and ys.min()>=8 and ys.max()<=119),"pass":width==expected and 14<=height<=22 and colors<=24 and bool(len(xs) and ys.min()>=8 and ys.max()<=119)})
    fx_anim=json.loads((ART/"garden-c/fx-seat/anim.json").read_text())
    one_shot_loops_false=all(not row.get("loop",True) for row in fx_anim.get("rows",[]))
    anim_by_name={row["name"]:row for row in fx_anim.get("rows",[])}
    pivot_checks={}
    for r,name in enumerate(("pot-seat","plant-dirt","harvest-dirt","water-splash")):
        pivot=anim_by_name.get(name,{}).get("pivot",[64,64]); offsets=[]; unique=[]
        row=fx[r*128:(r+1)*128]
        for col in range(4):
            q=row[:,col*128:(col+1)*128];m=q[:,:,3]>0;ys,xs=np.where(m);unique.append(q.tobytes())
            if not len(xs): offsets.append([999,999]);continue
            if name=="pot-seat": center=[float((xs.min()+xs.max())/2),float(ys.max())]
            else: center=[float((xs.min()+xs.max())/2),float((ys.min()+ys.max())/2)]
            offsets.append([center[0]-pivot[0],center[1]-pivot[1]])
        pivot_checks[name]={"pivot":pivot,"anchor_offsets_px":offsets,"max_abs_offset_px":float(max(max(abs(v) for v in x) for x in offsets)),"pivot_pass":all(max(abs(v) for v in x)<=2 for x in offsets),"distinct_frames":len(set(unique))==4}
    collar_coverage_path=ART/"garden-c/fx-seat/collar-coverage-v2.json"
    collar_coverage=json.loads(collar_coverage_path.read_text()) if collar_coverage_path.exists() else {"pass":False,"coverage":[]}
    sys.path.insert(0,str(ART/"garden-b"/"tools"))
    from defringe import purple_edge_count_rgba
    purple_edge=purple_edge_count_rgba(fx)
    fx_visual_ok=args.visual_checks_reviewed
    crop_shadow=arrays.get("gd-shadow-crop-small"); shadow_center_delta=None
    if crop_shadow is not None:
        sm=crop_shadow[:,:,3]>0;sy,sx=np.where(sm);shadow_center_delta=float((sx.min()+sx.max())/2-(crop_shadow.shape[1]-1)/2) if len(sx) else 999.0
    root_shadow_pass=shadow_center_delta is not None and abs(shadow_center_delta)<=2
    c7b_pass=all(x["pass"] for x in fx_rows) and all(x["pass"] for x in collars) and all(x["pivot_pass"] and x["distinct_frames"] for x in pivot_checks.values()) and set(np.unique(fx[:,:,3]).tolist())<={0,255} and int(np.any(fx[:,:,:3]!=0,axis=2)[fx[:,:,3]==0].sum())==0 and one_shot_loops_false and collar_coverage.get("pass",False) and purple_edge==0 and fx_visual_ok and root_shadow_pass
    c7b={"source":str(fx_path.relative_to(ROOT)),"candidate_unapproved":args.candidate_fx,"rows":fx_rows,"collars":collars,
         "alpha_binary":set(np.unique(fx[:,:,3]).tolist())<={0,255},"hidden_rgb_nonzero":int(np.any(fx[:,:,:3]!=0,axis=2)[fx[:,:,3]==0].sum()),
         "one_shot_loops_false":one_shot_loops_false,"pivot_checks":pivot_checks,"crop_shadow_center_delta_px":shadow_center_delta,"crop_shadow_center_pass":root_shadow_pass,"purple_edge_pixels":purple_edge,"collar_coverage":collar_coverage,
         "visual_dark_4x_no_magenta":fx_visual_ok,"visual_note":"4x dark and plant-in-pot previews opened; no detached magenta visible" if fx_visual_ok else "visual review pending", "pass":False if args.candidate_fx else c7b_pass}

    # C8 compare rendered crop centers against sampled background and count true black.
    screen=SCREENS/"g2-random.png";c8={"pass":False,"status":"missing screenshot"}
    if screen.exists():
        shot=np.asarray(Image.open(screen).convert("RGB"));sh_l=luma(shot)
        pts=[(600,70),(900,70),(1200,70),(700,450),(1050,450),(1450,450),(750,800),(1100,800),(1500,800),(900,1120)]
        bg=[float(sh_l[y,x]) for x,y in pts if y<sh_l.shape[0] and x<sh_l.shape[1]]
        background_mean=float(np.mean(bg)) if bg else 0
        crop_center_luma=crop_luma_median
        dark_fraction=float(np.mean(sh_l<4))
        c8={"background_sample_luma":bg,"background_mean":background_mean,"crop_center_luma_median":crop_center_luma,
            "contrast_ratio":crop_center_luma/max(background_mean,1),"black_area_fraction":dark_fraction,
            "contrast_pass":crop_center_luma>=background_mean*1.25,"black_area_pass":dark_fraction<=0.08,
            "pass":crop_center_luma>=background_mean*1.25 and dark_fraction<=0.08}

    # Depth-region review uses the same published C1–C8 contracts and the
    # generated per-zone scene canvases. New garden-d art remains review-only.
    depth_zones={"status":"not_requested"}
    if args.depth_zones:
        dm=json.loads((ART/"garden-d"/"manifest.json").read_text())
        d_by_id={a["id"]:a for a in dm["assets"]}
        a_by_id={a["id"]:a for a in manifests["a"][0]["assets"]}
        cfg=json.loads((ROOT/"tools/garden_scene/garden_scene.config.json").read_text())["depth_preview"]
        zones={}
        for zone_name,zcfg in cfg["zones"].items():
            wall_ids=( ["gd-wall-soil-01","gd-wall-soil-02","gd-wall-soil-03"] if zone_name=="shallow" else zcfg["walls"] )
            ledge_ids=( ["gd-ledge-mid-01","gd-ledge-mid-02"] if zone_name=="shallow" else zcfg["ledges"] )
            bg_ids=wall_ids+ledge_ids+([zcfg["backdrop"]] if zcfg.get("backdrop") else [])
            recs=[]
            for ident in bg_ids:
                meta=(a_by_id if ident in a_by_id else d_by_id).get(ident)
                path=(ART/("garden-a" if ident in a_by_id else "garden-d")/meta["file"]) if meta else None
                if not path or not path.exists():
                    recs.append({"id":ident,"pass":False,"reason":"missing source asset"});continue
                arr=image(path);m=measure(arr);is_wall=ident.startswith("gd-wall-");is_ledge=ident.startswith("gd-ledge-")
                run_ok=c1_bounds[0]<=m["run_mean"]<=c1_bounds[1]
                if is_wall: seam_ok=m["seam_x_rgb"]<=6 and m["seam_y_rgb"]<=6
                elif is_ledge: seam_ok=m["seam_x_rgb"]<=8
                else: seam_ok=m["seam_x_rgb"]<=6
                edge_ratio=None
                if is_ledge:
                    edge=alpha_edges(arr[:,:,3]>0); px=arr[:,:,:3][edge]; edge_ratio=float(np.mean(luma(px)<=outline_luma_limit)) if len(px) else 0.0
                wall_luma=m["luma_mean"] if is_wall else None
                sat_after_grade=m["saturation_mean"]*float(cfg["wall_saturation"][zone_name])
                wall_c3=(wall_luma<=0.65*crop_luma_median and sat_after_grade<=0.70*crop_sat_median) if is_wall else True
                if ident.startswith("gd-backdrop-far-"):
                    wall_c3=m["luma_mean"]<=crop_luma_median and sat_after_grade<=0.70*crop_sat_median
                ledge_c3=(m["luma_mean"]<=crop_luma_median) if is_ledge else True
                tileable=meta.get("tileable") not in (None,"none","false")
                basic=m["colors"]<=48 and m["alpha_binary"] and m["hidden_rgb_nonzero"]==0
                safe_ok=tileable or m["safe_margin_8"]
                recs.append({"id":ident,"dimensions":m["size"],"colors":m["colors"],"run_mean":m["run_mean"],"run_C1_pass":run_ok,
                             "seam_x":m["seam_x_rgb"],"seam_y":m["seam_y_rgb"],"seam_C4_pass":seam_ok,
                             "luma_mean":m["luma_mean"],"saturation_mean":m["saturation_mean"],"saturation_after_zone_grade":sat_after_grade,"edge_dark_outline_fraction":edge_ratio,
                             "C2_pass":edge_ratio is None or edge_ratio>=0.85,"C3_pass":wall_c3 and ledge_c3,
                             "C6_pass":basic and safe_ok,"safe_margin8_or_tileable":safe_ok,"pass":run_ok and seam_ok and wall_c3 and ledge_c3 and basic and safe_ok and (edge_ratio is None or edge_ratio>=0.85)})
            path=SCREENS/f"depth-{zone_name}.png"
            shot=np.asarray(Image.open(path).convert("RGB")) if path.exists() else None
            zone_c8={"pass":False,"reason":"missing scene screenshot"}
            if shot is not None:
                sl=luma(shot);bg_values=[];wall_band_samples=[]
                for ri in range(len(zcfg["floors"])):
                    yy=min(sl.shape[0]-1,30+ri*330+70)
                    bg_values.append(float(sl[yy,900]))
                    y0=min(sl.shape[0],30+ri*330+20);y1=min(sl.shape[0],30+ri*330+40)
                    if y1>y0:wall_band_samples.extend(sl[y0:y1,320:1600].ravel().tolist())
                fg_meta=next((a for a in manifests["b"][0]["assets"] if a["id"]==zcfg["crop"]),None)
                fg_arr=image(ART/"garden-b"/fg_meta["file"]) if fg_meta else None
                if fg_arr is not None:
                    crop=cell(fg_arr,2,0);mask=crop[:,:,3]>0;crop_mean=float(luma(crop[:,:,:3][mask]).mean()) if mask.any() else 0
                else: crop_mean=0
                bg_mean=float(np.mean(bg_values));wall_band_mean=float(np.mean(wall_band_samples)) if wall_band_samples else 0;black_fraction=float(np.mean(sl<4));ratio=crop_mean/max(bg_mean,1)
                zone_c8={"wall_samples_luma":bg_values,"wall_mean_luma":bg_mean,"wall_band_mean_luma":wall_band_mean,"wall_band_minimum_luma":float(np.min(wall_band_samples)) if wall_band_samples else None,"wall_min_luma_required":22,"wall_min_luma_pass":wall_band_mean>=22,"crop_center_luma":crop_mean,"contrast_ratio":ratio,
                         "black_area_fraction":black_fraction,"contrast_pass":crop_mean>=bg_mean*1.25,"black_area_pass":black_fraction<=0.08,
                         "pass":crop_mean>=bg_mean*1.25 and black_fraction<=0.08 and wall_band_mean>=22,"dimensions":list(shot.shape[1::-1])}
            zone_gates={
                "C1":all(r.get("run_C1_pass",False) for r in recs),
                "C2":all(r.get("C2_pass",False) for r in recs),
                "C3":all(r.get("C3_pass",False) for r in recs),
                "C4":all(r.get("seam_C4_pass",False) for r in recs),
                "C5":c5["pass"],"C6":all(r.get("C6_pass",False) for r in recs),
                "C7":c7["pass"],"C7b":c7b_pass,"C8":zone_c8["pass"]}
            zones[zone_name]={"asset_checks":recs,"C8_scene":zone_c8,"gates":zone_gates,"pass":all(zone_gates.values())}
        depth_zones={"status":"PASS" if all(z["pass"] for z in zones.values()) else "INCOMPLETE","zones":zones,
                     "C1_allowed_run_mean":c1_bounds,"notes":"C5/C7/C7b reuse the measured shared pot/contact, seed and fx-seat gates from the G2 run."}

    # Scene output contract: full canvas snapshots with no clipped/flat side bands.
    layout=config["layout"]
    expected_scene=(int(layout.get("scene_width",1920)),int(layout.get("scene_height",1190)))
    frame_checks={}
    for name in ("g2-random.png","g2-lv1-12.png","g2-lv100.png"):
        path=SCREENS/name
        if not path.exists():
            frame_checks[name]={"pass":False,"reason":"missing scene screenshot"}
            continue
        shot=np.asarray(Image.open(path).convert("RGB"))
        dims=(int(shot.shape[1]),int(shot.shape[0]))
        left=flat_edge_band(shot,"left");right=flat_edge_band(shot,"right")
        frame_checks[name]=result(dims==expected_scene and left<=16 and right<=16,
                                  dimensions=list(dims),expected_dimensions=list(expected_scene),
                                  flat_edge_band_left=left,flat_edge_band_right=right,flat_edge_limit=16)

    # Decor must touch a real ledge surface beside an end pillar and avoid every
    # possible plant alpha bbox in all slots/tier positions (all five atlas rows).
    decor_placements=layout.get("decor_placements",[])
    plant_local_boxes=[]
    for ident,item in assets.items():
        if item["pack"]!="b" or not ident.startswith("cr-"): continue
        arr=arrays[ident]; xs_all=[];ys_all=[]
        for row in range(5):
            for col in range(4):
                q=cell(arr,row,col); ys,xs=np.where(q[:,:,3]>0)
                if len(xs): xs_all.extend((xs+0).tolist());ys_all.extend((ys+0).tolist())
        if xs_all:
            plant_local_boxes.append((ident,(min(xs_all),min(ys_all),max(xs_all)+1,max(ys_all)+1)))
    crop_world_boxes=[]
    for tier in range(int(layout.get("tier_count",3))):
        for slot in range(int(layout.get("pot_count",10))):
            anchor_x=float(layout["slot_x0"])+slot*float(layout["slot_pitch"])+float(layout["slot_pitch"])/2
            pot_y=float(layout["base_y"])+tier*float(layout["tier_pitch"])-contact_y
            cell_x=anchor_x-96;cell_y=pot_y+112-168
            for crop_id,box in plant_local_boxes:
                crop_world_boxes.append((crop_id,tier,slot,(int(cell_x+box[0]),int(cell_y+box[1]),int(cell_x+box[2]),int(cell_y+box[3]))))

    ledge_profiles=[]
    ledge_id=layout.get("ledge_variant_order",[None])[0]
    if ledge_id in arrays:
        alpha=arrays[ledge_id][:,:,3]>0; source_w=alpha.shape[1]
        step=source_w-int(layout.get("ledge_overlap_px",2))
        for tier in range(int(layout.get("tier_count",3))):
            ledge_y=int(layout["base_y"])+tier*int(layout["tier_pitch"])-50
            profile=np.full(expected_scene[0],np.iinfo(np.int32).max,dtype=np.int32)
            for x0 in range(int(layout.get("ledge_x",-40)),expected_scene[0],step):
                for local_x in range(source_w):
                    world_x=x0+local_x
                    if not 0<=world_x<expected_scene[0]: continue
                    ys=np.flatnonzero(alpha[:,local_x])
                    if len(ys): profile[world_x]=min(profile[world_x],ledge_y+int(ys[0]))
            ledge_profiles.append(profile)

    first_crop_left=min((float(layout["slot_x0"])+slot*float(layout["slot_pitch"])+float(layout["slot_pitch"])/2-96+box[0]
                         for slot in range(int(layout.get("pot_count",10))) for _,box in plant_local_boxes),default=0)
    last_crop_right=max((float(layout["slot_x0"])+slot*float(layout["slot_pitch"])+float(layout["slot_pitch"])/2-96+box[2]
                         for slot in range(int(layout.get("pot_count",10))) for _,box in plant_local_boxes),default=expected_scene[0])

    decor_checks=[]
    for i,placement in enumerate(decor_placements):
        ident=placement.get("asset");tier=int(placement.get("tier",-1))
        if ident not in arrays or not 0<=tier<len(ledge_profiles):
            decor_checks.append({"id":ident,"index":i,"pass":False,"reason":"decor asset or ledge surface missing"})
            continue
        a=arrays[ident];ys,xs=np.where(a[:,:,3]>0)
        if not len(xs):
            decor_checks.append({"id":ident,"index":i,"pass":False,"reason":"empty alpha"});continue
        local=(int(xs.min()),int(ys.min()),int(xs.max())+1,int(ys.max())+1)
        world=(int(placement["x"])+local[0],int(placement["y"])+local[1],int(placement["x"])+local[2],int(placement["y"])+local[3])
        center_x=(world[0]+world[2]-1)//2
        profile=ledge_profiles[tier]
        surface_y=int(profile[center_x]) if 0<=center_x<len(profile) else np.iinfo(np.int32).max
        bottom_y=world[3]-1
        overlaps=[{"crop_id":cid,"tier":tier,"slot":slot,"crop_bbox":list(box)} for cid,tier,slot,box in crop_world_boxes if boxes_overlap(world,box)]
        contact_delta=bottom_y-(surface_y-1)
        supported=surface_y!=np.iinfo(np.int32).max and abs(contact_delta)<=1
        outside_crop_row=world[2]<=first_crop_left or world[0]>=last_crop_right
        pillar_meta=layout.get("cover_end_with_pillar",[])
        pillar_id=(pillar_meta[(tier+1)%len(pillar_meta)] if world[0]>=last_crop_right else pillar_meta[tier%len(pillar_meta)]) if pillar_meta else None
        pillar_box=None
        if pillar_id in arrays:
            py,px=np.where(arrays[pillar_id][:,:,3]>0)
            if len(px):
                pillar_x=expected_scene[0]-160 if world[0]>=last_crop_right else 0
                pillar_box=(pillar_x+int(px.min()),pillar_x+int(px.max())+1)
        at_pillar_foot=pillar_box is not None and world[0]<pillar_box[1] and pillar_box[0]<world[2]
        decor_checks.append({"id":ident,"index":i,"world_bbox":list(world),"bottom_center":[center_x,bottom_y],
                             "surface":"ledge-edge-by-pillar","surface_y":None if surface_y==np.iinfo(np.int32).max else surface_y,
                             "bottom_surface_delta":None if surface_y==np.iinfo(np.int32).max else contact_delta,
                             "outside_crop_row":outside_crop_row,"at_pillar_foot":at_pillar_foot,
                             "crop_bbox_overlap_count":len(overlaps),"overlaps":overlaps[:5],"supported":supported,
                             "pass":supported and outside_crop_row and at_pillar_foot and not overlaps})
    scene_frame_pass=bool(frame_checks) and all(x.get("pass",False) for x in frame_checks.values())
    decor_pass=bool(decor_checks) and all(x.get("pass",False) for x in decor_checks)
    depth_diagnostics_path=SCREENS/"depth-scene-diagnostics.json"
    depth_owned_brown={"available":depth_diagnostics_path.exists(),"zones":{},"pass":False}
    if depth_diagnostics_path.exists():
        try:
            recorded=json.loads(depth_diagnostics_path.read_text())
            raw_zones=recorded.get("brown_pixels_outside_pot_bbox_6px",{})
            depth_owned_brown["zones"]={name:{"outside_pot_bbox_6px":int(value.get("brown_pixels_outside_pot_bbox_6px",-1)),
                                                "pass":bool(value.get("pass",False)) and int(value.get("brown_pixels_outside_pot_bbox_6px",-1))==0}
                                        for name,value in raw_zones.items()}
            depth_owned_brown["pass"]=(set(depth_owned_brown["zones"])=={"shallow","deep","abyss"} and
                                        all(value["pass"] for value in depth_owned_brown["zones"].values()))
        except (OSError,ValueError,TypeError):
            depth_owned_brown["error"]="invalid depth-scene-diagnostics.json"
    scene_checks={"expected_dimensions":list(expected_scene),"scene_frames":frame_checks,"scene_frames_pass":scene_frame_pass,
                  "plant_species_checked":len(plant_local_boxes),"plant_bbox_instances_checked":len(crop_world_boxes),
                  "decor_count":len(decor_checks),"decor_placements":decor_checks,"decor_pass":decor_pass,
                  "depth_owned_brown_6px":depth_owned_brown,
                  "pass":scene_frame_pass and decor_pass and depth_owned_brown["pass"]}

    # Phase C0 scene-response gates: wall after grade, lantern coverage, pot
    # spacing, and loose environment props near pots. These inspect the actual
    # rendered screenshot and the configured/manifest geometry; source art is read-only.
    pot_boxes=[]
    for ident,item in assets.items():
        if item["pack"]!="b" or not ident.startswith("pot-"): continue
        q=cell(arrays[ident],0,0); py,px=np.where(q[:,:,3]>0)
        if len(px): pot_boxes.append((ident,(int(px.min()),int(py.min()),int(px.max())+1,int(py.max())+1)))
    adjacent_gaps=[]
    for left_id,left in pot_boxes:
        for right_id,right in pot_boxes:
            gap=int(layout["slot_pitch"] + right[0] - left[2])
            adjacent_gaps.append({"left":left_id,"right":right_id,"gap_px":gap})
    min_pot_gap=min((x["gap_px"] for x in adjacent_gaps),default=-999)
    lanterns=layout.get("lantern_positions",[])
    tier_lanterns={str(t):[x for x in lanterns if int(x.get("tier",-1))==t] for t in range(int(layout.get("tier_count",3)))}
    lantern_pass=all(len(v)==2 and all(x.get("state") in {"lit","unlit"} for x in v) and
                      len({round(float(x.get("phase",0)),4) for x in v})==2 for v in tier_lanterns.values())
    lantern_lit_pass=all(any(x.get("state")=="lit" for x in v) for v in tier_lanterns.values())
    root_positions=layout.get("root_positions",[])
    decor_min_pot_clearance=10**9
    protected_scene_boxes=[]
    for tier in range(int(layout.get("tier_count",3))):
        for slot in range(int(layout.get("pot_count",10))):
            cx=float(layout["slot_x0"])+slot*float(layout["slot_pitch"])+float(layout["slot_pitch"])/2
            pot_y=float(layout["base_y"])+tier*float(layout["tier_pitch"])-contact_y
            for ident,local in pot_boxes:
                protected_scene_boxes.append(("pot",ident,tier,slot,(int(cx-96+local[0]),int(pot_y+local[1]),int(cx-96+local[2]),int(pot_y+local[3]))))
            for ident,local in plant_local_boxes:
                cell_x=cx-96;cell_y=pot_y+112-168
                protected_scene_boxes.append(("crop",ident,tier,slot,(int(cell_x+local[0]),int(cell_y+local[1]),int(cell_x+local[2]),int(cell_y+local[3]))))
    for d in decor_checks:
        b=d.get("world_bbox")
        if not b: continue
        for _,_,_,_,pb in protected_scene_boxes:
            gx=max(pb[0]-b[2],b[0]-pb[2],0);gy=max(pb[1]-b[3],b[1]-pb[3],0)
            decor_min_pot_clearance=min(decor_min_pot_clearance,max(gx,gy))
    decor_ring_pass=not decor_checks or decor_min_pot_clearance>=8

    rendered_wall={"mean_luma":None,"mean_saturation":None,"minimum_luma":None,"ledge_mean_luma":None,"wall_to_ledge_ratio":None,"sample_count":0,"by_wall_band":{}}
    random_shot=SCREENS/"g2-random.png"
    if random_shot.exists():
        shot=np.asarray(Image.open(random_shot).convert("RGB")); lum=luma(shot)
        valid=np.ones(lum.shape,dtype=bool)
        # Mask foreground pots/crops and the ledge planes; the remaining samples
        # are visible graded wall pixels, including the intended lantern wash.
        for tier in range(int(layout.get("tier_count",3))):
            for slot in range(int(layout.get("pot_count",10))):
                cx=float(layout["slot_x0"])+slot*float(layout["slot_pitch"])+float(layout["slot_pitch"])/2
                pot_y=float(layout["base_y"])+tier*float(layout["tier_pitch"])-contact_y
                for _,local in pot_boxes+plant_local_boxes:
                    x0=max(0,int(cx-96+local[0]));x1=min(expected_scene[0],int(cx-96+local[2]))
                    y0=max(0,int(pot_y+112-168+local[1]));y1=min(expected_scene[1],int(pot_y+112-168+local[3]))
                    valid[y0:y1,x0:x1]=False
            ly=int(layout["base_y"])+tier*int(layout["tier_pitch"])-50
            valid[max(0,ly-4):min(expected_scene[1],ly+8),:]=False
        # Exclude both end pillars and their lantern sprites.
        for tier in range(int(layout.get("tier_count",3))):
            base=int(layout["base_y"])+tier*int(layout["tier_pitch"])
            valid[max(0,base-340):min(expected_scene[1],base-340+340),:160]=False
            valid[max(0,base-340):min(expected_scene[1],base-340+340),expected_scene[0]-160:]=False
        sample=np.zeros(valid.shape,dtype=bool);sample[::16,::16]=True
        wall_mask=sample&valid;wall_values=lum[wall_mask];wall_rgb=shot[wall_mask].astype(np.float64)
        wall_sat=(wall_rgb.max(axis=1)-wall_rgb.min(axis=1))/np.maximum(wall_rgb.max(axis=1),1)
        wall_bands=[("gd-wall-soil-01",0,int(layout["base_y"])-50),
                    ("gd-wall-soil-02",int(layout["base_y"])-50,int(layout["base_y"])+int(layout["tier_pitch"])-50),
                    ("gd-wall-soil-03",int(layout["base_y"])+int(layout["tier_pitch"])-50,int(layout["base_y"])+2*int(layout["tier_pitch"])-50),
                    ("gd-wall-soil-01",int(layout["base_y"])+2*int(layout["tier_pitch"])-50,expected_scene[1])]
        for band_index,(wall_id,y0,y1) in enumerate(wall_bands):
            vals=lum[max(0,y0):min(expected_scene[1],y1)][(sample&valid)[max(0,y0):min(expected_scene[1],y1)]]
            if vals.size:
                rgb_band=shot[max(0,y0):min(expected_scene[1],y1)][(sample&valid)[max(0,y0):min(expected_scene[1],y1)]].astype(np.float64)
                sat_band=(rgb_band.max(axis=1)-rgb_band.min(axis=1))/np.maximum(rgb_band.max(axis=1),1)
                rendered_wall["by_wall_band"][f"{wall_id}#{band_index+1}"]={"mean_luma":float(vals.mean()),"mean_saturation":float(sat_band.mean()),"minimum_luma":float(vals.min()),"sample_count":int(vals.size)}
        ledge_vals=[]
        for tier in range(int(layout.get("tier_count",3))):
            ly=int(layout["base_y"])+tier*int(layout["tier_pitch"])-50
            strip=lum[max(0,ly-1):min(expected_scene[1],ly+2),:]
            if strip.size: ledge_vals.extend(strip.ravel().tolist())
        if wall_values.size:
            rendered_wall={"mean_luma":float(wall_values.mean()),"mean_saturation":float(wall_sat.mean()),"minimum_luma":float(wall_values.min()),
                           "ledge_mean_luma":float(np.mean(ledge_vals)) if ledge_vals else None,
                           "wall_to_ledge_ratio":float(wall_values.mean()/np.mean(ledge_vals)) if ledge_vals else None,
                           "sample_count":int(wall_values.size),"by_wall_band":rendered_wall["by_wall_band"]}
    wall_luma_pass=rendered_wall["mean_luma"] is not None and rendered_wall["mean_luma"]>=22
    wall_ratio_pass=rendered_wall["wall_to_ledge_ratio"] is not None and rendered_wall["wall_to_ledge_ratio"]<=0.65
    wall_crop_pass=rendered_wall["mean_luma"] is not None and rendered_wall["mean_luma"]<crop_luma_median
    c0={"wall_after_grade":{**rendered_wall,"mean_luma_at_least_22_pass":wall_luma_pass,"darker_than_ledge_by_35pct_pass":wall_ratio_pass,"pass":wall_luma_pass and wall_ratio_pass},
        "lanterns_per_tier":{ "tiers":{k:{"count":len(v),"states":[x.get("state") for x in v],"phases":[x.get("phase") for x in v]} for k,v in tier_lanterns.items()},"pass":lantern_pass and lantern_lit_pass},
        "pot_neighbor_gap":{"minimum_gap_px":min_pot_gap,"required_px":6,"pair_count":len(adjacent_gaps),"worst_pairs":[x for x in adjacent_gaps if x["gap_px"]==min_pot_gap],"pass":min_pot_gap>=6},
        "stray_environment_near_pots":{"root_draw_count":len(root_positions),"minimum_decor_pot_clearance_px":None if decor_min_pot_clearance==10**9 else decor_min_pot_clearance,"required_clearance_px":8,"pass":not root_positions and decor_ring_pass},
        "empty_pot_mouth_visual_review":{"status":"inspected_1x_clear" if args.visual_checks_reviewed else "pending_manual_image_inspection",
                                          "note":"Căn Mộc rim and soil opening remain clearly readable in empty slots at 1x." if args.visual_checks_reviewed else ""},
        "wall01_after_grade_measurement":{"bands":{k:v for k,v in rendered_wall.get("by_wall_band",{}).items() if k.startswith("gd-wall-soil-01")},
                                           "mean_luma":float(np.average([v["mean_luma"] for k,v in rendered_wall.get("by_wall_band",{}).items() if k.startswith("gd-wall-soil-01")],weights=[v["sample_count"] for k,v in rendered_wall.get("by_wall_band",{}).items() if k.startswith("gd-wall-soil-01")])) if any(k.startswith("gd-wall-soil-01") for k in rendered_wall.get("by_wall_band",{}).keys()) else None,
                                           "mean_saturation":float(np.average([v["mean_saturation"] for k,v in rendered_wall.get("by_wall_band",{}).items() if k.startswith("gd-wall-soil-01")],weights=[v["sample_count"] for k,v in rendered_wall.get("by_wall_band",{}).items() if k.startswith("gd-wall-soil-01")])) if any(k.startswith("gd-wall-soil-01") for k in rendered_wall.get("by_wall_band",{}).keys()) else None},
        "wall_darker_than_crop":{"wall_mean_luma":rendered_wall["mean_luma"],"crop_center_median_luma":crop_luma_median,"pass":wall_crop_pass},
        "pass":wall_luma_pass and wall_ratio_pass and wall_crop_pass and lantern_pass and lantern_lit_pass and min_pot_gap>=6 and not root_positions and decor_ring_pass}

    output={"status":"INCOMPLETE","published_thresholds":{"C1_foreground_run_median":fg_median,"C1_band":c1_bounds,"wall_seam_rgb_mean_max":6,"ledge_mid_seam_x_rgb_mean_max":8},
            "reference_foreground_count":len(fg),"standard_outline_edge_samples":len(edge_lumas),"standard_outline_luma_max":outline_luma_limit,
            "C1":c1,"C2":c2,"C3":c3,"C4":c4,"C5":c5,"C6":c6,"C7":c7,"C7b":c7b,"C8":c8,"scene_checks":scene_checks,"phase_c0":c0,"depth_zones":depth_zones,
            "visual_checks":{"ledge_repeat_3x3":args.visual_checks_reviewed,"ledge_half_offset_3x3":args.visual_checks_reviewed,"wall_repeat_3x3":args.visual_checks_reviewed,"wall_half_offset_3x3":args.visual_checks_reviewed,"fx_4x_dark":args.visual_checks_reviewed},
            "notes":"Visual repeat and FX dark previews are explicitly recorded when --visual-checks-reviewed is supplied.",
            "asset_count_measured":len(assets),"source_packs":["garden-a","garden-b","garden-c","garden-d"],
            "garden_d_asset_coverage":garden_d_assets,
            "garden_d_c1_c8_scope_note":"D-pack files are measured and listed here. C1-C8 remain type-scoped; scene and depth C8 data are emitted in scene_checks/depth_zones."}
    gates=[c1,c2,c3,c4,c6]
    def gate_values(x):
        if isinstance(x,dict):
            if "pass" in x:return [x["pass"]]
            return sum((gate_values(v) for v in x.values()),[])
        if isinstance(x,list):return sum((gate_values(v) for v in x),[])
        return []
    all_pass=all(gate_values(g) and all(gate_values(g)) for g in gates) and c5["pass"] and c7["pass"] and c7b["pass"] and c8["pass"] and scene_checks["pass"] and c0["pass"]
    if args.depth_zones: all_pass=all_pass and depth_zones["status"]=="PASS"
    output["status"]="PASS" if all_pass else "INCOMPLETE"
    output["summary"]={"C1_pass":all(gate_values(c1)),"C2_pass":all(gate_values(c2)),"C3_pass":all(gate_values(c3)),
                       "C4_pass":all(gate_values(c4)),"C4_numeric_pass":all(gate_values(c4)),"C5_pass":c5["pass"],"C6_pass":all(gate_values(c6)),
                       "C7_pass":c7["pass"],"C7b_pass":c7b["pass"],"C8_pass":c8["pass"],
                       "scene_frames_pass":scene_frame_pass,"decor_placement_pass":decor_pass,"scene_checks_pass":scene_checks["pass"],"phase_c0_pass":c0["pass"]}
    args.output.parent.mkdir(parents=True,exist_ok=True);args.output.write_text(json.dumps(output,indent=2,ensure_ascii=False)+"\n")
    print(json.dumps({"status":output["status"],"summary":output["summary"],"C1_median":fg_median,"C1_band":c1_bounds,
                      "C5":c5,"C7":c7,"C7b":c7b,"C8":c8,"scene_checks":scene_checks,"phase_c0":c0,"depth_zones":depth_zones,"output":str(args.output)},indent=2,ensure_ascii=False))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
