import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { Character, GearCatalog, GearItem } from '@phimond/protocol';
import { bagGear, enhanceInfo, equippedOf, gearLabel, gearLineText, mergedLineTexts, previewMain, salvageReturn } from '../../src/game/gear.ts';

// Dữ liệu thật (data/gear/gear.json), giống catalog server gửi.
const cat = GearCatalog.parse(JSON.parse(readFileSync(new URL('../../../../data/gear/gear.json', import.meta.url), 'utf8')));
const item = (o: Partial<GearItem>) => GearItem.parse({ id: 'g1', slot: 'weapon', star: 1, main: [], subs: [], name: 'Vuốt Đồng', ...o });

describe('trang bị P14: khớp số server', () => {
  it('dòng chính theo sao và cấp cường hoá (5★ +10 = 27%)', () => {
    // Owner 2026-12-15: dòng % kèm phần cộng thẳng (main_add × trọng số × main_add_mult).
    expect(previewMain(cat, 'weapon', 1)).toEqual([
      { stat: 'atk', kind: 'pct', value: 500 },
      { stat: 'atk', kind: 'flat', value: 2 },
      { stat: 'mag', kind: 'pct', value: 500 },
      { stat: 'mag', kind: 'flat', value: 2 },
    ]);
    expect(previewMain(cat, 'weapon', 5, 10)[0]!.value).toBe(2700);
    expect(previewMain(cat, 'weapon', 5, 10)[1]!.value).toBe(18);
    expect(previewMain(cat, 'boots', 1)[0]).toEqual({ stat: 'spd', kind: 'pct', value: 300 });
    expect(previewMain(cat, 'boots', 5)[1]).toEqual({ stat: 'spd', kind: 'flat', value: 7 });
    expect(previewMain(cat, 'necklace', 1).filter((l) => l.kind === 'flat')).toEqual([
      { stat: 'hp', kind: 'flat', value: 16 },
      { stat: 'mp', kind: 'flat', value: 4 },
    ]);
    expect(mergedLineTexts(previewMain(cat, 'weapon', 1))).toEqual(['Tấn công +2 +5%', 'Phép +2 +5%']);
    expect(previewMain(cat, 'amulet', 2)[0]).toEqual({ stat: 'status_resistance', kind: 'flat', value: 10 });
    expect(previewMain(cat, 'ring', 1)[0]).toEqual({ stat: 'crit', kind: 'pm', value: 10 });
  });
  it('định dạng dòng chỉ số', () => {
    expect(gearLineText({ stat: 'atk', kind: 'pct', value: 550 })).toBe('Tấn công +5,5%');
    expect(gearLineText({ stat: 'crit', kind: 'pm', value: 10 })).toBe('Bạo kích +1%');
    expect(gearLineText({ stat: 'status_resistance', kind: 'flat', value: 6 })).toBe('Kháng trạng thái +6');
  });
  it('cường hoá: +1..+3 chắc chắn, từ +6 trượt thì tụt, cộng tỉ lệ theo lần trượt, tối đa +10', () => {
    expect(enhanceInfo(cat, item({ plus: 0 }))).toMatchObject({ stone: 'enh_1', stones: 1, gold: 15, rateBP: 10000, risky: false });
    expect(enhanceInfo(cat, item({ plus: 5, fail_streak: 2 }))).toMatchObject({ stones: 2, gold: 90, rateBP: 7500, risky: false, dropTo: 5 });
    expect(enhanceInfo(cat, item({ star: 3, plus: 7 }))).toMatchObject({ stone: 'enh_3', stones: 2, gold: 960, rateBP: 4500, risky: true, dropTo: 6 });
    expect(enhanceInfo(cat, item({ plus: 10 }))).toBeNull();
    expect(gearLabel(item({ plus: 3 }))).toBe('Vuốt Đồng +3');
  });
  it('phân giải trả 60% nguyên liệu', () => {
    expect(salvageReturn(cat, item({ star: 1 }))).toEqual({ ore_1: 1, hide_1: 1, essence_1: 1 });
    expect(salvageReturn(cat, item({ star: 3 }))).toEqual({ ore_3: 3, hide_3: 3, essence_3: 3 });
  });
  it('túi chỉ gồm món chưa mặc, không chờ thư', () => {
    const ch = Character.parse({
      id: 'c',
      name: 'C',
      level: 1,
      map_id: 'm',
      x: 0,
      revision: 1,
      gear: [item({ id: 'a' }), item({ id: 'b', pet_id: 'p1' }), item({ id: 'c', held_by_mail: 'm1' })],
    });
    expect(bagGear(ch).map((g) => g.id)).toEqual(['a']);
    expect(Object.keys(equippedOf(ch, 'p1'))).toEqual(['weapon']);
  });
});

describe('so sánh trước/sau (P14-R03)', () => {
  it('liệt kê chỉ số đổi', async () => {
    const { compareLines } = await import('../../src/game/gear.ts');
    const a = item({ main: [{ stat: 'atk', kind: 'pct', value: 500 }, { stat: 'mag', kind: 'pct', value: 500 }] });
    const b = item({ id: 'g2', plus: 3, main: [{ stat: 'atk', kind: 'pct', value: 575 }, { stat: 'mag', kind: 'pct', value: 575 }], subs: [] });
    expect(compareLines(a, b)).toEqual(['Tấn công +5% → +5,8%', 'Phép +5% → +5,8%']);
    expect(compareLines(undefined, item({ slot: 'ring', main: [{ stat: 'crit', kind: 'pm', value: 10 }] }))).toEqual(['Bạo kích +0% → +1%']);
  });
});
