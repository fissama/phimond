#!/usr/bin/env python3
"""Kiểm lô batch-23-people (8 người đứng, 63 chân dung, 3 icon Địa chấn). Chạy ở gốc repo:

    python3 art/src/hd2d/batch-23-people/check.py <icon|dung|city|beach|desert|wind|night|tomb|cross|ship|ancient|astral|tower|all> [--sheet]

Không sửa file này, không nới giới hạn. Đạt máy chưa phải là đẹp: Claude vẫn xem mắt từng hình.
"""
import importlib.util
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[3]
PUB = ROOT / "apps/client/public"
spec = importlib.util.spec_from_file_location("nm", ROOT / "art/src/hd2d/nonmap-fin/tools/check.py")
nm = importlib.util.module_from_spec(spec)
spec.loader.exec_module(nm)

ICONS = ["skill_quake", "skill_quake_advanced", "skill_quake_super"]
NEW = "beach_guide fish_shop deep_diver desert_aven desert_brisa desert_calder desert_edda wind_hesper".split()
BUST = {
    "city": "pal_advisor pet_hatch",
    "beach": "beach_guide fish_shop deep_diver",
    "desert": "desert_aven desert_brisa desert_calder desert_edda",
    "wind": "wind_hesper wind_loren wind_iris wind_jorin wind_kestra wind_mirel wind_nolan wind_orla",
    "night": "night_pavel night_quinn night_rhea night_soren night_talia night_ulric night_vesna",
    "tomb": "tomb_wren tomb_xan tomb_yara tomb_zora tomb_alder tomb_bram tomb_cora tomb_dov",
    "cross": "cross_elric cross_fara cross_gwen cross_hale cross_ines",
    "ship": "ship_captain ship_pillar ship_healer ship_skill ship_shop ship_smith ship_free",
    "ancient": "ancient_neth ancient_olin ancient_perrin ancient_rue ancient_sable",
    "astral": "astral_joss astral_kira astral_lars astral_mara",
    "tower": "ghost_tove ghost_una tree_vik tree_willa tower_yves tower_zane tower_aria maze_bex maze_cleo maze_dune",
}
LOTS = {"icon": ICONS, "dung": [f"npc-{i}" for i in NEW], **{k: [f"bust-{i}" for i in v.split()] for k, v in BUST.items()}}
LOTS["all"] = [n for v in list(LOTS.values()) for n in v]


def iou(a, b):
    return (a & b).sum() / max(1, (a | b).sum())


def silhouettes(px, pattern, folder):
    out = {}
    for p in sorted((PUB / folder).glob(pattern)):
        if "." not in p.stem and not (HERE / p.name).exists():
            a = nm.load(p)
            if a.shape[:2] == (px, px):
                out[p.stem] = a[..., 3] > 0
    return out


def check(name, pools):
    p, e = HERE / f"{name}.png", []
    if not p.exists():
        return ["THIẾU FILE"]
    a = nm.load(p)
    px = 192 if name.startswith("npc-") else 384 if name.startswith("bust-") else 256
    if a.shape[:2] != (px, px):
        return [f"cỡ {a.shape[1]}x{a.shape[0]}, cần {px}x{px}"]
    if set(np.unique(a[..., 3])) - {0, 255}:
        e.append("alpha phải chỉ 0 hoặc 255")
    m = a[..., 3] > 0
    ys, xs = np.nonzero(m)
    if not len(ys):
        return e + ["ảnh rỗng"]
    top, bot, left, right = ys.min(), ys.max(), xs.min(), xs.max()
    n = len(nm.colors(a))
    if px != 384 and n > 48:  # chân dung cũ không gom bảng màu, nên không đo
        e.append(f"{n} màu, tối đa 48")
    q = nm.residue(a)
    if len(q) > 6:
        e.append(f"{len(q)} pixel màu nền tách sót ở mép, vd. (x,y) = {q[:3]}")
    if px == 192:
        if bot != 183:
            e.append(f"đáy chân ở y={bot}, cần 183")
        if not 148 <= bot - top + 1 <= 176:
            e.append(f"cao {bot - top + 1} px, cần 148–176")
        if left < 8 or right > 183:
            e.append(f"mép x={left}..{right}, cần chừa 8 px")
    elif px == 384:
        if bot != 383:
            e.append("thân phải chạm đáy ảnh")
        if not 12 <= top <= 40:
            e.append(f"đỉnh ở y={top}, cần 12..40")
        if left < 4 or right > 379:
            e.append("chạm mép trái/phải")
    else:
        if min(left, top, 255 - right, 255 - bot) < 8 or max(right - left, bot - top) + 1 < 190:
            e.append("lề dưới 8 px hoặc cạnh dài dưới 190 px")
        if (a.reshape(64, 4, 64, 4, 4) != a[::4, ::4].reshape(64, 1, 64, 1, 4)).any():
            e.append("không đúng lưới 64×64 phóng ×4")
        im = np.array(Image.open(p).convert("RGBA").resize((32, 32), Image.BOX)).astype(int)
        for o in sorted((PUB / "ui").glob("skill_*.png")):
            if o.stem not in ICONS:
                b = np.array(Image.open(o).convert("RGBA").resize((32, 32), Image.BOX)).astype(int)
                if abs(im - b).mean() < 7:
                    e.append(f"gần trùng {o.stem}")
        return e
    pool = {k: v for k, v in pools[px].items() if k != name}
    pool.update({f"{o} (lô này)": nm.load(HERE / f"{o}.png")[..., 3] > 0 for o in LOTS["all"]
                 if o != name and o[:3] == name[:3] and (HERE / f"{o}.png").exists()})
    cap = 0.86 if px == 192 else 0.93
    for flip, mm in (("", m), (" khi lật gương", m[:, ::-1])):
        v, k = max(((iou(mm, o), k) for k, o in pool.items() if o.shape == mm.shape), default=(0, ""))
        if v > cap:
            e.append(f"dáng trùng {v:.0%} với {k}{flip}")
    return e


def sheet(lot, names):
    have = [n for n in names if (HERE / f"{n}.png").exists()]
    if not have:
        return
    s = Image.new("RGB", (6 * 400, -(-len(have) // 6) * 410), (70, 74, 72))
    d = ImageDraw.Draw(s)
    for k, n in enumerate(have):
        x, y = k % 6 * 400, k // 6 * 410
        ims = [Image.open(HERE / f"{n}.png").convert("RGBA")]
        src = PUB / f"hd2d/{n.replace('bust-', 'npc-')}.png"
        mine = HERE / f"{n.replace('bust-', 'npc-')}.png"
        if n.startswith("bust-"):  # ảnh đứng nhỏ ở góc để so đúng người
            ims.append(Image.open(mine if mine.exists() else src).convert("RGBA").resize((96, 96), Image.NEAREST))
        for im in ims:
            s.paste(im, (x, y), im)
        d.text((x + 4, y + 390), n, fill="white")
    (HERE / "review").mkdir(exist_ok=True)
    s.save(HERE / f"review/{lot}.png")


def main():
    lot = next((x for x in sys.argv[1:] if not x.startswith("-")), "all")
    names, bad = LOTS[lot], 0
    pools = {192: silhouettes(192, "npc-*.png", "hd2d"), 384: silhouettes(384, "bust-*.png", "ui")}
    for n in names:
        for msg in check(n, pools):
            bad += 1
            print(f"LỖI  {n}: {msg}")
    if "--sheet" in sys.argv:
        sheet(lot, names)
    print(f"LÔ {lot}: có {sum((HERE / f'{n}.png').exists() for n in names)}/{len(names)} file, LỖI {bad}")
    sys.exit(bool(bad))


if __name__ == "__main__":
    main()
