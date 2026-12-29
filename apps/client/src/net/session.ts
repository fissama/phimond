import { signal, type ReadonlySignal } from '@preact/signals';
import {
  AuthResponse,
  Catalog,
  ServerMessage,
  type Actor,
  type BattleEvent,
  type Character,
  type Chat,
  type FieldState,
  type IntentMap,
  type IntentOp,
  type Social,
  type SocialOps,
} from '@phimond/protocol';
import type { SocketLike, Wire } from './transport.ts';

export type ConnectionStatus = 'idle' | 'connecting' | 'online' | 'offline' | 'elsewhere' | 'maintenance';

/** Mã đóng khi tài khoản được mở ở nơi khác (server: playing.go). */
const CLOSED_ELSEWHERE = 4001;
/** Mã đóng khi game bảo trì (server: gate.go). */
const CLOSED_MAINTENANCE = 4503;

/** Một lô trạng thái đã được server xác nhận (một revision). */
export interface Batch {
  revision: number;
  character: Character;
  events: BattleEvent[];
  presentation: Record<string, unknown> | undefined;
  requestId: string;
}

export type SendResult =
  | { ok: true; revision: number; character: Character }
  | { ok: false; message: string; reason: 'rejected' | 'offline' | 'timeout'; /** Mã lỗi ổn định của server (vd lệnh trận P02-S01), nếu có. */ code?: string };

/** P19: một thư hệ thống (server: GET /api/mail). */
export interface MailItem {
  id: string;
  kind: string;
  title: string;
  body: string;
  attachments: { items?: Record<string, number>; gold?: number; crystals?: number; pet_ids?: string[]; equipment_ids?: string[]; grant_pets?: { species_id: string; level: number }[] };
  created_at: string;
  claimed: boolean;
}

/** Một ô nhân vật trên màn chọn nhân vật (server: GET /api/slots). */
export interface SlotSummary {
  slot: number;
  empty: boolean;
  name?: string;
  gender?: 'male' | 'female';
  level?: number;
  map_id?: string;
  pet?: string;
}

export const RESPONSE_TIMEOUT_MS = 15_000;
export const CONNECT_TIMEOUT_MS = 10_000;

interface Pending {
  op: string;
  resolve: (r: SendResult) => void;
  timer: ReturnType<typeof setTimeout>;
}

/**
 * Phiên chơi trên một WebSocket.
 *
 * Quy tắc (packages/protocol/README.md):
 * - Khung đầu tiên là auth.session; token chỉ ở đó hoặc header HTTP.
 * - Mỗi intent một request_id duy nhất. Không tự gửi lại intent chưa rõ kết quả.
 * - Cho phép nhiều intent đang chờ cùng lúc (P01 §9 D1: di chuyển pipeline). Giới hạn do lớp gọi quyết định.
 * - Trạng thái chỉ áp dụng khi sequence (revision) mới hơn; sự kiện phát đúng một lần mỗi revision,
 *   không phát lại khi vừa xác thực lại (resuming).
 * - Quá RESPONSE_TIMEOUT_MS không có phản hồi: kết nối coi như hỏng, đóng và báo lỗi mọi intent đang chờ.
 */
export class Session {
  private token = '';
  private revision = -1;
  private lastEventRevision = -1;
  /** Tin bãi quái chung mới nhất server đẩy; trạng thái dựng trước nó không được làm quái hiện lại. */
  private field: FieldState | null = null;
  private socket: SocketLike | null = null;
  private readonly pending = new Map<string, Pending>();
  private counter = 0;
  private readonly prefix = `${Date.now().toString(36)}-${Math.floor(Math.random() * 1e9).toString(36)}`;
  private readonly batchListeners = new Set<(b: Batch) => void>();

  private readonly _status = signal<ConnectionStatus>('idle');
  private readonly _character = signal<Character | null>(null);
  private readonly _catalog = signal<Catalog | null>(null);
  private readonly _inFlight = signal(0);
  private readonly _lastError = signal('');
  private readonly _slots = signal<SlotSummary[] | null>(null);

  /** P06: người chơi khác cùng map, theo id công khai. `mapId` để bỏ tin của map vừa rời. */
  readonly others = signal<{ mapId: string; actors: ReadonlyMap<string, Actor> }>({ mapId: '', actors: new Map() });
  /** P06-S03: bạn bè, lời mời, chặn; null = máy chủ chưa mở chat và bạn bè. */
  readonly social = signal<Social | null>(null);
  private readonly chatListeners = new Set<(c: Chat) => void>();
  /** Vì sao bị đưa về màn đăng nhập; tách khỏi lastError vì lỗi mạng đến sau sẽ ghi đè. */
  readonly notice = signal('');
  readonly status: ReadonlySignal<ConnectionStatus> = this._status;
  readonly character: ReadonlySignal<Character | null> = this._character;
  readonly catalog: ReadonlySignal<Catalog | null> = this._catalog;
  readonly inFlight: ReadonlySignal<number> = this._inFlight;
  readonly lastError: ReadonlySignal<string> = this._lastError;
  /** Danh sách ô nhân vật khi đã đăng nhập nhưng chưa vào ô nào; null khi chưa đăng nhập. */
  readonly slots: ReadonlySignal<SlotSummary[] | null> = this._slots;

  /** Server vừa từ chối vì đang bảo trì (state/gate.ts che màn). */
  readonly barred = signal(false);
  private readonly wire: Wire;

  constructor(wire: Wire) {
    this.wire = {
      openSocket: () => wire.openSocket(),
      request: async (method, path, body, token) => {
        const res = await wire.request(method, path, body, token);
        if ((res.json as { code?: unknown } | null)?.code === 'maintenance') this.barred.value = true;
        return res;
      },
    };
  }

  get loggedIn(): boolean {
    return this.token !== '';
  }

  onBatch(fn: (b: Batch) => void): () => void {
    this.batchListeners.add(fn);
    return () => this.batchListeners.delete(fn);
  }

  onChat(fn: (c: Chat) => void): () => void {
    this.chatListeners.add(fn);
    return () => this.chatListeners.delete(fn);
  }

  /** Đăng nhập hoặc đăng ký, nạp catalog rồi mở WebSocket (vào nhân vật mặc định của phiên). */
  async login(username: string, password: string, register = false): Promise<void> {
    await this.authenticate(username, password, register);
    await this.connect();
  }

  /** Đăng nhập/đăng ký rồi dừng ở màn chọn nhân vật (3 ô); chưa mở WebSocket. */
  async signIn(username: string, password: string, register = false, extra: SignUpExtra = {}): Promise<void> {
    await this.authenticate(username, password, register, extra);
    saveStored({ token: this.token }, extra.remember !== false);
    await this.loadSlots();
  }

  /** Khôi phục phiên đã lưu sau khi tải lại trang: vào lại nhân vật đang chơi, hoặc màn chọn nhân vật. false nếu không có/đã hết hạn. */
  async resume(): Promise<boolean> {
    const st = loadStored();
    if (!st) return false;
    this.token = st.token;
    try {
      const cat = await this.wire.request('GET', '/api/content');
      if (cat.status !== 200) throw new Error('content');
      this._catalog.value = Catalog.parse(cat.json);
      await this.loadSlots();
      if (typeof st.slot === 'number') await this.enter(st.slot);
      return true;
    } catch {
      // Mất mạng thì giữ token để lần sau thử lại; chỉ xoá khi máy chủ nói phiên đã hết hạn.
      const probe = await this.wire.request('GET', '/api/slots', undefined, this.token).catch(() => ({ status: 0, json: null }));
      if (probe.status === 401) clearStored();
      this.token = '';
      this._slots.value = null;
      this._character.value = null;
      return false;
    }
  }

  /** Yêu cầu thư đặt lại mật khẩu (luôn báo thành công để không lộ email nào có tài khoản). */
  async requestPasswordReset(email: string): Promise<void> {
    const res = await this.wire.request('POST', '/api/password/forgot', { email }).catch(() => ({ status: 0, json: null }));
    if (res.status !== 200) throw new Error(errorText(res.json, res.status));
  }

  async resetPassword(resetToken: string, password: string): Promise<void> {
    const res = await this.wire.request('POST', '/api/password/reset', { token: resetToken, password }).catch(() => ({ status: 0, json: null }));
    if (res.status !== 200) throw new Error(errorText(res.json, res.status));
  }

  /** P19: hòm thư hệ thống của nhân vật đang chơi (chỉ đọc; nhận thư qua intent mail.claim). */
  async mailbox(): Promise<{ mail: MailItem[]; unclaimed: number }> {
    const res = await this.wire.request('GET', '/api/mail', undefined, this.token).catch(() => ({ status: 0, json: null }));
    if (res.status !== 200) throw new Error(errorText(res.json, res.status));
    const j = res.json as { mail?: MailItem[]; unclaimed?: number };
    return { mail: j.mail ?? [], unclaimed: j.unclaimed ?? 0 };
  }

  async accountInfo(): Promise<{ username: string; has_email: boolean; email: string }> {
    const res = await this.wire.request('GET', '/api/account', undefined, this.token).catch(() => ({ status: 0, json: null }));
    if (res.status !== 200) throw new Error(errorText(res.json, res.status));
    return res.json as { username: string; has_email: boolean; email: string };
  }

  async setEmail(email: string): Promise<void> {
    const res = await this.wire.request('POST', '/api/account/email', { email }, this.token).catch(() => ({ status: 0, json: null }));
    if (res.status !== 200) throw new Error(errorText(res.json, res.status));
  }

  /** Xoá vĩnh viễn tài khoản (cần mật khẩu), rồi về màn đăng nhập. */
  async deleteAccount(password: string): Promise<void> {
    const res = await this.wire.request('POST', '/api/account/delete', { password }, this.token).catch(() => ({ status: 0, json: null }));
    if (res.status !== 200) throw new Error(errorText(res.json, res.status));
    clearStored();
    this.token = '';
    this.dropSocket();
    this.failAll('Tài khoản đã xoá', 'offline');
    this._status.value = 'idle';
    this._character.value = null;
    this._slots.value = null;
  }

  private async authenticate(username: string, password: string, register: boolean, extra: SignUpExtra = {}): Promise<void> {
    const body = register ? { username, password, email: extra.email ?? '', terms: extra.terms === true } : { username, password };
    const res = await this.wire
      .request('POST', register ? '/api/register' : '/api/login', body)
      .catch(() => ({ status: 0, json: null }));
    if (res.status !== 200) throw new Error(errorText(res.json, res.status));
    const auth = AuthResponse.parse(res.json);
    this.notice.value = '';
    this.token = auth.token;
    const cat = await this.wire.request('GET', '/api/content');
    if (cat.status !== 200) throw new Error(errorText(cat.json, cat.status));
    this._catalog.value = Catalog.parse(cat.json);
  }

  async loadSlots(): Promise<void> {
    const res = await this.wire.request('GET', '/api/slots', undefined, this.token).catch(() => ({ status: 0, json: null }));
    const list = (res.json as { slots?: SlotSummary[] } | null)?.slots;
    if (res.status !== 200 || !Array.isArray(list)) throw new Error(errorText(res.json, res.status));
    this._slots.value = list;
  }

  /** Vào một ô nhân vật (ô trống thì tạo bản nháp để đặt tên/giới tính), rồi mở WebSocket. */
  async enter(slot: number): Promise<void> {
    const res = await this.wire.request('POST', '/api/slots/select', { slot }, this.token).catch(() => ({ status: 0, json: null }));
    if (res.status !== 200) throw new Error(errorText(res.json, res.status));
    this.revision = -1;
    this.lastEventRevision = -1;
    await this.connect();
    patchStored({ slot });
    this._slots.value = null;
  }

  /** Rời nhân vật hiện tại về màn chọn nhân vật (giữ đăng nhập). */
  async leave(): Promise<void> {
    patchStored({ slot: undefined });
    this.dropSocket();
    this.failAll('Đổi nhân vật', 'offline');
    this._status.value = 'idle';
    this._character.value = null;
    this.revision = -1;
    this.lastEventRevision = -1;
    await this.loadSlots();
  }

  /** Mở (hoặc mở lại) WebSocket và xác thực. Không phát lại sự kiện cũ. */
  connect(): Promise<void> {
    if (!this.token) return Promise.reject(new Error('Chưa đăng nhập'));
    this.dropSocket();
    this.others.value = { mapId: '', actors: new Map() };
    this.social.value = null;
    this.field = null; // server có thể đã khởi động lại: bắt đầu lại từ trạng thái đầu tiên
    this._status.value = 'connecting';
    const sock = this.wire.openSocket();
    this.socket = sock;
    const authId = this.nextId();
    return new Promise<void>((resolve, reject) => {
      let settled = false;
      const timer = setTimeout(() => finish(new Error('Không kết nối được máy chủ')), CONNECT_TIMEOUT_MS);
      const finish = (err?: Error) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        if (err) {
          this.dropSocket();
          this._status.value = 'offline';
          this._lastError.value = err.message;
          reject(err);
        } else {
          this._status.value = 'online';
          resolve();
        }
      };
      sock.onopen = () => sock.send(JSON.stringify({ op: 'auth.session', request_id: authId, data: { token: this.token } }));
      const elsewhere = () => {
        const err = new Error('Tài khoản đang được chơi ở nơi khác');
        if (!settled) finish(err);
        this.dropSocket();
        this._status.value = 'elsewhere';
        this.failAll(err.message, 'offline');
      };
      const maintenance = () => {
        const err = new Error('Game đang bảo trì');
        if (!settled) finish(err);
        this.dropSocket();
        this._status.value = 'maintenance';
        this.barred.value = true;
        this.failAll(err.message, 'offline');
      };
      sock.onmessage = (raw) => {
        if (raw.startsWith('{"op":"elsewhere"')) return elsewhere();
        if (raw.startsWith('{"op":"maintenance"')) return maintenance();
        if (!settled) {
          const msg = parse(raw);
          if (!msg || (msg.op !== 'state' && msg.op !== 'error') || msg.request_id !== authId) return;
          if (msg.op === 'error') return finish(new Error(msg.data.message));
          // Xác thực lại: nhận trạng thái mới nhất nhưng không phát lại sự kiện đã lưu.
          this.applyState(msg.sequence, msg.data.character, [], undefined, authId, true);
          return finish();
        }
        this.handle(raw);
      };
      sock.onclose = (code) => {
        if (sock !== this.socket) return;
        if (code === CLOSED_ELSEWHERE) return elsewhere();
        if (code === CLOSED_MAINTENANCE) return maintenance();
        if (!settled) {
          finish(new Error('Mất kết nối khi xác thực'));
          void this.checkExpired(); // không dựa vào mã đóng: proxy có thể làm mất nó
          return;
        }
        this.lostConnection('Mất kết nối máy chủ');
      };
      sock.onerror = () => undefined; // onclose luôn theo sau
    });
  }

  /** Gửi một intent. Trả về khi server xác nhận/từ chối, hoặc khi kết nối hỏng. */
  send<K extends IntentOp>(op: K, data: IntentMap[K]): Promise<SendResult> {
    return this.post(op, data);
  }

  /** Lệnh chat/bạn bè: chỉ có được hoặc không, không đổi nhân vật. */
  ask<K extends keyof SocialOps>(op: K, data: SocialOps[K]): Promise<SendResult> {
    return this.post(op, data);
  }

  /** Phiên bị thay bởi lần đăng nhập khác: về màn đăng nhập thay vì nối lại mãi. */
  private async checkExpired(): Promise<void> {
    const token = this.token;
    if (!token) return;
    const probe = await this.wire.request('GET', '/api/slots', undefined, token).catch(() => ({ status: 0, json: null }));
    if (probe.status !== 401 || this.token !== token) return;
    this.notice.value = 'Tài khoản đã được đăng nhập ở nơi khác. Đăng nhập lại để chơi ở đây.';
    clearStored();
    this.token = '';
    this.dropSocket();
    this._status.value = 'idle';
    this._slots.value = null;
    this._character.value = null;
  }

  private post(op: string, data: unknown): Promise<SendResult> {
    const sock = this.socket;
    if (!sock || sock.readyState !== 1 || this._status.value !== 'online') {
      return Promise.resolve({ ok: false, message: 'Chưa kết nối máy chủ', reason: 'offline' });
    }
    const id = this.nextId();
    return new Promise<SendResult>((resolve) => {
      const timer = setTimeout(() => {
        // Không biết server đã áp dụng hay chưa: không gửi lại, coi kết nối là hỏng.
        this.lostConnection('Máy chủ không phản hồi');
      }, RESPONSE_TIMEOUT_MS);
      this.pending.set(id, { op, resolve, timer });
      this._inFlight.value = this.pending.size;
      sock.send(JSON.stringify({ op, request_id: id, data }));
    });
  }

  async logout(): Promise<void> {
    const token = this.token;
    this.token = '';
    this.dropSocket();
    this.failAll('Đã đăng xuất', 'offline');
    this._status.value = 'idle';
    this._character.value = null;
    this._slots.value = null;
    this.revision = -1;
    this.lastEventRevision = -1;
    clearStored();
    if (token) await this.wire.request('POST', '/api/logout', undefined, token).catch(() => undefined);
  }

  private handle(raw: string): void {
    const msg = parse(raw);
    if (!msg) return;
    if (msg.op === 'field') {
      this.field = msg.data;
      if (this._character.value) this._character.value = this.withField(this._character.value);
      return;
    }
    if (msg.op === 'presence') {
      const d = msg.data;
      const old = this.others.value;
      const actors = new Map(d.reset || old.mapId !== d.map_id ? [] : old.actors);
      for (const a of d.actors ?? []) actors.set(a.id, a);
      for (const id of d.gone ?? []) actors.delete(id);
      this.others.value = { mapId: d.map_id, actors };
      return;
    }
    if (msg.op === 'social') {
      this.social.value = msg.data;
      return;
    }
    if (msg.op === 'chat') {
      for (const fn of this.chatListeners) fn(msg.data);
      return;
    }
    if (msg.op === 'elsewhere' || msg.op === 'maintenance') return; // đã xử lý ở connect()
    if (msg.op === 'ack') return this.settle(msg.request_id, { ok: true, revision: this.revision, character: this._character.value! });
    const p = msg.request_id ? this.pending.get(msg.request_id) : undefined;
    if (msg.op === 'error') {
      if (p) this.settle(msg.request_id, { ok: false, message: msg.data.message, reason: 'rejected', code: typeof msg.data.code === 'string' ? msg.data.code : undefined });
      else this._lastError.value = msg.data.message;
      return;
    }
    this.applyState(msg.sequence, msg.data.character, msg.data.events, msg.data.presentation, msg.request_id, false);
    if (p) this.settle(msg.request_id, { ok: true, revision: this.revision, character: this._character.value! });
  }

  private applyState(
    sequence: number,
    character: Character,
    events: BattleEvent[],
    presentation: Record<string, unknown> | undefined,
    requestId: string,
    resuming: boolean,
  ): void {
    // Bản cũ hơn (đến trễ, trùng request) không được ghi đè trạng thái mới hơn.
    if (sequence < this.revision) return;
    const fresh = sequence > this.revision;
    this.revision = sequence;
    character = this.withField(character);
    this._character.value = character;
    if (!fresh) return;
    const emit = !resuming && sequence > this.lastEventRevision;
    if (resuming || emit) this.lastEventRevision = sequence;
    const batch: Batch = { revision: sequence, character, events: emit ? events : [], presentation, requestId };
    for (const fn of this.batchListeners) fn(batch);
  }

  private withField(c: Character): Character {
    const f = this.field;
    if (!f || f.map_id !== c.map_id || f.spawn_rev <= c.spawn_rev || !c.spawn_rev) return c;
    return { ...c, spawn_hidden: f.spawn_hidden, spawn_rev: f.spawn_rev, server_time_ms: f.server_time_ms };
  }

  private settle(id: string, r: SendResult): void {
    const p = this.pending.get(id);
    if (!p) return;
    clearTimeout(p.timer);
    this.pending.delete(id);
    this._inFlight.value = this.pending.size;
    p.resolve(r);
  }

  private failAll(message: string, reason: 'offline' | 'timeout'): void {
    for (const id of [...this.pending.keys()]) this.settle(id, { ok: false, message, reason });
  }

  private lostConnection(message: string): void {
    this.dropSocket();
    this._status.value = 'offline';
    this._lastError.value = message;
    this.failAll(message, 'timeout');
  }

  private dropSocket(): void {
    const s = this.socket;
    this.socket = null;
    if (!s) return;
    s.onopen = s.onmessage = s.onclose = s.onerror = null;
    try {
      s.close();
    } catch {
      /* đã đóng */
    }
  }

  private nextId(): string {
    this.counter += 1;
    return `${this.prefix}-${this.counter}`;
  }
}

function parse(raw: string): ServerMessage | null {
  try {
    const r = ServerMessage.safeParse(JSON.parse(raw));
    return r.success ? r.data : null;
  } catch {
    return null;
  }
}

export interface SignUpExtra {
  email?: string;
  terms?: boolean;
  /** Ghi nhớ trên thiết bị này (localStorage); false = chỉ trong tab (sessionStorage). Mặc định true. */
  remember?: boolean;
}

const STORE_KEY = 'phimond.session.v1';
interface Stored {
  token: string;
  slot?: number | undefined;
}
function loadStored(): Stored | null {
  for (const st of [() => localStorage, () => sessionStorage]) {
    try {
      const v = JSON.parse(st().getItem(STORE_KEY) ?? 'null') as Stored | null;
      if (v && typeof v.token === 'string' && v.token.length === 64) return v;
    } catch {
      /* bộ nhớ bị chặn: bỏ qua */
    }
  }
  return null;
}
function saveStored(v: Stored, remember: boolean): void {
  clearStored();
  try {
    (remember ? localStorage : sessionStorage).setItem(STORE_KEY, JSON.stringify(v));
  } catch {
    /* private mode: phiên chỉ sống tới khi tải lại */
  }
}
function patchStored(patch: Partial<Stored>): void {
  for (const st of [() => localStorage, () => sessionStorage]) {
    try {
      const cur = JSON.parse(st().getItem(STORE_KEY) ?? 'null') as Stored | null;
      if (cur) st().setItem(STORE_KEY, JSON.stringify({ ...cur, ...patch }));
    } catch {
      /* bỏ qua */
    }
  }
}
function clearStored(): void {
  for (const st of [() => localStorage, () => sessionStorage]) {
    try {
      st().removeItem(STORE_KEY);
    } catch {
      /* bỏ qua */
    }
  }
}

/** Dịch thông báo lỗi tiếng Anh thường gặp của server (đăng nhập, giới hạn tần suất). */
const SERVER_TEXT: [RegExp, string][] = [
  [/Unable to sign in\/register/i, 'Không đăng nhập/đăng ký được. Tên tài khoản 3–24 ký tự (không trùng), mật khẩu 10–72 ký tự.'],
  [/too many/i, 'Thao tác quá nhanh, thử lại sau ít giây.'],
  [/unauthori[sz]ed|invalid session/i, 'Phiên đăng nhập đã hết hạn, hãy đăng nhập lại.'],
];

function errorText(json: unknown, status: number): string {
  // Server trả {"message": "..."} khi lỗi (transport.fail).
  if (json && typeof json === 'object' && 'message' in json && typeof (json as { message: unknown }).message === 'string') {
    const m = (json as { message: string }).message;
    return SERVER_TEXT.find(([re]) => re.test(m))?.[1] ?? m;
  }
  if (status === 0 || status >= 500) return 'Máy chủ không phản hồi, thử lại sau.';
  return `Lỗi máy chủ (${status})`;
}
