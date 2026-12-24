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

/** Mốc bắt đầu (ms) của từng sự kiện trong gói và thời điểm gói phát xong (sau đuôi chờ hiệu ứng). */
export function planPlayback(events: Pick<BattleEvent, 'type'>[], fast = false, strikes: readonly StrikeRow[] = []): { at: number[]; end: number } {
  const at: number[] = [];
  let t = 0;
  for (const [i, e] of events.entries()) {
    at.push(t);
    t += eventStep(e, fast, strikes[i]);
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

/**
 * Bảng hiệu ứng (public/battle/fx-*.png, 6 khung 192 px) cho một sự kiện, hoặc null (P02, 2026-11-26).
 * - trúng đòn: theo hệ kỹ năng (lửa/nước/đất/phong/quang/ám); hệ vô hoặc đòn thường: phép → fx-neutral/fx-magic,
 *   vật lý → bảng tộc của bên ra đòn (đủ 8 tộc), không rõ tộc thì fx-physical;
 * - hồi máu → fx-heal; khiên → fx-defend; buff khác → fx-buff; Phòng thủ → fx-defend lên chính pet;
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
export const FX_MS = 640;

export function fxFor(
  e: BattleEvent,
  ctx: { kind: string; element: string; actorRace?: string; playerId?: string },
): { unit: string; sheet: string } | null {
  switch (e.type) {
    case 'damage': {
      if (!e.target_id) return null;
      const el = FX_ELEMENT[ctx.element];
      if (el) return { unit: e.target_id, sheet: el };
      if (ctx.kind === 'magic') return { unit: e.target_id, sheet: ctx.element === 'neutral' ? 'fx-neutral' : 'fx-magic' };
      return { unit: e.target_id, sheet: (ctx.actorRace && FX_RACE[ctx.actorRace]) || 'fx-physical' };
    }
    case 'heal':
      return e.target_id ? { unit: e.target_id, sheet: 'fx-heal' } : null;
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
