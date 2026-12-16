import { describe, expect, it } from 'vitest';
import { hitTier } from '../../src/ui/battlePlayback.ts';

describe('hitTier (HDP D4)', () => {
  it('xếp cấp theo nhãn server', () => {
    expect(hitTier('crit', 10, 100, false)).toBe('crit');
    expect(hitTier('super', 10, 100, false)).toBe('super');
    expect(hitTier('resisted', 10, 100, false)).toBe('weak');
    expect(hitTier('weak', 10, 100, false)).toBe('weak');
    expect(hitTier('', 10, 100, false)).toBe('normal');
  });
  it('hạ gục thắng mọi cấp; đòn thường rất nặng rung như khắc hệ', () => {
    expect(hitTier('crit', 10, 100, true)).toBe('ko');
    expect(hitTier('', 40, 100, false)).toBe('super');
    expect(hitTier('', 40, 0, false)).toBe('normal');
  });
});
