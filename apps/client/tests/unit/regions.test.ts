import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { REGION_SPECS } from '../../src/render/regionThemes.ts';
import { isRegion, PALMS, regionProps, signedDistance } from '../../src/render/regions.ts';

const root = fileURLToPath(new URL('../../../../', import.meta.url));
const assets = JSON.parse(readFileSync(`${root}apps/client/public/hd2d/assets.json`, 'utf8')) as Record<string, unknown>;
const load = (dir: string) => readdirSync(`${root}data/maps/${dir}`).map((f) => JSON.parse(readFileSync(`${root}data/maps/${dir}/${f}`, 'utf8')) as { id: string; theme: string; layout: string[]; npcs: { id: string }[] });
const maps = [...load('p01'), ...load('towers')];

describe('các vùng ngoài thành (Lv10–200)', () => {
  const regions = maps.filter((m) => isRegion(m.theme));
  it('đủ map: 17 map Lv10–25, 39 map Lv25–200, 17 map chưa mở, 28 tầng mẫu', () => expect(regions.length).toBe(17 + 39 + 17 + 28));
  it('mọi ảnh trong bảng cấu hình vùng đều có trong client', () => {
    for (const [k, s] of Object.entries(REGION_SPECS)) {
      const ids = [...Object.values(s.props).flat(), ...s.side, ...s.low, ...s.ledge, ...s.decals, ...s.bands.map((b) => b[0]), ...(s.fg ?? []), ...(s.floor ? [s.floor] : ['ground', 'path', 'slab', 'cliff', 'bank'].map((f) => `${s.kit}-${f}`))];
      if (k !== 'ship') ids.push(s.portal); // tàu không có cổng, chỉ có trụ
      for (const id of ids) expect(assets[id], `${k}: ${id}`).toBeTruthy();
    }
  });
  it('mọi ký tự vật cản đều có ảnh trong client', () => {
    for (const m of regions)
      for (const ch of new Set(m.layout.join(''))) {
        if ('.,:=#~x'.includes(ch)) continue;
        const ids = regionProps(m.theme, ch, m.id)!;
        expect(ids.length, `${m.id} '${ch}'`).toBeGreaterThan(0);
        for (const id of ids)
          for (const a of PALMS[id] ? [`${id}-trunk`, `${id}-canopy`] : [id]) {
            expect(assets[a], a).toBeTruthy();
            expect(existsSync(`${root}apps/client/public/hd2d/${a}.png`), a).toBe(true);
          }
      }
  });
  it('mọi NPC của vùng có sprite', () => {
    for (const m of regions) for (const n of m.npcs) expect(assets[`npc-${n.id}`], n.id).toBeTruthy();
  });
  it('khoảng cách bờ: dương trong nước, âm trên cát', () => {
    const d = signedDistance((_x, z) => z < 3, 0, 0, 8, 8, 4);
    expect(d.data[4 * d.nx + 16]).toBeGreaterThan(1);
    expect(d.data[28 * d.nx + 16]).toBeLessThan(-3);
  });
});
