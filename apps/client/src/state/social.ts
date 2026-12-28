import { effect, signal } from '@preact/signals';
import type { Chat, Social } from '@phimond/protocol';
import type { SendResult, Session } from '../net/session.ts';
import { chatFocus, openOverlay, pushLog, toast, type LogTab } from './ui.ts';

export interface Peer {
  id: string;
  name: string;
}

/** Người đang nhắn riêng (bạn hoặc người lạ); null = chưa chọn ai. */
export const chatTo = signal<Peer | null>(null);
/** Tab đang có tin riêng chưa đọc. */
export const unread = signal<ReadonlySet<LogTab>>(new Set());

export type Bond = 'none' | 'friend' | 'in' | 'out' | 'blocked';
export function bondOf(s: Social | null, id: string): Bond {
  if (!s) return 'none';
  const has = (l: { id: string }[]) => l.some((p) => p.id === id);
  return has(s.blocked) ? 'blocked' : has(s.friends) ? 'friend' : has(s.incoming) ? 'in' : has(s.outgoing) ? 'out' : 'none';
}

/** Tin này thuộc tab nào, và câu hiện ra gồm ai nói với ai. */
export function chatLine(c: Chat, s: Social | null): { tab: 'area' | 'private' | 'friend'; who: Peer; lead: string } {
  if (c.channel === 'map') return { tab: 'area', who: c.from, lead: c.from.name };
  const who = c.mine && c.to ? c.to : c.from;
  return { tab: bondOf(s, who.id) === 'friend' ? 'friend' : 'private', who, lead: c.mine ? `Bạn nhắn ${who.name}` : `${who.name} nhắn bạn` };
}

/** Tab chat đang mở (khung thu gọn thì tính là 'all'). */
export const reading = signal<LogTab>('all');

/** Nối tin của phiên vào khung chat. Trả hàm gỡ. */
export function bindSocial(session: Session): () => void {
  let known: Set<string> | null = null;
  const offs = [
    session.onChat((c) => {
      const l = chatLine(c, session.social.peek());
      pushLog(c.text, l.tab, { who: { id: l.who.id, name: l.who.name }, lead: l.lead, me: !!c.mine });
      if (c.channel === 'private' && !c.mine && reading.peek() !== l.tab) unread.value = new Set([...unread.peek(), l.tab]);
    }),
    effect(() => {
      const s = session.social.value;
      if (!s) {
        known = null;
        return;
      }
      if (known) for (const p of s.incoming) if (!known.has(p.id)) toast(`${p.name} muốn kết bạn với bạn`, 4200, 'good');
      known = new Set(s.incoming.map((p) => p.id));
    }),
  ];
  return () => offs.forEach((f) => f());
}

/** Mở khung chat vào đúng cuộc trò chuyện với một người. */
export function talkTo(p: Peer, s: Social | null): void {
  chatTo.value = { id: p.id, name: p.name };
  openOverlay({ kind: 'none' });
  chatFocus.value = { tab: bondOf(s, p.id) === 'friend' ? 'friend' : 'private', at: Date.now() };
}

/** Báo lỗi của lệnh bạn bè; true nếu xong. */
export function told(r: SendResult, done?: string): boolean {
  if (!r.ok) toast(r.message, 3200, 'bad');
  else if (done) toast(done, 2400, 'good');
  return r.ok;
}
