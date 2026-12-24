#!/usr/bin/env python3
"""Kiểm bộ NPC vùng ngoài thành (batch-21-npc). Chạy ở gốc repo:

    python3 art/src/hd2d/batch-21-npc/check.py <pilot|wind|night|tomb|cross|ship|ancient|astral|tower|all> [--sheet]

Đo: cỡ, alpha, lề, số màu, màu nền tách sót ở mép, và độ trùng dáng (IoU mặt nạ) với mọi NPC đang có và với nhau.
Không sửa file này, không nới giới hạn. Đạt máy chưa phải là đẹp: Claude vẫn xem mắt từng hình.
"""
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[3]
HD = ROOT / "apps/client/public/hd2d"
LOTS = {
    "pilot": "wind_loren tomb_cora ship_captain maze_dune",
    "wind": "wind_loren wind_iris wind_jorin wind_kestra wind_mirel wind_nolan wind_orla",
    "night": "night_pavel night_quinn night_rhea night_soren night_talia night_ulric night_vesna",
    "tomb": "tomb_wren tomb_xan tomb_yara tomb_zora tomb_alder tomb_bram tomb_cora tomb_dov",
    "cross": "cross_elric cross_fara cross_gwen cross_hale cross_ines",
    "ship": "ship_captain ship_pillar ship_healer ship_skill ship_shop ship_smith ship_free",
    "ancient": "ancient_neth ancient_olin ancient_perrin ancient_rue ancient_sable",
    "astral": "astral_joss astral_kira astral_lars astral_mara",
    "tower": "ghost_tove ghost_una tree_vik tree_willa tower_yves tower_zane tower_aria maze_bex maze_cleo maze_dune",
}
LOTS["all"] = " ".join(v for k, v in LOTS.items() if k != "pilot")
SMALL = {"tower_aria"}  # trẻ em: được thấp hơn
MAX_IOU = 0.86


def load(p):
    return np.array(Image.open(p).convert("RGBA"))


def iou(a, b):
    return (a & b).sum() / max(1, (a | b).sum())


def main():
    lot = sys.argv[1] if len(sys.argv) > 1 else "all"
    ids = LOTS[lot].split()
    mine = {f"npc-{i}" for i in LOTS["all"].split()}
    old = {}
    for p in sorted(HD.glob("npc-*.png")) + sorted(HD.glob("walker-*.png")):
        if "." in p.stem or p.stem in mine:
            continue
        a = load(p)
        if a.shape[:2] == (192, 192):
            old[p.stem] = a[..., 3] > 0
    new = {i: load(HERE / f"npc-{i}/final.png") for i in LOTS["all"].split() if (HERE / f"npc-{i}/final.png").exists()}
    bad = 0

    def err(i, msg):
        nonlocal bad
        bad += 1
        print(f"LỖI  npc-{i}: {msg}")

    done = [i for i in ids if i in new]
    for i in done:
        a = new[i]
        if a.shape != (192, 192, 4):
            err(i, f"cỡ {a.shape[1]}x{a.shape[0]}, cần 192x192 RGBA")
            continue
        al = a[..., 3]
        if set(np.unique(al)) - {0, 255}:
            err(i, "alpha phải chỉ 0 hoặc 255")
        m = al > 0
        ys, xs = np.where(m)
        if not len(ys):
            err(i, "ảnh trống")
            continue
        top, bot, left, right = ys.min(), ys.max(), xs.min(), xs.max()
        if bot != 183:
            err(i, f"đáy chân ở y={bot}, cần 183")
        lo = 116 if i in SMALL else 148
        if not lo <= bot - top + 1 <= 176:
            err(i, f"cao {bot - top + 1} px, cần {lo}–176")
        if left < 8 or right > 183:
            err(i, f"mép trái/phải x={left}..{right}, cần chừa 8 px")
        feet = np.where(m[176:184].any(0))[0]
        if abs((feet.min() + feet.max()) / 2 - 96) > 16:
            err(i, f"chân lệch tâm: giữa hai chân ở x={(feet.min() + feet.max()) / 2:.0f}, cần 80–112")
        n = len(np.unique(a[m][:, :3], axis=0))
        if n > 48:
            err(i, f"{n} màu, tối đa 48")
        pad = np.pad(m, 1)
        edge = m & ~(pad[:-2, 1:-1] & pad[2:, 1:-1] & pad[1:-1, :-2] & pad[1:-1, 2:])
        r, g, b = (a[..., k].astype(int) for k in range(3))
        key = edge & (((r > 170) & (b > 170) & (g < 90)) | ((g > 190) & (r < 90) & (b < 110)) | ((g > 200) & (b > 200) & (r < 70)))
        if key.sum() > 3:
            y, x = np.argwhere(key)[0]
            err(i, f"{key.sum()} pixel màu nền tách sót ở mép, vd. (x={x}, y={y})")
        near = sorted(((iou(m, o), k) for k, o in list(old.items()) + [(f"npc-{k} (lô này)", v[..., 3] > 0) for k, v in new.items() if k != i and v.shape == a.shape]), reverse=True)[0]
        flip = sorted(((iou(m[:, ::-1], o), k) for k, o in old.items()), reverse=True)[0]
        for v, k, note in ((*near, ""), (*flip, " khi lật gương")):
            if v > MAX_IOU:
                err(i, f"dáng trùng {v:.0%} với {k}{note} — phải vẽ người mới, không đổi màu")
    if "--sheet" in sys.argv and done:
        c = min(8, len(done))
        s = Image.new("RGB", (c * 200, -(-len(done) // c) * 420), (70, 74, 72))
        d = ImageDraw.Draw(s)
        for n, i in enumerate(done):
            x, y = n % c * 200, n // c * 420
            s.paste((168, 172, 160), (x, y + 210, x + 200, y + 420))
            im = Image.fromarray(new[i])
            for k in (0, 210):
                s.paste(im, (x + 4, y + k), im)
            d.text((x + 4, y + 194), i, fill="white")
        (HERE / "review").mkdir(exist_ok=True)
        s.save(HERE / f"review/{lot}.png")
        print(f"bảng xem: review/{lot}.png")
    print(f"LÔ {lot}: có {len(done)}/{len(ids)} file, LỖI {bad}")


if __name__ == "__main__":
    main()
