#!/usr/bin/env python3
"""Kiểm lô nhân vật chr-octo (Claude viết, Codex chỉ chạy, KHÔNG sửa).
  python3 art/src/hd2d/chr-octo/tools/check.py pilot|player|npc-a|npc-b|walker|all [--sheet]
Thoát 0 khi không còn lỗi. --sheet: xuất review/<lô>.png (bản cũ cạnh bản mới) và review/<id>.gif.
"""
import sys
import warnings
from pathlib import Path
from PIL import Image, ImageDraw

warnings.filterwarnings('ignore', category=DeprecationWarning)
LOT = Path(__file__).resolve().parents[1]
OLD = LOT.parents[3] / 'apps/client/public/hd2d'
K, CELL, FOOT, MAXC = 3, 192, 183, 48
PLAYER = ['player-male', 'player-female']
NPC_A = ['npc-' + s for s in '''summoner_mira forest_guide bia_shop bia_skill bia_free sau_guard sau_free gate_captain gate_guild
trainer_elin sq_healer sq_skill sq_free sq_pillar sq_arena sq_board sq_exchange sq_warehouse mk_general mk_trader mk_smith
pal_healer act_events ranch_keeper pet_master pet_shop arena_master'''.split()]
NPC_B = ['npc-' + s for s in '''act_reward arena_free east_camp east_free fish_free isl_captain pal_advisor pal_guild pet_bless
pet_enhance pet_fusion pet_hatch west_free west_healer'''.split()]
WALKER = {'walker-baker': 6, 'walker-boy': 6, 'walker-girl': 6, 'walker-guard': 6, 'walker-elder': 8, 'walker-traveller': 8}
KIDS = {'walker-boy', 'walker-girl'}


def files(i):
    """Các dải phải có: tên file -> số khung."""
    f = {'final': 1, 'idle': 4}
    if i in PLAYER:
        f |= {'run': 6, 'run-down': 6, 'run-up': 6}
    if i in WALKER:
        f['run'] = WALKER[i]
    return f


LOTS = {'pilot': {i: {'final': 1} for i in ('player-male', 'player-female', 'npc-gate_captain', 'npc-sq_skill')},
        'player': {i: files(i) for i in PLAYER}, 'npc-a': {i: files(i) for i in NPC_A},
        'npc-b': {i: files(i) for i in NPC_B}, 'walker': {i: files(i) for i in WALKER}}
LOTS['all'] = {k: v for n in ('player', 'npc-a', 'npc-b', 'walker') for k, v in LOTS[n].items()}


def check(i, want):
    err, strips = [], {}
    for name, n in want.items():
        p = LOT / i / f'{name}.png'
        if not p.exists():
            err.append(f'{name}: THIẾU FILE')
            continue
        im = Image.open(p)
        if im.mode != 'RGBA' or im.size != (CELL * n, CELL):
            err.append(f'{name}: phải là RGBA {CELL * n}x{CELL}, đang {im.mode} {im.size}')
            continue
        if not set(im.getchannel('A').getdata()) <= {0, 255}:
            err.append(f'{name}: alpha phải chỉ có 0 hoặc 255')
        small = im.resize((64 * n, 64), Image.NEAREST)
        flat = Image.new('RGBA', im.size)
        flat.paste(im, (0, 0), im.getchannel('A').point(lambda a: 255 if a else 0))
        sf = Image.new('RGBA', small.size)
        sf.paste(small, (0, 0), small.getchannel('A').point(lambda a: 255 if a else 0))
        if sf.resize(im.size, Image.NEAREST).tobytes() != flat.tobytes():
            err.append(f'{name}: không phải khối 3x3 tuyệt đối')
            continue
        fr = strips[name] = [sf.crop((64 * k, 0, 64 * k + 64, 64)) for k in range(n)]
        for k, f in enumerate(fr):
            b = f.getbbox()
            if not b:
                err.append(f'{name}[{k}]: khung rỗng')
                continue
            if b[3] * K != FOOT:
                err.append(f'{name}[{k}]: đáy chân ở y={b[3] * K}, phải đúng {FOOT}')
            if b[0] < 1 or b[2] > 63 or b[1] < 1:
                err.append(f'{name}[{k}]: chạm mép ô {b}')
            px, seen = f.load(), 0
            for y in range(64):
                for x in range(64):
                    if px[x, y][3] and not any(0 <= x + a < 64 and 0 <= y + d < 64 and px[x + a, y + d][3]
                                               for a in (-1, 0, 1) for d in (-1, 0, 1) if a or d):
                        seen += 1
            if seen:
                err.append(f'{name}[{k}]: {seen} pixel rời lơ lửng')
        if len({f.tobytes() for f in fr}) != n:
            err.append(f'{name}: có khung trùng y hệt nhau')
        if name.startswith('run'):
            m = [f.transpose(Image.FLIP_LEFT_RIGHT).crop(f.transpose(Image.FLIP_LEFT_RIGHT).getbbox() or (0, 0, 1, 1)).tobytes() for f in fr]
            if any(f.crop(f.getbbox() or (0, 0, 1, 1)).tobytes() in m for f in fr):
                err.append(f'{name}: có khung chỉ là lật gương của khung khác')
    if 'final' in strips and 'idle' in strips and strips['final'][0].tobytes() != strips['idle'][0].tobytes():
        err.append('final.png phải giống hệt khung 0 của idle.png')
    if 'idle' in strips:
        bb = [f.getbbox() for f in strips['idle'] if f.getbbox()]
        if bb and max(b[1] for b in bb) - min(b[1] for b in bb) > 2:
            err.append('idle: đầu nhấp nhô quá 2 pixel')
        feet = {f.crop((0, 58, 64, 64)).tobytes() for f in strips['idle']}
        if len(feet) > 1:
            err.append('idle: bàn chân (3 hàng cuối) phải đứng yên ở cả 4 khung')
    if 'final' in strips and strips['final'][0].getbbox():
        b = strips['final'][0].getbbox()
        h, (lo, hi) = b[3] - b[1], ((36, 46) if i in KIDS else (48, 60))
        if not lo <= h <= hi:
            err.append(f'final: cao {h} pixel nghệ thuật, phải {lo}-{hi}')
    col = {c[:3] for fr in strips.values() for f in fr for c in f.getdata() if c[3]}
    if len(col) > MAXC:
        err.append(f'{len(col)} màu, tối đa {MAXC} cho cả bộ')
    if any(r > 200 and g < 60 and b > 200 for r, g, b in col):
        err.append('còn viền/nền magenta')
    if any(max(c) < 8 for c in col):
        err.append('có đen tuyền (outline phải là màu tối theo sắc vật)')
    return err, strips


def sheet(lot, res):
    out = LOT / 'review'
    out.mkdir(exist_ok=True)
    row = [(i, n, fr) for i, (_, st) in res.items() for n, fr in st.items() if n != 'idle' or lot != 'pilot']
    if not row:
        return
    W = CELL * (2 + max(len(fr) for *_, fr in row))
    S = Image.new('RGB', (W, 206 * len(row)), (96, 110, 90))
    d = ImageDraw.Draw(S)
    for r, (i, n, fr) in enumerate(row):
        d.text((4, r * 206 + 1), f'{i} {n}  |  old  |  new', fill='white')
        o = OLD / (f'{i}.png' if n == 'final' else f'{i}.{n}.png')
        if o.exists():
            c = Image.open(o).convert('RGBA').crop((0, 0, CELL, CELL))
            S.paste(c, (0, r * 206 + 14), c)
        for k, f in enumerate(fr):
            b = f.resize((CELL, CELL), Image.NEAREST)
            S.paste(b, (CELL * (k + 2) - 96, r * 206 + 14), b)
        if len(fr) > 1:
            g = []
            for f in fr:
                c = Image.new('RGB', (384, 384), (96, 110, 90))
                b = f.resize((384, 384), Image.NEAREST)
                c.paste(b, (0, 0), b)
                g.append(c)
            g[0].save(out / f'{i}.{n}.gif', save_all=True, append_images=g[1:], duration=170 if n == 'idle' else 90, loop=0)
    S.save(out / f'{lot}.png')
    print('ảnh duyệt:', out / f'{lot}.png')


if __name__ == '__main__':
    lot = sys.argv[1] if len(sys.argv) > 1 else 'all'
    res = {i: check(i, w) for i, w in LOTS[lot].items()}
    bad = 0
    for i, (e, _) in res.items():
        print(('ĐẠT  ' if not e else 'LỖI  ') + i)
        for x in e:
            print('      -', x)
        bad += len(e)
    need = sum(len(w) for w in LOTS[lot].values())
    have = sum((LOT / i / f'{n}.png').exists() for i, w in LOTS[lot].items() for n in w)
    print(f'{lot}: {have}/{need} file, {sum(not e for e, _ in res.values())}/{len(res)} nhân vật đạt, LỖI {bad}')
    if '--sheet' in sys.argv:
        sheet(lot, res)
    sys.exit(bad > 0)
