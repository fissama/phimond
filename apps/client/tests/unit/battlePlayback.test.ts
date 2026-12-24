import { describe, expect, it } from 'vitest';
import type { BattleEvent } from '@phimond/protocol';
import { PET_CLIPS, TAIL_MS, clipMs, eventStep, floatLabel, planPlayback } from '../../src/ui/battlePlayback.ts';

const ev = (type: string, extra: Partial<BattleEvent> = {}) => ({ type, seq: 0, message: '', ...extra }) as BattleEvent;

describe('nhịp phát trận (P02-S02)', () => {
  it.each([false, true])('đòn vật lý và phép chạm tại tư thế thứ ba (x2=%s)', (fast) => {
    for (const row of ['attack', 'cast'] as const) {
      const p = planPlayback([ev('skill_cast'), ev('damage')], fast, [row]);
      expect(p.at).toEqual([0, clipMs(row, fast) * PET_CLIPS[row].poses[2]]);
    }
    expect(eventStep(ev('skill_cast'), fast, 'attack')).toBeLessThan(eventStep(ev('skill_cast'), fast, 'cast'));
  });
  it('kết quả chỉ hiện sau khi hiệu ứng cuối chạy xong (đuôi chờ)', () => {
    const evs = [ev('skill_cast'), ev('damage'), ev('unit_down'), ev('currency_gain'), ev('battle_win')];
    const p = planPlayback(evs);
    const lastHit = p.at[1]! + 520; // FX đánh thường dài nhất 520–640 ms
    expect(p.end).toBeGreaterThanOrEqual(lastHit);
    expect(p.end - p.at[p.at.length - 1]!).toBeGreaterThanOrEqual(TAIL_MS);
  });
  it('thưởng/tiền chỉ ghi vào chat, gần như không chờ', () => {
    expect(eventStep(ev('currency_gain'))).toBeLessThan(100);
    expect(eventStep(ev('item_gain'))).toBeLessThan(100);
  });
  it('tốc độ ×2 chia đôi mọi nhịp và clip ra đòn', () => {
    const evs = [ev('skill_cast'), ev('damage'), ev('defend'), ev('status_applied')];
    const a = planPlayback(evs);
    const b = planPlayback(evs, true);
    expect(b.end).toBeLessThanOrEqual(Math.ceil(a.end / 2) + evs.length);
    expect(clipMs('attack', true)).toBe(clipMs('attack') / 2);
  });
  it('mốc tăng dần, đủ một mốc cho mỗi sự kiện', () => {
    const evs = ['skill_cast', 'miss', 'counter', 'damage', 'status_applied', 'buff_applied', 'battle_flee'].map((t) => ev(t));
    const p = planPlayback(evs);
    expect(p.at).toHaveLength(evs.length);
    for (let i = 1; i < p.at.length; i++) expect(p.at[i]!).toBeGreaterThanOrEqual(p.at[i - 1]!);
  });
});

describe('chữ nổi không phải số máu', () => {
  it('Hụt, trạng thái, khiên, Phòng thủ, đổi mục tiêu', () => {
    expect(floatLabel(ev('miss', { actor_id: 'a', target_id: 'b' }))).toMatchObject({ unit: 'b', text: 'Hụt' });
    expect(floatLabel(ev('status_applied', { target_id: 'b', detail: 'poison' }), (id) => (id === 'poison' ? 'Trúng độc' : id))).toMatchObject({ unit: 'b', text: 'Trúng độc' });
    expect(floatLabel(ev('buff_applied', { target_id: 'a', detail: 'shield', amount: 30 }))).toMatchObject({ text: 'Khiên +30' });
    expect(floatLabel(ev('defend', { actor_id: 'a', target_id: 'a', amount: 4 }))).toMatchObject({ unit: 'a', text: 'Thủ · +4 MP', tone: 'mp' });
    expect(floatLabel(ev('target_changed', { target_id: 'c', detail: 'b' }))).toMatchObject({ unit: 'c' });
    expect(floatLabel(ev('damage', { target_id: 'b', amount: 9 }))).toBeNull();
  });
});

describe('chọn bảng hiệu ứng (fxFor)', () => {
  const ctx = (kind: string, element: string, actorRace?: string) => ({ kind, element, actorRace, playerId: 'me' });
  it('mọi hệ có bảng riêng; hệ vô/đòn thường rơi về phép/vật lý hoặc bảng tộc', async () => {
    const { fxFor } = await import('../../src/ui/battlePlayback.ts');
    const hit = (k: string, el: string, race?: string) => fxFor(ev('damage', { actor_id: 'a', target_id: 'b' }), ctx(k, el, race))?.sheet;
    for (const [el, f] of Object.entries({ fire: 'fx-fire', water: 'fx-water', earth: 'fx-earth', wind: 'fx-wind', light: 'fx-light', dark: 'fx-dark' })) expect(hit('magic', el)).toBe(f);
    expect(hit('magic', 'neutral')).toBe('fx-neutral');
    expect(hit('magic', '')).toBe('fx-magic');
    for (const r of ['beast', 'insect', 'plant', 'bird', 'demon', 'dragon', 'spirit', 'undead']) expect(hit('physical', '', r)).toBe(`fx-${r}`);
    expect(hit('physical', '')).toBe('fx-physical');
  });
  it('hồi, khiên, buff, Phòng thủ, bắt, gục, chạy', async () => {
    const { fxFor } = await import('../../src/ui/battlePlayback.ts');
    const c = ctx('physical', '');
    expect(fxFor(ev('heal', { target_id: 'a' }), c)).toEqual({ unit: 'a', sheet: 'fx-heal' });
    expect(fxFor(ev('buff_applied', { target_id: 'a', detail: 'shield' }), c)?.sheet).toBe('fx-defend');
    expect(fxFor(ev('buff_applied', { target_id: 'a', detail: 'atk' }), c)?.sheet).toBe('fx-buff');
    expect(fxFor(ev('defend', { actor_id: 'me', target_id: 'me' }), c)).toEqual({ unit: 'me', sheet: 'fx-defend' });
    expect(fxFor(ev('pet_capture', { actor_id: 'me', target_id: 'b' }), c)).toEqual({ unit: 'b', sheet: 'fx-capture' });
    expect(fxFor(ev('unit_down', { target_id: 'b' }), c)?.sheet).toBe('fx-ko');
    expect(fxFor(ev('battle_flee'), c)).toEqual({ unit: 'me', sheet: 'fx-escape' });
    expect(fxFor(ev('currency_gain'), c)).toBeNull();
  });
});
