#!/usr/bin/env python3
"""Ghép nền trận (1920×1080) cho các vùng Lv25+ từ chính art của vùng, cùng bố cục với nền trận Mỏm Đá Gió.

    python3 tools/p01/make_battle_bg2.py [nightmare tomb …]
"""
import random
import sys
from pathlib import Path

from PIL import Image, ImageEnhance

ROOT = Path(__file__).resolve().parents[2]
HD = ROOT / "apps/client/public/hd2d"
W, H = 1920, 1080
# vùng → nền trời, dải xa, (dải gần, cắt trên, cắt dưới, sáng), vật hàng sau, vật mép
CFG = {
    "nightmare": ((201, 169, 200), "nightmare-backdrop-far", ("nightmare-backdrop-near", 1.5), "prop-04 prop-08 prop-06 prop-12 prop-09 prop-05", "nightmare"),
    "tomb": ((207, 214, 198), "tomb-necropolis-wall-far", ("tomb-necropolis-wall-mid", 1.8), "gravestone-01 cracked-pillar arch-gate gravestone-02 map-dry-sapling rubble-barrier", "tomb"),
    "crossroads": ((44, 90, 120), "crossroads-backdrop-far-01", ("crossroads-backdrop-far-02", 1.4), "prop-01 prop-12 prop-04 prop-08 prop-15 prop-13", "crossroads"),
    "ship": ((159, 210, 242), "sea-islands-far", None, "", None),
    "ancient": ((93, 143, 124), None, ("ancient-backdrop-near", 1.2), "prop-02 prop-05 prop-11 prop-04 prop-07 prop-12", "ancient"),
    "astral": ((184, 176, 236), None, ("astral-backdrop-far-03", 1.1), "prop-03 prop-07 prop-01 prop-06 prop-11 prop-02", "astral"),
    "castle": ((63, 90, 120), "ghost_castle-backdrop-far-01", ("ghost_castle-backdrop-mid-01", 1.6), "prop-09 prop-02 prop-06 prop-03 prop-01 prop-10", "ghost_castle"),
    "worldtree": ((240, 226, 166), None, ("world_tree-backdrop-far-01", 1.05), "prop-02 prop-07 prop-04 prop-01 prop-05 prop-09", "world_tree"),
    "tower": ((168, 226, 220), None, ("tower-backdrop-far-01", 1.05), "prop-01 prop-03 prop-07 prop-02 prop-04 prop-09", "tower"),
    "maze": ((194, 163, 184), "maze-backdrop-far", ("maze-backdrop-mid", 1.45), "prop-05 prop-02 prop-08 prop-07 prop-10 prop-09", "maze"),
}


def main() -> None:
    im = lambda n: Image.open(HD / f"{n}.png").convert("RGBA")

    def bright(a, k):
        return Image.merge("RGBA", (*ImageEnhance.Brightness(a.convert("RGB")).enhance(k).split(), a.getchannel("A"))) if k != 1 else a

    for kit in sys.argv[1:] or CFG:
        sky, far, near, back, pre = CFG[kit]
        out = Image.new("RGBA", (W, H), (*sky, 255))

        def tile(a, y, x0=0):
            for x in range(x0, W, a.width):
                out.alpha_composite(a, (max(0, x), max(0, y)), (max(0, -x), max(0, -y)))

        def put(a, x, base):
            x0, y0 = x - a.width // 2, base - a.height
            if x0 < W:
                out.alpha_composite(a, (max(0, x0), max(0, y0)), (max(0, -x0), max(0, -y0)))

        if far:
            tile(bright(im(far), 1.2), -110, -200)
        if near:
            tile(bright(im(near[0]), near[1]), -104, -540)
        if kit == "ship":
            hull = im("ship-hull-backdrop")
            hull = hull.crop(hull.getbbox())
            deck = bright(im("ship-deck-tile"), .97)
            for y in range(330, H, 512):
                tile(deck, y, -100)
            tile(hull, 330 - hull.height + 30)
            for n, x, b in (("mast-trunk", 260, 400), ("pirate-flag", 700, 330), ("rum-barrel", 960, 410), ("rum-barrel", 1070, 420), ("mast-trunk", 1560, 400), ("pirate-flag", 1290, 330), ("cannon", 60, 520), ("rope-coil", 1840, 500)):
                a = im(n)
                put(a, x, b)
        else:
            tile(im(f"{kit}-ground").crop((0, 0, 512, 66)), 214, -200)
            tile(bright(im(f"{kit}-cliff").crop((0, 0, 512, 130)), .92), 270, -60)
            for y in range(400, H, 512):
                tile(im(f"{kit}-ground"), y, -150)
            r = random.Random(kit)
            ids = [f"{pre}-{x}" for x in back.split()]
            for i, x in enumerate((120, 470, 830, 1180, 1520, 1840)):
                a = im(ids[i % len(ids)])
                if a.width > 520 and a.height < 200:
                    a = a.crop((0, 0, a.width // 4, a.height))
                elif kit in ("ancient", "maze", "worldtree") and a.width > a.height * 2.4:
                    a = a.crop((0, 0, a.width // 4, a.height))
                put(a, x + r.randrange(-40, 40), 300 if i % 2 else 452)
            for n, x, b in (("tuft-01", 640, 290), ("tuft-02", 1700, 290), ("tuft-03", 330, 470), ("tuft-01", 1390, 465), ("tuft-02", 110, 965), ("tuft-03", 590, 1045), ("tuft-01", 1250, 975), ("tuft-02", 1780, 1050)):
                put(im(f"{kit}-{n}"), x, b)
        out.convert("RGB").quantize(192, dither=Image.Dither.NONE).save(ROOT / f"apps/client/public/battle/battle-bg-{kit}.png")


if __name__ == "__main__":
    main()
