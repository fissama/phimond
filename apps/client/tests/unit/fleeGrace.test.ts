import { describe, expect, it } from 'vitest';
import { FLEE_GRACE_MS, FleeGrace } from '../../src/game/fleeGrace.ts';

describe('miễn chạm sau khi Chạy', () => {
  it('2 giây, tính từ lúc màn trận đóng', () => {
    const g = new FleeGrace();
    g.onEvent('battle_flee');
    g.tick(1000, true); // còn đang xem kết quả
    g.tick(9000, true);
    expect(g.allows('b', 9000)).toBe(false);
    g.tick(10_000, false);
    expect(FLEE_GRACE_MS).toBe(2000);
    expect(g.allows('b', 11_999)).toBe(false);
    expect(g.allows('b', 12_000)).toBe(true);
  });
  it('khe hở trước khi màn kết quả hiện không ăn mất 2 giây', () => {
    const g = new FleeGrace();
    g.onEvent('battle_flee');
    g.tick(0, false);
    g.tick(20, true);
    g.tick(3000, true);
    g.tick(3020, false);
    expect([g.allows('b', 5000), g.allows('b', 5020)]).toEqual([false, true]);
  });
  it('thắng, bắt, thua: chạm tiếp ngay', () => {
    for (const e of ['battle_win', 'battle_capture', 'battle_loss', 'battle_draw']) {
      const g = new FleeGrace();
      g.onEvent(e);
      g.tick(0, false);
      expect(g.allows('b', 0)).toBe(true);
    }
  });
  it('tự bấm vào con nào thì đánh được con đó, con khác vẫn không kéo', () => {
    const g = new FleeGrace();
    g.onEvent('battle_flee');
    g.tick(0, false);
    g.wanted = 'a';
    expect([g.allows('a', 100), g.allows('b', 100)]).toEqual([true, false]);
  });
  it('vào trận mới thì hết miễn chạm', () => {
    const g = new FleeGrace();
    g.onEvent('battle_flee');
    g.tick(0, false);
    g.onEvent('battle_start');
    expect(g.active(1)).toBe(false);
  });
});
