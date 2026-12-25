import type { BattleEvent } from '@phimond/protocol';

/** Thời điểm bắt đầu từng tư thế của atlas P10 (lấy đà, chạm, thu người). */
export const PET_CLIPS = {
  idle:   { ms: 1240, poses: [0, 0.32, 0.54, 0.82] },
  move:   { ms: 680, poses: [0, 0.25, 0.50, 0.75] },
  attack: { ms: 600, poses: [0, 0.18, 0.40, 0.62] },
  cast:   { ms: 900, poses: [0, 0.18, 0.60, 0.78] },
  down:   { ms: 720, poses: [0, 0.16, 0.40, 0.72] },
} as const;
export type PetRow = keyof typeof PET_CLIPS;
export type StrikeRow = 'attack' | 'cast';
export const strikeRow = (kind?: string): StrikeRow => (!kind || kind === 'physical' ? 'attack' : 'cast');
export const TAIL_MS = 450;

const STEP: Record<string, number> = {
  miss: 360,
  damage: 380,
  heal: 380,
  shield_absorb: 320,
  counter: 260,
  unit_down: 600,
  defend: 420,
  target_changed: 300,
  action_fallback: 260,
  action_blocked: 420,
  status_applied: 320,
  status_resisted: 280,
  status_blocked: 280,
  status_cleansed: 280,
  status_expired: 160,
  status_fatal: 320,
  buff_applied: 320,
  mp_burn: 320,
  item_spend: 420,
  pet_capture: 650,
  capture_failed: 520,
  battle_start: 0,
};
const QUIET = 40;

/** Thời gian (ms) chiếm bởi một sự kiện trước khi phát sự kiện kế tiếp. */
export function eventStep(e: Pick<BattleEvent, 'type'>, fast = false, strike: StrikeRow = 'attack'): number {
  const clip = PET_CLIPS[strike];
  const base = e.type === 'skill_cast' ? clip.ms * clip.poses[2] : STEP[e.type] ?? QUIET;
  return fast ? Math.round(base / 2) : base;
}

/** Chiêu diện rộng: các mục tiêu dính đòn gần như cùng lúc (lan nhanh), không lần lượt từng con như nhiều đòn riêng. */
export const AOE_STEP_MS = 110;
type PlanEvent = Pick<BattleEvent, 'type'> & Partial<Pick<BattleEvent, 'actor_id' | 'target_id'>>;
const isStrike = (e?: PlanEvent) => e?.type === 'damage' || e?.type === 'miss';

/** Mốc bắt đầu (ms) của từng sự kiện trong gói và thời điểm gói phát xong (sau đuôi chờ hiệu ứng). */
export function planPlayback(events: PlanEvent[], fast = false, strikes: readonly StrikeRow[] = []): { at: number[]; end: number } {
  const at: number[] = [];
  let t = 0;
  for (const [i, e] of events.entries()) {
    at.push(t);
    const next = events[i + 1];
    const spread = isStrike(e) && isStrike(next) && !!e.actor_id && e.actor_id === next!.actor_id && e.target_id !== next!.target_id;
    t += spread ? (fast ? AOE_STEP_MS / 2 : AOE_STEP_MS) : eventStep(e, fast, strikes[i]);
  }
  return { at, end: t + (fast ? Math.round(TAIL_MS / 2) : TAIL_MS) };
}

/** Thời gian giữ động tác ra đòn/phép của actor: trọn một clip. */
export function clipMs(row: PetRow, fast = false): number {
  return PET_CLIPS[row].ms / (fast ? 2 : 1);
}

/**
 * Chữ nổi ngắn trên đầu đơn vị cho sự kiện không phải số máu (hụt, trạng thái, buff, khiên, Phòng thủ, MP).
 * `statusName`/`stat` tra tên hiển thị; trả null nếu sự kiện không cần chữ nổi.
 */
export function floatLabel(
  e: BattleEvent,
  statusName: (id: string) => string = (id) => id,
): { unit: string; text: string; tone: 'miss' | 'buff' | 'debuff' | 'mp' | 'info' } | null {
  const d = e.detail ?? '';
  switch (e.type) {
    case 'miss':
      return e.target_id || e.actor_id ? { unit: (e.target_id || e.actor_id)!, text: 'Hụt', tone: 'miss' } : null;
    case 'status_applied': {
      const id = d || e.message.split(' by ')[1] || '';
      return e.target_id ? { unit: e.target_id, text: statusName(id), tone: 'debuff' } : null;
    }
    case 'status_resisted':
      return e.target_id ? { unit: e.target_id, text: 'Kháng', tone: 'info' } : null;
    case 'status_cleansed':
      return e.target_id ? { unit: e.target_id, text: 'Giải trừ', tone: 'buff' } : null;
    case 'buff_applied':
      if (!e.target_id) return null;
      return d === 'shield' ? { unit: e.target_id, text: `Khiên +${e.amount ?? 0}`, tone: 'buff' } : { unit: e.target_id, text: 'Cường hóa', tone: 'buff' };
    case 'shield_absorb':
      return e.target_id ? { unit: e.target_id, text: `Khiên −${e.amount ?? 0}`, tone: 'info' } : null;
    case 'defend':
      return e.actor_id ? { unit: e.actor_id, text: e.amount ? `Thủ · +${e.amount} MP` : 'Thủ', tone: 'mp' } : null;
    case 'mp_burn':
      return e.target_id ? { unit: e.target_id, text: `−${e.amount ?? 0} MP`, tone: 'mp' } : null;
    case 'action_blocked':
      return e.actor_id ? { unit: e.actor_id, text: 'Bị khống chế', tone: 'debuff' } : null;
    case 'target_changed':
      return e.target_id ? { unit: e.target_id, text: 'Mục tiêu mới', tone: 'info' } : null;
    default:
      return null;
  }
}

/** Bối cảnh của một sự kiện: ra bởi chiêu nào, hệ nào, tộc nào đánh, chiêu mạnh hay nhẹ. */
export interface StrikeCtx {
  kind: string;
  element: string;
  actorRace?: string;
  playerId?: string;
  /** hệ số cỡ hiệu ứng theo bậc chiêu (nhẹ/thường/cao cấp/siêu cấp) */
  power?: number;
}
type SkillLike = { id?: string; kind?: string; element?: string } | undefined;

/** Hệ dùng để chọn hiệu ứng: Địa chấn là chiêu hệ Vô nhưng phải thấy đất đá trồi lên, không phải hình của tộc. */
export const fxElement = (s: SkillLike): string => (s?.id?.startsWith('quake') ? 'earth' : (s?.element ?? ''));

export function skillPower(id = ''): number {
  return id.endsWith('_super') ? 1.3 : id.endsWith('_advanced') ? 1.15 : id.endsWith('_light') ? 0.88 : 1;
}

/**
 * Bối cảnh cho từng sự kiện trong gói. Chiêu có hiệu lực từ `skill_cast` tới chiêu kế tiếp; phản kích là đòn vật lý của
 * chính con phản kích (không mượn hệ của chiêu vừa trúng); sát thương độc/bỏng cuối vòng không có người ra đòn.
 */
export function strikeContexts(events: BattleEvent[], skills: SkillLike[], raceOf: (unit: string) => string | undefined, playerId?: string): StrikeCtx[] {
  let cur: StrikeCtx = { kind: 'physical', element: '' };
  return events.map((e, i) => {
    if (e.type === 'skill_cast') cur = { kind: skills[i]?.kind ?? 'physical', element: fxElement(skills[i]), actorRace: raceOf(e.actor_id), power: skillPower(skills[i]?.id ?? e.detail) };
    else if (e.type === 'counter') cur = { kind: 'physical', element: '', actorRace: raceOf(e.actor_id) };
    if (e.type === 'damage' && !e.actor_id) return { kind: 'dot', element: e.detail === 'burn' ? 'fire' : '', playerId, power: 0.7 };
    return { ...cur, playerId };
  });
}

/**
 * Bảng hiệu ứng (public/battle/fx-*.png, 6 khung 192 px) cho một sự kiện, hoặc null (P02, 2026-11-26).
 * - trúng đòn: theo hệ kỹ năng (lửa/nước/đất/phong/quang/ám); hệ vô hoặc đòn thường: phép → fx-neutral/fx-magic,
 *   vật lý → bảng tộc của bên ra đòn (đủ 8 tộc), không rõ tộc thì fx-physical;
 * - bỏng → lửa nhỏ; độc và trạng thái khác không có bảng (hiện icon trạng thái); hụt không có bảng;
 * - hồi máu/gỡ trạng thái → fx-heal; khiên (nhận hoặc đỡ đòn) → fx-defend; buff khác → fx-buff; Phòng thủ → fx-defend;
 * - bắt thành công → fx-capture lên con bị bắt; gục → fx-ko; chạy → fx-escape lên pet mình.
 */
export const FX_ELEMENT: Record<string, string> = { fire: 'fx-fire', water: 'fx-water', earth: 'fx-earth', wind: 'fx-wind', light: 'fx-light', dark: 'fx-dark' };
export const FX_RACE: Record<string, string> = {
  beast: 'fx-beast',
  insect: 'fx-insect',
  plant: 'fx-plant',
  bird: 'fx-bird',
  demon: 'fx-demon',
  dragon: 'fx-dragon',
  spirit: 'fx-spirit',
  undead: 'fx-undead',
};
/** Bảng dùng được ở mọi trận, tải trước cùng bảng của tộc và hệ có mặt. */
export const FX_COMMON = ['fx-physical', 'fx-neutral', 'fx-heal', 'fx-defend', 'fx-buff', 'fx-ko', 'fx-capture', 'fx-escape'];

/**
 * Cách đặt từng bảng lên con thú. `base`: hàng pixel (trong ô 192) phải nằm đúng mặt đất dưới chân; không có thì tâm hình
 * (`cy`) đặt giữa thân. `span`: bề rộng hình ở khung mạnh nhất, để mọi bảng hiện cùng tầm vóc dù vẽ to nhỏ khác nhau.
 * `h`: chiều cao hình ở khung đó (bảng mọc từ đất: tính từ mặt đất), để không vươn quá đầu con thấp.
 * `dir`: hình có hướng → lật khi mục tiêu thuộc phe này (quái đứng bên trái, phe mình bên phải).
 */
export const FX_META: Record<string, { base?: number; cy?: number; span: number; h: number; dir?: 'player' | 'enemy'; big?: number }> = {
  'fx-fire': { base: 152, span: 138, h: 117 },
  'fx-water': { base: 141, span: 141, h: 95 },
  'fx-earth': { base: 153, span: 126, h: 105 },
  'fx-wind': { cy: 98, span: 156, dir: 'player', h: 113 },
  'fx-light': { cy: 96, span: 149, h: 120 },
  'fx-dark': { cy: 88, span: 157, dir: 'player', h: 113 },
  'fx-magic': { cy: 92, span: 122, h: 98 },
  'fx-neutral': { cy: 95, span: 151, h: 110 },
  'fx-physical': { cy: 94, span: 105, big: 0.85, h: 95 },
  'fx-beast': { cy: 105, span: 168, dir: 'player', h: 147 },
  'fx-bird': { cy: 96, span: 164, dir: 'player', h: 139 },
  'fx-demon': { cy: 96, span: 163, dir: 'player', h: 158 },
  'fx-dragon': { cy: 96, span: 166, dir: 'player', h: 158 },
  'fx-spirit': { cy: 96, span: 150, h: 155 },
  'fx-insect': { base: 176, span: 168, h: 143 },
  'fx-plant': { base: 174, span: 150, h: 162 },
  'fx-undead': { base: 172, span: 154, h: 158 },
  'fx-heal': { base: 139, span: 101, big: 0.95, h: 104 },
  'fx-buff': { base: 134, span: 98, big: 0.95, h: 92 },
  'fx-defend': { cy: 89, span: 92, big: 0.98, dir: 'enemy', h: 88 },
  'fx-ko': { cy: 95, span: 89, big: 0.8, h: 96 },
  'fx-capture': { cy: 94, span: 114, dir: 'enemy', h: 107 },
  'fx-escape': { base: 132, span: 130, dir: 'player', h: 86 },
};

/**
 * Dời hình con thú cho thân nằm giữa ô và chân chạm đúng mặt đất ở mọi động tác (đơn vị: px của ô atlas 281). Trong atlas,
 * nhiều loài vẽ lệch ngang, và hàng ra đòn/phép/ngã đặt cao hơn hàng đứng (tới 106 px) nên cả con bị treo lơ lửng. Lấy khung
 * THẤP nhất của hàng làm mốc: động tác nhảy trong hàng vẫn giữ.
 */
export function groundShift(art: { feet: number[][]; footPad?: number; portrait?: number[] }, row: number, cell: number): { dx: number; dy: number } {
  const p = art.portrait;
  const idle = art.footPad ?? Math.min(...(art.feet[0] ?? [0]));
  return { dx: p && p.length >= 3 ? p[0]! + p[2]! / 2 - cell / 2 : 0, dy: Math.min(...(art.feet[row] ?? [idle])) - idle };
}

/** Cỡ ô (px CSS) và vị trí đáy ô so với mặt đất dưới chân, cho con có thân cao `bodyH`, rộng `bodyW`. */
export function fxPlace(sheet: string, bodyH: number, bodyW: number, power = 1): { size: number; bottom: number } {
  const m = FX_META[sheet] ?? { cy: 96, span: 150, h: 150 };
  // Phủ trọn thân con thú và tràn ra một chút; con dẹt lấy theo bề ngang, có sàn để con bé vẫn thấy rõ.
  const body = Math.max(bodyH, bodyW * 0.8);
  const wide = (body * 1.45 * (m.big ?? 1)) / m.span;
  // Con dẹt: chiều cao hiệu ứng theo chiều cao con thú, không để dây leo, cột sáng… vọt lên trời.
  const tall = Math.max(bodyH * (m.base !== undefined ? 1.25 : 1.4), bodyW * (m.base !== undefined ? 0.75 : 0.95)) / m.h;
  const size = Math.round(Math.min(wide, tall) * power * 192);
  const k = size / 192;
  return { size, bottom: Math.round(m.base !== undefined ? -(192 - m.base) * k : bodyH * 0.5 - (192 - (m.cy ?? 96)) * k) };
}

/**
 * Nhịp 6 khung: loé nhanh, **đỉnh (khung 2) rơi đúng lúc sát thương hiện ra**, giữ đỉnh rồi tan. Hiệu ứng vì vậy bắt đầu
 * sớm hơn sự kiện `FX_LEAD_MS`.
 */
export const FX_MS = 620;
export const FX_OFFSETS = [0, 0.08, 0.16, 0.44, 0.64, 0.82];
export const FX_LEAD_MS = Math.round(FX_MS * FX_OFFSETS[2]!);
/** Bảng đến cùng cú đánh (được phóng sớm); các bảng khác (hồi, buff, gục…) bắt đầu đúng lúc sự kiện. */
export const fxLeads = (e: Pick<BattleEvent, 'type'>): boolean => e.type === 'damage';

export function fxFor(e: BattleEvent, ctx: StrikeCtx): { unit: string; sheet: string } | null {
  switch (e.type) {
    case 'damage': {
      if (!e.target_id) return null;
      const el = FX_ELEMENT[ctx.element];
      if (el) return { unit: e.target_id, sheet: el };
      if (ctx.kind === 'dot') return null;
      if (ctx.kind === 'magic') return { unit: e.target_id, sheet: ctx.element === 'neutral' ? 'fx-neutral' : 'fx-magic' };
      return { unit: e.target_id, sheet: (ctx.actorRace && FX_RACE[ctx.actorRace]) || 'fx-physical' };
    }
    case 'heal':
    case 'status_cleansed':
      return e.target_id ? { unit: e.target_id, sheet: 'fx-heal' } : null;
    case 'shield_absorb':
      return e.target_id ? { unit: e.target_id, sheet: 'fx-defend' } : null;
    case 'buff_applied':
      return e.target_id ? { unit: e.target_id, sheet: e.detail === 'shield' ? 'fx-defend' : 'fx-buff' } : null;
    case 'defend':
      return e.actor_id ? { unit: e.actor_id, sheet: 'fx-defend' } : null;
    case 'pet_capture':
      return e.target_id ? { unit: e.target_id, sheet: 'fx-capture' } : null;
    case 'unit_down':
      return e.target_id ? { unit: e.target_id, sheet: 'fx-ko' } : null;
    case 'battle_flee':
      return ctx.playerId ? { unit: ctx.playerId, sheet: 'fx-escape' } : null;
    default:
      return null;
  }
}

/** Các bảng có thể dùng trong trận: tải sẵn để cú đánh đầu tiên đã thấy hiệu ứng. */
export function fxSheetsFor(races: (string | undefined)[], elements: (string | undefined)[]): string[] {
  const out = new Set(FX_COMMON);
  for (const r of races) if (r && FX_RACE[r]) out.add(FX_RACE[r]!);
  for (const x of elements) if (x && FX_ELEMENT[x]) out.add(FX_ELEMENT[x]!);
  if (elements.some((x) => !x)) out.add('fx-magic');
  return [...out];
}

type Effects<S, B, H> = { statuses: S; buffs: B; shield?: H };
/**
 * Trạng thái, buff và khiên hiện trong lúc phát lại: mỗi thứ giữ bản cũ tới khi có ĐÚNG sự kiện của nó trên con đó. Trúng đòn
 * không được làm lộ buff mà con đó sẽ tung ở sau trong cùng vòng.
 */
export function shownEffects<S, B, H>(id: string, before: Effects<S, B, H> | undefined, after: Effects<S, B, H>, events: BattleEvent[], upto: number): Effects<S, B, H> {
  if (!before) return { statuses: after.statuses, buffs: after.buffs, shield: after.shield };
  const seen = new Set(events.slice(0, upto + 1).filter((e) => e.target_id === id).map((e) => e.type));
  const any = (...t: string[]) => t.some((x) => seen.has(x));
  const cleansed = any('status_applied', 'status_cleansed', 'status_expired');
  return {
    statuses: cleansed ? after.statuses : before.statuses,
    buffs: cleansed || any('buff_applied', 'buff_expired') ? after.buffs : before.buffs,
    shield: any('buff_applied', 'shield_absorb', 'status_cleansed') ? after.shield : before.shield,
  };
}

type Shown = { hp: number; mp: number; max_hp: number; max_mp: number };
/**
 * Máu/MP hiện trên thanh trong lúc phát lại. Server gửi trạng thái SAU cả vòng nên không được hiện ngay (thanh tụt và quái
 * gục trước khi đòn trúng); ở đây đi từ trạng thái trước vòng và trừ/cộng theo từng sự kiện tới sự kiện thứ `upto`.
 */
export function shownVitals(before: Record<string, Shown>, after: Record<string, Shown>, events: BattleEvent[], upto: number): Record<string, { hp: number; mp: number }> {
  const out: Record<string, { hp: number; mp: number }> = {};
  for (const id of Object.keys(after)) out[id] = { hp: (before[id] ?? after[id]!).hp, mp: (before[id] ?? after[id]!).mp };
  for (let i = 0; i <= upto && i < events.length; i++) {
    const e = events[i]!;
    const t = out[e.target_id];
    const a = out[e.actor_id];
    const n = e.amount ?? 0;
    if (e.type === 'damage' && t) t.hp = Math.max(0, t.hp - n);
    else if (e.type === 'heal' && t) t.hp = Math.min(after[e.target_id]!.max_hp, t.hp + n);
    else if (e.type === 'unit_down' && t) t.hp = 0;
    else if (e.type === 'mp_burn' && t) t.mp = Math.max(0, t.mp - n);
    // Giá MP không có trong sự kiện: con vừa ra chiêu nhảy tới MP cuối vòng.
    else if ((e.type === 'skill_cast' || e.type === 'defend') && a) a.mp = after[e.actor_id]!.mp;
  }
  return out;
}

/** HDP D4: cấp phản hồi của một đòn — thường < khắc hệ < chí mạng < hạ gục; đòn bị kháng nhỏ lại. */
export type HitTier = 'weak' | 'normal' | 'super' | 'crit' | 'ko';
export function hitTier(detail: string, amount: number, maxHp: number, ko: boolean): HitTier {
  const d = detail.toLowerCase();
  if (ko) return 'ko';
  if (d.includes('crit')) return 'crit';
  if (d.includes('super')) return 'super';
  if (d.includes('weak') || d.includes('resist')) return 'weak';
  // Đòn thường rất nặng (≥ 35% máu) rung như khắc hệ.
  return maxHp > 0 && amount / maxHp >= 0.35 ? 'super' : 'normal';
}
