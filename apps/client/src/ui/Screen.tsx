import type { ComponentChildren } from 'preact';
import { useEffect, useRef } from 'preact/hooks';
import type { Character } from '@phimond/protocol';
import { backOverlay, closeOverlay, trail } from '../state/ui.ts';
import { Wallet } from './items.tsx';

/**
 * Khung màn quản lý (túi, trang bị, lò rèn, cửa hàng, menu) — một bố cục cho mọi màn:
 *   tiêu đề + ví  /  hàng nhóm  /  danh sách bên trái, chi tiết bên phải  /  gợi ý phím.
 * Màn phủ hết khung hình, mỗi cột tự cuộn, nút hành động luôn nằm trong tầm nhìn (kể cả điện thoại ngang 390 px).
 * Kiểu dáng ở menu.css; khung/dải chọn/con trỏ dùng bộ ảnh `hdp-ui-oc` đã duyệt (skinOc.ts).
 */
export type ScreenTab = { id: string; label: string; testid?: string; on: boolean; onClick: () => void };

export function Screen({ title, sub, portrait, canBack, ch, crystals, tabs, tail, hints, children, cls }: {
  title: string;
  sub?: string;
  portrait?: string | null;
  /** Hiện nút lùi dù không có màn trước (màn có tầng con, vd việc của NPC). */
  canBack?: boolean;
  ch: Character;
  crystals?: boolean;
  tabs?: ScreenTab[];
  /** Phần cuối hàng nhóm: sức chứa túi, nút sắp xếp… */
  tail?: ComponentChildren;
  hints?: [string, string][];
  children: ComponentChildren;
  cls?: string;
}) {
  const root = useRef<HTMLDivElement>(null);
  useMenuKeys(root);
  // Nhóm đang chọn luôn nằm trong tầm nhìn khi hàng nhóm phải cuộn ngang (điện thoại dọc).
  const on = tabs?.find((t) => t.on)?.id;
  useEffect(() => {
    root.current?.querySelector('.s-tabs .on')?.scrollIntoView({ block: 'nearest', inline: 'center' });
  }, [on]);
  return (
    <div class={`scr ${cls ?? ''}`} ref={root} role="dialog" aria-label={title}>
      <header class="s-head">
        {(canBack || trail.value.length > 0) && <button class="s-back" data-testid="overlay-back" aria-label="Lùi lại" title="Lùi lại (Esc)" onClick={backOverlay} />}
        {portrait && <img class="s-portrait" src={portrait} alt="" />}
        <h2 data-testid="screen-title">{title}</h2>
        {sub && <p class="s-sub">{sub}</p>}
        <span class="s-rule" />
        <Wallet v={ch.gold} icon="currency-gold" testId="shop-gold" />
        {crystals && <Wallet v={ch.crystals ?? 0} icon="currency-crystal" testId="crystal-balance" />}
        <button class="btn-close" aria-label="Đóng" data-testid="overlay-close" onClick={closeOverlay} />
      </header>
      {tabs && tabs.length > 0 && (
        <nav class="s-nav">
          <kbd class="s-key">Q</kbd>
          <div class="s-tabs" role="tablist">
            {tabs.map((t) => (
              <button key={t.id} role="tab" aria-selected={t.on} class={`s-tab${t.on ? ' on' : ''}`} data-testid={t.testid} onClick={t.onClick}>
                {t.label}
              </button>
            ))}
          </div>
          <kbd class="s-key">E</kbd>
          {tail && <div class="s-tail">{tail}</div>}
        </nav>
      )}
      <div class="s-body">{children}</div>
      <footer class="s-foot">
        {(hints ?? [['↑ ↓', 'Chọn'], ['Enter', 'Xác nhận'], ['Esc', 'Lùi lại']]).map(([k, v]) => (
          <span key={k}>
            <kbd class="s-key">{k}</kbd> {v}
          </span>
        ))}
      </footer>
    </div>
  );
}

/**
 * Một hàng danh sách: icon, tên (màu độ hiếm), dòng phụ, giá trị bên phải. Hàng đang điều khiển = dải vàng + con trỏ (`on`).
 * Màn nhiều cột: cột không điều khiển dùng `held` (vạch vàng mảnh), để mỗi lúc chỉ có một dải vàng trên màn.
 */
export function Row({ on, held, icon, name, rarity = 1, sub, end, dim, dot, act, onClick, testid, title, cls }: {
  on?: boolean;
  held?: boolean;
  icon?: ComponentChildren;
  name: ComponentChildren;
  rarity?: number;
  sub?: ComponentChildren;
  end?: ComponentChildren;
  dim?: boolean;
  dot?: string;
  /** Bấm là làm luôn (mặc, dịch chuyển…): phím mũi tên chỉ đưa tới, phải Enter mới làm. */
  act?: boolean;
  onClick: () => void;
  testid?: string;
  title?: string;
  cls?: string;
}) {
  return (
    <button class={`s-row${on ? ' on' : held ? ' held' : ''}${dim ? ' dim' : ''} ${act ? ' act' : ''} ${cls ?? ''}`} data-nav={act ? 'cmd' : 'row'} data-testid={testid} title={title} aria-pressed={!!(on || held)} onClick={onClick}>
      <span class="s-ico">
        {icon}
        {dot && <i class="newdot" data-testid={dot} />}
      </span>
      <span class="s-txt">
        <b class={`rn r${rarity}`}>{name}</b>
        {sub && <small>{sub}</small>}
      </span>
      {end !== undefined && <span class="s-end">{end}</span>}
    </button>
  );
}

/** Đầu phần chi tiết: hình lớn trên bệ sáng theo độ hiếm, tên, loại. */
export function DetailHead({ src, rarity, name, sub }: { src: string | null; rarity: number; name: ComponentChildren; sub: ComponentChildren }) {
  return (
    <div class="d-head">
      <span class={`d-art r${rarity}`}>{src ? <img src={src} alt="" /> : <span class="noicon">?</span>}</span>
      <div>
        {name}
        <div class="d-sub">{sub}</div>
      </div>
    </div>
  );
}

const DIRS: Record<string, [number, number]> = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0], KeyW: [0, -1], KeyS: [0, 1], KeyA: [-1, 0], KeyD: [1, 0] };

/**
 * Phím cho màn quản lý: mũi tên/WASD đi tới phần tử gần nhất theo hướng, Q/E đổi nhóm, Enter/Space xác nhận
 * (hàng đang chọn → bấm nút chính của phần chi tiết). Esc và phím tắt mở màn do Game.tsx xử lý.
 */
function useMenuKeys(ref: { current: HTMLDivElement | null }) {
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      const root = ref.current;
      if (!root || e.ctrlKey || e.metaKey || e.altKey) return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      const take = () => (e.preventDefault(), e.stopPropagation());
      const active = root.contains(document.activeElement) ? (document.activeElement as HTMLElement) : null;
      if (e.code === 'KeyQ' || e.code === 'KeyE') {
        const tabs = [...root.querySelectorAll<HTMLElement>('.s-tabs [role=tab]')];
        if (!tabs.length) return;
        take();
        const i = tabs.findIndex((t) => t.classList.contains('on'));
        tabs[(i + (e.code === 'KeyE' ? 1 : -1) + tabs.length) % tabs.length]!.click();
        return;
      }
      if (e.code === 'Enter' || e.code === 'Space') {
        take();
        if (e.repeat) return;
        const el = active?.matches('button') ? active : root.querySelector<HTMLElement>('[data-nav=row].on');
        if (!el) return;
        if (el.dataset.nav === 'row' && el.classList.contains('on')) root.querySelector<HTMLElement>('[data-primary]:not(:disabled)')?.click();
        else el.click();
        return;
      }
      const d = DIRS[e.code];
      if (!d) return;
      take();
      const all = [...root.querySelectorAll<HTMLElement>('[data-nav], .s-body .btn')].filter((x) => x.offsetParent && !(x as HTMLButtonElement).disabled);
      const cur = active && all.includes(active) ? active : null;
      if (!cur) {
        (root.querySelector<HTMLElement>('[data-nav=row].on') ?? all[0])?.focus();
        if (!active) return step(root, all, d);
      }
      step(root, all, d);
    };
    window.addEventListener('keydown', down, true);
    return () => window.removeEventListener('keydown', down, true);
  }, []);
}

function step(root: HTMLElement, all: HTMLElement[], [dx, dy]: [number, number]) {
  const cur = document.activeElement as HTMLElement | null;
  if (!cur || !root.contains(cur)) return;
  const c = cur.getBoundingClientRect();
  let best: HTMLElement | null = null;
  let score = Infinity;
  for (const x of all) {
    if (x === cur) continue;
    const r = x.getBoundingClientRect();
    // Khoảng cách giữa hai mép theo hướng đi, cộng độ lệch ngang hướng (0 nếu hai phần tử còn gióng nhau).
    const along = dx ? (dx > 0 ? r.left - c.right : c.left - r.right) : dy > 0 ? r.top - c.bottom : c.top - r.bottom;
    if (along < -4) continue;
    const off = dx ? Math.max(0, r.top - c.bottom, c.top - r.bottom) + Math.abs(r.top + r.height / 2 - c.top - c.height / 2) * 0.2 : Math.max(0, r.left - c.right, c.left - r.right) + Math.abs(r.left - c.left) * 0.2;
    const s = Math.max(0, along) + off * 3;
    if (s < score) [best, score] = [x, s];
  }
  if (!best) return;
  best.focus();
  if (best.dataset.nav === 'row') best.click();
}
