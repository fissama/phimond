import { describe, expect, it } from 'vitest';
import type { Character, FusionRules, Pet } from '@phimond/protocol';
import golden from './fusion-golden.json';
import { candidates, canSplit, compareChild, costNeeds, eggOrder, fusionBlock, gradeDelta, gradeSummary, inheritPreview, inheritSkills, levelCap, lineage, pairFits, parentsReady, plusBonus, plusPreview, targets, type SpeciesMap, type SpecialRecipe } from '../../src/game/fusion.ts';

const caps = [60, 70, 80, 90, 100];
const best = [17, 18, 20, 22, 25];
// Cùng công thức với server (content/fusion.go); trên thật client nhận bảng này từ server.
const f = {
  min_level: 20, plus_max: 99, plus_bonus_max: best, gold: [50, 200, 600, 2000, 5000], soul: ['s1', 's2', 's3', 's4', 's5'], leaf: ['l1', 'l2', 'l3', 'l4', 'l5'],
  special: { 4: { gold: 5000, soul: 'sm4', leaf: 'lm4' } }, leaf_min_grade: 'B',
  plus_milli: caps.map((cap, i) => Array.from({ length: cap + 1 }, (_, l) => Math.floor(1000 * best[i]! * (l / cap) ** 2.5 + 1e-6))),
} as unknown as FusionRules;
const species: SpeciesMap = {
  p1: { name: 'Tiên Chưởng', race: 'plant', star: 1, class: 'normal' }, b1: { name: 'Lam Lang', race: 'beast', star: 1, class: 'normal' },
  p2: { name: 'Trúc Linh', race: 'plant', star: 2, class: 'normal' }, p3: { name: 'Quỷ Nam Qua', race: 'plant', star: 3, class: 'normal' },
  x4: { name: 'Ác Ma', race: 'demon', star: 4, class: 'normal' }, y4: { name: 'Trùng', race: 'insect', star: 4, class: 'normal' }, s4: { name: 'Bạch Hổ', race: 'beast', star: 4, class: 'special' },
};
const special: SpecialRecipe[] = [{ target: 's4', parents: ['x4', 'y4'] }];
const pet = (id: string, sp: string, o: Partial<Pet> = {}) => ({ id, species_id: sp, name: id, level: 20, star: species[sp]?.star ?? 1, plus: 0, parents: [], skills: [], appraised: true, ...o }) as unknown as Pet;
const ch = (o: Partial<Character> = {}) => ({ gold: 1000, inventory: { s1: 1, s2: 1 }, pets: [], eggs: [], blueprints: [], ancestors: {}, bag: { used: 1, max: 48 }, ...o }) as unknown as Character;

describe('P16 độ cộng', () => {
  it('đúng bảng thưởng đã duyệt', () => {
    expect([20, 30, 40, 50, 60].map((l) => plusBonus(f, 1, l, l))).toEqual([1, 3, 6, 10, 17]);
    expect([20, 60, 100].map((l) => plusBonus(f, 5, l, l))).toEqual([1, 6, 25]);
    expect(plusBonus(f, 2, 70, 20)).toBe(9);
  });
  it('hiện từng phần, báo phần dư sẽ mất', () => {
    expect(plusPreview(f, pet('a', 'p2', { plus: 3 }), pet('b', 'p2', { plus: 3 }))).toEqual({ a: 3, b: 3, bonus: 1, total: 7, lost: 0, best: 18 });
    expect(plusPreview(f, pet('a', 'p1', { plus: 60, level: 60 }), pet('b', 'p1', { plus: 50, level: 60 }))).toMatchObject({ total: 99, lost: 28 });
    expect(levelCap(caps, 5, 99)).toBe(199);
  });
});

describe('P16 chọn cặp', () => {
  const pets = [pet('1', 'b1', { level: 40 }), pet('2', 'p1'), pet('3', 'p2'), pet('4', 'x4'), pet('5', 'y4')];
  const ids = (l: Pet[]) => l.map((p) => p.id);
  it('nâng sao: đúng sao, một con cùng tộc', () => {
    expect(ids(candidates('star', 'p2', 'a', undefined, pets, species, special, []))).toEqual(['1', '2']);
    expect(ids(candidates('star', 'p2', 'b', pets[0], pets, species, special, []))).toEqual(['2']);
    expect(pairFits('star', 'p2', pets[0]!, pet('9', 'b1'), species, special)).toBe(false);
  });
  it('cường hoá: con chính phải học bản vẽ, con phụ bất kỳ cùng sao', () => {
    expect(ids(candidates('plus', '', 'a', undefined, pets, species, special, ['p1']))).toEqual(['2']);
    expect(ids(candidates('plus', '', 'b', pets[1], pets, species, special, ['p1']))).toEqual(['1']);
  });
  it('thần thú: đúng cặp, thứ tự nào cũng được', () => {
    expect(ids(candidates('myth', 's4', 'a', undefined, pets, species, special, []))).toEqual(['4', '5']);
    expect(pairFits('myth', 's4', pets[4]!, pets[3]!, species, special)).toBe(true);
    expect(pairFits('myth', 's4', pets[4]!, pets[2]!, species, special)).toBe(false);
  });
  it('đích theo thẻ và "đủ bố mẹ" ở danh mục', () => {
    expect(targets('star', ['p3', 'p1', 's4', 'p2', 'mất'], species)).toEqual(['p2', 'p3']);
    expect(targets('myth', ['p3', 's4'], species)).toEqual(['s4']);
    const c = ch({ pets });
    expect(['p2', 'p1', 's4', 'p3'].map((t) => parentsReady(t, c, species, special, f))).toEqual([true, true, true, false]);
    expect(parentsReady('p2', ch({ pets: [pets[0]!, pet('2', 'p1', { level: 19 })] }), species, special, f)).toBe(false);
  });
});

describe('P16 điều còn thiếu', () => {
  const [a, b] = [pet('a', 'p1'), pet('b', 'b1')];
  const why = (c: Character, x = a, leaf = false) => fusionBlock(f, x, b, costNeeds(f, 2, false, leaf, c), c, (id) => id);
  it('lần lượt cấp, vàng, nguyên liệu, túi', () => {
    expect(why(ch())).toBeNull();
    expect(why(ch(), pet('Loa', 'p1', { level: 12 }))).toBe('Loa (Lv 12) cần Lv 20.');
    expect(why(ch({ gold: 150 }))).toBe('Thiếu 50 vàng.');
    expect(why(ch(), a, true)).toBe('Thiếu l2.');
    expect(why(ch({ bag: { used: 48, max: 48 } }))).toContain('Túi đầy');
    expect(costNeeds(f, 4, true, true, ch()).map((n) => [n.id, n.need])).toEqual([['gold', 5000], ['sm4', 1], ['lm4', 1]]);
  });
});

describe('P16 con thừa hưởng', () => {
  it('chỉ số kế thừa khớp số server tính (fusion-golden.json do Go xuất ra)', () => {
    const LABEL: Record<string, string> = { hp: 'HP', atk: 'Tấn công', mag: 'Phép', def: 'Phòng thủ', spd: 'Tốc độ', status_resistance: 'Kháng' };
    for (const c of golden.cases) {
      const got = Object.fromEntries((inheritPreview(c.a as unknown as Pet, c.b as unknown as Pet, golden.species as unknown as SpeciesMap, caps) ?? []).map((x) => [x.label, x.add]));
      for (const [k, milli] of Object.entries(c.bonus)) expect([k, got[LABEL[k]!] ?? 0]).toEqual([k, Math.floor(milli / 1000)]);
    }
  });
  it('so với con đang có: cùng cấp, tính tư chất B; tẩy lên/xuống bậc', () => {
    const c = golden.cases[0]!;
    const [a, b] = [c.a as unknown as Pet, c.b as unknown as Pet];
    const cmp = compareChild(a, b, a.species_id, golden.species as unknown as SpeciesMap, caps)!;
    expect(cmp.level).toBe(60);
    expect(cmp.rows[0]).toMatchObject({ label: 'HP', now: a.max_hp });
    expect(compareChild({ ...a, appraised: false }, b, a.species_id, golden.species as unknown as SpeciesMap, caps)).toBeNull();
    expect([gradeDelta('C', 'A'), gradeDelta('SS', 'B'), gradeDelta('B', 'B'), gradeDelta('S', 'Perfect')]).toEqual([1, -1, 0, 1]);
  });
  it('tóm tắt tư chất và xếp trứng: tốt đứng trước, chưa giám định đứng sau', () => {
    const g = (l: string) => Object.fromEntries(l.split(' ').map((x, i) => [`k${i}`, x]));
    const [good, poor, blind, high] = [pet('g', 'p1', { grades: g('S S A B B C') }), pet('p', 'p1', { grades: g('A A A A A A') }), pet('u', 'p1', { appraised: false }), pet('h', 'p2', { appraised: false })];
    expect([gradeSummary(good!), gradeSummary(poor!), gradeSummary(blind!)]).toEqual(['2 S, 1 A', '6 A', null]);
    expect([blind, poor, good, high].map((p) => ({ pet: p! })).sort(eggOrder((p) => p.star)).map((x) => x.pet.id)).toEqual(['h', 'g', 'p', 'u']);
  });
  it('chưa giám định thì không đoán; kỹ năng lọc theo tộc, bỏ kỹ năng riêng', () => {
    expect(inheritPreview(pet('a', 'p1', { appraised: false }), pet('b', 'p1'), species, caps)).toBeNull();
    const skills = { x: { inheritance: ['plant'] }, y: { inheritance: ['beast'] }, z: { inheritance: ['plant'], exclusive_species: 'q' } };
    expect(inheritSkills(pet('a', 'p1', { skills: ['x', 'y'] }), pet('b', 'b1', { skills: ['x', 'z'] }), 'plant', skills)).toEqual(['x']);
  });
  it('phả hệ và tách đọc từ ancestors', () => {
    const anc = (parents: string[] = []) => ({ species_id: 'p1', name: 'n', level: 20, star: 1, plus: 0, parents });
    const c = ch({ ancestors: { a: anc(['g']), b: anc(), g: anc() } });
    const kid = pet('k', 'p2', { parents: ['a', 'b'] });
    expect(lineage(c, kid).grand).toHaveLength(1);
    expect(canSplit(c, kid)).toBe(true);
    expect(canSplit(c, pet('w', 'p1'))).toBe(false);
  });
});
