import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { Character } from '@phimond/protocol';
import type { Content } from '../../src/game/content.ts';
import { currentGoal } from '../../src/game/goal.ts';
import { questGoal } from '../../src/game/guide.ts';
import { questViews, type QuestDef } from '../../src/game/quests.ts';
import { activeSteps, fillText, inReach, shuffled, storyProps, type StoryScene } from '../../src/game/story.ts';
import { BEAT_S, beacon } from '../../src/render/storySky.ts';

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
  it('chương 3: đủ manh mối, đèn nháy đúng nhịp mà không ai tả nhịp bằng lời (F05, D02, D04, D05)', () => {
    // F05: hai sáng ngắn, một sáng dài trong một chu kỳ.
    const runs: number[] = [];
    let on = 0;
    for (let t = -0.3; t < BEAT_S - 0.3; t += 0.01) {
      if (beacon(t) > 0.5) on += 0.01;
      else if (on) runs.push(on), (on = 0);
    }
    expect(runs).toHaveLength(3);
    expect(runs[2]!).toBeGreaterThan(3 * Math.max(runs[0]!, runs[1]!));
    const lamp = quests.p17_3_lighthouse!.story!;
    expect(lamp.props!.some((p) => p.glow === 'rhythm' && p.until === 'p17_3_storm')).toBe(true);
    expect(scenes.lamp_top!.lines.some((l) => !l.text && (l.pause ?? 0) > BEAT_S * 1000)).toBe(true); // khoảng lặng đủ xem trọn một nhịp
    const say = (id: string) => scenes[id]!.lines.map((l) => l.text ?? '').join(' ');
    expect(say('bridge')).toContain('Ở đây chưa bao giờ có cầu.'); // D05
    expect(scenes.bridge!.lines.find((l) => l.fx === 'land')!.text).toContain('rơi xuống cát'); // D02
    const [art] = scenes.bridge_done!.pictures!; // D04: chỉ Dune không có bóng nước
    expect(art!.items.map((i) => [i.sprite ?? 'player', !!i.reflect])).toEqual([['fishing-boat-01', true], ['player', true], ['npc-maze_dune', false]]);
    expect(say('bridge_done')).toContain('chỉ vẽ đúng những gì tôi thấy');
  });
  it('chương 4: ai cũng góp sức xoay đĩa, tiếng bầu chỉ nghe chứ không tả nhịp (F06), linh thú gọi tên người chơi', () => {
    const seal = quests.p17_4_turn_seal!.story!;
    expect(scenes.gourd_kids!.lines.filter((l) => l.fx === 'gourd' && !l.text)).toHaveLength(2);
    const lines = scenes.turn_seal!.lines;
    const at = (f: (l: (typeof lines)[number]) => boolean) => lines.findIndex(f);
    // Một con đẩy không nổi → huýt sáo → cả đàn tới → đĩa xoay → nước lên → gọi tên.
    expect(at((l) => l.fx === 'nudge')).toBeLessThan(at((l) => l.do === 'whistle'));
    expect(at((l) => l.do === 'whistle')).toBeLessThan(at((l) => l.fx === 'spin'));
    expect(at((l) => l.fx === 'spin')).toBeLessThan(at((l) => l.who === 'pet'));
    expect(fillText(lines.find((l) => l.who === 'pet')!.text!, { name: 'An' } as never, 'Mộc')).toBe('…An.');
    const lands = lines.filter((l) => l.fx === 'land').length;
    expect(Math.max(...seal.props!.map((p) => p.land ?? 0))).toBe(lands);
    expect(seal.props!.some((p) => p.spin && p.keep)).toBe(true);
  });
  it('chương 5: đủ manh mối D02, D06, D07, F07', () => {
    const say = (id: string) => scenes[id]!.lines.map((l) => l.text ?? '').join(' ');
    expect(say('watch_ask')).toContain('như được gọi về. Mà tôi có gọi đâu!'); // F07
    expect(say('watch_dune')).toContain('sợ cả bướm'); // D06
    expect(scenes.watch_dune!.lines.find((l) => l.fx === 'land')!.text).toContain('tuột khỏi tay chú'); // D02
    expect(say('watch_dune')).toContain('hốc đá có cây thông'); // D07: Loren nhận ra lối đã sập
    expect(say('steps_ask')).toContain('sập từ đời ông cố');
  });
  it('chương 6: sáu bức của Talia mất dần cửa sổ, đủ C02 và lần đầu nhắc Đại Hồi Quy', () => {
    const windows = scenes.sketches!.pictures!.map((p) => p.items.filter((i) => i.crop).length);
    expect(windows).toEqual([6, 5, 4, 3, 2, 1]);
    const deal = shuffled(6);
    expect([...deal].sort()).toEqual([0, 1, 2, 3, 4, 5]);
    expect(deal.every((v, i) => v !== i)).toBe(true);
    const say = (id: string) => scenes[id]!.lines.map((l) => l.text ?? '').join(' ');
    expect(say('boats')).toContain('mà không ai ra đón thì buồn lắm'); // C02
    expect(say('true_name')).toContain('Đại Hồi Quy');
    for (const s of Object.values(scenes)) if (s.lines.some((l) => l.do === 'order')) expect(s.hints?.length).toBeGreaterThan(1);
  });
  it('năm bức tranh của Sen: càng mới càng nhiều chim quay một phía, bày ra không bức nào đúng chỗ', () => {
    // Số trong tên ảnh là số con quay ra biển.
    expect(scenes.paintings!.pictures!.map((p) => p.items[0]!.sprite)).toEqual([1, 2, 3, 4, 5].map((n) => `sen-painting-${n}`));
    const deal = shuffled(5);
    expect([...deal].sort()).toEqual([0, 1, 2, 3, 4]);
    expect(deal.every((v, i) => v !== i)).toBe(true);
  });
  it('rồng ở bến nằm tới đêm bão, gọi xuống rồi thì ở lại; NPC trong truyện chỉ có một bản', () => {
    const ben = 'treasure_beach_fishermen_beach';
    const pets = (q: Record<string, [number, boolean]>) => storyProps(hero(q), content, ben).filter((p) => p.pet);
    expect(pets({ p17_3_fallen: [5, true] })).toHaveLength(6);
    expect(pets({ p17_3_fallen: [5, true], p17_3_dream_coin: [3, true] })).toHaveLength(0);
    const down = pets({ p17_3_call_down: [1, true] });
    expect(down).toHaveLength(5);
    expect(down.every((p) => p.landed)).toBe(true);
    expect(storyProps(hero({ p17_3_storm: [1, false] }), content, ben).map((p) => p.sky)).toEqual(['storm']);
  });
  it('con sói già và đống lửa của Tamo còn mãi sau bài huýt sáo', () => {
    const at = storyProps(hero({ p17_0_whistle: [1, true] }), content, 'emerald_forest_deep_woods');
    expect(at.map((p) => p.pet ?? p.sprite)).toEqual(['species_0074', 'nightmare-campfire']);
  });
  it('chèn tên linh thú và tên nhân vật', () => {
    expect(fillText('{pet} nhìn {player}. {pet} gật.', hero({}), 'Sa Hạt')).toBe('Sa Hạt nhìn An. Sa Hạt gật.');
  });
});
