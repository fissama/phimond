#!/usr/bin/env python3
"""Cài art vùng Bãi biển + Sa Mạc + Mỏm Đá Gió vào client: chép PNG → apps/client/public/hd2d và gộp vào assets.json (không xóa gì).

    python3 tools/p01/install_region_art.py            (cả ba vùng)
    python3 tools/p01/install_region_art.py windrock   (chỉ Mỏm Đá Gió)

Nguồn: batch-03-octopath (Bãi biển), batch-11-desert (Sa Mạc), batch-05 (NPC), batch-04 (đồ tàu) và sàn vẽ bằng code ở
art/src/hd2d/region-floors (công thức: tools/art-gen/floors/kits6.py, kits7.py). Asset Codex vẽ thêm cho Bãi biển
và nền trận Bãi biển, Sa Mạc (CODEX-ASSETS-2026-12-23.csv, Claude duyệt 2026-12-24) ở batch-22-beach.
"""
from __future__ import annotations

import json
import shutil
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
SRC = ROOT / "art/src/hd2d"
OUT = ROOT / "apps/client/public/hd2d"

BEACH = """shore-rock-small shore-rock-medium shore-rock-large shell-spiral shell-scallop shell-conch shell-clam starfish-ochre
starfish-coral driftwood seagrass kelp pier-post coral-branching coral-brain coral-tube fishing-boat-01 fishing-boat-02
drying-net-rack fisher-hut lighthouse palm-01-trunk palm-01-canopy palm-02-trunk palm-02-canopy palm-03-trunk palm-03-canopy
sand-dry-cool sea-islands-far prosperity-treasure-chest""".split()
DESERT = ["desert-" + x for x in """shicheng-dome-ruin boulder-01 boulder-02 boulder-03 pottery-urn-broken portal-active cactus-01
cactus-02 cactus-03 cactus-dead cactus-tall monster-bones wind-spire ruins-pillar dunes-mid horizon-gradient-02 entrance-wind-gate
sealed-land-disk hulu-gourd-pavilion barren-compass-cairn disaster-fossil-chasm ruins-wall ruins-wall-arch ruins-pillar-fallen
ancient-stele dry-well nomad-tent nomad-tent-large camp-canvas-pack camp-wood-crate camp-charcoal-stove nomad-stake-banner
tumbleweed-01 tumbleweed-02 small-rock-01 small-rock-02 small-rock-03 small-cactus-01 small-cactus-02 small-cactus-03 small-skull
small-ribs sand-dune-medium palm-trunk palm-canopy chasm-ravine-02 decal-wind-sand-01 decal-wind-sand-02 decal-pebbles-desert
decal-footprints decal-bones-scatter decal-pottery-shards decal-sandstone-rubble decal-sunken-bricks decal-cracked-earth-patch
decal-ancient-rune-faded""".split()]
EXTRA = ["treasure_beach_deep_sea-landmark-01", "treasure_beach_west_beach-landmark-01", "beach-portal-active"]
EXTRA_DECALS = [f"beach-decal-{i:02d}" for i in range(1, 7)]
WIND = ["windrock-" + x for x in """supply-crate boulder-snow-02 backpack-gear signpost-blank wooden-fence ancient-stele peaks-wall-far
peaks-mid camp-tent trail-cairn firewood-stack stone-stairs portal-active supply-keg camp-stone-door-hut canyon-whistling-rock
range-serrated-ridge summit-wind-cairn bridge-stone-abutment path-switchback-ledge spire-pillar-tall-01 camp-windchime bedroll
snow-sled camp-pot camp-lantern supply-basket wind-flag decal-scree-run-01 decal-snow-drift-01 decal-ice-patch-01 decal-ice-patch-02
decal-rock-fissure-01 decal-ice-chips-01 decal-snow-footprints-03 decal-snow-footprints-04 decal-snow-scatter-01 decal-moss-seam-02
decal-snow-chips-02 decal-moss-stone-fragments-01""".split()]
WIND_FLOORS = {"windrock-ground-slab": 4, "windrock-ground-snow": 4, "windrock-ground-path": 4, "windrock-ground-gravel": 4,
               "windrock-cliff-face": 2, "windrock-bank-face": 1}
# Khóm đá + cỏ khô nhỏ cắt từ dải viền Codex của kit (dải viền không dùng nguyên vì đã có mặt vách): [dải, x0, x1].
WIND_TUFTS = [(1, 226, 330), (2, 20, 112), (2, 190, 262), (2, 268, 330), (3, 150, 262), (3, 372, 470)]
WIND_NPCS = {"wind_hesper": "mountain_06", "wind_iris": "mountain_01", "wind_jorin": "mountain_04", "wind_kestra": "mountain_05",
             "wind_mirel": "mountain_02", "wind_orla": "mountain_03"}
WIND_ALIAS = {"wind_loren": "walker-guard", "wind_nolan": "walker-traveller"}  # dùng tạm hình có sẵn, chờ art riêng
FLOORS = {"desert-sand-soft": 4, "desert-sand-packed": 4, "desert-flagstone": 4, "beach-boardwalk": 4,
          "desert-cliff-face": 2, "desert-bank-face": 1, "beach-bank-face": 1}
# NPC: sprite theo id NPC. Ba "Người Tìm Nước" và Brisa/Calder dùng tạm hình có sẵn, chờ art riêng.
NPCS = {n: n for n in "beach_guide fish_shop fish_skill fish_free east_camp east_free west_healer west_free deep_diver isl_captain".split()}
NPCS |= {"desert_aven": "desert_02", "desert_brisa": "desert_06", "desert_calder": "desert_05", "desert_dalia": "desert_04"}
NPC_ALIAS = {"desert_edda": "npc-act_reward", "desert_fenwick": "walker-traveller", "desert_galen": "walker-elder"}
# Cuống tán cọ (px) = điểm gắn vào ngọn thân; điểm ngọn thân nằm ở PALMS trong render/regions.ts.
STEM = {"palm-01-canopy": [226, 250], "palm-02-canopy": [190, 250], "palm-03-canopy": [184, 250], "desert-palm-canopy": [377, 398]}


def tuft(Image, k: int, e: int, x0: int, x1: int) -> Path:
    """Cắt một khóm, vát tròn hai đầu theo điểm ảnh 2 px và kẻ lại viền tối ở chỗ cắt."""
    im = Image.open(SRC / "batch-11-windrock" / f"windrock-edge-{e:02d}" / "final.png").convert("RGBA").crop((x0, 0, x1, 128))
    px = im.load()
    w = im.width
    rows = [y for y in range(128) if any(px[x, y][3] for x in range(w))]
    base, high = rows[-1], rows[-1] - rows[0] + 1
    cy = base - high * 0.34  # chỗ khóm rộng nhất

    def keep(x: int, y: int) -> bool:
        x, y = x // 2 * 2, y // 2 * 2
        jag = ((x * 7919 + y * 104729 + k * 31) % 97 / 97 - 0.5) * 0.14
        v = (y - cy) / (high * 0.36 if y > cy else high * 0.78)
        return abs((x + 1 - w / 2) / (w / 2)) ** 2.2 + abs(v) ** 2.6 + jag < 0.93

    cut = [(x, y) for y in range(128) for x in range(w) if px[x, y][3] and not keep(x, y)]
    for x, y in cut:
        px[x, y] = (0, 0, 0, 0)
    gone = set(cut)
    for x, y in {(x + a, y + b) for x, y in gone for a in (-2, -1, 0, 1, 2) for b in (-1, 0, 1)} - gone:
        if 0 <= x < w and 0 <= y < 128 and px[x, y][3]:
            px[x, y] = (38, 40, 44, 255)
    top = min(y for y in range(128) for x in range(w) if px[x, y][3])
    out = Image.new("RGBA", (w + 16, base - top + 17))
    out.paste(im.crop((0, top, w, base + 1)), (8, 8))
    p = SRC / "region-floors" / f"windrock-tuft-{k:02d}" / "final.png"
    p.parent.mkdir(parents=True, exist_ok=True)
    out.save(p)
    return p


def main() -> None:
    from PIL import Image
    path = OUT / "assets.json"
    assets = json.loads(path.read_text())

    def add(aid: str, src: Path, cat: str, meta: dict | None = None):
        meta = meta or {}
        shutil.copyfile(src, OUT / f"{aid}.png")
        px = list(Image.open(src).size)
        assets[aid] = {"category": cat, "px": px, "pivot_px": STEM.get(aid) or meta.get("pivot_px") or [px[0] / 2, px[1]],
                       "frames": meta.get("frames") or 1, "fps": meta.get("fps"), "sway": aid.endswith("-canopy") or aid in ("seagrass", "kelp"),
                       "tileable": meta.get("tileable"), "world": meta.get("world") or [px[0] / 128, px[1] / 128]}

    only = sys.argv[1:] == ["windrock"]
    for batch, ids in (("batch-11-windrock", WIND),) if only else (("batch-03-octopath", BEACH), ("batch-11-desert", DESERT), ("batch-11-windrock", WIND)):
        m = json.loads((SRC / batch / "manifest.json").read_text())
        a = m.get("assets", m)
        by = {x["id"]: x for x in (a if isinstance(a, list) else a.values())}
        for i in ids:
            add(i, SRC / batch / i / "final.png", by[i]["category"], by[i])
    for i, h in ({} if only else FLOORS).items() | WIND_FLOORS.items():
        add(i, SRC / "region-floors" / i / "final.png", "floor", {"tileable": "xy" if h == 4 else "x", "world": [4, h], "pivot_px": [256, h * 64]})
    for i in [] if only else EXTRA + EXTRA_DECALS:
        src = SRC / "batch-22-beach" / i / "final.png"
        w, h = Image.open(src).size
        add(i, src, "decal" if i in EXTRA_DECALS else "prop", {"pivot_px": [w / 2, h / 2 if i in EXTRA_DECALS else h - 8]})
    for k in [] if only else ("beach", "desert"):  # nền trận: bảng 256 màu cho nhẹ, không thấy khác ở cỡ trong game
        im = Image.open(SRC / "batch-22-beach" / f"{k}-battle-bg" / "final.png").convert("RGB")
        im.quantize(256, dither=Image.Dither.NONE).save(ROOT / f"apps/client/public/battle/battle-bg-{k}.png")
    npc = {"pivot_px": [96, 184], "world": [1.5, 1.5]}
    for n, s in WIND_NPCS.items():
        add(f"npc-{n}", SRC / "batch-05-octopath" / f"npc-{s}" / "final.png", "npc", npc)
    for n, s in WIND_ALIAS.items():
        add(f"npc-{n}", OUT / f"{s}.png", "npc", npc)
    for k, (e, x0, x1) in enumerate(WIND_TUFTS, 1):
        add(f"windrock-tuft-{k:02d}", tuft(Image, k, e, x0, x1), "prop")
    for n, s in ({} if only else NPCS).items():
        if n in ("east_camp", "east_free", "fish_free", "west_healer", "west_free", "isl_captain"):
            assert f"npc-{n}" in assets
            continue
        add(f"npc-{n}", SRC / "batch-05-octopath" / f"npc-{s}" / "final.png", "npc", npc)
    for n, s in ({} if only else NPC_ALIAS).items():
        add(f"npc-{n}", OUT / f"{s}.png", "npc", npc)
    path.write_text(json.dumps(assets, ensure_ascii=False, indent=1) + "\n")
    print(f"assets.json: {len(assets)} asset")


if __name__ == "__main__":
    main()
