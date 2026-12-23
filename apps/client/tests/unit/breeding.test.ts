import { describe, expect, it } from 'vitest';
import type { Character, Pet } from '@phimond/protocol';
import { candidates, childGeneration, lineage, starUpRecipes, synthChecks, type RecipeDef } from '../../src/game/breeding.ts';

const r: RecipeDef = { id: 'x', parent_a: 'sa', parent_b: 'sb', result: 'sa', min_level: 20, min_player_level: 1, opposite_gender: false, same_star: false, cross_race: false, consume_parents: true, soul_cost: 1, gold_cost: 20 };
const pet = (o: Partial<Pet>) => ({ id: 'p', species_id: 'sa', name: 'A', level: 20, gender: 'male', star: 1, generation: 1, parents: [], ...o }) as unknown as Pet;
const ch = (o: Partial<Character> = {}) => ({ level: 10, gold: 100, inventory: { synthesis_soul: 1 }, pets: [], ...o }) as unknown as Character;
const species = { sa: { name: 'Hoa Loa', race: 'plant' }, sb: { name: 'Hoa Tinh', race: 'plant' } };
const miss = (cs: { ok: boolean; text: string }[]) => cs.filter((c) => !c.ok).map((c) => c.text);

describe('P03-R04 điều kiện dung hợp (owner 2026-12-15: bản vẽ + cấp + vật phẩm)', () => {
  it('cùng giới tính vẫn đủ điều kiện', () => {
    const a = pet({ id: 'a', gender: 'female' });
    const b = pet({ id: 'b', species_id: 'sb', gender: 'female' });
    expect(miss(synthChecks(r, a, b, ch(), species, 0))).toEqual([]);
  });
  it('nói rõ con nào thiếu cấp và vật phẩm nào thiếu', () => {
    const a = pet({ id: 'a', name: 'Loa Con', level: 12 });
    const b = pet({ id: 'b', species_id: 'sb' });
    const m = miss(synthChecks(r, a, b, ch({ gold: 5, inventory: {} }), species, 1));
    expect(m).toEqual(['Loa Con cần Lv 20', 'Vàng', 'Hồn Hợp Thành', 'Lá Chúc Phúc']);
  });
  it('luật giới tính chỉ xét khi bản vẽ bật', () => {
    const a = pet({ id: 'a' });
    const b = pet({ id: 'b', species_id: 'sb' });
    expect(miss(synthChecks({ ...r, opposite_gender: true }, a, b, ch(), species, 0))).toEqual(['Một đực, một cái']);
  });
  it('chưa chọn bố mẹ', () => {
    expect(miss(synthChecks(r, undefined, undefined, ch(), species, 0))).toEqual(['Chọn con chính (Hoa Loa)', 'Chọn con phụ (Hoa Tinh)', 'Cả hai Lv 20+']);
  });
  it('thế hệ và phả hệ', () => {
    const g1 = pet({ id: 'g1' });
    const g2 = pet({ id: 'g2' });
    const a = pet({ id: 'a', generation: 2, parents: ['g1', 'g2'] });
    const b = pet({ id: 'b', generation: 1 });
    expect(childGeneration(a, b)).toBe(3);
    const c = pet({ id: 'c', generation: 3, parents: ['a', 'b'] });
    const l = lineage(ch({ pets: [g1, g2, a, b, c] }), c);
    expect(l.parents.map((x) => x?.id)).toEqual(['a', 'b']);
    expect(l.grand.map((x) => x?.id)).toEqual(['g1', 'g2']);
  });
});

describe('P20-S02 nâng sao theo công thức đã học', () => {
  const sp = {
    p1: { name: 'Tiên Chưởng', race: 'plant', star: 1, class: 'normal' },
    b1: { name: 'Lam Lang', race: 'beast', star: 1, class: 'normal' },
    p2: { name: 'Trúc Linh', race: 'plant', star: 2, class: 'normal' },
    p3: { name: 'Quỷ Nam Qua', race: 'plant', star: 3, class: 'normal' },
    s4: { name: 'Bạch Hổ', race: 'beast', star: 4, class: 'special' },
  };
  const rule = { min_level: 20, gold: [0, 20, 30, 40, 50], souls: [0, 1, 2, 3, 4] };
  const { ready, later } = starUpRecipes(['p3', 'p1', 's4', 'p2', 'mất'], sp, rule);
  const up = ready[0]!;
  it('sao thấp trước; 1★ và thần thú chờ bản sau; phí theo sao của đích', () => {
    expect(ready.map((x) => x.result)).toEqual(['p2', 'p3']);
    expect(later).toEqual(['p1', 's4']);
    expect([ready[1]!.gold_cost, ready[1]!.soul_cost]).toEqual([30, 2]);
  });
  it('chỉ hiện đúng sao, cùng tộc với đích đứng trước', () => {
    const pets = [pet({ id: '1', species_id: 'b1', level: 40 }), pet({ id: '2', species_id: 'p1', level: 20 }), pet({ id: '3', species_id: 'p2' }), pet({ id: '4', species_id: 'p1', level: 25 })];
    expect(candidates(up, 'a', pets, '', sp).map((p) => p.id)).toEqual(['4', '2', '1']);
    expect(candidates(up, 'b', pets, '4', sp).map((p) => p.id)).toEqual(['2', '1']);
  });
  it('cần ít nhất một con cùng tộc với đích', () => {
    const a = pet({ id: 'a', species_id: 'b1' });
    const b = pet({ id: 'b', species_id: 'b1' });
    expect(miss(synthChecks(up, a, b, ch(), sp, 0))).toEqual(['Một con tộc Thực vật']);
    expect(miss(synthChecks(up, a, { ...b, species_id: 'p1' }, ch(), sp, 0))).toEqual([]);
  });
});
