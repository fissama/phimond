import { describe, expect, it } from 'vitest';
import { petXPNeed, spawnLabel, trainerXPNeed, xpTierOf } from '../../src/game/xp';

const cat = {
  rules: { xp_per_level: 25, xp_curve: [0, 1, 2, 3, 4, 5].map((i) => ({ a: 5.74 - 0.112 * i, p: 2.2 + 0.04 * i })), trainer_xp_curve: { a: 5.74, p: 2.2 }, trainer_level_cap: 200, level_caps: [60, 70, 80, 90, 100] },
  species: { one: { star: 1, class: 'normal' }, five: { star: 5, class: 'special' } },
  maps: { m: { spawn_zones: [{ id: 'z1', species: ['one'], level: 7, spread: 1 }, { id: 'old', species: ['one'], level: 0, spread: 0 }] } },
} as never;

describe('EXP P15 (cùng công thức server)', () => {
  it('bậc theo sao/loại', () => {
    expect(xpTierOf(1)).toBe(0);
    expect(xpTierOf(5, 'normal')).toBe(4);
    expect(xpTierOf(5, 'special')).toBe(5);
    expect(xpTierOf(4, 'special')).toBe(3);
  });
  it('khớp số server: round(a×L^p)', () => {
    expect(petXPNeed(cat, 'one', 10)).toBe(Math.round(5.74 * Math.pow(10, 2.2)));
    expect(petXPNeed(cat, 'five', 20)).toBeGreaterThan(petXPNeed(cat, 'one', 20));
    expect(trainerXPNeed(cat, 10)).toBe(Math.round(5.74 * Math.pow(10, 2.2)));
  });
  it('không có xp_curve: công thức cũ 25×L', () => {
    expect(petXPNeed({ rules: { xp_per_level: 25, xp_curve: [] }, species: {} } as never, 'x', 10)).toBe(250);
  });
  it('nhãn bãi quái', () => {
    expect(spawnLabel(cat, 'm', 'z1', 'Hoa Loa')).toBe('Hoa Loa · Lv 7–8');
    expect(spawnLabel(cat, 'm', 'old', 'Hoa Loa')).toBe('Hoa Loa');
  });
});
