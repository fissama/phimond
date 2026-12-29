import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { GardenCatalog, GardenCell } from '@phimond/protocol';
import { cellIndex, fmtDuration, visibleSeeds, msToNextOrders, msToNextTide, tideFamily, needMs, needsCare, nextPot, orderDay, orderReady, reservedForOrders, selfWatering, tapAction, view, zoneOf } from '../../src/garden/model.ts';

// Dữ liệu thật (data/garden), dựng giống /api/content của server.
const read = (f: string) => JSON.parse(readFileSync(new URL(`../../../../data/garden/${f}`, import.meta.url), 'utf8'));
// Bạc Hà cố định 120 s cho các test số tròn (cân bằng thật chậm hơn ở cây đầu game: G24).
const crops = (read('crops.json') as { id: string; grow_s: number }[]).map((c) => (c.id === 'cr-bac-ha' ? { ...c, grow_s: 120 } : c));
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
    expect(fmtDuration(125_000)).toBe('2 phút 5 giây');
    expect(fmtDuration(3_900_000)).toBe('1 giờ 5 phút');
    expect(fmtDuration(9_100)).toBe('10 giây');
    expect(fmtDuration(120_000)).toBe('2 phút');
    expect(fmtDuration(3_600_000)).toBe('1 giờ');
  });
  it('bảng đơn: ngày theo giờ VN, đủ hàng, hàng giữ cho đơn', () => {
    const vn = { ...cat, rules: { ...cat.rules, orders: { per_day: 3, day_offset_min: 420, recent_crops: 6, items: [1, 2, 3], harvests: [2, 2, 3], exp_pct: [100, 130, 160], gold_pct: 60 } } };
    const t = Date.UTC(2026, 10, 21, 16, 59); // 23:59 giờ VN
    expect(orderDay(vn, t + 60_000)).toBe(orderDay(vn, t) + 1);
    expect(msToNextOrders(vn, t)).toBe(60_000);
    const g = {
      produce: { 'cr-bac-ha': 6 },
      orders: [
        { items: [{ crop: 'cr-bac-ha', qty: 5 }], exp: 12, gold: 3, done: false },
        { items: [{ crop: 'cr-bac-ha', qty: 8 }], exp: 28, gold: 4, done: false },
        { items: [{ crop: 'cr-bac-ha', qty: 9 }], exp: 1, gold: 1, done: true },
      ],
    } as unknown as Parameters<typeof orderReady>[0];
    expect(g.orders.map((o) => orderReady(g, o))).toEqual([true, false, false]);
    expect(reservedForOrders(g)).toEqual({ 'cr-bac-ha': 13 });
  });
});

describe('vườn: gói hạt chỉ hiện hạt đã mở và một hạt kế tiếp', () => {
  const at = (level: number) => ({ level }) as never;
  it('cấp 1: một hạt đã mở, hạt kế tiếp mở ở cấp cao hơn', () => {
    const v = visibleSeeds(cat, at(1));
    expect(v.open.length).toBeGreaterThanOrEqual(1);
    expect(v.open.every((x) => x.unlock_level <= 1)).toBe(true);
    expect(v.next).not.toBeNull();
    expect(v.next!.unlock_level).toBeGreaterThan(1);
    expect(v.next!.unlock_level).toBe(Math.min(...cat.crop_order.map((id) => cat.crops[id]!.unlock_level).filter((l) => l > 1)));
  });
  it('mở hết: không còn hạt kế tiếp', () => {
    const v = visibleSeeds(cat, at(999));
    expect(v.open.length).toBe(cat.crop_order.length);
    expect(v.next).toBeNull();
  });
  it('luôn đúng thứ tự roster và không lặp', () => {
    const v = visibleSeeds(cat, at(30));
    expect(new Set(v.open.map((c) => c.id)).size).toBe(v.open.length);
    expect(v.open.map((c) => c.id)).toEqual(cat.crop_order.filter((id) => cat.crops[id]!.unlock_level <= 30));
  });
});

// Triều Mạch: khớp server (garden_test.go TestGardenTideFamilyByWeek). Giờ VN = UTC+7, thứ Hai 0h là đầu tuần.
describe('Triều Mạch (Task 11)', () => {
  const vn = (y: number, m: number, d: number, h = 0, mi = 0, sec = 0) => Date.UTC(y, m - 1, d, h - 7, mi, sec);
  it('họ theo tuần, đổi đúng thứ Hai 0h giờ VN, quay vòng theo data', () => {
    const cat = { rules: { tide: { cycle: ['H', 'F', 'D', 'R', 'N', 'T'], mutation_pct: 50, exp_pct: 20 } } } as unknown as GardenCatalog;
    const mon = vn(2026, 12, 28);
    expect(tideFamily(cat, mon)).toBe('N');
    expect(tideFamily(cat, vn(2027, 1, 3, 23, 59, 59))).toBe('N');
    expect(tideFamily(cat, vn(2027, 1, 4) - 1)).toBe('N');
    expect([1, 2, 3, 4, 5, 6].map((w) => tideFamily(cat, mon + w * 7 * 86_400_000))).toEqual(['T', 'H', 'F', 'D', 'R', 'N']);
    expect(tideFamily({ rules: {} } as unknown as GardenCatalog, mon)).toBeNull();
  });
  it('đếm ngược tới thứ Hai 0h kế tiếp', () => {
    expect(msToNextTide(vn(2027, 1, 3, 23, 59, 59))).toBe(1000);
    expect(msToNextTide(vn(2026, 12, 28))).toBe(7 * 86_400_000);
  });
  it('data thật bật Triều Mạch với đủ 6 họ', () => {
    const t = read('garden.json').tide;
    expect([...t.cycle].sort()).toEqual(['D', 'F', 'H', 'N', 'R', 'T']);
    expect(t.mutation_pct).toBeGreaterThan(0);
  });
});
