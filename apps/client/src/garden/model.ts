import type { GardenCatalog, GardenCell, GardenCrop, GardenOrder, GardenState } from '@phimond/protocol';

/**
 * Căn Mạch Linh Viên — luật hiển thị phía client. Server là nguồn sự thật; ở đây chỉ tính lại giai đoạn/khát/sâu
 * theo đúng công thức của server (apps/game-server/internal/character/garden.go) để vẽ và đếm ngược giữa hai lần
 * nhận trạng thái. Mọi hành động vẫn gửi intent cho server quyết.
 */

export type Stage = 'empty' | 'seed' | 'sprout' | 'grow' | 'sparkle' | 'ripe';

export interface CellView {
  stage: Stage;
  /** 0–100, phần trăm thời gian chín đã tích lũy. */
  pct: number;
  /** ms còn lại nếu cây được chăm đủ (không tính lúc khát). */
  remainingMs: number;
  thirsty: boolean;
  pest: boolean;
  ripe: boolean;
  /** Đất còn ẩm (chậu vẽ hàng wet). */
  moist: boolean;
  needMs: number;
}

/** Thời gian chín (ms) của cây trong ô, đã trừ phần chậu rút ngắn. */
export function needMs(cat: GardenCatalog, cell: GardenCell): number {
  const cr = cat.crops[cell.crop];
  if (!cr) return 1;
  if (cell.need_ms) return cell.need_ms; // lần gieo đầu của tài khoản (rules.first_plant_grow_s)
  const cut = cat.pots[cell.pot]?.grow_cut_pct ?? 0;
  return Math.floor((cr.grow_s * 1000 * (100 - cut)) / 100);
}

/** Thời gian chín đã tích lũy tới `now` (cây chỉ lớn khi còn ẩm; sâu không làm dừng). */
export function grownMs(cat: GardenCatalog, cell: GardenCell, now: number): number {
  if (!cell.crop) return 0;
  let g = cell.grown_ms;
  if (now > cell.settled_ms) {
    const end = Math.min(now, cell.moist_until_ms);
    if (end > cell.settled_ms) g += end - cell.settled_ms;
  }
  return Math.min(g, needMs(cat, cell));
}

export function view(cat: GardenCatalog, cell: GardenCell, now: number): CellView {
  const need = needMs(cat, cell);
  if (!cell.crop) return { stage: 'empty', pct: 0, remainingMs: 0, thirsty: false, pest: false, ripe: false, moist: now < cell.moist_until_ms, needMs: need };
  const g = grownMs(cat, cell, now);
  const pct = Math.floor((g * 100) / need);
  let stage: Stage = 'seed';
  for (const s of cat.rules.stages) if (pct >= s.from_pct) stage = s.id as Stage;
  const ripe = g >= need;
  const pest = !!cell.pest && g >= cell.pest_at_ms;
  const moist = now < cell.moist_until_ms;
  return { stage, pct, remainingMs: Math.max(0, need - g), thirsty: !ripe && !moist, pest, ripe, moist, needMs: need };
}

/** Ô (tầng, chỗ) 1-based → chỉ số trong `cells`. */
export function cellIndex(cat: GardenCatalog, tier: number, slot: number): number {
  return (tier - 1) * cat.rules.slots_per_tier + slot - 1;
}

/** Vùng độ sâu theo tầng (1-based): nông 1–3, sâu 4–6, rất sâu 7+. */
export type Zone = 'shallow' | 'deep' | 'abyss';
export function zoneOf(tier: number): Zone {
  return tier <= 3 ? 'shallow' : tier <= 6 ? 'deep' : 'abyss';
}

/** EXP cần để lên cấp kế (0 khi đã tối đa). */
export function levelNeed(cat: GardenCatalog, level: number): number {
  return level >= cat.rules.max_level ? 0 : (cat.rules.level_exp[level] ?? 0);
}

/** Danh sách cây theo cấp mở, kèm cờ đã mở. */
export function cropsFor(cat: GardenCatalog, g: GardenState) {
  return cat.crop_order.map((id) => ({ crop: cat.crops[id]!, unlocked: (cat.crops[id]?.unlock_level ?? 999) <= g.level }));
}

/** Gói hạt: các hạt đã mở (theo thứ tự roster) và đúng một hạt kế tiếp để người chơi biết mình sắp mở gì. */
export function visibleSeeds(cat: GardenCatalog, g: Pick<GardenState, 'level'>): { open: GardenCrop[]; next: GardenCrop | null } {
  const all = cat.crop_order.map((id) => cat.crops[id]!);
  const open = all.filter((c) => c.unlock_level <= g.level);
  const locked = all.filter((c) => c.unlock_level > g.level);
  const next = locked.length ? locked.reduce((a, b) => (b.unlock_level < a.unlock_level ? b : a)) : null;
  return { open, next };
}

/** Kiểu chậu cùng hạng theo thứ tự khai báo. */
export function potsOfGrade(cat: GardenCatalog, grade: number) {
  return Object.values(cat.pots).filter((p) => p.grade === grade);
}

/** Chậu hạng kế tiếp (null nếu đã cao nhất). */
export function nextPot(cat: GardenCatalog, potId: string) {
  const cur = cat.pots[potId];
  if (!cur) return null;
  return potsOfGrade(cat, cur.grade + 1)[0] ?? null;
}

/** "1g 05p", "3p 20s", "12s". */
export function fmtDuration(ms: number): string {
  const s = Math.max(0, Math.ceil(ms / 1000));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const r = s % 60;
  if (h) return m ? `${h} giờ ${m} phút` : `${h} giờ`;
  if (m) return r ? `${m} phút ${r} giây` : `${m} phút`;
  return `${r} giây`;
}

/** Ô cần người chơi làm gì (để đếm huy hiệu / gợi ý): bắt sâu, thu, tưới. */
export function needsCare(v: CellView): boolean {
  return v.pest || v.ripe || v.thirsty;
}

/** Cây chín lâu tới mức một lần tưới (lúc gieo) đủ tới khi chín (rules.moist_full_from_s; khớp server moistMS). */
export function selfWatering(cat: GardenCatalog, growMs: number): boolean {
  const from = cat.rules.moist_full_from_s ?? 0;
  return from > 0 && growMs >= from * 1000;
}

/** Hành động hiển nhiên khi chạm một ô (chạm một lần làm đúng việc cần làm). */
export type TapAction = 'harvest' | 'water' | 'pest' | 'plant' | 'pick-seed' | 'inspect';
export function tapAction(v: CellView, hasLastSeed: boolean): TapAction {
  if (v.stage === 'empty') return hasLastSeed ? 'plant' : 'pick-seed';
  if (v.pest) return 'pest';
  if (v.ripe) return 'harvest';
  if (v.thirsty) return 'water';
  return 'inspect';
}

/** Ngày của bảng đơn hàng chứa `now` (khớp server orderDay: UTC + rules.orders.day_offset_min). */
export function orderDay(cat: GardenCatalog, now: number): number {
  const off = (cat.rules.orders?.day_offset_min ?? 0) * 60_000;
  return Math.floor((now + off) / 86_400_000);
}

/** ms tới lần làm mới bảng đơn kế tiếp. */
export function msToNextOrders(cat: GardenCatalog, now: number): number {
  const off = (cat.rules.orders?.day_offset_min ?? 0) * 60_000;
  return (orderDay(cat, now) + 1) * 86_400_000 - off - now;
}

/** Họ cây được Triều Mạch dâng ở thời điểm now (ms), hoặc null nếu tắt. Khớp server tideFamily: tuần tính theo giờ VN,
 *  thứ Hai 0h là đầu tuần (1970-01-01 là thứ Năm nên số tuần = (số ngày VN + 3) / 7). */
export function tideFamily(cat: GardenCatalog, now: number): string | null {
  const cyc = cat.rules.tide?.cycle ?? [];
  if (!cyc.length) return null;
  const days = Math.floor((now + 7 * 3_600_000) / 86_400_000);
  return cyc[Math.floor((days + 3) / 7) % cyc.length] ?? null;
}

/** ms tới thứ Hai 0h (giờ VN) kế tiếp: lúc Triều Mạch đổi họ. */
export function msToNextTide(now: number): number {
  const days = Math.floor((now + 7 * 3_600_000) / 86_400_000);
  const nextWeekDay = (Math.floor((days + 3) / 7) + 1) * 7 - 3;
  return nextWeekDay * 86_400_000 - 7 * 3_600_000 - now;
}

/** Đơn chưa giao và kho đã đủ hàng. */
export function orderReady(g: GardenState, ord: GardenOrder): boolean {
  return !ord.done && ord.items.every((it) => (g.produce[it.crop] ?? 0) >= it.qty);
}

/** Số hàng mỗi loại cây cần giữ cho các đơn chưa giao (Bán hết kho chừa lại phần này). */
export function reservedForOrders(g: GardenState): Record<string, number> {
  const r: Record<string, number> = {};
  for (const ord of g.orders) if (!ord.done) for (const it of ord.items) r[it.crop] = (r[it.crop] ?? 0) + it.qty;
  return r;
}
