#!/usr/bin/env python3
"""Cài art vùng Lv25+ vào client (đảo, lăng mộ, địa đạo, tàu, di tích, tinh không, bốn tháp, bang hội).

    python3 tools/p01/install_region_art2.py [nightmare tomb …]

Nguồn: kit đã duyệt `batch-11-*`, `batch-04` (tàu); bản Codex Claude duyệt 2026-12-24 ở `batch-20-regions` (tháp, mê cung, bang hội, mốc tàu);
sàn/vách/bờ vẽ bằng code (tools/art-gen/floors/kits8.py) ở `region-floors`. Vật cao hơn cỡ dùng trong game được thu về đúng 128 px/ô khi
cài (ảnh gốc giữ nguyên); gốc đặt vật luôn là giữa-đáy phần nhìn thấy.
"""
from __future__ import annotations

import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
SRC = ROOT / "art/src/hd2d"
OUT = ROOT / "apps/client/public/hd2d"
B20 = "batch-20-regions"

# vùng → (thư mục nguồn, tiền tố id, {đuôi id: chiều cao trong game (ô) hoặc None = giữ cỡ})
def n(prefix, *ids, h=None):
    return {f"{prefix}-{i:02d}": h for i in ids}

KIT = {
    "nightmare": ("batch-11-nightmare", "nightmare", {**n("prop", 1, 2, 3, h=.95), **n("prop", 4, 5, 6, h=3.4), **n("prop", 7, 8, 9, h=1.6), "prop-11": 1.0, "prop-12": 1.9,
        "camp-tent": 2.2, "campfire": None, "wisp-lantern": None, "portal-active": 2.9, "backdrop-far": None, "backdrop-far-02": None, "backdrop-mid": None, "backdrop-near": None,
        **n("decal", 1, 2, 3, 4, 5, 6, 7, 8, 11, 12)}),
    "tomb": ("batch-11-tomb", "tomb", {k: None for k in """arch-gate bat-roost-arch broken-column-short broken-stairs carved-seal-disc collapsed-burial-arch cracked-clay-jar
        cracked-pillar dead-thorn-bush dead-tree-stump effigy-coffin-lid expedition-crate gravestone-01 gravestone-02 guardian-statue-head lantern-post map-dry-sapling map-orange-blooms
        memorial-plinth offering-altar offering-bowl open-sarcophagus-shell portal-active root-reliquary rooted-urn rubble-barrier sandstone-boulder sarcophagus-01 sealed-coffer sealed-urn
        sand-buried-marker spirit-brazier necropolis-wall-far necropolis-wall-mid necropolis-wall-near decal-bone-fragments decal-cracked-earth decal-gravel-trail decal-moss-seam
        decal-ochre-dust decal-rune-dust decal-sand-ripple decal-slate-chips decal-thorn-litter""".split()}),
    "crossroads": ("batch-11-crossroads", "crossroads", {**n("prop", 1, 2, 3, 4), **n("prop", 8, 9, 10, 11, 12, 13), "prop-14": 1.5, "prop-15": 3.0, "prop-17": 3.2,
        "portal-active": 3.0, "backdrop-far-01": None, "backdrop-far-02": None, "backdrop-mid": None, "backdrop-near": None, **n("decal", 1, 2, 3, 4, 5, 6, 7, 9, 11, 12)}),
    "ancient": ("batch-11-ancient", "ancient", {"prop-01": 2.6, "prop-02": 2.9, "prop-03": 2.9, "prop-04": 2.9, **n("prop", 5, 6, 7, h=2.3), "prop-08": 1.9, "prop-09": 1.1, "prop-10": 1.5, "prop-11": 1.1,
        "prop-12": 1.9, "prop-13": 3.0, "prop-14": 1.7, "prop-15": 2.6, "prop-16": 1.6, "prop-17": .95, "prop-18": 1.5, "portal-active": 2.9, "backdrop-far-01": None, "backdrop-mid": None,
        "backdrop-near": None, **n("decal", 1, 2, 3, 4, 5, 6, 7, 8, 9, 11, 12)}),
    "astral": ("batch-11-astral", "astral", {"prop-01": 3.9, "prop-02": 4.1, "prop-03": 3.9, "prop-04": 4.6, "prop-05": 1.9, "prop-06": 2.2, "prop-07": 1.3, "prop-08": 2.1, "prop-09": 2.3, "prop-10": 1.6,
        "prop-11": 1.1, "prop-12": 2.3, "portal-active": 2.7, "backdrop-far-01": None, "backdrop-far-02": None, "backdrop-far-03": None, "backdrop-far": None, "backdrop-mid": None,
        **n("decal", 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 12)}),
    "ship": ("batch-04-octopath", "", {"cannon": 1.3, "helm-wheel": 1.6, "mast-trunk": 2.9, "pirate-flag": None, "rope-coil": None, "rum-barrel": None, "sail-cloth": None, "storm-lantern": None,
        "ship-deck-tile": None, "teleport-pillar-high": 2.0, "ship-hull-backdrop": None}),
    "castle": ("batch-11-ghost_castle", "ghost_castle", {"prop-01": 2.7, "prop-02": 2.8, "prop-03": 3.3, "prop-04": 2.0, "prop-05": 2.0, "prop-06": 1.7, "prop-07": 1.8, "prop-08": 2.2,
        **n("prop", 9, 10, 11, h=3.3), "prop-12": 1.4, "portal-active": 2.9, "backdrop-far-01": None, "backdrop-mid-01": None, "backdrop-near-01": None, **n("decal", 1, 2, 3, 5, 6, 7, 8, 9, 10, 11, 12)}),
    "worldtree": ("batch-11-world_tree", "world_tree", {"prop-01": 1.8, "prop-02": 2.3, "prop-03": .95, "prop-04": 1.2, "prop-05": 1.5, "prop-06": 1.3, "prop-07": 2.1, "prop-08": .8, "prop-09": 2.9,
        "prop-11": 2.6, "prop-12": .5, "portal-active": 2.8, "backdrop-far-01": None, "backdrop-far-02": None, "backdrop-mid": None, "backdrop-near": None, **n("decal", 1, 3, 5, 7, 8, 9, 10, 11, 12)}),
    "tower": (B20, "tower", {"prop-01": 1.6, "prop-02": 3.0, "prop-03": 1.5, "prop-04": 1.2, "prop-06": 1.4, "prop-07": 2.1, "prop-08": 1.9, "prop-09": 2.3, "prop-10": 1.7, "portal-active": 2.9,
        "backdrop-far-01": None, "backdrop-far": None, "backdrop-mid": None, "backdrop-near": None, **n("decal", 1, 3, 4, 5, 7, 9, 10, 12)}),
    "maze": (B20, "maze", {"prop-01": 1.5, "prop-02": 2.5, "prop-04": 1.0, "prop-05": 2.6, "prop-06": 1.7, "prop-07": 2.4, "prop-08": 1.5, "prop-09": 1.7, "prop-10": 1.9, "portal-active": 2.8,
        "prop-03": 3.3, "backdrop-far-01": None, "backdrop-far": None, "backdrop-mid": None, "backdrop-near": None, **n("decal", 1, 2, 5, 7, 8, 9, 11, 12)}),
    "guild": (B20, "guild", {"prop-01": 2.0, "prop-02": 4.0, "prop-03": 3.6, "prop-04": 2.2, "prop-05": 2.1, "prop-06": 1.2, "prop-07": 1.8, "prop-08": 1.05, "prop-09": 1.15, "prop-10": 1.35, "prop-11": 1.0,
        "prop-12": 1.2, "prop-13": 1.45, "prop-14": 1.3, "prop-15": 2.1, "prop-16": 1.1, "portal-active": 2.8, "backdrop-far-01": None, "backdrop-far": None, "backdrop-mid": None, **n("decal", 1, 3, 5, 9, 11, 12)}),
    "colosseum": (B20, "", {**{f"battlefield-{k}": v for k, v in {"prop-01": 2.9, "prop-02": 3.0, "prop-03": 2.5, "prop-04": 2.8, "prop-05": 2.7, "prop-06": 2.9, "prop-07": 2.3, "prop-08": 2.6, "prop-09": 2.6, "prop-12": 1.9,
        "backdrop-far-01": None, "backdrop-mid": None, "backdrop-near": None, **n("decal", 1, 7, 10, 11, 12)}.items()}, **{f"arena2-{k}": v for k, v in {"prop-01": 2.2, "prop-02": 2.9, "prop-03": 1.5, "prop-04": 1.8, "prop-05": 1.8,
        "portal-active": 2.9, "backdrop-mid": None, "decal-01": None}.items()}, "chaos_arena_main_field-landmark-01": 2.7, "team_arena_main_field-landmark-01": 2.8}),
    "dungeon": (B20, "dungeon", {"prop-01": 1.6, "prop-02": 1.2, "prop-03": 1.6, "prop-04": 1.6, "prop-08": 1.6, "prop-09": 1.5, "portal-active": 2.8, "backdrop-far-01": None, "backdrop-far": None, "backdrop-mid": None, **n("decal", 1, 2, 3, 6, 7, 8, 11)}),
    "maya": (B20, "maya", {"prop-01": 2.4, "prop-02": 2.8, "prop-03": 2.7, "prop-04": 2.8, "prop-05": 2.4, "prop-06": 2.1, "prop-07": .9, "prop-09": 3.0, "prop-10": 2.6, "prop-11": 3.0, "portal-active": 3.0, "backdrop-far": None,
        "backdrop-mid": None, "backdrop-near": None, **n("decal", 1, 3, 4, 6, 7, 8, 10, 12)}),
    "pasture": (B20, "minigame", {"prop-01": 1.1, "prop-02": 1.6, "prop-03": .7, "prop-04": .85, "prop-05": 3.0, "prop-06": 2.3, "prop-07": 1.8, "prop-08": 1.8, "prop-09": 3.0, "prop-12": 1.1, "backdrop-far-01": None, "backdrop-far": None,
        "backdrop-mid": None, "backdrop-near": None, **n("decal", 1, 2, 3, 4, 5, 6, 9, 11)}),
}
# Mốc riêng từng map: (thư mục, id nguồn, chiều cao).
MARKS = {
    "nightmare": [("batch-11-nightmare", f"nightmare_island_{x}", h) for x, h in (("survivor_camp-landmark-01", None), ("survivor_camp-landmark-02", None), ("east_magic_island-landmark-01", None), ("ruins-landmark-01", None),
                  ("resentment_path-landmark-01", None), ("despair_land-landmark-01", None), ("disaster_gate-landmark-01", None))],
    "crossroads": [("batch-11-crossroads", "crossroads_unnamed_area_02-landmark-01", None), (B20, "crossroads-moss-stele", None)],
    "ancient": [("batch-11-ancient", "ancient_ruins_unnamed_area_01-landmark-01", 2.8)],
    "ship": [(B20, "middle_corridor_main_hall-landmark-01", 2.1)],
    "castle": [("batch-11-ghost_castle", "ghost_castle_deep_woods-landmark-01", 1.6), ("batch-11-ghost_castle", "ghost_castle_gate-landmark-01", 1.6)],
    "worldtree": [("batch-11-world_tree", "world_tree_gate-landmark-01", 1.9), ("batch-11-world_tree", "world_tree_gate-landmark-02", 1.3), ("batch-11-world_tree", "world_tree_secret_chamber-landmark-01", 3.9)],
    "tower": [(B20, "tower_region_deep_woods-landmark-01", 3.0), (B20, "tower_region_main_tower-landmark-01", 3.0), (B20, "tower_region_secret_floor-landmark-01", 2.3)],
    "maze": [(B20, "immortal_maze_floor-landmark-01", 2.5), (B20, "immortal_maze_secret_floor-landmark-01", 2.7)],
    "dungeon": [(B20, "dungeon_floor_01-landmark-01", 1.7)],
    "maya": [(B20, "maya_floor_01-landmark-01", 2.6)],
    "pasture": [(B20, "wolf_sheep_sheep_house-landmark-01", 3.2), (B20, "wolf_sheep_wolf_house-landmark-01", 3.2)],
    "guild": [(B20, f"guild_{x}-landmark-01", 3.0) for x in ("battlefield_main_field", "barracks", "fortress", "pet_stable", "shop", "treasury", "warehouse")],
}
R5 = "batch-05-octopath"
NPCS = {
    "nightmare": {"night_pavel": 1, "night_quinn": 2, "night_rhea": 3, "night_soren": 4, "night_talia": 5, "night_ulric": 6, "night_vesna": "walker-traveller"},
    "tomb": {"tomb_wren": 1, "tomb_xan": 2, "tomb_yara": 3, "tomb_zora": 4, "tomb_alder": 5, "tomb_bram": 6, "tomb_cora": "walker-elder", "tomb_dov": "walker-guard"},
    "crossroads": {"cross_elric": 1, "cross_fara": 2, "cross_gwen": 3, "cross_hale": 4, "cross_ines": 5},
    "astral": {"astral_joss": 1, "astral_kira": 2, "astral_lars": 3, "astral_mara": 4},
    "ancient": {"ancient_neth": 1, "ancient_olin": 2, "ancient_perrin": 3, "ancient_rue": 4, "ancient_sable": 5},
    "castle": {"ghost_tove": 1, "ghost_una": 2},
    "worldtree": {"tree_vik": 1, "tree_willa": 2},
    "tower": {"tower_yves": 1, "tower_zane": 2, "tower_aria": 3},
    "maze": {"maze_bex": "walker-guard", "maze_cleo": "walker-traveller", "maze_dune": "walker-elder"},
    "ship": {"ship_captain": "ship_captain", "ship_pillar": "ship_pillar", "ship_healer": "ship_healer", "ship_skill": "ship_skill", "ship_shop": "ship_shop", "ship_free": "ship_free", "ship_smith": "walker-guard"},
}
FACES = {"ground": 4, "path": 4, "slab": 4, "cliff": 2, "bank": 1}


# Khóm cỏ–đá nhỏ và tảng đá: lấy khóm đã cắt cho Mỏm Đá Gió, đổi sang bảng màu đá/cỏ của từng vùng (cùng bảng với kits8.py).
TINTS = {
    "nightmare": ("40364a 5e5068 7d6d87 9e8fa5 bcb0bf", "4b5a34 6c7d48 8f9f60 b1bd80"), "tomb": ("4b4a42 6a695d 8b8a7a acab98 c9c7b4", "55602f 78854a 9ba768 bdc68b"),
    "crossroads": ("26414f 3a5f6f 53808e 75a1ab 9dc0c5", "2f6a4c 4b8f66 71b283 9ed2a5"), "ancient": ("3f5546 5f7a64 849c82 a9bd9f cbd8bd", "4c7038 6b9450 8fb46d b5d292"),
    "astral": ("4e4468 6c608a 8d81ab afa5c9 cfc8e0", "6a5a9a 8c7cbc ae9fd6 d0c6ec"), "castle": ("34404f 4e5d6d 6c7d8c 8f9eaa b4bfc6", "4a5a48 69795f 8b9a7c aeb99c"),
    "worldtree": ("5a4a2c 806c44 a69264 c8b688 e2d6b0", "3f7026 5f9638 86bb54 b4dc80"), "tower": ("5c5a48 7f7d66 a3a187 c2c0a6 dedcc6", "4a7d2a 6ca33c 94c85a c2e688"),
    "maze": ("4c4358 6b5f7a 8c7f9b ada1b9 cdc4d5", "8f8468 b3a88a d2c8ac eae3cc"), "guild": ("6e6450 938770 b5a98f d1c7ae e8e1cd", "5a7a34 7c9f4b a0bf68 c5db90"),
    "colosseum": ("6a6072 8b8094 aea3b5 ccc3d0 e6dfe6", "8a7f5a ada178 cdc299 e7dfbd"), "dungeon": ("5f5a44 827b5f a59d7d c4bd9c dfd9bd", "6a7a38 8b9b50 adbb70 cdd998"),
    "maya": ("3f4c36 596848 78885f 98a77e b9c5a0", "3f6e2c 5c913f 7fb45b a9d583"),
}


def save(im: Image.Image, dst: Path) -> None:
    """Ghi PNG bảng màu khi ảnh có ≤256 màu (không mất gì, nhẹ hơn vài lần); nhiều màu hơn thì giữ RGBA."""
    a = np.array(im.convert("RGBA"))
    a[a[..., 3] == 0] = 0
    flat = a.reshape(-1, 4).copy().view("<u4")[:, 0]
    cols, idx = np.unique(flat, return_inverse=True)
    if len(cols) > 256:
        Image.fromarray(a).save(dst)
        return
    rgba = cols.astype("<u4").view("u1").reshape(-1, 4)
    p = Image.fromarray(idx.reshape(a.shape[:2]).astype("uint8"), "P")
    p.putpalette(rgba[:, :3].tobytes())
    p.save(dst, transparency=bytes(rgba[:, 3]))


def tinted(src: Path, rock: str, moss: str) -> Image.Image:
    a = np.array(Image.open(src).convert("RGBA")).astype(int)
    rgb, al = a[..., :3], a[..., 3]
    luma = rgb @ np.array([.299, .587, .114])
    grass = (rgb[..., 1] - rgb[..., 2]) > 22  # cỏ khô ngả vàng, đá trung tính
    out = np.zeros_like(a).astype("uint8")
    for mask, ramp in ((~grass, rock), (grass, moss)):
        c = np.array([[int(h[i:i + 2], 16) for i in (0, 2, 4)] for h in ramp.split()])
        c = np.vstack([c[0] * .5, c]).astype(int)
        if (mask & (al > 0)).any():
            lo, hi = np.percentile(luma[mask & (al > 0)], (4, 97))
            k = np.clip(((luma - lo) / max(hi - lo, 1) * len(c)).astype(int), 0, len(c) - 1)
            out[mask, :3] = c[k][mask]
    out[..., 3] = np.where(al > 40, 255, 0)
    return Image.fromarray(out)


def main() -> None:
    path = OUT / "assets.json"
    assets = json.loads(path.read_text())
    meta: dict[str, dict] = {}
    for d in {v[0] for v in KIT.values()}:
        f = SRC / d / "manifest.json"
        if f.exists():
            m = json.loads(f.read_text())
            a = m.get("assets", m)
            meta |= {x["id"]: x for x in (a if isinstance(a, list) else a.values()) if isinstance(x, dict) and "id" in x}

    def add(aid: str, src: Path, h: float | None):
        mt = meta.get(aid) or meta.get(src.parent.name) or {}
        frames = mt.get("frames") or (4 if aid in ("maze-prop-04",) else 1)
        if src.exists():
            im = Image.open(src).convert("RGBA")
        else:  # kit giao từng khung rời: ghép thành dải ngang
            fs = [Image.open(p).convert("RGBA") for p in sorted(src.parent.parent.glob(f"{aid}-frame-*/final.png"))]
            assert fs, f"thiếu art {src}"
            frames = len(fs)
            im = Image.new("RGBA", (fs[0].width * frames, fs[0].height))
            for i, f in enumerate(fs):
                im.paste(f, (i * f.width, 0))
        tile = "backdrop" in aid or "necropolis" in aid or aid.endswith("-tile")
        decal = "decal" in aid
        if not tile:
            a = np.array(im)
            if frames == 1:
                x0, y0, x1, y1 = Image.fromarray(np.where(a[..., 3] > 40, 255, 0).astype("uint8")).getbbox()
                im = im.crop((x0, y0, x1, y1))
            else:  # khung ngang: chỉ cắt trên/dưới
                rows = np.where((a[..., 3] > 40).any(1))[0]
                im = im.crop((0, int(rows[0]), im.width, int(rows[-1]) + 1))
            if h and im.height > h * 128 * 1.04:
                k = h * 128 / im.height
                fw = max(1, round(im.width / frames * k))
                a = np.array(im).astype("float32")
                al = a[..., 3:] / 255
                pm = Image.merge("RGBA", [Image.fromarray(c) for c in np.moveaxis(np.concatenate([a[..., :3] * al, a[..., 3:]], -1).round().astype("uint8"), -1, 0)])
                b = np.array(pm.resize((fw * frames, round(im.height * k)), Image.BOX)).astype("float32")
                on = b[..., 3] > 118
                rgb = np.where(on[..., None], np.clip(b[..., :3] / np.maximum(b[..., 3:] / 255, .01), 0, 255), 0)
                q = Image.fromarray(rgb.astype("uint8")).quantize(48, dither=Image.Dither.NONE).convert("RGB")
                im = Image.merge("RGBA", (*q.split(), Image.fromarray((on * 255).astype("uint8"))))
            if decal:  # mảnh vụn trên sàn: nâng tông trầm, trong game khỏi thành vệt đen
                a = np.array(im).astype(float)
                a[..., :3] = 255 * (a[..., :3] / 255) ** .68
                im = Image.fromarray(a.astype("uint8"))
            # lề 4 px trong suốt cho lọc mép
            pad = Image.new("RGBA", (im.width + (8 if frames == 1 else 0), im.height + 8))
            pad.paste(im, (4 if frames == 1 else 0, 4))
            im = pad
        save(im, OUT / f"{aid}.png")
        w, hh = im.size
        piv = [w / 2, hh / 2] if decal else [w / frames / 2, hh - 4] if not tile else [w / 2, hh]
        assets[aid] = {"category": "decal" if decal else "backdrop" if tile else "prop", "px": [w, hh], "pivot_px": piv, "frames": frames, "fps": mt.get("fps") or (5 if frames > 1 else None),
                       "sway": aid in ("tower-prop-03", "world_tree-prop-04", "world_tree-prop-05", "world_tree-prop-06", "map-orange-blooms", "tomb-map-orange-blooms"), "tileable": "xy" if aid.endswith("-tile") else "x" if tile else None,
                       "world": [w / frames / 128, hh / 128]}

    def plain(aid, src, cat, m):
        save(Image.open(src), OUT / f"{aid}.png")
        assets[aid] = {"category": cat, "px": list(Image.open(src).size), "pivot_px": [96, 184], "frames": 1, "fps": None, "sway": False, "tileable": None, "world": [1.5, 1.5], **m}

    for r in sys.argv[1:] or list(KIT):
        d, pre, ids = KIT[r]
        for k, h in ids.items():
            aid = f"{pre}-{k}" if pre else k
            add(aid, SRC / d / aid / "final.png", h)
        for md, aid, h in MARKS.get(r, []):
            add(aid, SRC / md / aid / "final.png", h)
        if r not in ("ship", "pasture"):  # đồng cỏ Lang Dương dùng chung sàn đất bang hội
            for f, h in FACES.items():
                src = SRC / "region-floors" / f"{r}-{f}" / "final.png"
                plain(f"{r}-{f}", src, "floor", {"tileable": "xy" if h == 4 else "x", "world": [4, h], "pivot_px": [256, h * 64]})
        if r in TINTS:
            for name, base in (("tuft-01", "windrock-tuft-03"), ("tuft-02", "windrock-tuft-05"), ("tuft-03", "windrock-tuft-06"), ("rock-01", "windrock-boulder-snow-02"), ("rock-02", "windrock-tuft-01")):
                im = tinted(OUT / f"{base}.png", *TINTS[r])
                if name == "rock-01":
                    im = im.resize((round(im.width * .8), round(im.height * .8)), Image.NEAREST)
                save(im, OUT / f"{r}-{name}.png")
                y = np.where(np.array(im)[..., 3].any(1))[0][-1] + 1
                assets[f"{r}-{name}"] = {"category": "prop", "px": list(im.size), "pivot_px": [im.width / 2, int(y)], "frames": 1, "fps": None, "sway": False, "tileable": None, "world": [im.width / 128, im.height / 128]}
        for i, s in NPCS.get(r, {}).items():
            g = {"nightmare": "nightmare", "tomb": "tomb", "crossroads": "crossroads", "astral": "astral", "ancient": "ancient", "castle": "ghost", "worldtree": "tree", "tower": "tower"}.get(r)
            src = OUT / f"{s}.png" if str(s).startswith("walker") else SRC / R5 / (f"npc-{g}_{s:02d}" if isinstance(s, int) else f"npc-{s}") / "final.png"
            plain(f"npc-{i}", src, "npc", {})
    path.write_text(json.dumps(assets, ensure_ascii=False, indent=1) + "\n")
    print(f"assets.json: {len(assets)} asset")


if __name__ == "__main__":
    main()
