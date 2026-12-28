import { signal } from '@preact/signals';
import type { Guardian } from '../game/guardians.ts';
import type { StoryScene } from '../game/story.ts';

export type LogTab = 'all' | 'system' | 'world' | 'area' | 'party' | 'private' | 'friend' | 'guild';
export const LOG_TABS: { id: LogTab; label: string }[] = [
  { id: 'all', label: 'Tất cả' },
  { id: 'system', label: 'Hệ thống' },
  { id: 'world', label: 'Thế giới' },
  { id: 'area', label: 'Khu vực' },
  { id: 'party', label: 'Đội' },
  { id: 'private', label: 'Riêng' },
  { id: 'friend', label: 'Bạn bè' },
  { id: 'guild', label: 'Bang hội' },
];

export interface LogLine {
  id: number;
  tab: Exclude<LogTab, 'all'>;
  text: string;
  /** Tin của người chơi: bấm tên để mở bảng của họ. */
  chat?: ChatMeta;
}
export interface ChatMeta {
  who: { id: string; name: string };
  lead: string;
  me: boolean;
}
/** Yêu cầu khung chat mở một tab và đưa con trỏ vào ô nhập. */
export const chatFocus = signal<{ tab: LogTab; at: number } | null>(null);

let nextId = 1;
export const log = signal<LogLine[]>([]);
export function pushLog(text: string, tab: LogLine['tab'] = 'system', chat?: ChatMeta): void {
  const prev = log.value[log.value.length - 1];
  if (prev && prev.text === text && prev.tab === tab && /^(Đã chạy thoát|Chiến thắng!|Thất bại…)$/.test(text)) return; // server gửi hai sự kiện kết thúc
  // Tin trò chuyện và tin hệ thống giữ riêng hạn mức, để chỗ đông người không đẩy mất thông báo của game.
  const kept = log.value.filter((l) => !l.chat === !chat).slice(-79)[0]?.id ?? 0;
  log.value = [...log.value.filter((l) => !l.chat !== !chat || l.id >= kept), { id: nextId++, tab, text, ...(chat ? { chat } : {}) }];
}

export interface Toast {
  id: number;
  text: string;
  tone: Tone;
  key?: string;
}
export type Tone = 'info' | 'good' | 'bad';
export const toasts = signal<Toast[]>([]);
/** Báo ngắn, luôn nổi trên mọi màn (Toasts trong Game.tsx). Cùng `key` thì câu mới thay câu cũ, không xếp chồng. */
export function toast(text: string, ms = 2200, tone: Tone = 'info', key?: string): void {
  const id = nextId++;
  // Không lặp cùng thông báo đang hiện.
  if (!key && toasts.value.some((t) => t.text === text)) return;
  toasts.value = [...toasts.value.filter((t) => !key || t.key !== key).slice(-3), { id, text, tone, key }];
  setTimeout(() => (toasts.value = toasts.value.filter((t) => t.id !== id)), ms);
}

/** Lớp phủ đang mở trên world. Mọi lớp phủ đều dừng di chuyển (P01-R03). */
export type Overlay =
  | { kind: 'none' }
  | { kind: 'menu'; page: 'root' | 'pets' | 'gear' | 'bag' | 'recipes' | 'quests' | 'mail' | 'crystal' | 'friends' | 'settings'; pet?: string; slot?: string }
  | { kind: 'npc'; npcId: string; line: string; tab?: string }
  | { kind: 'player'; id: string; name: string }
  | { kind: 'pedestal'; index: number }
  | { kind: 'pillar'; to?: string; goal?: string };

/** Đi bộ tới NPC rồi mở thẳng một việc của họ (nút "Tới chỗ ấp"). Đổi ý ghé người khác, hoặc quá 20 giây, thì thôi. */
let errand: { npcId: string; tab: string; until: number } | null = null;
export function setErrand(npcId: string, tab: string): void {
  errand = { npcId, tab, until: Date.now() + 20_000 };
}
export function takeErrand(npcId: string): string | undefined {
  const e = errand;
  errand = null;
  return e && e.npcId === npcId && Date.now() < e.until ? e.tab : undefined;
}

export const overlay = signal<Overlay>({ kind: 'none' });
/** Các màn đã đi qua, để Esc / nút lùi quay về đúng màn trước thay vì đóng hết. */
export const trail = signal<Overlay[]>([]);
/** Tầng con trong một màn (chi tiết linh thú, việc của NPC, hộp hỏi lại): tầng trên cùng nhận lệnh lùi trước. */
export const innerBack = signal<{ run: () => void }[]>([]);
/** Mở màn con; `parent` là màn sẽ quay về (mặc định: màn đang mở). */
export function goOverlay(o: Overlay, parent: Overlay = overlay.value): void {
  if (parent.kind !== 'none') trail.value = [...trail.value, parent];
  overlay.value = o;
}
/** Mở thẳng (phím tắt, chạm trong cảnh): không có màn trước. */
export function openOverlay(o: Overlay): void {
  trail.value = [];
  overlay.value = o;
}
export function closeOverlay(): void {
  openOverlay({ kind: 'none' });
}
export function backOverlay(): void {
  const inner = innerBack.value.at(-1);
  if (inner) return inner.run();
  const prev = trail.value.at(-1);
  if (!prev) return closeOverlay();
  trail.value = trail.value.slice(0, -1);
  overlay.value = prev;
}

/** Kết quả lần cường hoá gần nhất (server trả): màn Cường hoá hiện ngay tại chỗ. */
export const enhanceResult = signal<{ seq: number; detail: string; plus: number } | null>(null);

/** Màn tải khi đổi map (null = ẩn). */
export const loading = signal<string | null>(null);
/** Lễ trao hậu duệ sau khi chọn bệ đá (P04): thần thú trao lại linh thú khởi đầu. */
export const starterRite = signal<{ guardian: Guardian; species: string } | null>(null);

/** Cảnh truyện đang diễn (P17); `done` chạy một lần khi diễn xong hoặc bỏ qua. */
export const storyScene = signal<{ quest: string; slot: number; scene: StoryScene; done: () => void } | null>(null);

/** Bảng kết quả trận còn mở (world vẫn dừng di chuyển tới khi người chơi bấm Tiếp tục). */
export const battleResultOpen = signal(false);

/** Lỗi không chơi tiếp được (vd server bản cũ): hiện toàn màn hình với hướng dẫn. */
export const fatal = signal<string | null>(null);

/** P19: số thư chưa nhận (cập nhật khi mở hòm thư hoặc khi server báo có thư mới). */
export const mailUnclaimed = signal(0);
