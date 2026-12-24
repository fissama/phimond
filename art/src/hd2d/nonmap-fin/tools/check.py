#!/usr/bin/env python3
"""Kiểm lô nonmap-fin (đề bài: .ai/plan/phases/HDP-hd2d-polish/HDP-nonmap-prompt.md).

  python3 art/src/hd2d/nonmap-fin/tools/check.py [pilot|A|B|C|D|E|all] [--sheet]

Cần Pillow + numpy. --sheet xuất ảnh duyệt vào review/. Không sửa file này, không nới giới hạn.
"""
import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[5]
OUT = Path(__file__).resolve().parents[1]
PUB = ROOT / "apps/client/public"
DIRTY = "mk_general mk_trader pal_healer act_events ranch_keeper pet_master pet_shop arena_master".split()
IDLE = DIRTY + ("beach_guide fish_shop fish_skill deep_diver desert_aven desert_brisa desert_calder desert_dalia "
                "desert_edda desert_fenwick desert_galen").split()
BUST = ("bia_free sau_guard sau_free gate_guild sq_free sq_arena sq_exchange sq_warehouse mk_trader pal_healer act_events "
        "ranch_keeper pet_master arena_master mk_smith beach_guide fish_shop fish_skill fish_free east_camp east_free "
        "west_healer west_free deep_diver isl_captain desert_aven desert_brisa desert_calder desert_dalia desert_edda "
        "desert_fenwick desert_galen").split()
RACE = "bird demon dragon spirit undead".split()
HAVE = "sleep bind silence blind petrify".split()
SKILL = [k for k in json.loads((ROOT / "data/skills/skills.json").read_text()) if k not in HAVE]
LOTS = {
    "A": [f"npc-{i}.png" for i in DIRTY] + [f"npc-{i}.idle.png" for i in IDLE],
    "B": ["walker-guard.run.png"],
    "C": [f"skill_{i}.png" for i in SKILL],
    "D": [f"fx-{i}.png" for i in RACE],
    "E": [f"bust-{i}.png" for i in BUST],
}
LOTS["pilot"] = LOTS["B"] + [f"skill_{i}.png" for i in
    "strike heal bolt_fire wave_fire_light wave_fire_super claw_dark".split()] + ["fx-dragon.png", "bust-pal_healer.png", "bust-desert_aven.png"]
LOTS["all"] = [f for k in "ABCDE" for f in LOTS[k]]


def load(p):
    return np.array(Image.open(p).convert("RGBA")).astype(int)


def opaque(a):
    return a[..., 3] > 0


def edge(a):
    o = np.pad(opaque(a), 1)
    inner = o[:-2, 1:-1] & o[2:, 1:-1] & o[1:-1, :-2] & o[1:-1, 2:]
    return opaque(a) & ~inner


def magenta(a):
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    return int((edge(a) & (r > g + 55) & (b > g + 55) & (abs(r - b) < 70)).sum())


def residue(a):
    """Pixel màu nền tách còn sót ở mép: màu rực, lạc sắc so với mọi pixel quanh nó và hiếm trong cả hình."""
    c, o = a[..., :3].astype(float), opaque(a)
    mx, mn = c.max(-1), c.min(-1)
    d = np.where(mx > mn, mx - mn, 1)
    r, g, b = c[..., 0], c[..., 1], c[..., 2]
    hue = np.where(mx == r, (g - b) / d % 6, np.where(mx == g, (b - r) / d + 2, (r - g) / d + 4)) * 60
    vivid = o & (mx - mn > 50) & (mx - mn > 0.45 * mx)
    total, out = max(1, int(vivid.sum())), []
    for y, x in zip(*np.nonzero(edge(a) & vivid)):
        h = hue[y, x]
        near = np.abs((hue - h + 180) % 360 - 180) < 40
        if (near & vivid).sum() > 0.02 * total:
            continue
        w = (slice(max(0, y - 6), y + 7), slice(max(0, x - 6), x + 7))
        if (vivid[w] & ~near[w]).sum() > (vivid[w] & near[w]).sum():
            out.append((int(x), int(y)))
    return out


def colors(a):
    return {tuple(c) for c in np.unique(a[opaque(a)][:, :3], axis=0)}


def base(npc):
    """Ảnh đứng đã làm sạch nếu thuộc nhóm viền tím, còn lại là ảnh gốc trong game."""
    p = OUT / f"npc-{npc}.png"
    return load(p if npc in DIRTY and p.exists() else PUB / f"hd2d/npc-{npc}.png")


def binary(a, e):
    if ((a[..., 3] > 0) & (a[..., 3] < 255)).any():
        e.append("alpha phải đúng 0 hoặc 255")


def size(a, w, h, e):
    if a.shape[:2] != (h, w):
        e.append(f"cỡ {a.shape[1]}x{a.shape[0]}, cần {w}x{h}")
        return False
    return True


def check(name):
    p, e = OUT / name, []
    if not p.exists():
        return ["THIẾU FILE"]
    a = load(p)
    if name.startswith("npc-") and not name.endswith(".idle.png"):
        if size(a, 192, 192, e):
            binary(a, e)
            o = load(PUB / f"hd2d/{name}")
            diff = (a != o).any(-1) & (opaque(a) | opaque(o))
            ring = edge(o)
            q = np.pad(ring, 1)  # cho sửa mép và 1 lớp ngay trong mép
            ring = ring | q[:-2, 1:-1] | q[2:, 1:-1] | q[1:-1, :-2] | q[1:-1, 2:]
            if (diff & ~ring).any():
                e.append(f"{int((diff & ~ring).sum())} pixel BÊN TRONG bị đổi so với ảnh gốc (chỉ được sửa mép)")
            if (opaque(a) & ~opaque(o)).any():
                e.append("vẽ thêm pixel ra ngoài hình gốc")
            if (opaque(o) & ~opaque(a)).sum() > 0.04 * opaque(o).sum():
                e.append("xoá quá 4% hình gốc")
            if magenta(a) > 15 and name != "npc-mk_trader.png" or magenta(a) > 60:
                e.append(f"còn {magenta(a)} pixel viền tím")
    elif name.endswith(".idle.png"):
        npc = name[4:-9]
        if size(a, 768, 192, e):
            binary(a, e)
            b, fr = base(npc), [a[:, i * 192:(i + 1) * 192] for i in range(4)]
            if (fr[0] != b).any(-1)[opaque(fr[0]) | opaque(b)].any():
                e.append("khung 0 khác ảnh đứng")
            if colors(a) - colors(b):
                e.append(f"{len(colors(a) - colors(b))} màu lạ không có trong ảnh đứng")
            top = [int(np.nonzero(opaque(f).any(1))[0].min()) for f in fr]
            for i in (1, 2, 3):
                m = opaque(fr[i]) | opaque(b)
                d = (fr[i] != b).any(-1) & m
                if d[130:].any():
                    e.append(f"khung {i}: phần dưới y=130 bị đổi (chân và gấu áo phải đứng yên)")
                if d.sum() < 300:
                    e.append(f"khung {i}: gần như không cử động")
                if not 0 <= top[0] - top[i] <= 2:
                    e.append(f"khung {i}: đỉnh đầu lệch {top[0] - top[i]} px (cho phép 0..2)")
                if abs(int(opaque(fr[i]).sum()) - int(opaque(b).sum())) > 0.04 * opaque(b).sum():
                    e.append(f"khung {i}: diện tích lệch quá 4% (bị hở hoặc phình)")
    elif name == "walker-guard.run.png":
        if size(a, 1152, 192, e):
            binary(a, e)
            o = load(PUB / f"hd2d/{name}")
            if len(colors(a) - colors(o)) > 8:
                e.append("đổi bảng màu quá 8 màu so với bản cũ")
            for i in range(6):
                f, g = a[:, i * 192:(i + 1) * 192], o[:, i * 192:(i + 1) * 192]
                if int(np.nonzero(opaque(f).any(1))[0].max()) != 183:
                    e.append(f"khung {i}: chân không ở y=183")
                same = not ((f != g).any(-1) & (opaque(f) | opaque(g))).any()
                if i == 0 and not same:
                    e.append("khung 0 phải giữ nguyên bản cũ")
                if i and same and (a != o).any():  # giống hệt cả dải nghĩa là đã cài vào game rồi
                    e.append(f"khung {i}: vẫn là bản cũ bị hỏng")
                if islands(opaque(f)) > 0:
                    e.append(f"khung {i}: {islands(opaque(f))} mảnh rời khỏi thân")
    elif name.startswith("skill_"):
        if size(a, 256, 256, e):
            binary(a, e)
            s = a[::4, ::4]
            if (np.repeat(np.repeat(s, 4, 0), 4, 1) != a).any(-1)[opaque(a)].any():
                e.append("không đúng lưới 64x64 phóng x4")
            if len(colors(a)) > 48:
                e.append(f"{len(colors(a))} màu, tối đa 48")
            ys, xs = np.nonzero(opaque(a))
            if not len(ys):
                return e + ["ảnh rỗng"]
            if min(ys.min(), xs.min(), 255 - ys.max(), 255 - xs.max()) < 8:
                e.append("lề dưới 8 px")
            if max(np.ptp(ys), np.ptp(xs)) < 190:
                e.append("hình quá nhỏ (cạnh dài phải từ 190 px)")
            if magenta(a) > 15 and not any(k in name for k in PURPLE):
                e.append("nghi viền tím nền tách")
    elif name.startswith("fx-"):
        if size(a, 1152, 192, e):
            binary(a, e)
            n = [int(opaque(a[:, i * 192:(i + 1) * 192]).sum()) for i in range(6)]
            if min(n) < 40:
                e.append("có khung rỗng")
            if max(n) != n[2]:
                e.append("khung 2 (thứ ba) phải lớn nhất")
            if n[5] > 0.35 * n[2]:
                e.append("khung cuối chưa tan hết")
            if len(colors(a)) > 50:
                e.append(f"{len(colors(a))} màu, tối đa 50")
            for i in range(6):
                xs = np.nonzero(opaque(a[:, i * 192:(i + 1) * 192]).any(0))[0]
                if len(xs) and (xs.min() < 4 or xs.max() > 187):
                    e.append(f"khung {i}: chạm mép ô")
    elif name.startswith("bust-"):
        if size(a, 384, 384, e):
            binary(a, e)
            ys, xs = np.nonzero(opaque(a))
            if not len(ys):
                return e + ["ảnh rỗng"]
            if ys.max() != 383:
                e.append("thân phải chạm đáy ảnh")
            if not 12 <= ys.min() <= 40:
                e.append(f"đỉnh ở y={ys.min()}, cần 12..40")
            if xs.min() < 4 or xs.max() > 379:
                e.append("chạm mép trái/phải")
    if not name.startswith(("npc-", "fx-")):
        q = residue(a)
        if len(q) > (3 if name.startswith("skill_") else 6):
            e.append(f"{len(q)} pixel màu nền tách sót ở mép, vd. (x,y) = {q[:3]}")
    return e


PURPLE = "dark demon magic mana misfortune confuse order poison dispel weaken_mag death empress inverse love regen meditate".split()


def islands(o):
    """Số mảnh rời (dưới 12% thân) — dấu hiệu tay/giáo bị đứt."""
    lab, sizes = np.zeros(o.shape, int), []
    for y, x in zip(*np.nonzero(o)):
        if lab[y, x]:
            continue
        k, st, n = len(sizes) + 1, [(y, x)], 0
        lab[y, x] = k
        while st:
            cy, cx = st.pop()
            n += 1
            for dy in (-1, 0, 1):
                for dx in (-1, 0, 1):
                    v, u = cy + dy, cx + dx
                    if 0 <= v < o.shape[0] and 0 <= u < o.shape[1] and o[v, u] and not lab[v, u]:
                        lab[v, u] = k
                        st.append((v, u))
        sizes.append(n)
    return sum(s < 0.12 * sum(sizes) for s in sizes)


def twins(names):
    """Icon gần trùng nhau, kể cả với icon đang có trong game."""
    pool = [(n, OUT / n) for n in names if n.startswith("skill_") and (OUT / n).exists()]
    pool += [(f"(game) {p.name}", p) for p in sorted((PUB / "ui").glob("skill_*.png")) if p.name not in dict(pool)]
    v = []
    for n, p in pool:
        im = Image.open(p).convert("RGBA").resize((32, 32), Image.BOX)
        bg = Image.new("RGBA", im.size, (90, 90, 90, 255))
        bg.alpha_composite(im)
        v.append(np.array(bg.convert("RGB")).astype(float))
    return [f"{pool[i][0]} ~ {pool[j][0]}" for i in range(len(v)) for j in range(i)
            if not (pool[i][0].startswith("(") and pool[j][0].startswith("(")) and abs(v[i] - v[j]).mean() < 7]


def sheet(lot, names):
    (OUT / "review").mkdir(exist_ok=True)
    have = [n for n in names if (OUT / n).exists()]
    for kind, h, cols in (("skill_", 96, 12), ("bust-", 240, 6), ("npc-", 192, 2), ("fx-", 192, 1), ("walker-", 192, 1)):
        ims = [(n, Image.open(OUT / n).convert("RGBA")) for n in have if n.startswith(kind)]
        if not ims:
            continue
        ims = [(n, i.resize((i.width * h // i.height, h), Image.NEAREST)) for n, i in ims]
        w = max(i.width for _, i in ims) + 6
        s = Image.new("RGBA", (w * cols, (h + 16) * -(-len(ims) // cols)), (70, 90, 70, 255))
        d = ImageDraw.Draw(s)
        for k, (n, i) in enumerate(ims):
            x, y = k % cols * w, k // cols * (h + 16)
            s.alpha_composite(i, (x, y))
            d.text((x + 2, y + h + 2), n[:-4].replace("skill_", "").replace("bust-", ""), fill="white")
        s.convert("RGB").save(OUT / f"review/{lot}-{kind.strip('-_')}.png")
    for n in have:
        if n.endswith((".idle.png", ".run.png")) or n.startswith("fx-"):
            im = Image.open(OUT / n).convert("RGBA")
            fr = []
            for i in range(im.width // 192):
                g = Image.new("RGBA", (192, 192), (70, 90, 70, 255))
                g.alpha_composite(im.crop((i * 192, 0, i * 192 + 192, 192)))
                fr.append(g.convert("RGB").resize((384, 384), Image.NEAREST))
            fr[0].save(OUT / f"review/{n[:-4]}.gif", save_all=True, append_images=fr[1:], duration=170 if "idle" in n else 107, loop=0)


def main():
    lot = next((x for x in sys.argv[1:] if not x.startswith("-")), "all")
    names, bad = LOTS[lot], 0
    for n in names:
        for m in check(n):
            bad += 1
            print(f"LỖI  {n}: {m}")
    for t in twins(names):
        bad += 1
        print(f"LỖI  icon gần trùng: {t}")
    if "--sheet" in sys.argv:
        sheet(lot, names)
    print(f"LÔ {lot}: có {sum((OUT / n).exists() for n in names)}/{len(names)} file, LỖI {bad}")
    sys.exit(bool(bad))


if __name__ == "__main__":
    main()
