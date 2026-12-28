#!/usr/bin/env python3
"""Chốt lô batch-23-people sau khi Claude duyệt 2026-12-28: chọn bản, dọn viền hồng, dựng dải đứng thở, cài vào client.

    python3 art/src/hd2d/batch-23-people/finish.py          # chạy ở gốc repo, chạy lại cho cùng kết quả

- PICK: món vẽ hai lần, lấy bản thứ hai từ raw/ (raw chỉ có trên đĩa). Bản bỏ nằm ở rejected/.
- REDO: chưa đạt, chuyển vào rejected/ và gỡ chân dung người cũ khỏi client, để hộp thoại dùng khung cắt từ ảnh đứng.
"""
import json
import shutil
import sys
from pathlib import Path

import numpy as np
from PIL import Image

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[3]
PUB = ROOT / "apps/client/public"
BAKO = ROOT / "art/src/hd2d/batch-24-p17-ch3"
sys.path.insert(0, str(HERE))
import check  # noqa: E402

PICK = {"bust-ancient_olin": "batch23-new-01-raw", "bust-ancient_perrin": "batch23-new-02-raw", "bust-ghost_una": "batch23-new-09-raw"}
REDO = ["bust-desert_aven", "bust-desert_brisa", "bust-desert_calder", "bust-desert_edda", "bust-ancient_neth", "skill_quake_advanced"]
PURPLE = {"desert_aven", "desert_brisa", "cross_ines", "night_rhea", "astral_kira", "desert_edda", "tomb_wren", "ancient_sable", "pal_advisor"}  # đồ tím thật; Ines đã dọn tay (giỏ san hô tím)
# Hàng cắt ngang thắt lưng của từng người: phần trên nhích lên theo nhịp thở, chân đứng yên.
WAIST = {"beach_guide": 112, "fish_shop": 118, "deep_diver": 112, "desert_aven": 104, "desert_brisa": 112, "desert_calder": 96,
         "desert_edda": 104, "wind_hesper": 116, "fish_free": 112}


def fit(raw: Path) -> Image.Image:
    im = Image.open(raw).convert("RGBA")
    a = np.array(im)
    ys, xs = np.nonzero(a[..., 3] > 127)
    im = im.crop((xs.min(), ys.min(), xs.max() + 1, ys.max() + 1))
    k = min(362 / im.height, 372 / im.width)
    im = im.resize((round(im.width * k), round(im.height * k)), Image.NEAREST)
    b = np.array(im)
    b[..., 3] = np.where(b[..., 3] > 127, 255, 0)
    b[b[..., 3] == 0] = 0
    out = np.zeros((384, 384, 4), np.uint8)
    x = (384 - im.width) // 2
    out[384 - im.height:, x:x + im.width] = b
    return Image.fromarray(out)


def near(mask: np.ndarray, n: int) -> np.ndarray:
    for _ in range(n):
        p = np.pad(mask, 1)
        mask = mask | p[:-2, 1:-1] | p[2:, 1:-1] | p[1:-1, :-2] | p[1:-1, 2:]
    return mask


def clean(a: np.ndarray) -> np.ndarray:
    """Màu nền hồng: chỗ sáng là lỗ hổng chưa tách (xoá), chỗ sẫm ở mép là viền lẫn màu (đổi sang viền nâu tối cùng độ sáng)."""
    a = a.copy()
    c = a.astype(int)
    r, g, b, al = (c[..., k] for k in range(4))
    pink = (al > 0) & (r > g + 28) & (b > g + 28) & (abs(r - b) < 75)
    hole = pink & (r > 150) & (b > 130) & (g < 110)
    a[hole] = 0
    rim = near(a[..., 3] == 0, 2) & pink & ~hole
    lum = (c[..., :3] * (0.3, 0.59, 0.11)).sum(-1)
    for k, m in enumerate((1.25, 0.9, 0.85)):
        a[..., k] = np.where(rim, np.clip(lum * m, 0, 255), a[..., k])
    return a


def green_cross(im: Image.Image) -> Image.Image:
    """Túi cứu thương của Nia: chữ thập đỏ nền trắng là biểu tượng được luật bảo hộ, đổi sang xanh lá như Pavel."""
    a = np.array(im)
    box = np.zeros(a.shape[:2], bool)
    box[90:104, 68:84] = True
    for old, new in (((0xC6, 0x50, 0x36), (58, 122, 74)), ((0xE1, 0x62, 0x3E), (84, 150, 92))):
        a[box & (a[..., :3] == old).all(-1), :3] = new
    return Image.fromarray(a)


def slim(im: Image.Image) -> Image.Image:
    """Gom còn 160 màu cho nhẹ tải (ảnh sinh ra có hàng chục nghìn màu gần giống nhau, ~200 KB mỗi hình)."""
    a = np.array(im)
    solid = a[..., 3] > 0
    pal = Image.fromarray(a[solid][:, :3][None]).quantize(160, method=Image.MEDIANCUT, dither=0)
    a[..., :3] = np.array(im.convert("RGB").quantize(palette=pal, dither=0).convert("RGB"))
    a[~solid] = 0
    return Image.fromarray(a)


def idle(still: Image.Image, waist: int) -> Image.Image:
    a = np.array(still.convert("RGBA"))
    out = np.zeros((192, 768, 4), np.uint8)
    for i, up in enumerate((0, 1, 2, 1)):
        f = a.copy()
        if up:  # nhích phần trên; hàng ở eo lặp lại để không hở
            f[: waist - up] = a[up:waist]
            f[waist - up:waist] = a[waist - 1]
        out[:, i * 192:(i + 1) * 192] = f
    return Image.fromarray(out)


def main() -> None:
    rej = HERE / "rejected"
    rej.mkdir(exist_ok=True)
    for n, raw in PICK.items():
        src = HERE / f"raw/{raw}.png"
        if src.exists() and not (rej / f"{n}.png").exists():
            shutil.move(HERE / f"{n}.png", rej / f"{n}.png")
            fit(src).save(HERE / f"{n}.png")
    for n in REDO:
        if (HERE / f"{n}.png").exists() and not (rej / f"{n}.png").exists():
            shutil.move(HERE / f"{n}.png", rej / f"{n}.png")
    ui = json.loads((PUB / "ui/ui.json").read_text())
    hd = json.loads((PUB / "hd2d/assets.json").read_text())
    done = 0
    for n in check.LOTS["all"]:
        p = HERE / f"{n}.png"
        if not p.exists():
            if n in REDO and n.startswith("bust-desert"):
                (PUB / f"ui/{n}.png").unlink(missing_ok=True)
                ui.pop(n, None)
            continue
        if n.startswith("bust-") and n[5:] not in PURPLE:
            a = np.array(Image.open(p).convert("RGBA"))
            b = clean(a)
            if (a != b).any():
                Image.fromarray(b).save(p)
        if n == "npc-beach_guide":
            green_cross(Image.open(p).convert("RGBA")).save(p)
        if n.startswith("bust-"):
            slim(Image.open(p).convert("RGBA")).save(PUB / f"ui/{p.name}", optimize=True)
        else:
            shutil.copyfile(p, PUB / ("hd2d" if n.startswith("npc-") else "ui") / p.name)
        if not n.startswith("npc-"):
            ui[n] = {"px": list(Image.open(p).size), "slice": None}
        done += 1
    for k, d in (("npc-fish_free", "hd2d"), ("bust-fish_free", "ui")):  # Bako: đã duyệt ở P17-S05
        shutil.copyfile(BAKO / k / "final.png", PUB / d / f"{k}.png")
    for i, w in WAIST.items():
        idle(Image.open(PUB / f"hd2d/npc-{i}.png"), w).save(PUB / f"hd2d/npc-{i}.idle.png")
        hd[f"npc-{i}"]["idle_frames"] = 4
    for p, j in ((PUB / "ui/ui.json", ui), (PUB / "hd2d/assets.json", hd)):
        p.write_text(json.dumps(j, indent=1, ensure_ascii=False))
    print(f"đã cài {done} hình của lô 23, 2 hình Bako, {len(WAIST)} dải đứng thở")


if __name__ == "__main__":
    main()
