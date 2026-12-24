#!/usr/bin/env python3
"""Cài 53 NPC vùng ngoài thành (Codex vẽ, Claude duyệt 2026-12-24) vào client.

    python3 art/src/hd2d/batch-21-npc/install.py            # cài
    python3 art/src/hd2d/batch-21-npc/install.py --fit      # dựng lại ảnh thu nhỏ từ raw (raw chỉ có trên đĩa) rồi cài

FIT: người quỳ, ngồi, nằm hoặc thấp lùn được vẽ cao đầy khung như người đứng, nên đầu to hơn mọi người.
Dựng lại từ raw-01.png theo chiều cao đúng tỉ lệ, ghi thành final-fit.png (giữ nguyên final.png của Codex).
`check.py` chỉ đo final.png; chiều cao dưới 148 px của các hình này là cố ý.
"""
import sys
from pathlib import Path
import numpy as np
from PIL import Image

HERE = Path(__file__).resolve().parent
OUT = HERE.parents[3] / "apps/client/public/hd2d"
FIT = {"cross_gwen": 124, "night_rhea": 140, "ship_shop": 136, "astral_lars": 134, "tomb_xan": 150, "maze_cleo": 150}


def fit(raw: Path, height: int) -> Image.Image:
    a = np.array(Image.open(raw).convert("RGBA")).astype(np.float32)
    ys, xs = np.nonzero(a[..., 3] > 128)
    a = a[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
    a[..., :3] *= a[..., 3:] / 255  # nhân alpha trước khi thu để mép không lẫn màu nền
    h, w = a.shape[:2]
    size = (round(w * height / h), height)
    b = np.dstack([np.array(Image.fromarray(a[..., c]).resize(size, Image.BOX)) for c in range(4)])
    solid = b[..., 3] >= 128
    rgb = np.where(solid[..., None], b[..., :3] * 255 / np.maximum(b[..., 3:], 1), 0).clip(0, 255).astype(np.uint8)
    # Bảng màu chỉ tính trên điểm đặc.
    pal = Image.fromarray(rgb[solid][None]).quantize(47, method=Image.MEDIANCUT, dither=0)
    q = np.array(Image.fromarray(rgb).quantize(palette=pal, dither=0).convert("RGB"))
    im = np.zeros((192, 192, 4), np.uint8)
    foot = np.nonzero(solid[-max(4, height // 14):].any(axis=0))[0]
    x0 = min(max(96 - round((foot.min() + foot.max()) / 2), 4), 188 - size[0])
    im[184 - height:184, x0:x0 + size[0]] = np.dstack([q, solid * 255]) * solid[..., None]
    return Image.fromarray(im)


def green_cross(im: Image.Image) -> Image.Image:
    """Hộp cứu thương của Pavel: chữ thập đỏ nền trắng là biểu tượng được luật bảo hộ → đổi sang xanh lá."""
    a = np.array(im)
    red = (a[..., :3] == (0x95, 0x42, 0x28)).all(-1) | (a[..., :3] == (0x7C, 0x3E, 0x2B)).all(-1)
    red[:, :120] = red[:, 124:] = red[:114] = red[119:] = False
    assert red.sum() == 12, "vị trí chữ thập đã đổi, xem lại final.png"
    a[red, :3] = (58, 122, 74)
    return Image.fromarray(a)


def main() -> None:
    n = 0
    for d in sorted(HERE.glob("npc-*")):
        i = d.name[4:]
        src = d / "final.png"
        if i in FIT:
            src = d / "final-fit.png"
            if "--fit" in sys.argv:
                fit(d / "raw-01.png", FIT[i]).save(src)
        im = Image.open(src).convert("RGBA")
        assert im.size == (192, 192), src
        if i == "night_pavel":
            im = green_cross(im)
        assert (OUT / f"{d.name}.png").exists(), f"{d.name}: chưa có trong client"
        im.save(OUT / f"{d.name}.png")
        n += 1
    print(f"đã cài {n} NPC")


if __name__ == "__main__":
    main()
