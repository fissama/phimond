import { computed, effect, signal } from '@preact/signals';
import { session } from './app.ts';
import { pushLog } from './ui.ts';

// Cửa vào game (docs/MAINTENANCE.md): hỏi `/status.json` của web định kỳ để báo trước giờ bảo trì, che màn khi đóng cửa,
// và biết khi web đã có bản mới. Web sống cả khi server tắt nên màn bảo trì luôn hiện được.

export interface GateStatus {
  state: 'open' | 'soon' | 'closed';
  startsAt: number | null;
  endsAt: number | null;
  message: string;
}
const OPEN: GateStatus = { state: 'open', startsAt: null, endsAt: null, message: '' };

export function parseStatus(json: unknown): GateStatus | null {
  const j = json as Record<string, unknown> | null;
  if (!j || (j.state !== 'open' && j.state !== 'soon' && j.state !== 'closed')) return null;
  const time = (v: unknown) => (typeof v === 'string' && Number.isFinite(Date.parse(v)) ? Date.parse(v) : null);
  const startsAt = time(j.starts_at);
  if (j.state === 'soon' && startsAt === null) return null;
  return { state: j.state, startsAt, endsAt: time(j.ends_at), message: typeof j.message === 'string' ? j.message : '' };
}

/** Tới giờ hẹn thì "sắp" thành "đóng", giống server; chỉ mở lại khi có lệnh. */
export function stateAt(s: GateStatus, now: number): GateStatus['state'] {
  return s.state === 'soon' && now >= s.startsAt! ? 'closed' : s.state;
}

/** Mốc nhắc lại khi sắp đóng cửa: 0 = còn lâu, rồi 10, 5, 1 phút. */
export function milestone(leftMs: number): 0 | 10 | 5 | 1 {
  const m = leftMs / 60_000;
  return m <= 1 ? 1 : m <= 5 ? 5 : m <= 10 ? 10 : 0;
}

export function clock(ms: number, now: number): string {
  const d = new Date(ms);
  const t = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  return new Date(now).toDateString() === d.toDateString() ? t : `${t} ngày ${d.getDate()}/${d.getMonth() + 1}`;
}

export function leftText(ms: number): string {
  const s = Math.max(0, Math.ceil(ms / 1000));
  if (s >= 3600) return `${Math.floor(s / 3600)} giờ ${Math.floor((s % 3600) / 60)} phút`;
  if (s > 600) return `${Math.floor(s / 60)} phút`;
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

export const minutesOf = (s: GateStatus): number | null => (s.startsAt && s.endsAt && s.endsAt > s.startsAt ? Math.round((s.endsAt - s.startsAt) / 60_000) : null);

export const gate = signal<GateStatus>(OPEN);
/** Giờ theo máy chủ web: đồng hồ máy người chơi có thể sai. */
export const now = signal(Date.now());
/** Web đang phục vụ bản khác bản này. */
export const newBuild = signal(false);
/** Mất kết nối rồi web lại có bản mới: server có thể cũng mới, không cho bản cũ chơi tiếp. */
export const mustReload = signal(false);
/** `?thu`: tài khoản thử vào kiểm khi cửa đóng (server vẫn là nơi quyết định ai được vào). */
export const testerView = typeof location !== 'undefined' && new URLSearchParams(location.search).has('thu');

const refused = signal(false); // server tự nói đang bảo trì
export const closed = computed(() => refused.value || stateAt(gate.value, now.value) === 'closed');
export const blocked = computed(() => closed.value && !testerView && session.status.value !== 'online');

const BUILD = import.meta.env.VITE_BUILD as string | undefined;
let skew = 0;

async function getJson(path: string): Promise<{ status: number; json: unknown; date: number }> {
  try {
    const r = await fetch(path, { cache: 'no-store' });
    return { status: r.status, json: await r.json().catch(() => null), date: Date.parse(r.headers.get('date') ?? '') };
  } catch {
    return { status: 0, json: null, date: NaN };
  }
}

async function pollStatus(): Promise<void> {
  const wasClosed = closed.value;
  const web = await getJson('/status.json');
  if (Number.isFinite(web.date)) skew = web.date - Date.now();
  now.value = Date.now() + skew;
  const s = parseStatus(web.json);
  if (s) gate.value = s;
  if (!wasClosed) return;
  // Web và server nhận lệnh mở lệch nhau tới 1–2 phút: chỉ mở khi server cũng mở. 404 = server bản cũ, chưa có đường này.
  const api = await getJson('/api/status');
  const server = parseStatus(api.json);
  if (server && stateAt(server, now.value) === 'closed' && stateAt(gate.value, now.value) !== 'closed') gate.value = server;
  refused.value = !(api.status === 404 || (server && stateAt(server, now.value) !== 'closed'));
}

async function pollBuild(): Promise<void> {
  if (!BUILD || newBuild.value) return;
  const b = ((await getJson('/version.json')).json as { build?: unknown } | null)?.build;
  if (typeof b === 'string' && b !== '' && b !== BUILD) newBuild.value = true;
}

export const checkNow = pollStatus;

export function startGate(): void {
  let builds = 0;
  const loop = async () => {
    if (document.visibilityState === 'visible') {
      await pollStatus();
      if (builds++ % 5 === 0) await pollBuild();
    }
    setTimeout(() => void loop(), closed.value ? 15_000 : gate.value.state === 'soon' ? 20_000 : 60_000);
  };
  void loop();
  setInterval(() => {
    if (gate.value.state !== 'open') now.value = Date.now() + skew;
  }, 1000);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') void pollStatus();
  });

  effect(() => {
    if (!session.barred.value) return;
    refused.value = true;
    session.barred.value = false;
  });
  // Mở cửa lại: tải lại trang để lấy bản mới, phiên đã lưu đưa thẳng về nhân vật. Lệch nhau vài giây cho đỡ dồn.
  let wasBlocked = false;
  effect(() => {
    if (wasBlocked && !closed.value) setTimeout(() => location.reload(), Math.random() * 4000);
    wasBlocked = blocked.value;
  });
  effect(() => {
    if (session.status.value !== 'offline') return;
    void pollBuild().then(() => {
      if (newBuild.value) mustReload.value = true;
    });
  });
  // Nhắc ở chat hệ thống mỗi khi qua một mốc.
  let told = '';
  effect(() => {
    const s = gate.value;
    if (stateAt(s, now.value) !== 'soon' || !session.character.value) return;
    const left = s.startsAt! - now.value;
    const key = `${s.startsAt}/${milestone(left)}`;
    if (key === told) return;
    told = key;
    const dur = minutesOf(s);
    pushLog(`Bảo trì lúc ${clock(s.startsAt!, now.value)}, còn ${leftText(left)}.${dur ? ` Dự kiến ${dur} phút.` : ''}${s.message ? ` ${s.message}.` : ''}`);
  });
}
