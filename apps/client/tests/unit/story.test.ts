import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { Character } from '@phimond/protocol';
import type { Content } from '../../src/game/content.ts';
import { currentGoal } from '../../src/game/goal.ts';
import { questGoal } from '../../src/game/guide.ts';
import { questViews, type QuestDef } from '../../src/game/quests.ts';
import { activeSteps, fillText, inReach, storyProps, type StoryScene } from '../../src/game/story.ts';

const DATA = '../../data/';
const json = <T,>(f: string): T => JSON.parse(readFileSync(DATA + f, 'utf8')) as T;
const quests = { ...json<Record<string, QuestDef>>('quests/quests.json'), ...json<Record<string, QuestDef>>('story/quests.json') };
for (const q of Object.values(quests)) if (q.story) q.count = q.story.steps.length;
const scenes = json<Record<string, StoryScene>>('story/scenes.json');
const npcs = json<Record<string, { id: string; name: string; map_id: string; x: number; y: number; roles: string[] }>>('npcs/npcs.json');
const maps: Record<string, { id: string; name: string; portals: []; npcs: { id: string; x: number; y: number }[]; layout: string[] }> = {};
for (const f of readdirSync(`${DATA}maps/p01`).filter((x) => x.endsWith('.json'))) {
  const m = json<(typeof maps)[string]>(`maps/p01/${f}`);
  if (!m.id) continue;
  maps[m.id] = m;
  for (const n of m.npcs ?? []) Object.assign(npcs[n.id]!, { map_id: m.id, x: n.x, y: n.y });
}
const content = {
  cat: { quests, npcs, story_scenes: scenes },
  map: (id: string) => maps[id],
  mapName: (id: string) => maps[id]?.name ?? id,
  npcsOn: (id: string) => Object.values(npcs).filter((n) => n.map_id === id),
  guardNeeded: () => 0,
  speciesName: (id: string) => id,
} as unknown as Content;
const hero = (q: Record<string, [number, boolean]>, map_id = 'emerald_forest_main_woods', level = 30) =>
  ({ name: 'An', level, map_id, visited: [], tower_cleared: {}, pets: [{ retired: false }], eggs: [], quests: Object.fromEntries(Object.entries(q).map(([k, [progress, claimed]]) => [k, { progress, claimed }])) }) as unknown as Character;

describe('cốt truyện P17', () => {
  it('mọi bước có cảnh, mọi cảnh được dùng, câu đủ ngắn để đọc trên điện thoại', () => {
    const used = new Set<string>();
    for (const q of Object.values(quests)) for (const s of q.story?.steps ?? []) used.add(s.scene);
    expect([...used].sort()).toEqual(Object.keys(scenes).sort());
    for (const [id, s] of Object.entries(scenes)) for (const l of s.lines) expect((l.text ?? '').length, `${id}: ${l.text}`).toBeLessThanOrEqual(130);
  });
  it('bước hiện tại đi theo tiến độ, chuyện bên lề đứng sau', () => {
    const c = hero({ p17_2_king_story: [0, false], p17_1_pack_circle: [2, false], p17_1_lost_man: [1, true] });
    expect(activeSteps(c, content).map((a) => [a.quest, a.slot])).toEqual([['p17_1_pack_circle', 2], ['p17_2_king_story', 0]]);
    const track = activeSteps(c, content)[0]!;
    expect(inReach(track, content, 'emerald_forest_deep_woods', { x: 5, y: 5 })).toBe(true);
    expect(inReach(track, content, 'emerald_forest_deep_woods', { x: 4, y: 6 })).toBe(false);
    expect(inReach(track, content, 'emerald_forest_main_woods', { x: 5, y: 5 })).toBe(false);
  });
  it('Dune chỉ hiện với người đang ở đúng đoạn', () => {
    expect(storyProps(hero({ p17_1_lost_man: [0, false] }), content, 'emerald_forest_main_woods').map((p) => p.npc)).toEqual(['maze_dune']);
    expect(storyProps(hero({ p17_1_lost_man: [1, true] }), content, 'emerald_forest_main_woods')).toEqual([]);
    expect(storyProps(hero({}), content, 'emerald_forest_main_woods')).toEqual([]);
    // Dấu chân chỉ hiện sau khi cụ Tamo nhờ.
    expect(storyProps(hero({ p17_1_pack_circle: [0, false] }), content, 'emerald_forest_deep_woods')).toEqual([]);
    expect(storyProps(hero({ p17_1_pack_circle: [1, false] }), content, 'emerald_forest_deep_woods')).toHaveLength(3);
  });
  it('mục tiêu HUD: chuyện chính ở ngay map này trước, chuyện bên lề sau cùng', () => {
    const old = Object.fromEntries(['first_battle', 'first_capture', 'meet_rowan', 'field_training'].map((k) => [k, [9, true] as [number, boolean]]));
    // Lio còn việc ở ngay map này thì nhận trước, khỏi phải quay lại.
    expect(currentGoal(hero({ ...old, p17_1_lost_man: [0, false] }), content)!.detail).toContain('Kiểm Lâm Lio');
    const c = hero({ ...old, p17_1_lost_man: [0, false], first_steps: [0, false] });
    expect(currentGoal(c, content)!.title).toBe('Người Hỏi Đường');
    c.map_id = 'city_square';
    expect(currentGoal(c, content)!.title).toBe('Lối vào rừng sâu');
    expect(currentGoal(hero({ p17_2_king_story: [0, false], first_steps: [0, false] }, 'city_square'), content)!.title).toBe('Lối vào rừng sâu');
  });
  it('nhiệm vụ truyện không mời nhận ở NPC, có chỗ dẫn đường', () => {
    const c = hero({ p17_1_alpha: [1, true] });
    expect(questViews(c, content).find((v) => v.q.id === 'p17_1_listen')!.available).toBe(false);
    const d = hero({ p17_1_lost_man: [0, false] });
    const v = questViews(d, content).find((x) => x.q.id === 'p17_1_lost_man')!;
    expect(questGoal(v, content, d, d.map_id)).toEqual({ map: 'emerald_forest_main_woods', npc: undefined, story: 'p17_1_lost_man' });
  });
  it('manh mối bắt buộc của chương 1–2 còn đủ, nhịp huýt sáo chỉ Mira và Tamo nói ra (P17-04)', () => {
    const say = (id: string) => scenes[id]!.lines.map((l) => l.text ?? '').join(' ');
    expect(say('pack_ask')).toContain('Hai tiếng cụt ngủn rồi một tiếng dài'); // F03
    expect(say('king_statue')).toContain('hai ngón tay đặt trên miệng'); // F04
    expect(say('listen')).toContain('Phải về rồi.'); // C01
    expect(say('listen')).toContain('Đừng giữ…');
    expect(say('lost_man')).toContain('dụi đầu vào chân chú'); // D01
    expect(JSON.stringify(quests.field_training)).toContain('Linh thú tìm người giỏi hơn người tìm linh thú nhiều'); // F02
    for (const [id, s] of Object.entries(scenes))
      for (const l of s.lines) if (/(hai|một) (tiếng )?(ngắn|dài|cụt)/i.test(l.text ?? '')) expect(['summoner_mira', 'sau_free'], id).toContain(l.who);
  });
  it('con sói già và đống lửa của Tamo còn mãi sau bài huýt sáo', () => {
    const at = storyProps(hero({ p17_0_whistle: [1, true] }), content, 'emerald_forest_deep_woods');
    expect(at.map((p) => p.pet ?? p.sprite)).toEqual(['species_0074', 'nightmare-campfire']);
  });
  it('chèn tên linh thú và tên nhân vật', () => {
    expect(fillText('{pet} nhìn {player}. {pet} gật.', hero({}), 'Sa Hạt')).toBe('Sa Hạt nhìn An. Sa Hạt gật.');
  });
});
