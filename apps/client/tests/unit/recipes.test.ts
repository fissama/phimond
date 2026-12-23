import { describe, expect, it } from 'vitest';
import { recipeEntries, recipeSources } from '../../src/game/recipes.ts';

const species = {
  a: { name: 'An', race: 'plant', star: 2, class: 'normal' },
  b: { name: 'Bình', race: 'beast', star: 2, class: 'normal' },
  c: { name: 'Cúc', race: 'beast', star: 2, class: 'normal' },
  t: { name: 'Thần', race: 'beast', star: 4, class: 'special' },
  o: { name: 'Một', race: 'beast', star: 1, class: 'normal' },
};
const items = Object.fromEntries([...Object.keys(species).map((s) => [`bp_${s}`, { kind: 'blueprint', ref: { species_id: s } }]), ['potion', { kind: 'heal' }]]);
const ch = { blueprints: ['b'], inventory: { bp_b: 2, bp_c: 1 }, starter: 'x', quests: {} as Record<string, { claimed: boolean }> };
const cat = {
  blueprint_maps: { 1: ['m1', 'm2'] },
  quests: { q: { name: 'Tặng', gift_blueprint: { star: 2, by: 'starter' } }, z: { name: 'Khác' } },
  rules: { starter_branches: { x: { 2: 'a' } } },
};
const at = (tab: string, id: string) => recipeEntries(tab, items, species, ch).find((e) => e.species === id)!;

describe('danh mục công thức', () => {
  it('học được ngay đứng đầu, rồi đã học (dù còn bản trùng), rồi chưa có', () => {
    expect(recipeEntries('2', items, species, ch).map((e) => [e.species, e.state])).toEqual([['c', 'have'], ['b', 'known'], ['a', 'none']]);
  });
  it('thần thú nằm nhóm riêng, chỉ có từ sự kiện', () => {
    expect(recipeEntries('4', items, species, ch)).toEqual([]);
    expect(recipeSources(at('special', 't'), cat, ch)).toEqual({ maps: [], quests: [], event: true });
  });
  it('map theo sao; nhiệm vụ chỉ cho loài của nhánh khởi đầu và khi chưa nhận', () => {
    expect(recipeSources(at('1', 'o'), cat, ch).maps).toEqual(['m1', 'm2']);
    expect(recipeSources(at('2', 'a'), cat, ch)).toEqual({ maps: [], quests: ['Tặng'], event: false });
    expect(recipeSources(at('2', 'c'), cat, ch).quests).toEqual([]);
    expect(recipeSources(at('2', 'a'), cat, { ...ch, quests: { q: { claimed: true } } }).quests).toEqual([]);
  });
});
