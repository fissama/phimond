#!/usr/bin/env python3
"""P02-R03 / P02-D08 — kiểm hướng, chân và khung động tác của đủ 160 atlas pet trước khi đóng P02.

  python3 tools/p02/check_battle_sprites.py [--out "Claude outputs/p02/sprites"] [--only species_0071,...]

Nguồn: `.ai/plan/phases/P10-pet-model/redraw-kit/owner-atlas-selection-160.json` (đường dẫn + SHA-256 đã duyệt).
Atlas P10: 4 cột × 5 hàng, ô 281 px, hàng idle/move/attack/cast/down, mặt quay TRÁI (client lật cho phe bên trái).

Client trận đấu (apps/client/src/ui/Battle.tsx) neo mọi hàng theo `footPad` = khoảng trống dưới chân thấp nhất của
hàng idle, bóng và thanh HP/MP đặt theo điểm neo đó, rộng theo `bodyW` (trung bình bề rộng hàng idle).
Script đo đúng các số này cho từng khung và báo:

- `empty`      (lỗi)  khung trống.
- `clipped`    (lỗi)  thân chạm mép ô → bị cắt khi hiển thị.
- `foot_jitter`(cảnh báo) chân nhảy trong cùng một hàng lặp (idle/move) > 10 px nguồn (~5 px trên màn).
- `sink`       (cảnh báo) hàng attack/cast có chân xuống DƯỚI điểm neo idle > 8 px → lún khỏi bóng khi đánh.
- `lift`       (thông tin) attack/cast bật lên > 18 px so với điểm neo (nhảy/bổ nhào — thường là chủ ý).
- `lunge`      (thông tin) tâm thân khi attack dịch > 45% bodyW so với idle → kiểm tay xem đòn có lệch khỏi mục tiêu.
- `facing`     (thông tin) khối thân idle nghiêng về PHẢI (atlas phải quay trái) — heuristic, owner xác nhận bằng ảnh.

Ra: bảng ảnh `sheet-NN.png` (20 loài/tấm: mỗi loài 1 dải 20 khung, đường neo đỏ, bóng xám như trong trận) và
`report.json`; in tóm tắt markdown ra stdout để dán vào `.ai/plan/phases/P02-pve/evidence/`.
"""
import argparse, json, os, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, '..', '..'))
CELL, COLS, ROWS = 281, 4, 5
ROW_NAMES = ['idle', 'move', 'attack', 'cast', 'down']
ALPHA = 40
JITTER_PX, FLOAT_PX, SINK_PX, LUNGE_FRAC = 10, 18, 8, 0.45
THUMB = 100          # cỡ khung trong bảng ảnh
PER_SHEET = 20

ap = argparse.ArgumentParser()
ap.add_argument('--out', default=os.path.join(ROOT, 'Claude outputs', 'p02', 'sprites'))
ap.add_argument('--selection', default=os.path.join(ROOT, '.ai/plan/phases/P10-pet-model/redraw-kit/owner-atlas-selection-160.json'))
ap.add_argument('--only', default='')
a = ap.parse_args()

sel = json.load(open(a.selection))['species']
ids = sorted(sel)
if a.only:
    want = set(a.only.split(','))
    ids = [i for i in ids if i in want]
os.makedirs(a.out, exist_ok=True)


def font(size):
    for p in ['/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', '/System/Library/Fonts/Supplemental/Arial Unicode.ttf', '/Library/Fonts/Arial Unicode.ttf']:
        if os.path.exists(p):
            return ImageFont.truetype(p, size)
    return ImageFont.load_default()


F_SMALL, F_NAME = font(12), font(15)


def measure(arr):
    """Số đo từng khung: (feet, width, height, cx, xmin, xmax, ymin) hoặc None nếu trống."""
    out = []
    for r in range(ROWS):
        row = []
        for c in range(COLS):
            al = arr[r * CELL:(r + 1) * CELL, c * CELL:(c + 1) * CELL, 3] > ALPHA
            ys, xs = np.where(al)
            if len(ys) == 0:
                row.append(None)
                continue
            row.append(dict(feet=int(CELL - 1 - ys.max()), width=int(xs.max() - xs.min() + 1), height=int(CELL - ys.min()),
                            cx=float(xs.mean()), xmin=int(xs.min()), xmax=int(xs.max()), ymin=int(ys.min()),
                            left_mass=float((xs < CELL / 2).mean())))
        out.append(row)
    return out


def check(sid, m):
    flags = []
    idle = [f for f in m[0] if f]
    if not idle:
        return [dict(kind='empty', level='error', row='idle', detail='hàng idle trống')], {}
    anchor = min(f['feet'] for f in idle)
    body_w = float(np.mean([f['width'] for f in idle]))
    idle_cx = float(np.mean([f['cx'] for f in idle]))
    for r, name in enumerate(ROW_NAMES):
        for c, f in enumerate(m[r]):
            if f is None:
                flags.append(dict(kind='empty', level='error', row=name, frame=c, detail='khung trống'))
                continue
            if f['xmin'] <= 0 or f['xmax'] >= CELL - 1 or f['ymin'] <= 0:
                flags.append(dict(kind='clipped', level='error', row=name, frame=c, detail='thân chạm mép ô'))
        fr = [f for f in m[r] if f]
        if not fr:
            continue
        feet = [f['feet'] for f in fr]
        if name in ('idle', 'move') and max(feet) - min(feet) > JITTER_PX:
            flags.append(dict(kind='foot_jitter', level='warn', row=name, detail=f'chân nhảy {max(feet) - min(feet)} px trong hàng'))
        if name in ('attack', 'cast'):
            sink = anchor - min(feet)      # > 0: chân xuống dưới đường neo/bóng (lún) — lỗi nhìn thấy được
            lift = max(feet) - anchor      # > 0: bật nhảy/bay lên khi ra đòn — thường là chủ ý của động tác
            if sink > SINK_PX:
                flags.append(dict(kind='sink', level='warn', row=name, detail=f'chân lún dưới bóng {sink} px'))
            if lift > FLOAT_PX:
                flags.append(dict(kind='lift', level='info', row=name, detail=f'bật lên {lift} px khi ra đòn'))
        if name == 'attack':
            drift = max(abs(f['cx'] - idle_cx) for f in fr)
            if drift > LUNGE_FRAC * body_w:
                flags.append(dict(kind='lunge', level='info', row=name, detail=f'tâm thân dịch {drift:.0f} px ({drift / body_w:.0%} bodyW)'))
    lm = float(np.mean([f['left_mass'] for f in idle]))
    if lm < 0.45:
        flags.append(dict(kind='facing', level='info', row='idle', detail=f'khối thân lệch phải ({lm:.0%} bên trái) — atlas phải quay trái'))
    return flags, dict(anchor=anchor, bodyW=round(body_w), idle_cx=round(idle_cx))


def strip(sid, name, im, m, geo, flags):
    """Một dải 20 khung thu nhỏ: đường neo đỏ (điểm chân runtime), bóng như trong trận, khung có cờ viền cam/đỏ."""
    k = THUMB / CELL
    W, H = COLS * ROWS * THUMB + 230, THUMB + 22
    out = Image.new('RGB', (W, H), (34, 38, 48))
    d = ImageDraw.Draw(out)
    bad = {(f.get('row'), f.get('frame')) for f in flags if f['level'] == 'error'}
    warn_rows = {f.get('row') for f in flags if f['level'] == 'warn'}
    d.text((6, 6), sid.replace('species_', '#'), fill=(255, 230, 160), font=F_NAME)
    d.text((6, 28), name[:26], fill=(220, 225, 235), font=F_SMALL)
    lv = [f for f in flags if f['level'] != 'info']
    d.text((6, 48), ('OK' if not lv else f'{len(lv)} cờ'), fill=(120, 220, 140) if not lv else (255, 160, 80), font=F_SMALL)
    for i, f in enumerate(flags[:4]):
        d.text((6, 64 + i * 14), f"{f['row']}:{f['kind']}", fill=(255, 170, 90) if f['level'] != 'info' else (150, 180, 220), font=F_SMALL)
    x0 = 230
    base_y = THUMB - geo.get('anchor', 0) * k
    for r, rn in enumerate(ROW_NAMES):
        for c in range(COLS):
            x = x0 + (r * COLS + c) * THUMB
            d.rectangle([x, 0, x + THUMB - 1, THUMB - 1], fill=(48, 54, 66) if r % 2 == 0 else (42, 47, 58))
            # bóng như client: rộng 0,95 × bodyW, cao ~0,22 × bodyW, tâm ở giữa ô, nằm trên đường neo
            bw = geo.get('bodyW', 120) * k * 0.95
            bh = max(4, geo.get('bodyW', 120) * k * 0.22)
            cx = x + THUMB / 2
            d.ellipse([cx - bw / 2, base_y - bh / 2, cx + bw / 2, base_y + bh / 2], fill=(20, 22, 28))
            cell = im.crop((c * CELL, r * CELL, (c + 1) * CELL, (r + 1) * CELL)).resize((THUMB, THUMB), Image.LANCZOS)
            out.paste(cell, (x, 0), cell)
            d.line([x, base_y, x + THUMB - 1, base_y], fill=(230, 60, 60), width=1)
            if (rn, c) in bad:
                d.rectangle([x, 0, x + THUMB - 1, THUMB - 1], outline=(255, 60, 60), width=2)
            elif rn in warn_rows:
                d.rectangle([x, 0, x + THUMB - 1, THUMB - 1], outline=(255, 160, 60), width=1)
            if c == 0:
                d.text((x + 3, THUMB + 3), rn, fill=(200, 205, 215), font=F_SMALL)
    return out


report, strips = {}, []
for sid in ids:
    s = sel[sid]
    path = os.path.join(ROOT, s['candidate_path'])
    if not os.path.exists(path):
        report[sid] = dict(name=s.get('name', ''), flags=[dict(kind='missing', level='error', detail=path)])
        continue
    im = Image.open(path).convert('RGBA')
    if im.size != (CELL * COLS, CELL * ROWS):
        report[sid] = dict(name=s.get('name', ''), flags=[dict(kind='size', level='error', detail=str(im.size))])
        continue
    m = measure(np.array(im))
    flags, geo = check(sid, m)
    report[sid] = dict(name=s.get('name', ''), sha256=s.get('sha256', ''), geometry=geo, flags=flags)
    strips.append(strip(sid, s.get('name', ''), im, m, geo, flags))

sheets = []
for n in range(0, len(strips), PER_SHEET):
    part = strips[n:n + PER_SHEET]
    sh = Image.new('RGB', (part[0].width, sum(p.height for p in part)), (20, 22, 28))
    y = 0
    for p in part:
        sh.paste(p, (0, y))
        y += p.height
    fn = os.path.join(a.out, f'sheet-{n // PER_SHEET + 1:02d}.png')
    sh.save(fn, optimize=True)
    sheets.append(os.path.relpath(fn, ROOT))
json.dump(dict(total=len(ids), sheets=sheets, thresholds=dict(jitter_px=JITTER_PX, lift_px=FLOAT_PX, sink_px=SINK_PX, lunge_frac=LUNGE_FRAC), species=report),
          open(os.path.join(a.out, 'report.json'), 'w'), ensure_ascii=False, indent=1)

err = {k: v for k, v in report.items() if any(f['level'] == 'error' for f in v['flags'])}
warn = {k: v for k, v in report.items() if k not in err and any(f['level'] == 'warn' for f in v['flags'])}
info = sum(1 for v in report.values() for f in v['flags'] if f['level'] == 'info')
print(f'# Kiểm sprite trận đấu — {len(ids)} loài\n')
print(f'- Lỗi (chặn): **{len(err)}** loài · Cảnh báo: **{len(warn)}** loài · Thông tin (bật lên/lunge/hướng): {info} mục')
print(f'- Bảng ảnh: {len(sheets)} tấm trong `{os.path.relpath(a.out, ROOT)}`\n')
for title, group in (('Lỗi', err), ('Cảnh báo', warn)):
    if not group:
        continue
    print(f'## {title}\n\n| Loài | Tên | Cờ |\n|---|---|---|')
    for k, v in group.items():
        fl = '; '.join(f"{f.get('row', '')} {f['kind']}: {f['detail']}" for f in v['flags'] if f['level'] != 'info')
        print(f'| {k} | {v["name"]} | {fl} |')
    print()
sys.exit(1 if err else 0)
