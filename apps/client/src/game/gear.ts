import type { Character, GearCatalog, GearItem, GearLine, Pet } from '@phimond/protocol';

/** P14 — trang bị pet: nhãn, định dạng dòng chỉ số, tính giá rèn/cường hoá (đồng bộ server: internal/character/gear.go). */

export const GEAR_SLOTS = ['weapon', 'armor', 'boots', 'ring', 'necklace', 'amulet'] as const;
export const SLOT_VI: Record<string, string> = { weapon: 'Vũ khí', armor: 'Giáp', boots: 'Giày', ring: 'Nhẫn', necklace: 'Dây chuyền', amulet: 'Bùa hộ mệnh' };
export const GEAR_STAT_VI: Record<string, string> = {
  hp: 'HP',
  mp: 'MP',
  atk: 'Tấn công',
  mag: 'Phép',
  def: 'Phòng thủ',
  spd: 'Tốc độ',
  status_resistance: 'Kháng trạng thái',
  crit: 'Bạo kích',
};

/** Số theo kiểu Việt: 5 → "5", 5.5 → "5,5". */
const vi = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(1).replace('.', ','));

/** "Tấn công +5%" / "Kháng trạng thái +6" / "Bạo kích +1%". */
export function gearLineText(l: GearLine): string {
  const name = GEAR_STAT_VI[l.stat] ?? l.stat;
  if (l.kind === 'pct') return `${name} +${vi(l.value / 100)}%`;
  if (l.kind === 'pm') return `${name} +${vi(l.value / 10)}%`;
  return `${name} +${l.value}`;
}

/** Gộp các dòng cùng chỉ số thành một: "Tấn công +2 và +5%" (dòng chính % kèm phần cộng thẳng). */
export function mergedLineTexts(lines: GearLine[]): string[] {
  const order: string[] = [];
  const by = new Map<string, GearLine[]>();
  for (const l of lines) {
    if (!by.has(l.stat)) (order.push(l.stat), by.set(l.stat, []));
    by.get(l.stat)!.push(l);
  }
  return order.map((stat) => {
    const ls = by.get(stat)!.slice().sort((a, b) => (a.kind === 'flat' ? -1 : b.kind === 'flat' ? 1 : 0));
    return `${GEAR_STAT_VI[stat] ?? stat} ${ls.map((l) => gearLineText(l).replace(/^.* \+/, '+')).join(' và ')}`;
  });
}

export const gearIconId = (slot: string, star: number) => `gear_${slot}_${Math.max(1, Math.min(5, star))}`;

export function gearLabel(g: GearItem): string {
  return g.plus > 0 ? `${g.name} +${g.plus}` : g.name;
}

/** Món đang nằm trong túi (không mặc, không chờ thư). */
export const bagGear = (ch: Character) => (ch.gear ?? []).filter((g) => !g.pet_id && !g.held_by_mail);
/** Món pet đang mặc theo ô. */
export function equippedOf(ch: Character, petId: string): Record<string, GearItem> {
  const out: Record<string, GearItem> = {};
  for (const g of ch.gear ?? []) if (g.pet_id === petId && !g.held_by_mail) out[g.slot] = g;
  return out;
}

export const petStar = (p: Pet, speciesStar?: number) => Math.max(1, p.star || speciesStar || 1);

export interface EnhanceInfo {
  stone: string;
  stones: number;
  gold: number;
  rateBP: number;
  risky: boolean;
  dropTo: number;
}

/** Giá và tỉ lệ lần cường hoá tiếp theo; null = đã tối đa. */
export function enhanceInfo(cat: GearCatalog, g: GearItem): EnhanceInfo | null {
  const st = cat.stars[g.star - 1];
  const lv = cat.enhance.levels.find((l) => l.to === g.plus + 1);
  if (!st || !lv || g.plus >= cat.max_plus) return null;
  const risky = g.plus > cat.enhance.safe_level;
  return {
    stone: st.enhance.stone,
    stones: lv.stones,
    gold: st.enhance.gold_per_level * (g.plus + 1),
    rateBP: Math.min(10000, lv.rate_bp + (g.fail_streak ?? 0) * cat.enhance.fail_bonus_bp),
    risky,
    dropTo: risky ? Math.max(cat.enhance.safe_level, g.plus - 1) : g.plus,
  };
}

/** Nguyên liệu trả lại khi phân giải (salvage_pct%, làm tròn xuống). */
export function salvageReturn(cat: GearCatalog, g: GearItem): Record<string, number> {
  const out: Record<string, number> = {};
  for (const [id, n] of Object.entries(cat.stars[g.star - 1]?.forge.materials ?? {})) {
    const k = Math.floor((n * cat.salvage_pct) / 100);
    if (k > 0) out[id] = k;
  }
  return out;
}

/** Dòng chính dự kiến của món rèn ra ở +plus (để xem trước trên bàn rèn). */
export function previewMain(cat: GearCatalog, slot: string, star: number, plus = 0): GearLine[] {
  const s = cat.slots.find((x) => x.id === slot);
  const st = cat.stars[star - 1];
  if (!s || !st) return [];
  const scale = (v: number, w: number) => Math.floor((v * w * (10000 + plus * cat.enhance.per_level_bp)) / (1000 * 10000));
  return s.main.flatMap((m) => {
    const kind = cat.stat_kinds[m.stat] ?? 'pct';
    const base = kind === 'pct' ? st.main.pct_bp : kind === 'pm' ? st.main.pm : st.main.flat;
    const out: GearLine[] = [{ stat: m.stat, kind, value: scale(base, m.weight) }];
    // Phần cộng thẳng kèm dòng % (giống server MainAddValue).
    const add = kind === 'pct' && st.main_add > 0 ? scale(st.main_add * (cat.main_add_mult[m.stat] || 1), m.weight) : 0;
    if (add > 0) out.push({ stat: m.stat, kind: 'flat', value: add });
    return out;
  });
}

/** So sánh trước/sau khi đổi món cùng ô (P14-R03): mỗi chỉ số đổi một dòng "Tấn công +5% → +5,8%". */
export function compareLines(cur: GearItem | undefined, next: GearItem): string[] {
  const sum = (g?: GearItem) => {
    const m = new Map<string, GearLine>();
    for (const l of [...(g?.main ?? []), ...(g?.subs ?? [])]) {
      const k = `${l.stat}:${l.kind}`;
      const o = m.get(k);
      m.set(k, { stat: l.stat, kind: l.kind, value: (o?.value ?? 0) + l.value });
    }
    return m;
  };
  const a = sum(cur);
  const b = sum(next);
  const out: string[] = [];
  for (const key of new Set([...a.keys(), ...b.keys()])) {
    const x = a.get(key);
    const y = b.get(key);
    if ((x?.value ?? 0) === (y?.value ?? 0)) continue;
    const { stat, kind } = (y ?? x)!;
    const fmt = (v: number) => gearLineText({ stat, kind, value: v }).replace(/^.* \+/, '+');
    out.push(`${GEAR_STAT_VI[stat] ?? stat} ${fmt(x?.value ?? 0)} → ${fmt(y?.value ?? 0)}`);
  }
  return out;
}

// ------------------------------------------------------------------ Xem trước chỉ số khi đổi đồ

/** Tỉ lệ bạo kích nền của mọi linh thú, phần nghìn (server combat_cast.go: 50 + critBonus). */
const CRIT_BASE_PM = 50;
export const STAT_ORDER = ['hp', 'mp', 'atk', 'mag', 'def', 'spd', 'status_resistance', 'crit'] as const;
export type StatKey = (typeof STAT_ORDER)[number];

type Totals = { flat: Record<string, number>; pct: Record<string, number>; crit: number };
export function gearTotals(list: GearItem[]): Totals {
  const t: Totals = { flat: {}, pct: {}, crit: 0 };
  for (const g of list)
    for (const l of [...g.main, ...g.subs]) {
      if (l.stat === 'crit') t.crit += l.value;
      else if (l.kind === 'pct') t.pct[l.stat] = (t.pct[l.stat] ?? 0) + l.value;
      else t.flat[l.stat] = (t.flat[l.stat] ?? 0) + l.value;
    }
  return t;
}

/** Áp trang bị theo P11 F04: (chỉ số + cộng thẳng) × (1 + %). */
const applied = (base: number, t: Totals, k: string) => Math.floor(((base + (t.flat[k] ?? 0)) * (10000 + (t.pct[k] ?? 0))) / 10000);

/**
 * Chỉ số hiện tại và chỉ số nếu mặc `next` (danh sách món đầy đủ sau khi đổi). Số hiện tại lấy từ server; số sau = hiện tại
 * + chênh lệch tính cùng một công thức cho hai bộ đồ, nên chỉ có thể lệch 1 điểm do làm tròn.
 */
export function previewStats(p: Pet, worn: GearItem[], next: GearItem[]): { key: StatKey; now: number; then: number }[] {
  const a = gearTotals(worn);
  const b = gearTotals(next);
  const perm: Record<string, number> = { atk: p.attack, mag: p.magic, def: p.defense, spd: p.speed, status_resistance: p.status_resistance };
  // HP/MP server chỉ gửi số đã gồm đồ: suy ngược chỉ số nền.
  const strip = (max: number, k: string) => Math.ceil((max * 10000) / (10000 + (a.pct[k] ?? 0))) - (a.flat[k] ?? 0);
  perm.hp = strip(p.max_hp, 'hp');
  perm.mp = strip(p.max_mp, 'mp');
  return STAT_ORDER.map((key) => {
    if (key === 'crit') return { key, now: CRIT_BASE_PM + a.crit, then: CRIT_BASE_PM + b.crit };
    const now = key === 'hp' ? p.max_hp : key === 'mp' ? p.max_mp : (p.gear?.stats?.[key] ?? perm[key]!);
    return { key, now, then: now + applied(perm[key]!, b, key) - applied(perm[key]!, a, key) };
  });
}

/** Chỉ số có đổi % nhưng làm tròn xuống nên số không nhúc nhích ("Tấn công +0,8%"): nói ra để người chơi không tưởng là lỗi. */
export function roundedAway(stats: { key: StatKey; now: number; then: number }[], worn: GearItem[], next: GearItem[]): string[] {
  const a = gearTotals(worn);
  const b = gearTotals(next);
  return stats.flatMap(({ key, now, then }) => {
    const d = (b.pct[key] ?? 0) - (a.pct[key] ?? 0);
    return then === now && d !== 0 && (b.flat[key] ?? 0) === (a.flat[key] ?? 0) ? [`${GEAR_STAT_VI[key]} ${d > 0 ? '+' : '−'}${(Math.abs(d) / 100).toLocaleString('vi-VN', { maximumFractionDigits: 2 })}%`] : [];
  });
}

/** Giá trị hiển thị của một chỉ số ("5,6%" cho bạo kích). */
export const statText = (key: StatKey, v: number) => (key === 'crit' ? `${vi(v / 10)}%` : String(v));

/** So hai món cùng ô, cùng sao: cấp cường hoá quyết định dòng chính, rồi tới tổng dòng phụ (so với mức tối đa của sao). */
function gearRank(cat: GearCatalog, g: GearItem): number {
  const m = cat.stars[g.star - 1]?.sub_max;
  const sub = g.subs.reduce((n, l) => {
    const cap = l.kind === 'pct' ? m?.pct_bp : l.kind === 'pm' ? m?.pm : m?.flat;
    return n + (cap ? l.value / cap : 0);
  }, 0);
  return g.plus + sub * 0.9;
}

/** Món trong túi có hơn món đang mặc của linh thú nào không (cùng ô, cùng sao; ô trống cũng tính là hơn). */
export function betterForPets(cat: GearCatalog, ch: Character, g: GearItem, petIds: string[]): string[] {
  return petIds.filter((id) => {
    const cur = equippedOf(ch, id)[g.slot];
    return !cur || gearRank(cat, g) > gearRank(cat, cur);
  });
}

/** Món nên mặc cho từng ô để được bộ tốt nhất từ đồ trong túi; chỉ trả những ô cần đổi. */
export function bestLoadout(cat: GearCatalog, ch: Character, petId: string, star: number): GearItem[] {
  const worn = equippedOf(ch, petId);
  const bag = bagGear(ch).filter((g) => g.star === star);
  return GEAR_SLOTS.flatMap((s) => {
    const top = bag.filter((g) => g.slot === s).sort((a, b) => gearRank(cat, b) - gearRank(cat, a))[0];
    const cur = worn[s];
    return top && (!cur || gearRank(cat, top) > gearRank(cat, cur)) ? [top] : [];
  });
}
