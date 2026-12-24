import { readFileSync } from 'node:fs';
import type { Character, Pet } from '@phimond/protocol';
import { describe, expect, it } from 'vitest';
import { STARTERS } from '../../src/game/content.ts';
import { firstFusion } from '../../src/game/fusion.ts';
import { guardianOf } from '../../src/game/guardians.ts';
import { levelUps } from '../../src/game/levelUp.ts';

const root = new URL('../../../../', import.meta.url).pathname;
const json = (p: string) => JSON.parse(readFileSync(root + p, 'utf8'));
const rules = json('data/balance/rules.json');
const species = json('data/pets/species.json');
const skills = json('data/skills/skills.json');
const pet = (id: string, species_id: string, level: number, o: Partial<Pet> = {}) => ({ id, species_id, name: species[species_id].name, level, max_hp: 200 + level * 5, max_mp: 50, attack: 40 + level, magic: 9, defense: 18, speed: 40, learned: [], retired: false, ...o }) as unknown as Pet;
const who = (pets: Pet[], o: object = {}) => ({ pets, active_pet_id: pets[0]?.id, party: pets.map((p) => p.id), quests: {}, starter: 'species_0071', ...o }) as unknown as Character;

describe('P04 đoạn mở đầu', () => {
  it('bệ đá nào cũng có thần thú 5★ cùng tộc với hậu duệ', () => {
    for (const p of json('data/maps/p01/summoning_hall_main_hall.json').pedestals) {
      const g = guardianOf(p.display)!;
      expect(g.name).toBe(species[p.display].name);
      expect(species[p.display].star).toBe(5);
      expect(species[p.display].race).toBe(species[p.starter].race);
      expect(STARTERS[p.starter]).toBeTruthy();
    }
  });
  it('bảng lên cấp: con ra trận có chỉ số, con dự bị chỉ có cấp, chiêu mới đủ cấp thì báo', () => {
    const before = [pet('a', 'species_0071', 4), pet('b', 'species_0022', 4)];
    const up = levelUps(before, who([pet('a', 'species_0071', 5), pet('b', 'species_0022', 5)]), { species, skills });
    expect(up.map((u) => [u.id, u.from, u.to])).toEqual([['a', 4, 5], ['b', 4, 5]]);
    expect(up[0]!.stats).toEqual([{ label: 'HP', before: 220, after: 225 }, { label: 'Tấn công', before: 44, after: 45 }]);
    expect(up[1]!.stats).toEqual([]);
    expect(up[0]!.learn).toContain('Càn quét');
    expect(levelUps(before, who(before), { species, skills })).toEqual([]);
  });
  it('linh thú vừa bắt hoặc vừa tặng không bị coi là lên cấp', () => {
    expect(levelUps([], who([pet('x', 'species_0022', 20)]), { species, skills })).toEqual([]);
  });
  it('dung hợp lần đầu: chọn sẵn loài ra, con khởi đầu và con được tặng', () => {
    const c = who([pet('a', 'species_0071', 21), pet('g', 'species_0072', 20)], { quests: { next_generation: { progress: 0, claimed: false } } });
    expect(firstFusion(c, rules)).toEqual({ goal: 'species_0080', a: 'a', b: 'g' });
    expect(firstFusion(who([pet('a', 'species_0071', 12)], { quests: { next_generation: { progress: 0, claimed: false } } }), rules)).toEqual({ goal: 'species_0080', a: '', b: '' });
    expect(firstFusion(who([pet('a', 'species_0071', 21)]), rules)).toBeNull();
  });
});
