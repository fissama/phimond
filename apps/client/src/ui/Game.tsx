import { useEffect, useRef, useState } from 'preact/hooks';
import { Content } from '../game/content.ts';
import { GameWorld } from '../game/world.ts';
import { Engine } from '../render/engine.ts';
import { session } from '../state/app.ts';
import { Toasts } from './Toasts.tsx';
import { backOverlay, chatFocus, fatal, loading, openOverlay, overlay } from '../state/ui.ts';
import type { Direction } from '../world/coords.ts';
import { Battle } from './Battle.tsx';
import { Hud } from './Hud.tsx';
import { Overlays } from './Overlays.tsx';
import { StarterRite } from './StarterRite.tsx';
import { StoryStage } from './StoryStage.tsx';
import { GardenScreen } from './Garden.tsx';
import { uiUrl } from './skin.ts';
import { bindMusic } from './music.ts';

const KEYS: Record<string, Direction> = {
  ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down',
  KeyA: 'left', KeyD: 'right', KeyW: 'up', KeyS: 'down',
};

/** Màn chơi: canvas world + HUD + lớp phủ + trận đấu. Một GameWorld cho mỗi lần đăng nhập. */
export function Game() {
  const host = useRef<HTMLDivElement>(null);
  const [world, setWorld] = useState<GameWorld | null>(null);
  const ch = session.character.value;

  useEffect(() => {
    const cat = session.catalog.value!;
    const w = new GameWorld(new Engine(host.current!), new Content(cat), session, session.character.value?.gender === 'female' ? 'player-female' : 'player-male');
    setWorld(w);
    void w.start();
    const unbindMusic = bindMusic();
    // Móc gỡ lỗi/E2E: chỉ có ở bản dev hoặc khi mở với ?debug.
    if (import.meta.env.DEV || location.search.includes('debug')) (window as unknown as { __phimond?: unknown }).__phimond = { world: w, session, overlay };

    const held: Direction[] = [];
    const sync = () => w.setHeld(held.at(-1) ?? null);
    const down = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.tagName === 'INPUT') {
        // Esc rời ô nhập trước, bấm lần nữa mới rời màn.
        if (e.code === 'Escape') (e.target as HTMLElement).blur();
        return;
      }
      // Màn vườn tự xử lý phím (Esc lên mặt đất, mũi tên đổi tầng).
      if (session.character.value?.garden?.inside) return;
      const d = KEYS[e.code];
      if (d) {
        e.preventDefault();
        if (!held.includes(d)) held.push(d);
        sync();
        return;
      }
      if (e.repeat) return;
      if (e.code === 'Enter' || e.code === 'Space' || e.code === 'KeyE') {
        // Đang mở bảng và trỏ vào một nút: để trình duyệt bấm nút đó.
        if (e.code !== 'KeyE' && overlay.value.kind !== 'none' && (e.target as HTMLElement)?.tagName === 'BUTTON') return;
        e.preventDefault();
        if (overlay.value.kind === 'none' && !session.character.value?.battle) w.primary();
      } else if (e.code === 'Escape' || e.code === 'Backspace') {
        if (overlay.value.kind !== 'none') backOverlay();
        else openOverlay({ kind: 'menu', page: 'root' });
      } else if (!session.character.value?.battle && (e.code === 'KeyI' || e.code === 'KeyU' || e.code === 'KeyP' || e.code === 'KeyJ')) {
        // P03 UXR-2: I túi đồ, U trang bị, P linh thú, J nhiệm vụ — bấm lại để đóng.
        const page = e.code === 'KeyI' ? 'bag' : e.code === 'KeyU' ? 'gear' : e.code === 'KeyP' ? 'pets' : 'quests';
        const o = overlay.value;
        openOverlay(o.kind === 'menu' && o.page === page ? { kind: 'none' } : { kind: 'menu', page });
      } else if (e.code === 'KeyT') {
        // T: gõ chat (chỉ khi máy chủ mở trò chuyện).
        if (overlay.value.kind !== 'none' || session.character.value?.battle || !session.social.value) return;
        e.preventDefault();
        chatFocus.value = { tab: 'all', at: Date.now() };
      } else if (e.code === 'KeyM') {
        openOverlay(overlay.value.kind === 'none' ? { kind: 'menu', page: 'root' } : { kind: 'none' });
      }
    };
    const up = (e: KeyboardEvent) => {
      const d = KEYS[e.code];
      if (!d) return;
      const i = held.indexOf(d);
      if (i >= 0) held.splice(i, 1);
      sync();
    };
    const blur = () => {
      held.length = 0;
      sync();
    };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    window.addEventListener('blur', blur);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
      window.removeEventListener('blur', blur);
      unbindMusic();
      w.dispose();
    };
  }, []);

  // Chạm/click lên cảnh: chạm ngắn (không kéo) mới tính là chọn.
  const start = useRef<{ x: number; y: number; t: number } | null>(null);
  return (
    <div class="game">
      <div
        ref={host}
        data-testid="world"
        style={{ position: 'absolute', inset: 0, bottom: 'var(--bar-h)' }}
        onPointerDown={(e) => (start.current = { x: e.clientX, y: e.clientY, t: performance.now() })}
        onPointerUp={(e) => {
          const s = start.current;
          start.current = null;
          if (!s || !world) return;
          if (Math.hypot(e.clientX - s.x, e.clientY - s.y) < 12 && performance.now() - s.t < 600) world.tap(e.clientX, e.clientY);
        }}
      />
      {world && ch && <Hud world={world} ch={ch} />}
      {world && ch && <Battle world={world} ch={ch} />}
      {world && ch && <Overlays world={world} ch={ch} />}
      {world && ch?.garden?.inside && world.content.cat.garden && <GardenScreen world={world} ch={ch} />}
      {world && ch && <StoryStage world={world} ch={ch} />}
      {world && ch && <StarterRite world={world} ch={ch} />}
      <Toasts />
      {session.status.value === 'elsewhere' && (
        <div class="loading elsewhere" data-testid="elsewhere">
          <h2>Tài khoản đang được chơi ở nơi khác</h2>
          <p>Mỗi tài khoản chỉ chơi được ở một nơi. Tiến độ của bạn đã được lưu.</p>
          <button class="btn primary" data-testid="play-here" onClick={() => void session.connect().catch(() => undefined)}>Chơi tiếp ở đây</button>
        </div>
      )}
      {fatal.value && (
        <div class="loading" data-testid="fatal" style={{ fontSize: 16, padding: 24, textAlign: 'center', lineHeight: 1.6 }}>
          {fatal.value}
        </div>
      )}
      {loading.value && !fatal.value && (
        <div class="loading" data-testid="loading" style={{ display: 'grid', gap: 14, justifyItems: 'center', alignContent: 'center' }}>
          <img src={uiUrl('logo-badge')} alt="" style={{ width: 96, imageRendering: 'pixelated' }} />
          <div>{loading.value}</div>
          <div class="loadbar" />
        </div>
      )}
    </div>
  );
}
