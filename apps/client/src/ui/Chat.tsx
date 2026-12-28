import { useEffect, useRef, useState } from 'preact/hooks';
import { session } from '../state/app.ts';
import { chatTo, reading, told, unread } from '../state/social.ts';
import { chatFocus, log, LOG_TABS, openOverlay, type LogTab } from '../state/ui.ts';

const ALONE: LogTab[] = ['all', 'system', 'area'];
const SOCIAL: LogTab[] = ['all', 'system', 'area', 'private', 'friend', 'guild'];
const MAX = 120;

/** Khung chat dưới giữa màn: thông báo của game và, khi máy chủ mở, trò chuyện với người khác. */
export function Chat() {
  const [tab, setTab] = useState<LogTab>('all');
  const [open, setOpen] = useState(false);
  const [idle, setIdle] = useState(false);
  const [typing, setTyping] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const social = session.social.value;
  const tabs = LOG_TABS.filter((t) => (social ? SOCIAL : ALONE).includes(t.id));
  const cur = tabs.some((t) => t.id === tab) ? tab : 'all';
  const all = log.value;
  const lines = all.filter((l) => cur === 'all' || l.tab === cur).slice(open ? -60 : -3);
  const last = all.length ? all[all.length - 1]!.id : 0;
  const body = useRef<HTMLDivElement>(null);
  const pick = (t: LogTab) => (setTab(t), setOpen(true));
  // Tự mờ khi lâu không có tin mới (không che cảnh); có tin mới hoặc mở ra thì hiện lại.
  useEffect(() => {
    setIdle(false);
    const t = setTimeout(() => setIdle(true), 7000);
    return () => clearTimeout(t);
  }, [last, open]);
  useEffect(() => {
    if (body.current) body.current.scrollTop = body.current.scrollHeight;
  }, [last, open, cur]);
  useEffect(() => {
    reading.value = open ? cur : 'all';
    if (open && unread.value.has(cur)) unread.value = new Set([...unread.value].filter((t) => t !== cur));
  }, [open, cur, last]);
  // "Trò chuyện" ở bảng người chơi, hoặc phím T: mở đúng tab và đưa con trỏ vào ô nhập.
  const want = chatFocus.value;
  useEffect(() => {
    if (!want) return;
    chatFocus.value = null;
    pick(want.tab === 'all' && open ? cur : want.tab);
    setTimeout(() => input.current?.focus(), 30);
  }, [want]);
  return (
    <div class={`chat ${open ? 'open' : 'min'} ${idle && !open ? 'idle' : ''} ${typing ? 'typing' : ''} ${social ? 'social' : ''}`} data-testid="chat">
      <div class="tabs">
        {tabs.map((t) => (
          <button key={t.id} class={`chat-tab${cur === t.id ? ' on' : ''}`} data-testid={`chat-tab-${t.id}`} onClick={() => pick(t.id)}>
            {t.label}
            {unread.value.has(t.id) && <i class="chat-dot" aria-label="có tin mới" />}
          </button>
        ))}
        <button class="chat-tab fold" aria-label={open ? 'Thu gọn chat' : 'Mở rộng chat'} onClick={() => setOpen(!open)}>
          {open ? '▾' : '▴'}
          {!open && unread.value.size > 0 && <i class="chat-dot" aria-label="có tin riêng mới" />}
        </button>
      </div>
      <div class="body">
        <div class="lines" ref={body} onClick={() => !open && setOpen(true)}>
          {lines.length === 0 && <div class="muted">{EMPTY[cur] ?? 'Chưa có tin nhắn'}</div>}
          {lines.map((l) => (
            <div key={l.id} class={`${l.tab}${l.chat ? ' said' : ''}`}>
              {l.chat && (
                <button class={`who${l.chat.me ? ' me' : ''}`} disabled={!open || (l.chat.me && l.tab === 'area')} onClick={() => openOverlay({ kind: 'player', ...l.chat!.who })}>
                  {l.chat.lead}:
                </button>
              )}
              {l.chat ? ' ' : ''}
              {l.text}
            </div>
          ))}
        </div>
        {social && open && cur !== 'system' && <Say tab={cur} field={input} onTyping={setTyping} />}
      </div>
    </div>
  );
}

const EMPTY: Partial<Record<LogTab, string>> = {
  private: 'Chưa có tin riêng. Chạm vào một người chơi rồi chọn Trò chuyện.',
  friend: 'Chưa có tin nào với bạn bè.',
  guild: 'Bang hội chưa mở. Kênh này sẽ dùng được khi có bang hội.',
};

function Say({ tab, field, onTyping }: { tab: LogTab; field: { current: HTMLInputElement | null }; onTyping: (on: boolean) => void }) {
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const social = session.social.value!;
  const online = social.friends.filter((f) => f.online);
  const isFriend = !!chatTo.value && social.friends.some((f) => f.id === chatTo.value!.id);
  // Tab Bạn bè chỉ nhắn cho bạn, tab Riêng chỉ nhắn cho người lạ; không gửi nhầm người khi đổi tab.
  const to = tab === 'friend' ? (isFriend ? chatTo.value : null) : tab === 'private' ? (isFriend ? null : chatTo.value) : null;
  const whisper = tab === 'friend' || tab === 'private';
  if (tab === 'guild') return null;
  const blockedHint = !whisper || to ? '' : tab === 'friend' ? (online.length ? 'Chọn một người bạn ở trên' : 'Chưa có bạn nào đang chơi') : 'Chạm vào tên một người để nhắn riêng';
  const send = async () => {
    const said = text.trim();
    if (!said || busy) return;
    setBusy(true);
    const ok = told(await session.ask('chat.send', whisper ? { channel: 'private', text: said, id: to!.id } : { channel: 'map', text: said }));
    setBusy(false);
    if (ok) setText('');
    field.current?.focus();
  };
  return (
    <>
      {tab === 'friend' && online.length > 0 && (
        <div class="chat-to">
          {online.map((f) => (
            <button key={f.id} class={to?.id === f.id ? 'on' : ''} data-testid={`chat-to-${f.name}`} onClick={() => ((chatTo.value = { id: f.id, name: f.name }), field.current?.focus())}>
              {f.name}
            </button>
          ))}
        </div>
      )}
      <form class="chat-say" onSubmit={(e) => (e.preventDefault(), void send())}>
        <input
          ref={field}
          data-testid="chat-input"
          value={text}
          maxLength={MAX}
          disabled={!!blockedHint}
          placeholder={blockedHint || (to ? `Nhắn cho ${to.name}` : 'Nói với mọi người ở đây')}
          aria-label={to ? `Nhắn cho ${to.name}` : 'Nói với mọi người ở đây'}
          enterkeyhint="send"
          autocomplete="off"
          onInput={(e) => setText(e.currentTarget.value)}
          onFocus={() => onTyping(true)}
          onBlur={() => onTyping(false)}
        />
        <button class="chat-send" data-testid="chat-send" type="submit" disabled={!!blockedHint || !text.trim()} onPointerDown={(e) => e.preventDefault()}>
          Gửi
        </button>
      </form>
    </>
  );
}
