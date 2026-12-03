import { describe, expect, it } from 'vitest';
import { npcDecor } from '../../src/game/quests';

// Nội dung tối thiểu: hai nhiệm vụ nối nhau, NPC có vai trò.
const content = {
  cat: {
    npcs: { giver: { roles: ['free', 'quest'] }, shopkeep: { roles: ['shop'] }, guide: { roles: ['guide'] }, mira: { roles: ['heal'] } },
    quests: {
      q1: { id: 'q1', name: 'Một', kind: 'talk_npc', target: 'mira', giver: 'giver' },
      q2: { id: 'q2', name: 'Hai', kind: 'battle_win', count: 1, giver: 'giver', requires: 'q1' },
    },
  },
} as never;
const ch = (quests: Record<string, { progress: number; claimed: boolean }>) => ({ quests }) as never;

describe('nhãn NPC: vai trò và huy hiệu nhiệm vụ', () => {
  it('tô màu theo vai trò ưu tiên, NPC không có vai trò cần tìm thì không tô', () => {
    const d = npcDecor(ch({}), content);
    expect(d.giver?.role).toBe('quest');
    expect(d.shopkeep?.role).toBe('shop');
    expect(d.guide).toBeUndefined();
  });
  it('! khi có thể nhận, ! bạc ở NPC cần gặp khi đang làm, ? khi xong chờ báo cáo', () => {
    expect(npcDecor(ch({}), content).giver?.mark).toBe('new');
    const doing = npcDecor(ch({ q1: { progress: 0, claimed: false } }), content);
    expect(doing.mira?.mark).toBe('active');
    expect(doing.giver?.mark).toBeUndefined();
    expect(npcDecor(ch({ q1: { progress: 1, claimed: false } }), content).giver?.mark).toBe('done');
    // q1 xong và đã nhận thưởng → q2 mở ở cùng NPC.
    expect(npcDecor(ch({ q1: { progress: 1, claimed: true } }), content).giver?.mark).toBe('new');
  });
});
