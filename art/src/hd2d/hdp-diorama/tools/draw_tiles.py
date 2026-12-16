"""Repaint wrap joins by quilting overlapping material along minimum-error paths."""
import sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageEnhance

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT.parent / 'hdp-ui-oc/tools'))
from draw_ui import catalog

STRIPS = {'cliff-forest-ledge': (0, 60), 'city-wall-cap': (0, 49), 'city-roof-ridge': (7, 50)}


def wrap_join(data, axis, closed):
    # Choose a pitch matching the material (notably roof courses and timber bays).
    src = np.moveaxis(data, axis, 1)
    height, width = src.shape[:2]
    values = src.astype(np.float32)
    best = float('inf')
    for overlap in range(max(6, width//22), width//3):
        residual = np.abs(values[:, :overlap] - values[:, -overlap:]).mean(axis=2)
        error = residual.mean() + 0.1 * residual.std()
        if error < best:
            best, span, costs = error, overlap, residual
    pitch = width - span
    # Offset by half the new tile. The two untrimmed tails now overlap at its centre.
    shifted = np.roll(src[:, :pitch], pitch//2, axis=1)
    start = pitch//2
    costs = costs.copy()
    costs[:, :2] += 500
    costs[:, -2:] += 500
    anchor = np.argmin(costs[0] + costs[-1])
    if closed:
        costs[0, :] += 1e5 * (np.arange(span) != anchor)
    trace = np.zeros_like(costs, dtype=int)
    for y in range(1, height):
        previous = np.pad(costs[y-1], 1, constant_values=1e8)
        options = np.stack((previous[:-2]+1, previous[1:-1], previous[2:]+1))
        trace[y] = options.argmin(axis=0)-1
        costs[y] += options.min(axis=0)
    x = anchor if closed else np.argmin(costs[-1])
    for y in reversed(range(height)):
        shifted[y, start:start+x] = src[y, pitch:pitch+x]
        x += trace[y, x]
    return np.moveaxis(np.roll(shifted, -start, axis=1), 1, axis)


def phase(data, axis):
    # Locate the UV origin on a typical midtone patch, away from recesses.
    src = np.moveaxis(data, axis, 1).astype(float)
    diff = np.abs(src - np.roll(src, 1, axis=1)).mean(axis=(0, 2))
    opaque = src[:, :, 3] > 0
    light = src[:, :, :3].mean(axis=2)
    levels = (light * opaque).sum(axis=0) / opaque.sum(axis=0).clip(1)
    half = len(levels)//2
    score = np.abs(levels - levels.mean()) + diff
    score += np.maximum(0, diff - np.roll(diff, half)) * 10
    for shift in range(-3, 5):
        score += np.maximum(0, .91 * levels.mean() - np.roll(levels, shift)) * 3
    score += (diff == 0)*12
    score += (diff > diff.mean()*1.15)*100
    return np.roll(data, -int(score.argmin()), axis=axis)


def texture(name, size):
    original = Image.open(ROOT / name / 'raw-01.png').convert('RGB')
    strip = name in STRIPS
    both = name.endswith('-top') or name.startswith('city-roof-tiles')
    if strip:
        rgb = np.array(original).astype(int)
        red, green, blue = rgb.transpose(2, 0, 1)
        key = (red-green > 44) & (blue-green > 36) & (blue > red*0.69)
        original.putalpha(Image.fromarray((~key).astype('uint8')*255))
        original = original.crop(original.getbbox())
    if name in ('forest-step-face', 'city-step-face', 'city-plinth-face'):
        rows = np.array(original).mean(axis=(1, 2))
        indices = np.flatnonzero(rows < 239)
        original = original.crop((0, indices[0]+12, original.width, indices[-1]-20))
    if name == 'earth-bank-face':
        original = original.crop((0, 0, original.width, 602))
    if name.startswith('cliff-forest-face'):
        rgb = np.array(original, dtype=float)
        red, green, blue = rgb.transpose(2, 0, 1)
        if name.endswith('deep'):
            moss = (green > red*.93) & (green > blue*1.08)
            rgb[moss] *= [.79, 1.09, 1.33]
        else:
            moss = (green > red*.70) & (green > blue*1.68) & (green > 57)
            rgb[moss] *= [.56, 1.16, .81]
            stone = (red < green*1.21) & (blue > green*.83) & (green > 60)
            rgb[stone] *= [.85, 1.02, 1.17]
        original = Image.fromarray(rgb.clip(0, 255).astype('uint8'))
    if name == 'city-step-top':
        original = original.crop((0, 0, original.width*2//3, original.height//3))
    if name == 'forest-step-top':
        original = original.crop((0, 0, original.width, original.height*3//5))
    if name == 'city-wall-cap':
        original = original.crop((0, 15, original.width, original.height))
    if not both and not strip:
        # Discard partial mortar courses at the top/bottom of the source.
        rows = np.array(original).mean(axis=(1, 2))
        limit = len(rows)//6
        threshold = rows[limit:-limit].mean()
        start = next((y for y in range(limit) if rows[y:y+12].mean() > .91*threshold), 0)
        end = next((y for y in range(len(rows), len(rows)-limit, -1)
                    if rows[y-15:y].mean() > .99*threshold), len(rows))
        original = original.crop((0, start, original.width, end))
    offset, height = STRIPS.get(name, (0, size[1]))
    work = original.resize((600, round(height*1.22) if both else height), Image.Resampling.BOX)
    work = ImageEnhance.Color(work).enhance(0.78 if name.startswith(('cliff','earth','city-roof')) else 0.94)
    array = np.array(work.convert('RGBA'))
    if strip:
        array[:, :, 3] = np.where(array[:, :, 3] >= 155, 255, 0)
        array[array[:, :, 3]==0] = 0
    array = wrap_join(array, 1, False)
    if both:
        array = wrap_join(array, 0, True)
    tile = Image.fromarray(array).resize((512, height), Image.Resampling.NEAREST)
    if not both and not strip:
        # Three stepped shade bands at the foot of the wall, following local facets.
        a = np.array(tile)
        y = np.arange(height)[:, None]
        threshold = a[:, :, 0].astype(float)/255 - .5
        shade = np.clip(np.floor(18*y/height - 14 + threshold), 0, 3)
        a[:, :, :3] = a[:, :, :3] * (1 - shade[:, :, None] * np.array([.033, .031, .023]))
        tile = Image.fromarray(a)
    colors = 64 if name.startswith("cliff-forest-face") else 42
    rgb = tile.convert('RGB').quantize(colors, dither=Image.Dither.NONE).convert('RGB')
    if name in ('cliff-forest-face', 'cliff-forest-face-tall'):
        # Keep sparse fern pixels separate from the dominant earth palette.
        source = np.array(tile, dtype=float)
        result = np.array(rgb)
        mask = (source[:, :, 1] > source[:, :, 0]*1.05) & (source[:, :, 1] > 65)
        greens = np.array([[66, 78, 38], [94, 112, 49], [137, 152, 62], [178, 185, 86]])
        result[mask] = greens[np.digitize(source[:, :, 1][mask], [96, 137, 177])]
        rgb = Image.fromarray(result)
    rgb.putalpha(tile.getchannel('A'))
    result = Image.new('RGBA', size)
    result.paste(rgb, (0, offset), rgb)
    array = phase(np.array(result), 1)
    if both:
        array = phase(array, 0)
    return Image.fromarray(array)


if __name__ == '__main__':
    for name, size, _ in catalog(False):
        tile = texture(name, size)
        tile.save(ROOT / name / 'final.png')
