import { describe, expect, it } from 'vitest';
import { ServerMessage } from '@phimond/protocol';
import { chaseSpeed } from '../../src/render/others.ts';

describe('P06 người chơi khác', () => {
  it('đọc được tin presence, và bỏ trường lạ', () => {
    const m = ServerMessage.parse({ op: 'presence', data: { map_id: 'm', reset: true, actors: [{ id: 'x', name: 'An', level: 3, x: 1, y: 2, gold: 9 }], gone: ['y'] } });
    expect(m.op === 'presence' && m.data.actors![0]).toEqual({ id: 'x', name: 'An', level: 3, x: 1, y: 2 });
  });
  it('bám theo người đi bộ 4 ô/giây với tin mỗi 150–250 ms: không tụt lại, không khựng', () => {
    for (const every of [0.15, 0.25, 0.4]) {
      let pos = 0;
      let seen = 0;
      let worst = 0;
      let still = 0;
      for (let t = 0, next = every; t < 6; t += 1 / 60) {
        if (t >= next) (seen = Math.floor(t * 4)), (next += every);
        const gap = seen - pos;
        const step = Math.min(gap, chaseSpeed(gap) / 60);
        if (t > 1 && step <= 0.0001) still++;
        pos += step;
        if (t > 1) worst = Math.max(worst, t * 4 - pos);
      }
      expect(worst, `nhịp ${every}`).toBeLessThan(2.6);
      expect(still / 300, `nhịp ${every}`).toBeLessThan(0.12);
    }
  });
});
