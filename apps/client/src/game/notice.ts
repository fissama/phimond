import type { Tone } from '../state/ui.ts';

type Ev = { type: string; message: string; detail?: string; amount?: number };
export type Notice = { text: string; tone: Tone; key: string };

/** Chi tiết phụ (đã hiện ở ví, ô nguyên liệu) hoặc có chỗ báo riêng: không đưa lên thông báo. Ấp trứng có màn nở riêng, báo trước là lộ kết quả khi vỏ mới nứt. */
const QUIET = new Set(['gear_cost', 'gear_enhance', 'gear_consume', 'currency_spend', 'npc_dialogue', 'map_enter', 'teleport', 'pet_hatch']);
const GOOD = new Set(['gear_forge', 'gear_equip', 'gear_salvage', 'item_gain', 'mail_claim', 'pet_gain', 'pet_gift', 'pet_heal', 'pet_learn', 'pet_upgrade', 'pet_breed', 'egg_gain', 'egg_split', 'recipe_learn', 'quest_complete', 'effect_start', 'currency_gain', 'gear_return']);
const BAD = new Set(['item_lost', 'mail_stop']);
const MAX = 3;

/** Gộp các sự kiện của một lần bấm trong màn quản lý thành một câu. null = không có gì để báo. */
export function noticeOf(events: Ev[], text: (e: Ev) => string): Notice | null {
  // Tẩy tư chất: màn đang mở hiện sẵn kết quả từng chỉ số, thông báo nổi chỉ che mất nó.
  if (events.some((e) => e.type === 'egg_reroll')) return null;
  let list = events.filter((e) => !QUIET.has(e.type));
  // Có việc chính thì tiền chỉ là phần kèm (số vàng đã nhảy ở ví); bán đồ thì tiền là điều cần biết nên vẫn giữ.
  if (list.some((e) => e.type === 'mail_claim')) list = list.filter((e) => e.type !== 'currency_gain' || events.length <= MAX);
  // Mặc món mới tự tháo món cũ: chỉ báo món mới.
  if (list.some((e) => e.type === 'gear_equip')) list = list.filter((e) => e.type !== 'gear_unequip');
  if (list.length === 0) return null;
  const tone: Tone = list.some((e) => BAD.has(e.type)) ? 'bad' : list.some((e) => GOOD.has(e.type)) ? 'good' : 'info';
  // Điều xấu phải thấy trước.
  const order = [...list.filter((e) => BAD.has(e.type)), ...list.filter((e) => !BAD.has(e.type))];
  const short = (s: string) => {
    const parts = s.split(', ');
    return parts.length > 4 ? `${parts.slice(0, 3).join(', ')} và ${parts.length - 3} món khác` : s;
  };
  const shown = order.slice(0, MAX).map((e) => short(text(e)));
  const more = order.length - shown.length;
  return { text: shown.reduce((a, b) => (/[.!?…]$/.test(a) ? `${a} ${b}` : `${a}. ${b}`)) + (more > 0 ? `${/[.!?…]$/.test(shown.at(-1)!) ? '' : '.'} Và ${more} việc khác` : ''), tone, key: 'act' };
}
