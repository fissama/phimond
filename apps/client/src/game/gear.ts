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
  return s.main.map((m) => {
    const kind = cat.stat_kinds[m.stat] ?? 'pct';
    const base = kind === 'pct' ? st.main.pct_bp : kind === 'pm' ? st.main.pm : st.main.flat;
    return { stat: m.stat, kind, value: Math.floor((base * m.weight * (10000 + plus * cat.enhance.per_level_bp)) / (1000 * 10000)) };
  });
}

/** So sánh trước/sau khi đổi món cùng ô (P14-R03): mỗi chỉ số đổi một dòng "Tấn công +5% → +5,8%". */
export function compareLines(cur: GearItem | undefined, next: GearItem): string[] {
  const sum = (g?: GearItem) => {
    const m = new Map<string, GearLine>();
    for (const l of [...(g?.main ?? []), ...(g?.subs ?? [])]) {
      const o = m.get(l.stat);
      m.set(l.stat, { stat: l.stat, kind: l.kind, value: (o?.value ?? 0) + l.value });
    }
    return m;
  };
  const a = sum(cur);
  const b = sum(next);
  const out: string[] = [];
  for (const stat of new Set([...a.keys(), ...b.keys()])) {
    const x = a.get(stat);
    const y = b.get(stat);
    if ((x?.value ?? 0) === (y?.value ?? 0)) continue;
    const kind = (y ?? x)!.kind;
    const fmt = (v: number) => gearLineText({ stat, kind, value: v }).replace(/^.* \+/, '+');
    out.push(`${GEAR_STAT_VI[stat] ?? stat} ${fmt(x?.value ?? 0)} → ${fmt(y?.value ?? 0)}`);
  }
  return out;
}
