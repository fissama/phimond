import { existsSync, readFileSync } from 'node:fs';
import type { BattleEvent } from '@phimond/protocol';
import { describe, expect, it } from 'vitest';
import { AOE_STEP_MS, FX_COMMON, FX_ELEMENT, FX_LEAD_MS, FX_META, FX_MS, FX_OFFSETS, FX_RACE, fxFor, fxPlace, fxSheetsFor, planPlayback, shownVitals, skillPower, strikeContexts } from '../../src/ui/battlePlayback.ts';

const ev = (type: string, x: Partial<BattleEvent> = {}): BattleEvent => ({ seq: 0, type, actor_id: '', target_id: '', amount: 0, message: '', detail: '', ...x }) as BattleEvent;
const race = (id: string) => ({ me: 'dragon', a: 'undead' })[id];
const pub = new URL('../../public/', import.meta.url).pathname;

describe('bối cảnh đòn đánh', () => {
  const evs = [
    ev('skill_cast', { actor_id: 'me', target_id: 'a', detail: 'bolt_fire' }),
    ev('damage', { actor_id: 'me', target_id: 'a', amount: 5 }),
    ev('counter', { actor_id: 'a', target_id: 'me' }),
    ev('damage', { actor_id: 'a', target_id: 'me', amount: 3 }),
    ev('damage', { target_id: 'a', amount: 2, detail: 'burn' }),
    ev('damage', { target_id: 'me', amount: 2, detail: 'poison' }),
  ];
  const cx = strikeContexts(evs, [{ id: 'bolt_fire', kind: 'magic', element: 'fire' }], race, 'me');
  const sheet = (i: number) => fxFor(evs[i]!, cx[i]!)?.sheet;
  it('phản kích dùng hiệu ứng của con phản kích, không mượn hệ của chiêu vừa trúng', () => {
    expect(sheet(1)).toBe('fx-fire');
    expect(sheet(3)).toBe('fx-undead');
  });
  it('bỏng là lửa nhỏ; độc không mượn hiệu ứng của ai', () => {
    expect(sheet(4)).toBe('fx-fire');
    expect(cx[4]!.power).toBeLessThan(1);
    expect(sheet(5)).toBeUndefined();
  });
  it('khiên đỡ hết đòn vẫn có hiệu ứng khiên; bậc chiêu càng cao hiệu ứng càng to', () => {
    expect(fxFor(ev('shield_absorb', { target_id: 'a' }), cx[1]!)?.sheet).toBe('fx-defend');
    const p = ['wave_fire_light', 'wave_fire', 'wave_fire_advanced', 'wave_fire_super'].map(skillPower);
    expect([...p].sort((x, y) => x - y)).toEqual(p);
  });
});

describe('máu hiện trong lúc phát lại', () => {
  const u = (hp: number, mp = 20) => ({ hp, mp, max_hp: 100, max_mp: 20 });
  const evs = [ev('skill_cast', { actor_id: 'me', target_id: 'a' }), ev('damage', { actor_id: 'me', target_id: 'a', amount: 60 }), ev('unit_down', { target_id: 'a' }), ev('heal', { target_id: 'me', amount: 50 })];
  const at = (i: number) => shownVitals({ me: u(80), a: u(60) }, { me: u(100, 12), a: u(0) }, evs, i);
  it('chưa tới đòn thì chưa tụt máu; tới đòn mới tụt; kết thúc khớp server', () => {
    expect(at(-1).a!.hp).toBe(60);
    expect(at(0)).toMatchObject({ a: { hp: 60 }, me: { hp: 80, mp: 12 } });
    expect(at(1).a!.hp).toBe(0);
    expect(at(3)).toEqual({ a: { hp: 0, mp: 20 }, me: { hp: 100, mp: 12 } });
  });
});

describe('nhịp và cách đặt', () => {
  it('đỉnh hiệu ứng rơi đúng lúc sát thương', () => expect(FX_LEAD_MS).toBe(Math.round(FX_MS * FX_OFFSETS[2]!)));
  it('chiêu diện rộng trúng gần như cùng lúc; hai đòn vào cùng một con vẫn tách nhịp', () => {
    const d = (t: string) => ev('damage', { actor_id: 'me', target_id: t });
    expect(planPlayback([d('a'), d('b'), d('c')]).at).toEqual([0, AOE_STEP_MS, 2 * AOE_STEP_MS]);
    expect(planPlayback([d('a'), d('a')]).at[1]).toBe(380);
  });
  it('mọi bảng đều có file và cách đặt; bảng mọc từ đất nằm đúng mặt đất', () => {
    const all = new Set([...FX_COMMON, ...Object.values(FX_ELEMENT), ...Object.values(FX_RACE), 'fx-magic']);
    for (const f of all) {
      expect(existsSync(`${pub}battle/${f}.png`), f).toBe(true);
      expect(FX_META[f], f).toBeDefined();
      const m = FX_META[f]!;
      const p = fxPlace(f, 100, 90);
      if (m.base !== undefined) expect(Math.abs(p.bottom + ((192 - m.base) * p.size) / 192)).toBeLessThanOrEqual(1);
    }
  });
  it('tải trước đúng bảng của tộc và hệ có mặt', () => {
    const s = fxSheetsFor(['bird', undefined], ['fire', '']);
    expect(s).toEqual(expect.arrayContaining(['fx-bird', 'fx-fire', 'fx-magic', 'fx-heal', 'fx-ko']));
    expect(s).not.toContain('fx-dragon');
  });
});

it('chiều cao trong manifest linh thú đo từ đáy ô (gồm khoảng trống dưới chân)', () => {
  // Battle.tsx và PetPortrait trừ `feet` khỏi `height`; nếu cách đo đổi thì hai chỗ đó phải đổi theo.
  const j = JSON.parse(readFileSync(`${pub}pets/manifest.json`, 'utf8')) as { species: Record<string, { feet: number[][]; height: number[][] }> };
  for (const [id, v] of Object.entries(j.species)) expect(v.height[0]![0]!, id).toBeGreaterThan(v.feet[0]![0]!);
});
