import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { GardenCatalog, GardenCell } from '@phimond/protocol';
import { cellIndex, fmtDuration, needMs, needsCare, nextPot, selfWatering, tapAction, view, zoneOf } from '../../src/garden/model.ts';

// Dữ liệu thật (data/garden), dựng giống /api/content của server.
const read = (f: string) => JSON.parse(readFileSync(new URL(`../../../../data/garden/${f}`, import.meta.url), 'utf8'));
const crops = read('crops.json') as { id: string }[];
const pots = read('pots.json') as { id: string; grade: number }[];
const cat = GardenCatalog.parse({
  rules: read('garden.json'),
  crops: Object.fromEntries(crops.map((c) => [c.id, c])),
  pots: Object.fromEntries(pots.map((p) => [p.id, p])),
  crop_order: crops.map((c) => c.id),
  default_pot: 'pot-g1-tho-dao',
});
const cell = (o: Partial<GardenCell>) => GardenCell.parse({ pot: 'pot-g1-tho-dao', ...o });

describe('vườn: giai đoạn khớp server', () => {
  // Bạc Hà 120 s, gieo ở t=0, ẩm tới 60 s (giống TestGardenGrowthStagesAndThirst).
  const c = cell({ crop: 'cr-bac-ha', planted_ms: 0, settled_ms: 0, moist_until_ms: 60_000 });
  it.each([
    [0, 'seed', false],
    [17_999, 'seed', false],
    [18_000, 'sprout', false],
    [54_000, 'grow', false],
    [60_000, 'grow', true],
    [100_000, 'grow', true],
  ])('t=%dms → %s, khát=%s', (t, stage, thirsty) => {
    const v = view(cat, c, t);
    expect(v.stage).toBe(stage);
    expect(v.thirsty).toBe(thirsty);
  });
  it('tưới lại: tích tiếp tới lấp lánh rồi chín', () => {
    const w = cell({ crop: 'cr-bac-ha', grown_ms: 60_000, settled_ms: 100_000, moist_until_ms: 160_000 });
    expect(view(cat, w, 142_000).stage).toBe('sparkle');
    const r = view(cat, w, 160_000);
    expect(r.stage).toBe('ripe');
    expect(r.ripe).toBe(true);
    expect(r.thirsty).toBe(false);
  });
  it('sâu bám: cây vẫn lớn, chạm là bắt sâu trước', () => {
    const p = cell({ crop: 'cr-bac-ha', settled_ms: 0, moist_until_ms: 200_000, pest: 'bug-sau-xanh', pest_at_ms: 60_000 });
    const v = view(cat, p, 110_000);
    expect(v.pct).toBe(91);
    expect(v.pest).toBe(true);
    expect(tapAction(v, true)).toBe('pest');
    const ripeWithPest = view(cat, p, 130_000);
    expect(ripeWithPest.ripe && ripeWithPest.pest && needsCare(ripeWithPest)).toBe(true);
    expect(tapAction(ripeWithPest, true)).toBe('pest');
  });
  it('khát vẫn báo khi có sâu; cây ≥1 giờ không cần tưới lại', () => {
    const p = cell({ crop: 'cr-bac-ha', settled_ms: 0, moist_until_ms: 50_000, pest: 'bug-sau-xanh', pest_at_ms: 40_000 });
    expect(view(cat, p, 70_000).thirsty).toBe(true);
    expect(selfWatering(cat, 3600_000)).toBe(true);
    expect(selfWatering(cat, 120_000)).toBe(false);
  });
  it('chậu hạng 2 rút ngắn 8%', () => {
    expect(needMs(cat, cell({ crop: 'cr-bac-ha', pot: 'pot-g2a-gao-dua' }))).toBe(110_400);
    expect(nextPot(cat, 'pot-g1b-thung-tre')?.grade).toBe(2);
    expect(nextPot(cat, 'pot-g5b-tinh-mach')).toBeNull();
  });
});

describe('vườn: tiện ích', () => {
  it('chạm một ô làm việc hiển nhiên', () => {
    expect(tapAction(view(cat, cell({}), 0), true)).toBe('plant');
    expect(tapAction(view(cat, cell({}), 0), false)).toBe('pick-seed');
    const ripe = cell({ crop: 'cr-bac-ha', grown_ms: 120_000 });
    expect(tapAction(view(cat, ripe, 0), true)).toBe('harvest');
  });
  it('ô, vùng, thời gian', () => {
    expect(cellIndex(cat, 2, 10)).toBe(19);
    expect([1, 3, 4, 6, 7, 10].map(zoneOf)).toEqual(['shallow', 'shallow', 'deep', 'deep', 'abyss', 'abyss']);
    expect(fmtDuration(125_000)).toBe('2p 05s');
    expect(fmtDuration(3_900_000)).toBe('1g 05p');
    expect(fmtDuration(9_100)).toBe('10s');
  });
});
