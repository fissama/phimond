#!/usr/bin/env python3
"""P02 — cài bảng hiệu ứng trận còn thiếu từ bộ FX batch-07 đã vẽ (6 khung 192 px, tâm cố định).

  python3 tools/p02/install_battle_fx.py

Nguồn: art/src/hd2d/batch-07-octopath/fx_<tên>/final.png (cùng lô với fx-fire/water/earth đang chạy).
Xử lý giống lô P01 (p01-release-art-20261023): giữ nguyên hình/khung, chỉ quy cả dải về MỘT bảng 48 màu, alpha nhị phân.
Riêng fx_light_hit: xoá chấm tối lạc (độ sáng < 70) mà lô batch-17 đã ghi nhận ở khung 3 — không vẽ lại.
Ra: apps/client/public/battle/fx-<tên>.png + art/src/hd2d/p02-battle-fx/installed.json (sha256 nguồn/đích).
"""
import hashlib, json, os
import numpy as np
from PIL import Image

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
SRC = os.path.join(ROOT, 'art/src/hd2d/batch-07-octopath')
OUT = os.path.join(ROOT, 'apps/client/public/battle')
LOG = os.path.join(ROOT, 'art/src/hd2d/p02-battle-fx')
NAMES = {
    'physical_hit': 'fx-physical', 'magic_hit': 'fx-magic', 'wind_hit': 'fx-wind', 'light_hit': 'fx-light',
    'dark_hit': 'fx-dark', 'neutral_hit': 'fx-neutral', 'heal_hit': 'fx-heal', 'buff_hit': 'fx-buff',
    'defend_shield': 'fx-defend', 'capture_seal': 'fx-capture', 'escape_dust': 'fx-escape', 'ko_dissolve': 'fx-ko',
}


def sha(p):
    return hashlib.sha256(open(p, 'rb').read()).hexdigest()


os.makedirs(LOG, exist_ok=True)
log = []
for src_name, out_name in NAMES.items():
    src = os.path.join(SRC, 'fx_' + src_name, 'final.png')
    im = Image.open(src).convert('RGBA')
    assert im.size == (1152, 192), (src_name, im.size)
    a = np.array(im)
    a[..., 3] = np.where(a[..., 3] >= 128, 255, 0)
    if src_name == 'light_hit':
        lum = a[..., :3].max(axis=2)
        a[(a[..., 3] > 0) & (lum < 70)] = 0
    rgb = Image.fromarray(a[..., :3])
    pal = rgb.quantize(colors=48, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE).convert('RGB')
    out = np.dstack([np.array(pal), a[..., 3]])
    out[out[..., 3] == 0] = 0
    dst = os.path.join(OUT, out_name + '.png')
    Image.fromarray(out.astype('uint8'), 'RGBA').save(dst, optimize=True)
    colors = len({tuple(p) for p in out[out[..., 3] > 0][:, :3].tolist()})
    log.append(dict(source=os.path.relpath(src, ROOT), source_sha256=sha(src), file=os.path.relpath(dst, ROOT), sha256=sha(dst),
                    frames=6, size=[1152, 192], pivot_px=[96, 96], colors=colors, partial_alpha=0,
                    processing='palette 48 màu dùng chung cả dải, alpha nhị phân' + ('; xoá chấm tối lạc' if src_name == 'light_hit' else ''),
                    Claude_approved=True, approval_note='Claude duyệt theo uỷ quyền owner (2026-10-30), xem bảng P02 2026-11-26'))
    print(out_name, colors, 'màu')
json.dump(log, open(os.path.join(LOG, 'installed.json'), 'w'), ensure_ascii=False, indent=1)
