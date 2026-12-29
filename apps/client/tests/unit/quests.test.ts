import { describe, expect, it } from 'vitest';
import type { Character } from '@phimond/protocol';
import type { Content } from '../../src/game/content.ts';
import { currentGoal } from '../../src/game/goal.ts';
import { questHint, questViews } from '../../src/game/quests.ts';

const content = {
  cat: {
    quests: {
      a: { id: 'a', name: 'Dấu Khắc', kind: 'talk_npc', target: 'haru', giver: 'aven', min_level: 20 },
      b: { id: 'b', name: 'Rễ và cành', kind: 'pet_breed', target_star: 2, giver: 'haru', requires: 'a' },
    },
    npcs: { aven: { name: 'Aven' }, haru: { name: 'Haru' }, pet_master: { name: 'Haru' } },
  },
  map: () => undefined,
  mapName: (x: string) => x,
  speciesName: (x: string) => x,
} as unknown as Content;
const ch = (level: number, quests: object = {}) => ({ level, quests, map_id: 'm', battle: null, active_pet_id: 'p', party: [], pets: [{ id: 'p', retired: false }] }) as unknown as Character;

describe('P20-S05 nhiệm vụ có cấp tối thiểu', () => {
  it('chưa đủ cấp: không cho nhận, HUD nói cần cấp mấy', () => {
    const v = questViews(ch(12), content);
    expect([v[0]!.available, v[0]!.needLevel, v[1]!.available, v[1]!.needLevel]).toEqual([false, 20, false, undefined]);
    expect(currentGoal(ch(12), content)?.detail).toBe('Lên cấp nhân vật 20 (đang cấp 12)');
  });
  it('đủ cấp thì nhận được; Rễ và cành mở sau khi nhận bản vẽ', () => {
    expect(questViews(ch(20), content)[0]!.available).toBe(true);
    const g = currentGoal(ch(20, { a: { progress: 1, claimed: true }, b: { progress: 0, claimed: false } }), content);
    expect(g).toEqual({ title: 'Rễ và cành', detail: 'Dung hợp ra trứng 2★ ở Haru · 0/1' });
  });
});

describe('quest nâng chậu vườn (Task 10b)', () => {
  it('lời nhắc chỉ đúng chỗ làm: vào vườn, chạm chậu, Nâng chậu', () => {
    const q = { id: 'p', name: 'Nâng chậu', kind: 'garden_pot_upgrade', count: 1 };
    expect(questHint({ q, s: { progress: 0, claimed: false } } as never, content, ch(1))).toBe('Vào Căn Mạch Linh Viên, chạm một chậu rồi chọn Nâng chậu, 0/1');
  });
});
