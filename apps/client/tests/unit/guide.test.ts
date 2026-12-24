import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { Character } from '@phimond/protocol';
import type { Content } from '../../src/game/content.ts';
import { goalLabel, questGoal, routes } from '../../src/game/guide.ts';
import { Grid } from '../../src/world/grid.ts';
import { questViews } from '../../src/game/quests.ts';

// Dữ liệu thật của game (map, NPC, nhiệm vụ), dựng thành catalog như server gửi.
const data = new URL('../../../../data/', import.meta.url).pathname;
const json = (p: string) => JSON.parse(readFileSync(data + p, 'utf8'));
const maps: Record<string, any> = {};
const npcs: Record<string, any> = json('npcs/npcs.json');
for (const f of readdirSync(`${data}maps/p01`)) {
  const m = json(`maps/p01/${f}`);
  if (!m.portals) continue;
  maps[m.id] = { spawn_zones: [], wild_spawns: [], ...m, portals: m.portals ?? [] };
  for (const n of m.npcs ?? []) npcs[n.id] = { ...npcs[n.id], ...n, map_id: m.id };
}
const content = {
  cat: { maps, npcs, quests: json('quests/quests.json') },
  map: (id: string) => maps[id],
  mapName: (id: string) => maps[id]?.name ?? id,
  speciesName: (id: string) => id,
  npcsOn: (id: string) => Object.values(npcs).filter((n) => n.map_id === id),
  guardNeeded: () => 0,
} as unknown as Content;
const hero = (level: number, quests: object, visited: string[] = []) => ({ level, quests, visited, tower_cleared: {} }) as unknown as Character;
const done = { progress: 9, claimed: true };
const view = (ch: Character, id: string) => questViews(ch, content).find((v) => v.q.id === id)!;
const WOODS = 'emerald_forest_main_woods';
const DEEP = 'emerald_forest_deep_woods';

describe('dẫn đường nhiệm vụ', () => {
  it('xong việc thì báo cáo ở NPC nhiệm vụ của map đang đứng, không bắt quay về người giao', () => {
    const ch = hero(5, { first_battle: done, first_capture: done, meet_rowan: done, field_training: done, first_steps: { progress: 1, claimed: false } });
    const g = questGoal(view(ch, 'first_steps'), content, ch, DEEP)!;
    expect(g).toEqual({ map: DEEP, npc: 'sau_guard' });
    expect(goalLabel(g, content, ch, DEEP)).toEqual({ text: 'Đi tới Người Gác Rừng Mero', ok: true });
  });
  it('nộp Lối vào rừng sâu ở Mero là nhận được việc kế ngay tại chỗ', () => {
    const ch = hero(5, { first_battle: done, first_capture: done, meet_rowan: done, field_training: done, first_steps: done });
    expect(questGoal(view(ch, 'elder_tamo'), content, ch, DEEP)).toEqual({ map: DEEP, npc: 'sau_guard' });
  });
  it('đích ở map khác thì dẫn tới cổng của chặng kế', () => {
    const ch = hero(5, { first_battle: done, first_capture: done, meet_rowan: done, field_training: done, first_steps: { progress: 0, claimed: false } });
    const g = questGoal(view(ch, 'first_steps'), content, ch, WOODS)!;
    expect(goalLabel(g, content, ch, WOODS)).toEqual({ text: `Tới cổng ${maps[DEEP].name}`, ok: true });
    expect(routes(content, ch, WOODS).get('city_square')).toMatchObject({ portal: { id: 'to_deep_woods' } });
  });
  it('vùng xa đi bằng trụ dịch chuyển; chưa đủ cấp thì không dẫn', () => {
    expect(routes(content, hero(30, {}, ['city_palace_gate']), 'city_square').get('desert_entrance')).toEqual({ pillar: 'desert_entrance' });
    expect(routes(content, hero(5, {}, ['city_palace_gate']), 'city_square').has('desert_entrance')).toBe(false);
    expect(goalLabel({ map: 'desert_entrance' }, content, hero(5, {}), WOODS).ok).toBe(false);
  });
  it('mọi nhiệm vụ đều có đích dẫn được tới khi đủ cấp, đứng ở Quảng Trường', () => {
    const ids = Object.keys(content.cat.quests);
    for (const id of ids) {
      const q = content.cat.quests[id] as { requires?: string };
      const base: Record<string, unknown> = {};
      for (let p = q.requires; p; p = (content.cat.quests[p] as { requires?: string }).requires) base[p] = done;
      for (const s of [undefined, { progress: 0, claimed: false }, { progress: 99, claimed: false }]) {
        const ch = hero(200, s ? { ...base, [id]: s } : base, ['city_palace_gate']);
        const g = questGoal(view(ch, id), content, ch, 'city_square');
        expect(g, `${id} ${JSON.stringify(s)}`).not.toBeNull();
        expect(goalLabel(g!, content, ch, 'city_square').ok, `${id} → ${JSON.stringify(g)}`).toBe(true);
      }
    }
  });
  it('ô giữa mọi cổng đều đi vào được (nút dẫn đường nhắm vào ô đó)', () => {
    const bad: string[] = [];
    for (const m of Object.values(maps))
      for (const p of m.portals) {
        if (p.locked || !p.rect || !m.walk) continue;
        const [x, y, w, h] = p.rect;
        if (!Grid.parse(m.walk, m.width, m.height || m.width).walkable(x + Math.floor((w - 1) / 2), y + Math.floor((h - 1) / 2))) bad.push(`${m.id}/${p.id}`);
      }
    expect(bad).toEqual([]);
  });
});
