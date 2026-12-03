import { useEffect, useRef, useState } from 'preact/hooks';
import type { Character } from '@phimond/protocol';
import { currentMap, interactHint, type GameWorld } from '../game/world.ts';
import { viName } from '../game/content.ts';
import { currentGoal } from '../game/goal.ts';
import { partyOf } from '../game/party.ts';
import { settings } from '../state/settings.ts';
import { battleResultOpen, closeOverlay, log, LOG_TABS, mailUnclaimed, overlay, pushLog, toasts, type LogTab } from '../state/ui.ts';
import type { Direction } from '../world/coords.ts';
import { session } from '../state/app.ts';
import { PetPortrait } from './PetArt.tsx';
import { uiUrl } from './skin.ts';
import { iconStyle } from '../garden/art.ts';
import { needsCare, view } from '../garden/model.ts';

/** Cùng công thức server: lên cấp khi XP ≥ cấp × 25 (data/balance/rules.json → xp_per_level). */
const XP_PER_LEVEL = 25;

/** Bố cục HUD gốc (P01-R09): Lv + pet trái trên, menu phải, D-pad trái dưới, Chọn/Trở về phải dưới, chat 6 tab giữa dưới. */
export function Hud({ world, ch }: { world: GameWorld; ch: Character }) {
  // Đội hình do server giữ (con chính đứng đầu); tối đa 3 con: 1 chính + 2 phụ.
  const party = partyOf(ch);
  const pet = party[0];
  const subs = party.slice(1);
  const map = currentMap.value;
  const status = session.status.value;
  // Trong trận, giao diện trận đấu lo hết: ẩn điều khiển thế giới để không đè lên nhau (đánh giá T5).
  const inBattle = !!ch.battle || battleResultOpen.value;
  // Trong Căn Mạch Linh Viên: màn vườn có điều khiển riêng, HUD world chỉ giữ thông báo nổi.
  const inGarden = !!ch.garden?.inside;
  const compact = settings.value.hud === 'compact';
  const gardenCare = useGardenCare(world, ch);
  const goal = currentGoal(ch, world.content);
  const hint = interactHint.value;
  // Cảnh báo máu thấp (đánh giá P0-2): viền thẻ pet nháy đỏ dưới 30%, nhắc một lần mỗi khi tụt qua ngưỡng.
  const low = !!pet && pet.hp > 0 && pet.hp < pet.max_hp * 0.3;
  const down = !!pet && pet.hp <= 0;
  const warned = useRef(false);
  useEffect(() => {
    if ((low || down) && !inBattle && !warned.current) {
      warned.current = true;
      pushLog(down ? `${viName(pet!.name)} đã kiệt sức — tới Kiểm Lâm Lio (Bìa Rừng) hoặc Y Sư Selka (Quảng Trường) để hồi phục.` : `${viName(pet!.name)} còn ít máu — nên hồi phục trước khi đụng quái.`, 'system');
    }
    if (!low && !down) warned.current = false;
  }, [low, down, inBattle]);
  return (
    <div class={`hud ${compact ? 'compact' : ''} ${inBattle ? 'in-battle' : ''} ${inGarden ? 'in-garden' : ''} ${pet ? '' : 'no-pet'} ${subs.length ? 'has-subs' : ''} ${settings.value.dpad ? '' : 'kb'}`}>
      <div class="hud-status uk" data-testid="hud-status-panel">
        {/* P03-UK: cụm nhân vật — khung co giãn theo nội dung (tên dài không tràn). */}
        <div class="uf me">
          <div class="uf-lv" title="Cấp nhân vật">
            {ch.level}
          </div>
          <div class="nm" data-testid="hud-name" title={ch.name}>
            {ch.name}
          </div>
          <div class="gold" data-testid="hud-gold">
            <i class="coin" />
            {ch.gold}
            <span class="vh"> · Lv {ch.level}</span>
          </div>
          <UkBar kind="xp" v={ch.xp} max={ch.level * XP_PER_LEVEL} label="EXP" testId="fbar-xp" />
        </div>
        {/* Linh thú: con chính to (tên + số HP + 2 thanh), con phụ nhỏ. Bấm để xem chi tiết. */}
        {pet && (
          <div class={`pet-stack ${low ? 'danger' : ''} ${down ? 'down' : ''}`} data-testid="hud-pets">
            {[pet, ...subs].map((p, i) => (
              <button
                key={p.id}
                class={`uf pet ${i === 0 ? 'main' : 'sub'} ${p.hp <= 0 ? 'down' : ''}`}
                data-testid={i === 0 ? 'hud-pet-main' : 'hud-sub-pet'}
                aria-label={`${viName(p.name)} cấp ${p.level}`}
                onClick={() => (overlay.value = { kind: 'menu', page: 'pets', pet: p.id })}
              >
                <div class={`uf-ring ${i === 0 ? 'l' : 's'}`}>
                  <PetPortrait species={p.species_id} size={i === 0 ? 52 : 32} bust />
                  <div class="uf-lv" title="Cấp linh thú">
                    {p.level}
                  </div>
                </div>
                <div class="uf-col">
                  {i === 0 && (
                    <div class="uf-top">
                      <span class="nm">{viName(p.name)}</span>
                      <span class="hpn" data-testid="hud-pet-hp">
                        {Math.floor(p.hp)}/{p.max_hp}
                      </span>
                    </div>
                  )}
                  <UkBar kind="hp" v={p.hp} max={p.max_hp} label="HP" />
                  <UkBar kind="mp" v={p.mp} max={p.max_mp} label="MP" />
                </div>
              </button>
            ))}
          </div>
        )}
        {goal && !compact && !inBattle && (
          <div class="hud-goal" data-testid="hud-goal" role="button" title="Mở sổ nhiệm vụ (J)" onClick={() => (overlay.value = { kind: 'menu', page: 'quests' })}>
            <b>
              <i class={`qbadge ${/báo cáo|Xong/.test(goal.detail) ? 'done' : /^Nhận/.test(goal.detail) ? 'new' : 'active'}`} />
              {goal.title}
            </b>
            <span>{goal.detail}</span>
          </div>
        )}
      </div>

      {map && (
        <div class="hud-map" data-testid="hud-map">
          {map.name}
        </div>
      )}
      {map && !compact && !inBattle && <Minimap world={world} ch={ch} />}
      <span data-testid="hud-pos" style={{ position: 'absolute', left: -9999 }}>
        {ch.map_id} x {ch.x} · y {ch.y}
      </span>

      {status !== 'online' && (
        <div class="hud-net" data-testid="hud-status">
          {status === 'connecting' ? 'Đang kết nối…' : 'Mất kết nối máy chủ'}
          {status === 'offline' && (
            <button class="btn small" onClick={() => void session.connect().catch(() => undefined)}>
              Kết nối lại
            </button>
          )}
        </div>
      )}
      {status === 'online' && (
        <span data-testid="hud-status" style={{ position: 'absolute', left: -9999 }}>
          Trực tuyến
        </span>
      )}

      <MenuFan garden={world.content.cat.garden && ch.pets.some((p) => !p.retired) ? () => void world.enterGarden('menu') : null} gardenCare={gardenCare} />
      <div class="hud-bar" aria-hidden="true" />

      {settings.value.dpad && <DPad world={world} />}

      <div class="hud-actions" hidden={!settings.value.dpad}>
        <button class="round b" data-testid="btn-back" onClick={() => (overlay.value.kind === 'none' ? (overlay.value = { kind: 'menu', page: 'root' }) : closeOverlay())}>
          Trở về
        </button>
        <button class={`round a ${hint ? 'ready' : ''}`} data-testid="btn-select" onClick={() => world.primary()}>
          <span class={`lbl ${(hint ?? 'Chọn').length > 9 ? 'xlong' : (hint ?? 'Chọn').length > 5 ? 'long' : ''}`}>{hint ?? 'Chọn'}</span>
        </button>
      </div>

      {!compact && <Chat />}
      <div class="toasts" data-testid="toasts">
        {toasts.value.map((t) => (
          <div key={t.id} class="toast">
            {t.text}
          </div>
        ))}
      </div>
    </div>
  );
}

/** P03-UK: thanh pixel (rãnh 9-slice + ruột lặp) co giãn theo bề rộng khung. */
export function UkBar({ kind, v, max, label, testId }: { kind: 'hp' | 'mp' | 'xp'; v: number; max: number; label: string; testId?: string }) {
  const p = Math.max(0, Math.min(100, (v / Math.max(1, max)) * 100));
  return (
    <div class={`ukbar ${kind} ${kind === 'hp' && p < 25 && p > 0 ? 'low' : ''}`} title={`${label} ${Math.floor(v)}/${max}`} data-testid={testId ?? `mini-${kind}`}>
      <i style={{ width: `${p}%` }} />
    </div>
  );
}

/** Vạch mảnh (đỏ = máu, xanh = mana), không chữ; số chính xác nằm ở tooltip và màn chi tiết. */
export function MiniBar({ kind, v, max, label }: { kind: 'hp' | 'mp'; v: number; max: number; label: string }) {
  const p = Math.max(0, Math.min(100, (v / Math.max(1, max)) * 100));
  return (
    <div class={`mini ${kind} ${kind === 'hp' && p < 25 && p > 0 ? 'low' : ''}`} title={`${label} ${Math.floor(v)}/${max}`} data-testid={`mini-${kind}`}>
      <i style={{ width: `${p}%` }} />
    </div>
  );
}

/** Thanh chỉ số khung vàng (frame-bars) + ruột tô theo tỉ lệ; chữ số nằm trên thanh. */
export function FrameBar({ kind, row, v, max, label, slim }: { kind: 'hp' | 'mp' | 'xp'; row: number; v: number; max: number; label: string; slim?: boolean }) {
  const p = Math.max(0, Math.min(100, (v / Math.max(1, max)) * 100));
  return (
    <div class={`fb ${slim ? 'slim' : ''}`} data-testid={`fbar-${kind}`}>
      <em class={kind}>{label}</em>
      <div class={`fbar ${kind} r${row} ${slim ? 'slim' : ''} ${kind === 'hp' && p < 25 ? 'low' : ''}`} title={`${label} ${Math.floor(v)}/${max}`}>
        <div class="track">
          <i class="fill" style={{ clipPath: `inset(0 ${100 - p}% 0 0)` }} />
        </div>
        <span>
          {Math.floor(v)}/{max}
        </span>
      </div>
    </div>
  );
}

let markerImg: HTMLImageElement | null = null;
/** Ký hiệu minimap (GPT batch-15): 3 ô 24×24 = người chơi, NPC, dịch chuyển. Nạp một lần; chưa nạp thì dùng chấm màu. */
function markers(): HTMLImageElement | null {
  if (markerImg) return markerImg.complete && markerImg.naturalWidth ? markerImg : null;
  if (typeof Image === 'undefined') return null;
  markerImg = new Image();
  markerImg.src = uiUrl('minimap-markers');
  return null;
}

void markers(); // nạp sớm

/** Bản đồ nhỏ: ô đi được, cổng, NPC và vị trí người chơi (vẽ từ lưới đi được, không cần ảnh). */
function Minimap({ world, ch }: { world: GameWorld; ch: Character }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const map = currentMap.value!;
  const grid = world.content.grid(map.id);
  useEffect(() => {
    const cv = ref.current;
    if (!cv || !grid) return;
    const k = Math.max(4, Math.min(10, Math.floor(220 / Math.max(grid.w, grid.h * 1.6))));
    cv.width = grid.w * k;
    cv.height = grid.h * k;
    const g = cv.getContext('2d')!;
    g.fillStyle = '#0d1420';
    g.fillRect(0, 0, cv.width, cv.height);
    for (let y = 0; y < grid.h; y++)
      for (let x = 0; x < grid.w; x++)
        if (grid.walkable(x, y)) {
          g.fillStyle = (x + y) % 2 ? '#6f8f62' : '#78996a';
          g.fillRect(x * k, y * k, k, k);
        }
    const dot = (x: number, y: number, c: string, r = k) => {
      g.fillStyle = c;
      g.fillRect(Math.round(x * k + (k - r) / 2), Math.round(y * k + (k - r) / 2), r, r);
    };
    for (const p of map.portals) if (p.rect) for (let y = 0; y < p.rect[3]; y++) for (let x = 0; x < p.rect[2]; x++) dot(p.rect[0] + x, p.rect[1] + y, p.locked ? '#7a6a4a' : '#e8c36a');
    for (const n of world.content.npcsOn(map.id)) dot(n.x, n.y, '#7fd6e8', Math.max(3, k));
    for (const q of map.pedestals) dot(q.x, q.y, '#c98ae8', Math.max(3, k));
    if (map.pillar) dot(map.pillar.x, map.pillar.y, '#c98ae8', Math.max(3, k));
    // Quái đang hiện trên đồng (chấm đỏ) để người chơi chủ động tránh hoặc tìm đánh.
    const hidden = ch.spawn_hidden ?? {};
    for (const w of map.wild_spawns ?? []) if (!(hidden as Record<string, number>)[w.id]) dot(w.x, w.y, '#ff6b5a', Math.max(3, k));
    const mk = markers();
    if (mk) {
      g.imageSmoothingEnabled = false;
      const sz = Math.max(12, Math.round(k * 2.2));
      const put = (i: number, x: number, y: number) => g.drawImage(mk, i * 24, 0, 24, 24, Math.round((x + 0.5) * k - sz / 2), Math.round((y + 0.5) * k - sz / 2), sz, sz);
      for (const p of map.portals) if (p.rect && !p.locked) put(2, p.rect[0] + (p.rect[2] - 1) / 2, p.rect[1] + (p.rect[3] - 1) / 2);
      for (const n of world.content.npcsOn(map.id)) put(1, n.x, n.y);
      put(0, ch.x, ch.y);
    } else dot(ch.x, ch.y, '#ffffff', Math.max(4, k + 1));
  }, [map.id, ch.x, ch.y, grid, JSON.stringify(ch.spawn_hidden ?? {})]);
  return (
    <div class="hud-minimap" data-testid="hud-minimap" aria-label="Bản đồ nhỏ">
      <canvas ref={ref} />
    </div>
  );
}

/** Một nút Menu; bấm mới sổ các nút Linh thú, Túi đồ, Nhiệm vụ, Cài đặt (như bản runtime) và Linh Viên (vào thẳng vườn). */
/** Số chậu cần chăm (chín/khát/có sâu) khi đang ở ngoài vườn; tính lại mỗi 15 s vì cây chín theo giờ server. */
function useGardenCare(world: GameWorld, ch: Character): number {
  const [, tick] = useState(0);
  useEffect(() => {
    const t = window.setInterval(() => tick((n) => n + 1), 15_000);
    return () => window.clearInterval(t);
  }, []);
  const cat = world.content.cat.garden;
  const g = ch.garden;
  if (!cat || !g || g.inside) return 0;
  const now = world.serverNow();
  let n = 0;
  for (const c of g.cells) if (c.crop && needsCare(view(cat, c, now))) n++;
  return n;
}

function MenuFan({ garden, gardenCare }: { garden: (() => void) | null; gardenCare: number }) {
  const [open, setOpen] = useState(false);
  const go = (page: 'pets' | 'bag' | 'quests' | 'settings' | 'mail' | 'crystal') => {
    setOpen(false);
    overlay.value = { kind: 'menu', page };
  };
  return (
    <div class={`hud-menu ${open ? 'open' : ''}`}>
      <button class="rbtn main" data-testid="menu-open" aria-label="Menu" aria-expanded={open} onClick={() => setOpen(!open)}>
        <span>Menu</span>
        {(mailUnclaimed.value > 0 || (garden && gardenCare > 0)) && <i class="mail-dot" data-testid="mail-dot" aria-label="Có việc chưa làm" />}
      </button>
      {open && (
        <div class="fan">
          <button class="rbtn pet" data-testid="menu-pets" aria-label="Linh thú" onClick={() => go('pets')}>
            <span>Linh thú</span>
          </button>
          <button class="rbtn bag" data-testid="menu-bag" aria-label="Túi đồ" onClick={() => go('bag')}>
            <span>Túi đồ</span>
          </button>
          {/* P03-UK: Hòm thư và Tiệm Tinh Thạch ra thẳng menu (trước nằm lẫn trong túi đồ). */}
          <button class="rbtn mail" data-testid="fan-mail" aria-label="Hòm thư" onClick={() => go('mail')}>
            <i class="fan-glyph" aria-hidden="true">✉</i>
            <span>Hòm thư</span>
            {mailUnclaimed.value > 0 && <i class="mail-dot" />}
          </button>
          <button class="rbtn crystal" data-testid="fan-crystal" aria-label="Tiệm Tinh Thạch" onClick={() => go('crystal')}>
            <i class="fan-glyph cry-ico" aria-hidden="true" />
            <span>Tinh Thạch</span>
          </button>
          <button class="rbtn quest" data-testid="menu-quests" aria-label="Nhiệm vụ" onClick={() => go('quests')}>
            <span>Nhiệm vụ</span>
          </button>
          {garden && (
            <button
              class="rbtn garden"
              data-testid="menu-garden"
              aria-label="Căn Mạch Linh Viên"
              onClick={() => {
                setOpen(false);
                garden();
              }}
            >
              <i class="g-ico" style={iconStyle('seed-bag-H', 30)} aria-hidden="true" />
              <span>Linh Viên</span>
              {gardenCare > 0 && (
                <b class="care-dot" data-testid="garden-care" aria-label={`${gardenCare} chậu cần chăm`}>
                  {gardenCare}
                </b>
              )}
            </button>
          )}
          <button class="rbtn settings" data-testid="menu-settings" aria-label="Cài đặt" onClick={() => go('settings')}>
            <span>Cài đặt</span>
          </button>
        </div>
      )}
    </div>
  );
}

function DPad({ world }: { world: GameWorld }) {
  const [on, setOn] = useState<Direction | null>(null);
  const press = (d: Direction | null) => {
    setOn(d);
    world.setHeld(d);
  };
  const btn = (d: Direction, label: string) => (
    <button
      class={`${d} ${on === d ? 'on' : ''}`}
      aria-label={label}
      data-testid={`dpad-${d}`}
      onPointerDown={(e) => {
        (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
        press(d);
      }}
      onPointerUp={() => press(null)}
      onPointerCancel={() => press(null)}
      onLostPointerCapture={() => on === d && press(null)}
      onContextMenu={(e) => e.preventDefault()}
    >
      {label}
    </button>
  );
  return (
    <div class="dpad">
      <div class="center" />
      {btn('up', '▲')}
      {btn('left', '◀')}
      {btn('right', '▶')}
      {btn('down', '▼')}
    </div>
  );
}

function Chat() {
  const [tab, setTab] = useState<LogTab>('all');
  const [open, setOpen] = useState(false);
  const [idle, setIdle] = useState(false);
  const all = log.value;
  const lines = all.filter((l) => tab === 'all' || l.tab === tab).slice(open ? -30 : -3);
  const last = all.length ? all[all.length - 1]!.id : 0;
  // Tự mờ khi lâu không có tin mới (không che cảnh); có tin mới hoặc mở ra thì hiện lại.
  useEffect(() => {
    setIdle(false);
    const t = setTimeout(() => setIdle(true), 7000);
    return () => clearTimeout(t);
  }, [last, open]);
  return (
    <div class={`chat ${open ? 'open' : 'min'} ${idle && !open ? 'idle' : ''}`} data-testid="chat">
      <div class="tabs">
        {LOG_TABS.filter((t) => t.id === 'all' || t.id === 'system' || t.id === 'area').map((t) => (
          <button key={t.id} class={tab === t.id ? 'on' : ''} onClick={() => (setTab(t.id), setOpen(true))}>
            {t.label}
          </button>
        ))}
        <button class="fold" aria-label={open ? 'Thu gọn chat' : 'Mở rộng chat'} onClick={() => setOpen(!open)}>
          {open ? '▾' : '▴'}
        </button>
      </div>
      <div class="body">
        <div
          class="lines"
          onClick={() => !open && setOpen(true)}
          ref={(el) => {
            if (el) el.scrollTop = el.scrollHeight;
          }}
        >
          {lines.length === 0 && <div class="muted">{tab === 'all' || tab === 'system' || tab === 'area' ? 'Chưa có tin nhắn' : 'Kênh trò chuyện sẽ mở ở bản sau'}</div>}
          {lines.map((l) => (
            <div key={l.id} class={l.tab}>
              {l.text}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
