#!/usr/bin/env python3
"""Ghép nền trận vùng Mỏm Đá Gió (1920×1080) từ chính art của vùng, cùng bố cục với nền trận Sa Mạc.

    python3 tools/p01/make_battle_bg.py
"""
from pathlib import Path

from PIL import Image, ImageEnhance

ROOT = Path(__file__).resolve().parents[2]
HD = ROOT / "apps/client/public/hd2d"
W, H = 1920, 1080


def main() -> None:
    im = lambda n: Image.open(HD / f"{n}.png").convert("RGBA")
    out = Image.new("RGBA", (W, H), (217, 216, 204, 255))

    def tile(n, y, x0=0, crop=None, k=1.0):
        a = im(n)
        if crop:
            a = a.crop((0, crop[0], a.width, crop[1]))
        a = Image.merge("RGBA", (*ImageEnhance.Brightness(a.convert("RGB")).enhance(k).split(), a.getchannel("A")))
        for x in range(x0, W, a.width):
            out.alpha_composite(a, (max(0, x), y), (max(0, -x), 0))

    def put(n, x, base, s=1.0):
        a = im(n)
        if s != 1:
            a = a.resize((round(a.width * s), round(a.height * s)), Image.NEAREST)
        x0, y0 = x - a.width // 2, base - a.height
        out.alpha_composite(a, (max(0, x0), max(0, y0)), (max(0, -x0), max(0, -y0)))

    tile("windrock-peaks-wall-far", -0, -300, (170, 384))
    tile("windrock-peaks-mid", 0, -540, (150, 384), 0.94)
    tile("windrock-ground-snow", 214, -200, (0, 66), 0.96)
    tile("windrock-cliff-face", 270, -60, (0, 130), 0.86)
    for y in range(400, H, 512):
        tile("windrock-ground-slab", y, -150)
    for n, x, b, s in [("windrock-spire-pillar-tall-01", 150, 300, 0.8), ("windrock-boulder-snow-02", 420, 290, 1), ("windrock-tuft-02", 1130, 280, 1),
                       ("windrock-spire-pillar-tall-01", 1660, 300, 0.85), ("windrock-range-serrated-ridge", 620, 455, 0.9), ("windrock-trail-cairn", 1010, 440, 0.8),
                       ("windrock-boulder-snow-02", 1330, 450, 1), ("windrock-wind-flag", 1800, 460, 0.8), ("windrock-tuft-05", 60, 470, 1),
                       ("windrock-tuft-03", 120, 960, 1.2), ("windrock-tuft-06", 560, 1040, 1.2), ("windrock-tuft-04", 1240, 960, 1.2), ("windrock-tuft-01", 1760, 1050, 1.2)]:
        put(n, x, b, s)
    out.convert("RGB").quantize(192, dither=Image.Dither.NONE).save(ROOT / "apps/client/public/battle/battle-bg-windrock.png")


if __name__ == "__main__":
    main()
