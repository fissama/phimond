import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { BattleEvent, Character } from '@phimond/protocol';
import type { Content } from '../../src/game/content.ts';
import { unreadBlueprint } from '../../src/game/fusion.ts';
import { healGoal, currentGoal, openQuests } from '../../src/game/goal.ts';
import { belowBasic, skillText, type SkillLike } from '../../src/game/skillText.ts';
import { fxElement, shownEffects } from '../../src/ui/battlePlayback.ts';

const data = new URL('../../../../data/', import.meta.url).pathname;
const json = (p: string) => JSON.parse(readFileSync(data + p, 'utf8'));
const maps: Record<string, any> = {};
const npcs: Record<string, any> = json('npcs/npcs.json');
for (const f of readdirSync(`${data}maps/p01`)) {
  const m = json(`maps/p01/${f}`);
  if (!m.portals) continue;
  maps[m.id] = { spawn_zones: [], wild_spawns: [], ...m };
  for (const n of m.npcs ?? []) npcs[n.id] = { ...npcs[n.id], ...n, map_id: m.id };
}
const items = json('items/items.json');
const skills = json('skills/skills.json') as Record<string, SkillLike>;
const content = {
  cat: { maps, npcs, items, quests: json('quests/quests.json') },
  map: (id: string) => maps[id],
  mapName: (id: string) => maps[id]?.name ?? id,
  speciesName: (id: string) => id,
  npcsOn: (id: string) => Object.values(npcs).filter((n) => n.map_id === id),
  guardNeeded: () => 0,
} as unknown as Content;
const hero = (p: object) => ({ level: 5, quests: {}, visited: [], tower_cleared: {}, inventory: {}, blueprints: [], eggs: [], battle: null, map_id: 'emerald_forest_main_woods', active_pet_id: 'p', pets: [{ id: 'p', hp: 400, max_hp: 439, retired: false }], ...p }) as unknown as Character;

describe('người mới không bị bỏ rơi (P04, 2026-12-25)', () => {
  it('máu thấp thì chỉ tới người chữa gần nhất, còn khoẻ thì không nhắc', () => {
    expect(healGoal(hero({}), content)).toBeNull();
    const low = healGoal(hero({ pets: [{ id: 'p', hp: 31, max_hp: 439, retired: false }] }), content)!;
    expect(npcs[low.npc!].roles).toContain('heal');
    expect(low.map).toBe('emerald_forest_main_woods');
  });
  it('khung mục tiêu và sổ nhiệm vụ cùng chỉ một việc, việc có thưởng đứng đầu', () => {
    const ids = Object.keys(content.cat.quests);
    const plain = ids.filter((id) => !(content.cat.quests[id] as { story?: unknown }).story);
    const last = plain.at(-1)!;
    const q = { [plain[0]!]: { progress: 0, claimed: false }, [last]: { progress: 99, claimed: false } };
    const ch = hero({ quests: q });
    expect(openQuests(ch, content)[0]!.q.id).toBe(last);
    expect(currentGoal(ch, content)!.title).toBe(openQuests(ch, content)[0]!.q.name);
  });
  it('biết trong túi còn bản vẽ chưa học', () => {
    const [id, it0] = Object.entries(items as Record<string, any>).find(([, x]) => x.use?.effect?.type === 'learn_blueprint' && x.ref.star === 2)!;
    expect(unreadBlueprint(hero({ inventory: { [id]: 1 } }), items)).toBe(true);
    expect(unreadBlueprint(hero({ inventory: { [id]: 1 }, blueprints: [it0.ref.species_id] }), items)).toBe(false);
    expect(unreadBlueprint(hero({ inventory: { bp_species_0001: 1 } }), items)).toBe(false); // 1★
  });
});

describe('chiêu của pet thủ', () => {
  const tank = { atk: 14, mag: 9, def: 35 };
  it('cảnh báo chiêu yếu hơn đòn thường, không cảnh báo nhầm', () => {
    expect(belowBasic(skills.strike, tank)).toBe(true);
    expect(belowBasic(skills.shield_bash, tank)).toBe(false);
    expect(belowBasic(skills.quake, tank)).toBe(false);
    expect(belowBasic(skills.guard, tank)).toBe(false);
    expect(belowBasic(skills.strike, { atk: 40, mag: 9, def: 10 })).toBe(false);
  });
  it('Phản kích nói đúng chỉ số; Địa chấn dùng hiệu ứng đất', () => {
    expect(skillText('counter', skills.counter)).toContain('Tấn công hoặc Phòng thủ');
    expect([fxElement({ id: 'quake_super', element: 'neutral' }), fxElement({ id: 'sweep', element: 'neutral' })]).toEqual(['earth', 'neutral']);
  });
});

describe('không lộ trước diễn biến trong vòng', () => {
  const ev = (type: string, target_id: string) => ({ type, target_id }) as unknown as BattleEvent;
  const before = { statuses: [] as string[], buffs: [] as string[], shield: null as null | number };
  const after = { statuses: ['burn'], buffs: ['def+25'], shield: 5 };
  const evs = [ev('damage', 'b'), ev('buff_applied', 'b'), ev('status_applied', 'b')];
  it('trúng đòn chưa lộ buff; tung buff mới hiện', () => {
    expect(shownEffects('b', before, after, evs, 0)).toEqual(before);
    expect(shownEffects('b', before, after, evs, 1)).toEqual({ statuses: [], buffs: ['def+25'], shield: 5 });
    expect(shownEffects('b', before, after, evs, 2)).toEqual(after);
    expect(shownEffects('c', before, after, evs, 2)).toEqual(before);
  });
});
