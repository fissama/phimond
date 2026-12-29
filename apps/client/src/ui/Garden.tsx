import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { Character, GardenCatalog, GardenState, IntentMap, IntentOp } from '@phimond/protocol';
import type { GameWorld } from '../game/world.ts';
import { GARDEN_CORE, OPTIONAL_ART, gardenImg, preloadGarden } from '../garden/art.ts';
import { installGardenSkin } from '../garden/skin.ts';
import {
  cellIndex,
  levelNeed,
  needsCare,
  nextPot,
  orderDay,
  orderReady,
  tapAction,
  view,
  zoneOf,
} from '../garden/model.ts';
import { GardenScene } from '../garden/scene.ts';
import { toast } from '../state/ui.ts';
import { sfx } from './sound.ts';
import { Icon, setThumbOrder } from './garden/common.tsx';
import { RootsTransition } from './garden/RootsTransition.tsx';
import { SlotPanel } from './garden/SlotPanel.tsx';
import { SeedSheet } from './garden/SeedSheet.tsx';
import { StoreSheet } from './garden/StoreSheet.tsx';
import { OrdersSheet } from './garden/OrdersSheet.tsx';
import { BookSheet } from './garden/BookSheet.tsx';
import { TierSheet } from './garden/TierSheet.tsx';

/**
 * Màn Căn Mạch Linh Viên (hiện khi character.garden.inside). Chạm một ô làm việc hiển nhiên: chín → thu, khát → tưới,
 * sâu → bắt, trống → gieo hạt vừa dùng (chưa có thì mở túi hạt). Bảng dưới cho thao tác chi tiết. Nút "Lên mặt đất"
 * (hoặc Esc khi không có bảng mở) rời vườn, server đưa về Quảng Trường.
 */

type Sheet = 'none' | 'seeds' | 'store' | 'book' | 'tiers' | 'orders';
const LAST_SEED_KEY = 'phimond.garden.lastSeed';

function loadLastSeed(): string {
  try {
    return localStorage.getItem(LAST_SEED_KEY) ?? '';
  } catch {
    return '';
  }
}
function saveLastSeed(id: string): void {
  try {
    localStorage.setItem(LAST_SEED_KEY, id);
  } catch {
    // bỏ qua (chế độ riêng tư)
  }
}

export function GardenScreen({ world, ch }: { world: GameWorld; ch: Character }) {
  const cat = world.content.cat.garden as GardenCatalog;
  setThumbOrder(cat.crop_order);
  const g = ch.garden as GardenState;
  const host = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<GardenScene | null>(null);
  const pendingSlot = useRef(-1);
  const [selected, setSelected] = useState(-1);
  const [sheet, setSheet] = useState<Sheet>('none');
  const [lastSeed, setLastSeed] = useState(loadLastSeed);
  const [, tick] = useState(0);
  const [tierView, setTierView] = useState(1);
  const [opening, setOpening] = useState(true);
  const [ready, setReady] = useState(false);

  useEffect(() => installGardenSkin(), []);
  // Dựng cảnh một lần; nạp ảnh nền trước để không nháy.
  useEffect(() => {
    const scene = new GardenScene(host.current!, cat);
    sceneRef.current = scene;
    if (import.meta.env.DEV || location.search.includes('debug')) (window as unknown as { __gardenScene?: GardenScene }).__gardenScene = scene;
    scene.onScroll = () => setTierView(scene.centerTier());
    void preloadGarden([...GARDEN_CORE, ...new Set(g.cells.flatMap((c) => (c.crop ? [c.crop, c.pot] : [c.pot])))]).then(() => setReady(true));
    const t = window.setTimeout(() => setOpening(false), 1100);
    const timer = window.setInterval(() => tick((n) => n + 1), 1000);
    return () => {
      window.clearTimeout(t);
      window.clearInterval(timer);
      scene.dispose();
      sceneRef.current = null;
    };
  }, []);

  useEffect(() => {
    sceneRef.current?.setState(g, () => world.serverNow());
  }, [g]);

  useEffect(() => {
    if (sceneRef.current) sceneRef.current.selected = selected;
  }, [selected]);

  // Ngăn kéo đáy (panel cây, túi hạt) che phần đáy khung: dành chỗ đó trong cảnh và đưa chậu đang chọn lên trên nó.
  useEffect(() => {
    const scene = sceneRef.current;
    const el = host.current?.parentElement?.querySelector<HTMLElement>('[data-drawer]') ?? null;
    if (!scene) return;
    const apply = () => {
      scene.setReservedBottom(el ? el.offsetHeight + 20 : 0);
      if (el && selected >= 0) scene.revealSlot(selected);
    };
    apply();
    if (!el) return;
    const ro = new ResizeObserver(apply);
    ro.observe(el);
    return () => ro.disconnect();
  }, [selected, sheet, ready]);

  // Hiệu ứng theo sự kiện server (ô do lệnh vừa gửi).
  useEffect(
    () =>
      world.session.onBatch((b) => {
        const scene = sceneRef.current;
        if (!scene) return;
        for (const e of b.events) {
          // Lệnh chăm cả vườn gắn ô vào actor_id "cell:<i>"; lệnh một ô dùng ô vừa gửi.
          const bulk = e.actor_id?.startsWith('cell:') ?? false;
          const i = bulk ? Number(e.actor_id.slice(5)) : pendingSlot.current;
          switch (e.type) {
            case 'garden_harvest':
              if (i >= 0) scene.playHarvest(i, e.target_id, e.amount, Number(e.detail) || 0);
              if (!bulk || Number(e.detail) > 0) sfx(Number(e.detail) > 0 ? 'level' : 'coin');
              if (Number(e.detail) > 0) toast(e.message, 3200);
              break;
            case 'garden_plant':
              if (bulk) scene.playPlant(i, e.target_id);
              break;
            case 'garden_water':
              if (bulk) scene.playWater(i);
              break;
            case 'garden_order_done':
              sfx('level');
              toast(e.message, 3200);
              break;
            case 'garden_orders_new':
              toast(e.message, 3200);
              break;
            case 'garden_tend':
              sfx('magic');
              toast(e.message, 3200);
              break;
            case 'garden_exp':
              if (i >= 0) scene.floatText(i, `+${e.amount} EXP`);
              break;
            case 'garden_level': {
              scene.playLevelUp(i);
              sfx('level');
              const fresh = cat.crop_order.map((id) => cat.crops[id]!).filter((c) => c.unlock_level === e.amount);
              toast(fresh.length ? `Vườn lên cấp ${e.amount}! Mở hạt giống ${fresh.map((c) => c.name).join(', ')}.` : `Vườn lên cấp ${e.amount}!`, 3800);
              break;
            }
            case 'garden_pest_caught':
              if (i >= 0) scene.playPestCaught(i, e.target_id);
              if (!bulk) {
                sfx('hit');
                toast(e.message);
              }
              break;
            case 'garden_pot_upgrade':
              if (i >= 0) scene.playUpgrade(i);
              sfx('magic');
              toast(e.message);
              break;
            case 'garden_seal_break':
              scene.playSealBreak();
              sfx('win');
              toast(e.message, 3500);
              break;
            case 'garden_tier_open':
              sfx('level');
              toast(e.message);
              break;
            case 'garden_first_visit':
              toast(e.message, 4000);
              break;
          }
        }
      }),
    [],
  );

  const now = world.serverNow();
  const per = cat.rules.slots_per_tier;
  const sel = selected >= 0 ? g.cells[selected] : undefined;
  const selView = sel ? view(cat, sel, now) : null;
  const selTier = selected >= 0 ? Math.floor(selected / per) + 1 : 0;
  const selSlot = selected >= 0 ? (selected % per) + 1 : 0;
  const need = levelNeed(cat, g.level);
  const nextTier = cat.rules.tiers[g.tiers];
  const seedsOwned = Object.values(g.seeds).reduce((a, b) => a + b, 0);
  const produceOwned = Object.values(g.produce).reduce((a, b) => a + b, 0) + Object.values(g.drops).reduce((a, b) => a + b, 0);

  async function send<K extends IntentOp>(index: number, op: K, data: IntentMap[K]): Promise<boolean> {
    pendingSlot.current = index;
    const ok = await world.intent(op, data);
    return ok;
  }

  const tendOn = cat.rules.tend_enabled === true; // tắt (G14): chăm tay; chăm tự động sẽ do pet trợ thủ
  const tendLevel = cat.rules.tend_unlock_level ?? 5;
  const lastSeedOk = (g.seeds[lastSeed] ?? 0) > 0 && !!cat.crops[lastSeed] && cat.crops[lastSeed]!.unlock_level <= g.level;
  const care = useMemo(() => {
    let n = 0;
    let empty = 0;
    for (const c of g.cells) {
      const v = view(cat, c, now);
      if (v.stage === 'empty') empty++;
      else if (needsCare(v)) n++;
    }
    return n + (lastSeedOk ? Math.min(empty, g.seeds[lastSeed] ?? 0) : 0);
  }, [g, now, lastSeed]);

  /** Chăm cả vườn: bắt sâu, thu, tưới, gieo lại hạt vừa dùng vào chậu trống. */
  async function tend(): Promise<void> {
    if (g.level < tendLevel) {
      toast(`Mở "Chăm vườn" ở cấp vườn ${tendLevel}. Giờ hãy chạm từng chậu nhé.`, 3200);
      return;
    }
    setSelected(-1);
    pendingSlot.current = -1;
    await world.intent('garden.tend', lastSeedOk ? { crop_id: lastSeed } : {});
  }

  async function plant(index: number, cropId: string): Promise<void> {
    const tier = Math.floor(index / per) + 1;
    const slot = (index % per) + 1;
    if ((g.seeds[cropId] ?? 0) < 1) {
      setSheet('seeds');
      return;
    }
    if (await send(index, 'garden.plant', { tier, slot, crop_id: cropId })) {
      sceneRef.current?.playPlant(index, cropId);
      sfx('click');
      setLastSeed(cropId);
      saveLastSeed(cropId);
    }
  }

  async function act(index: number, forced?: 'water' | 'harvest' | 'pest'): Promise<void> {
    const cell = g.cells[index];
    if (!cell) return;
    const v = view(cat, cell, world.serverNow());
    const tier = Math.floor(index / per) + 1;
    const slot = (index % per) + 1;
    const action = forced ?? tapAction(v, lastSeedOk);
    switch (action) {
      case 'harvest':
        await send(index, 'garden.harvest', { tier, slot });
        return;
      case 'water':
        if (await send(index, 'garden.water', { tier, slot })) {
          sceneRef.current?.playWater(index);
          sfx('magic');
        }
        return;
      case 'pest':
        await send(index, 'garden.clear_pest', { tier, slot });
        return;
      case 'plant':
        await plant(index, lastSeed);
        return;
      case 'pick-seed':
        setSheet('seeds');
        return;
      default:
        return;
    }
  }

  function onTap(e: PointerEvent): void {
    const scene = sceneRef.current;
    const box = host.current!.getBoundingClientRect();
    if (scene?.pickBoard(e.clientX - box.left, e.clientY - box.top)) {
      setSheet('orders');
      return;
    }
    const p = scene?.pick(e.clientX - box.left, e.clientY - box.top);
    if (!p) {
      setSelected(-1);
      return;
    }
    const i = cellIndex(cat, p.tier, p.slot);
    setSelected(i);
    void act(i);
  }

  // Kéo để cuộn (chuột + cảm ứng), chạm ngắn để chọn.
  const drag = useRef<{ y: number; x: number; moved: boolean; t: number } | null>(null);
  function onDown(e: PointerEvent): void {
    drag.current = { y: e.clientY, x: e.clientX, moved: false, t: performance.now() };
    (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
  }
  function onMove(e: PointerEvent): void {
    const d = drag.current;
    if (!d) return;
    const dy = e.clientY - d.y;
    if (!d.moved && Math.hypot(e.clientX - d.x, dy) < 10) return;
    d.moved = true;
    sceneRef.current?.scrollBy(-dy, d.x - e.clientX);
    d.y = e.clientY;
    d.x = e.clientX;
  }
  function onUp(e: PointerEvent): void {
    const d = drag.current;
    drag.current = null;
    if (d && !d.moved && performance.now() - d.t < 700) onTap(e);
  }

  // Bàn phím: Esc đóng bảng → bỏ chọn → lên mặt đất; mũi tên lên/xuống đổi tầng.
  // Đọc trạng thái qua ref: effect của Preact chạy sau khi vẽ, bấm Esc ngay sau khi mở bảng không được dùng trạng thái cũ.
  const keyState = useRef({ sheet, selected });
  keyState.current = { sheet, selected };
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.code === 'Escape' || e.code === 'Backspace') {
        e.preventDefault();
        e.stopPropagation();
        if (keyState.current.sheet !== 'none') setSheet('none');
        else if (keyState.current.selected >= 0) setSelected(-1);
        else void world.leaveGarden();
      } else if (e.code === 'ArrowUp' || e.code === 'KeyW') {
        e.preventDefault();
        sceneRef.current?.scrollToTier(sceneRef.current.centerTier() - 1);
      } else if (e.code === 'ArrowDown' || e.code === 'KeyS') {
        e.preventDefault();
        sceneRef.current?.scrollToTier(sceneRef.current.centerTier() + 1);
      }
    };
    window.addEventListener('keydown', key, true);
    return () => window.removeEventListener('keydown', key, true);
  }, []);

  // Gợi ý cho người mới / việc cần làm ngay.
  const ordersReady = g.orders.filter((o) => orderReady(g, o)).length;
  const ordersLeft = g.orders.filter((o) => !o.done).length;
  // Sang ngày mà server chưa làm mới (đang ở trong vườn qua 0 giờ): xin bảng đơn mới một lần.
  const staleOrders = cat.rules.orders != null && g.orders_day !== orderDay(cat, now);
  const askedDay = useRef(-1);
  useEffect(() => {
    if (!staleOrders || askedDay.current === orderDay(cat, now)) return;
    askedDay.current = orderDay(cat, now);
    void world.intent('garden.orders', {});
  }, [staleOrders]);

  const hint = useMemo(() => {
    let thirsty = 0;
    let ripe = 0;
    let pest = 0;
    let empty = 0;
    for (const c of g.cells) {
      const v = view(cat, c, now);
      if (v.stage === 'empty') empty++;
      else if (v.pest) pest++;
      else if (v.ripe) ripe++;
      else if (v.thirsty) thirsty++;
    }
    const all = g.level >= tendLevel ? ' Hoặc bấm Chăm vườn.' : '';
    if (pest) return `Sâu ở ${pest} chậu: chạm để bắt, để tới lúc thu sẽ mất ${cat.rules.pest_yield_cut_pct ?? 0}%.${all}`;
    if (ripe) return `${ripe} cây đã chín: chạm để thu hoạch.${all}`;
    if (thirsty) return `${thirsty} cây đang khát (bong bóng giọt nước): chạm để tưới.${all}`;
    if (ordersReady) return `Đủ hàng cho ${ordersReady} đơn: xem Bảng đơn để giao.`;
    if (empty === g.cells.length && seedsOwned > 0) return 'Chọn một chậu trống.';
    if (empty === g.cells.length) return 'Mở Giỏ hạt để mua hạt, rồi chọn một chậu trống.';
    return '';
  }, [g, now]);

  return (
    <div class={`garden-screen${opening ? ' opening' : ''}`} data-testid="garden">
      <div class="garden-stage" ref={host} onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onWheel={(e) => sceneRef.current?.scrollBy(e.deltaY, e.deltaX)} />
      {!ready && <div class="garden-loading">Đang xuống Căn Mạch…</div>}
      {opening && <RootsTransition />}

      <header class="garden-top">
        <button class="btn g-back" data-testid="garden-leave" onClick={() => void world.leaveGarden()} title="Về Quảng Trường">
          <b>Lên<i class="long"> giếng</i></b>
        </button>
        <div class="g-title">
          <b>Căn Mạch Linh Viên</b>
          <small>
            Tầng {tierView}, {zoneOf(tierView) === 'shallow' ? 'Đất Nông' : zoneOf(tierView) === 'deep' ? 'Rễ Cổ Thụ' : 'Linh Mạch Sâu'}
          </small>
        </div>
        <div class="g-level" data-testid="garden-level" title={need ? `${g.xp}/${need} EXP` : 'Cấp tối đa'}>
          <span class="g-lv">Vườn {g.level}</span>
          <span class="g-xp">
            <i style={{ width: `${need ? Math.min(100, (g.xp * 100) / need) : 100}%` }} />
          </span>
          <small>{need ? `${g.xp}/${need}` : 'Tối đa'}</small>
        </div>
        <div class={`g-gold${ch.gold <= 0 ? ' broke' : ''}`} data-testid="garden-gold">
          <span aria-hidden="true">◈</span> {ch.gold.toLocaleString('vi-VN')}
        </div>
      </header>

      <nav class="garden-side">
        <button class={`g-side${sheet === 'seeds' ? ' on' : ''}`} data-testid="garden-seeds" onClick={() => setSheet(sheet === 'seeds' ? 'none' : 'seeds')}>
          <Icon id="seed-bag-H" size={34} />
          <span>Giỏ hạt</span>
          {seedsOwned > 0 && <em>{seedsOwned}</em>}
        </button>
        {tendOn && (
          <button
            class={`g-side${g.level < tendLevel ? ' locked' : care > 0 ? ' ready' : ''}`}
            data-testid="garden-tend"
            title={g.level < tendLevel ? `Mở ở cấp vườn ${tendLevel}` : 'Bắt sâu, thu hoạch, tưới và gieo lại hạt vừa dùng ở mọi tầng'}
            onClick={() => void tend()}
          >
            {OPTIONAL_ART.has('icon-tend') ? <img class="g-icon" src={gardenImg('icon-tend', true).src} width={34} height={34} alt="" /> : <Icon id="tool-watering-can" size={34} />}
            <span>{g.level < tendLevel ? `Cấp ${tendLevel}` : 'Chăm vườn'}</span>
            {g.level >= tendLevel && care > 0 && <em>{care}</em>}
          </button>
        )}
        {cat.rules.orders && (
          <button class={`g-side${sheet === 'orders' ? ' on' : ''}${ordersReady > 0 ? ' ready' : ''}`} data-testid="garden-orders" onClick={() => setSheet(sheet === 'orders' ? 'none' : 'orders')}>
            <Icon id="produce-T" size={34} />
            <span>Bảng đơn</span>
            {ordersReady > 0 ? <em>{ordersReady}</em> : ordersLeft > 0 && <em class="soft">{ordersLeft}</em>}
          </button>
        )}
        <button class={`g-side${sheet === 'store' ? ' on' : ''}`} data-testid="garden-store" onClick={() => setSheet(sheet === 'store' ? 'none' : 'store')}>
          <Icon id="produce-D" size={34} />
          <span>Nhà kho</span>
          {produceOwned > 0 && <em>{produceOwned}</em>}
        </button>
        <button class={`g-side${sheet === 'book' ? ' on' : ''}`} data-testid="garden-book" onClick={() => setSheet(sheet === 'book' ? 'none' : 'book')}>
          <Icon id="tool-glove" size={34} />
          <span><i class="lab-long">Sổ linh thảo</i><i class="lab-short">Sổ cây</i></span>
          <em class="soft">{Object.keys(g.book).length}/{cat.crop_order.length}</em>
        </button>
        {nextTier && (
          <button class={`g-side${sheet === 'tiers' ? ' on' : ''}${g.level >= nextTier.unlock_level ? ' ready' : ''}`} data-testid="garden-tiers" onClick={() => setSheet(sheet === 'tiers' ? 'none' : 'tiers')}>
            <Icon id="tool-shovel" size={34} />
            <span>Đào sâu</span>
          </button>
        )}
        <div class="g-tiernav">
          <button aria-label="Tầng trên" onClick={() => sceneRef.current?.scrollToTier(tierView - 1)}>▲</button>
          <button aria-label="Tầng dưới" onClick={() => sceneRef.current?.scrollToTier(tierView + 1)}>▼</button>
        </div>
      </nav>

      {hint && sheet === 'none' && selected < 0 && (
        <div class="garden-hint" key={hint}>
          {hint}
        </div>
      )}

      {sel && selView && sheet === 'none' && (
        <SlotPanel
          cat={cat}
          g={g}
          gold={ch.gold}
          index={selected}
          tier={selTier}
          slot={selSlot}
          now={now}
          onClose={() => setSelected(-1)}
          onAct={(a) => void act(selected, a)}
          onPick={() => setSheet('seeds')}
          onUpgrade={() =>
            void send(selected, 'garden.upgrade_pot', { tier: selTier, slot: selSlot }).then((ok) => ok && gardenImg(nextPot(cat, sel.pot)?.id ?? ''))
          }
          onSkin={(pot) => void send(selected, 'garden.set_pot', { tier: selTier, slot: selSlot, pot_id: pot }).then((ok) => ok && sceneRef.current?.playUpgrade(selected))}
        />
      )}

      {sheet === 'seeds' && (
        <SeedSheet
          cat={cat}
          g={g}
          gold={ch.gold}
          now={now}
          canPlant={sel ? view(cat, sel, now).stage === 'empty' : false}
          onClose={() => setSheet('none')}
          onBuy={(id, n) => void world.intent('garden.buy_seed', { crop_id: id, quantity: n }).then((ok) => ok && sfx('coin'))}
          onPlant={(id) => {
            const target = sel && view(cat, sel, now).stage === 'empty' ? selected : g.cells.findIndex((c) => !c.crop);
            setSheet('none');
            if (target < 0) return toast('Không còn chậu trống');
            setSelected(target);
            void plant(target, id);
          }}
        />
      )}
      {sheet === 'store' && (
        <StoreSheet
          cat={cat}
          g={g}
          onClose={() => setSheet('none')}
          onSell={(id, n) => void world.intent('garden.sell', { crop_id: id, quantity: n }).then((ok) => ok && sfx('coin'))}
          onSellAll={async (items) => {
            for (const [id, n] of items) if (!(await world.intent('garden.sell', { crop_id: id, quantity: n }))) break;
            sfx('coin');
          }}
        />
      )}
      {sheet === 'book' && <BookSheet cat={cat} g={g} onClose={() => setSheet('none')} />}
      {sheet === 'orders' && (
        <OrdersSheet cat={cat} g={g} now={now} onClose={() => setSheet('none')} onDeliver={(slot) => void world.intent('garden.deliver', { slot })} />
      )}
      {sheet === 'tiers' && nextTier && (
        <TierSheet
          cat={cat}
          g={g}
          gold={ch.gold}
          onClose={() => setSheet('none')}
          onOpen={() =>
            void world.intent('garden.unlock_tier', {}).then((ok) => {
              if (!ok) return;
              setSheet('none');
              window.setTimeout(() => sceneRef.current?.scrollToTier(g.tiers + 1), 250);
            })
          }
        />
      )}
    </div>
  );
}

/** Chuyển cảnh rễ khép rồi mở khi xuống vườn (gd-transition-roots, 8 khung 960×540). */
