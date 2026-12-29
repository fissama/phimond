import { describe, expect, it } from 'vitest';
import { clock, leftText, milestone, minutesOf, parseStatus, stateAt } from '../../src/state/gate.ts';

const at = Date.parse('2027-01-06T02:00:00+07:00');

describe('cửa vào game', () => {
  it('file thiếu, hỏng hoặc trang HTML thì bỏ qua, không tự đóng game', () => {
    for (const bad of [null, 'x', {}, { state: 'dong' }, { state: 'soon' }, { state: 'soon', starts_at: 'mai' }]) expect(parseStatus(bad)).toBeNull();
    expect(parseStatus({ state: 'open' })!.state).toBe('open');
  });
  it('tới giờ hẹn thì thành đóng và không tự mở lại', () => {
    const s = parseStatus({ state: 'soon', starts_at: '2027-01-05T19:00:00Z', ends_at: '2027-01-05T19:30:00Z', message: 'Cập nhật' })!;
    expect(s.startsAt).toBe(at);
    expect(minutesOf(s)).toBe(30);
    expect(stateAt(s, at - 1)).toBe('soon');
    expect(stateAt(s, at)).toBe('closed');
    expect(stateAt(s, at + 86_400_000)).toBe('closed');
  });
  it('nhắc ở mốc 10, 5, 1 phút', () => {
    expect([11, 10, 6, 5, 2, 1, 0.2].map((m) => milestone(m * 60_000))).toEqual([0, 10, 10, 5, 5, 1, 1]);
  });
  it('chữ đếm ngược', () => {
    expect([7_500_000, 1_500_000, 272_000, 5_000, -3].map(leftText)).toEqual(['2 giờ 5 phút', '25 phút', '4:32', '0:05', '0:00']);
  });
  it('ghi thêm ngày khi không phải hôm nay', () => {
    const d = new Date(2027, 0, 6, 2, 0).getTime();
    expect(clock(d, d - 3_600_000)).toBe('02:00');
    expect(clock(d, d - 3 * 3_600_000)).toBe('02:00 ngày 6/1');
  });
});
