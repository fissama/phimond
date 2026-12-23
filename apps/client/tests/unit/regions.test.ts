import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { isRegion, PALMS, regionProps, signedDistance } from '../../src/render/regions.ts';

const root = fileURLToPath(new URL('../../../../', import.meta.url));
const assets = JSON.parse(readFileSync(`${root}apps/client/public/hd2d/assets.json`, 'utf8')) as Record<string, unknown>;
const maps = readdirSync(`${root}data/maps/p01`).map((f) => JSON.parse(readFileSync(`${root}data/maps/p01/${f}`, 'utf8')) as { id: string; theme: string; layout: string[]; npcs: { id: string }[] });

describe('vùng Bãi biển, Sa Mạc và Mỏm Đá Gió', () => {
  const regions = maps.filter((m) => isRegion(m.theme));
  it('đủ 5 map biển + 6 map sa mạc + 6 map núi', () => expect(regions.length).toBe(17));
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
