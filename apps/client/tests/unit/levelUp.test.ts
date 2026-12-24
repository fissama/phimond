import { describe, expect, it } from 'vitest';
import type { Catalog, Character } from '@phimond/protocol';
import { levelUps, markPets } from '../../src/game/levelUp.ts';

const pet = (id: string, level: number, n: number, skills: string[] = []) => ({ id, name: id, species_id: 'sp', level, max_hp: 100 + n, max_mp: 10, attack: 5 + n, magic: 5, defense: 5, speed: 5, skills });
const cat = { species: { sp: { skills: ['a', 'b', 'c'] } }, skills: { a: { name: 'Cào', learn_level: 1 }, b: { name: 'Lửa', learn_level: 5 }, c: { name: 'Bão', learn_level: 9 } } } as unknown as Catalog;
const ch = (pets: unknown[]) => ({ active_pet_id: 'x', pets }) as unknown as Character;

describe('bảng lên cấp', () => {
  it('chỉ liệt kê con lên cấp, con ra trận đứng đầu, chỉ số không đổi thì bỏ', () => {
    const before = markPets(ch([pet('y', 2, 0), pet('x', 4, 0), pet('z', 3, 0)]));
    const ups = levelUps(before, ch([pet('y', 3, 1), pet('x', 5, 2), pet('z', 3, 0), pet('new', 9, 9)]), cat);
    expect(ups.map((u) => [u.id, u.from, u.to])).toEqual([['x', 4, 5], ['y', 2, 3]]);
    expect(ups[0]!.stats).toEqual([{ label: 'Máu', to: 102, gain: 2 }, { label: 'Tấn công', to: 7, gain: 2 }]);
    expect(ups[0]!.learn).toEqual(['Lửa']);
    expect(ups[1]!.learn).toEqual([]);
  });
  it('nhảy nhiều cấp thì gom mọi chiêu mở khoá, bỏ chiêu đã học', () => {
    const before = markPets(ch([pet('x', 1, 0)]));
    expect(levelUps(before, ch([pet('x', 10, 5, ['b'])]), cat)[0]!.learn).toEqual(['Bão']);
  });
});
