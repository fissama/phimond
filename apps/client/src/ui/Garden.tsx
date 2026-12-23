import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { Character, GardenCatalog, GardenCrop, GardenOrder, GardenState, IntentMap, IntentOp } from '@phimond/protocol';
import type { GameWorld } from '../game/world.ts';
import { assetUrl } from '../assetUrl.ts';
import { DROP_ORDER, GARDEN_CORE, OPTIONAL_ART, gardenImg, iconStyle, preloadGarden } from '../garden/art.ts';
import { installGardenSkin } from '../garden/skin.ts';
import {
  cellIndex,
  cropsFor,
  fmtDuration,
  levelNeed,
  msToNextOrders,
  needsCare,
  nextPot,
  orderDay,
  orderReady,
  potsOfGrade,
  reservedForOrders,
  selfWatering,
  tapAction,
  view,
  zoneOf,
} from '../garden/model.ts';
import { GardenScene } from '../garden/scene.ts';
import { toast } from '../state/ui.ts';
import { sfx } from './sound.ts';

/**
 * Màn Căn Mạch Linh Viên (hiện khi character.garden.inside). Chạm một ô làm việc hiển nhiên: chín → thu, khát → tưới,
 * sâu → bắt, trống → gieo hạt vừa dùng (chưa có thì mở túi hạt). Bảng dưới cho thao tác chi tiết. Nút "Lên mặt đất"
 * (hoặc Esc khi không có bảng mở) rời vườn, server đưa về Quảng Trường.
 */

type Sheet = 'none' | 'seeds' | 'store' | 'book' | 'tiers' | 'orders';
const LAST_SEED_KEY = 'phimond.garden.lastSeed';
const FAMILY_ICON: Record<string, string> = { H: 'H', F: 'F', D: 'D', R: 'R', N: 'N', T: 'T' };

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

/** Thứ tự ô trong crop-thumbs.png (= thứ tự roster, tools/garden/install_garden_art.py). */
let thumbOrder: string[] = [];
const THUMB = 160;

/** Ảnh cây (khung chín, đặt đáy ô) từ tấm ảnh thu nhỏ gom 60 cây: một lần tải cho túi hạt/kho/sách. */
function CropArt({ id, size = 64, dark = false }: { id: string; size?: number; dark?: boolean }) {
  const i = Math.max(0, thumbOrder.indexOf(id));
  const k = size / THUMB;
  return (
    <i
      class={`g-crop-art${dark ? ' dark' : ''}`}
      aria-hidden="true"
      style={{
        width: `${size}px`,
        height: `${size}px`,
        backgroundImage: `url(${assetUrl('hd2d/garden/crop-thumbs.png')})`,
        backgroundSize: `${10 * THUMB * k}px ${6 * THUMB * k}px`,
        backgroundPosition: `${-(i % 10) * THUMB * k}px ${-Math.floor(i / 10) * THUMB * k}px`,
      }}
    />
  );
}

function Icon({ id, size = 28 }: { id: string; size?: number }) {
  return <i class="g-icon" aria-hidden="true" style={iconStyle(id, size)} />;
}

function DropArt({ id, size = 32 }: { id: string; size?: number }) {
  const i = Math.max(0, DROP_ORDER.indexOf(id));
  const k = size / 32;
  return (
    <i
      class="g-icon"
      aria-hidden="true"
      style={{
        width: `${size}px`,
        height: `${size}px`,
        backgroundImage: `url(${assetUrl('hd2d/garden/bug-drop-icon.png')})`,
        backgroundSize: `${192 * k}px ${32 * k}px`,
        backgroundPosition: `${-i * 32 * k}px 0`,
        imageRendering: 'pixelated',
      }}
    />
  );
}

export function GardenScreen({ world, ch }: { world: GameWorld; ch: Character }) {
  const cat = world.content.cat.garden as GardenCatalog;
  thumbOrder = cat.crop_order;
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
    if (ordersReady) return `Đủ hàng giao ${ordersReady} đơn: mở Đơn hàng để nhận EXP vườn.`;
    if (empty === g.cells.length && seedsOwned > 0) return 'Chạm vào một chậu trống để gieo hạt.';
    if (empty === g.cells.length) return 'Mở Túi hạt để mua hạt giống, rồi chạm chậu trống để gieo.';
    return '';
  }, [g, now]);

  return (
    <div class={`garden-screen${opening ? ' opening' : ''}`} data-testid="garden">
      <div class="garden-stage" ref={host} onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onWheel={(e) => sceneRef.current?.scrollBy(e.deltaY, e.deltaX)} />
      {!ready && <div class="garden-loading">Đang xuống Căn Mạch…</div>}
      {opening && <RootsTransition />}

      <header class="garden-top">
        <button class="btn g-back" data-testid="garden-leave" onClick={() => void world.leaveGarden()} title="Về Quảng Trường">
          <span aria-hidden="true">⬆</span> <b>Lên<i class="long"> mặt đất</i></b>
        </button>
        <div class="g-title">
          <b>Căn Mạch Linh Viên</b>
          <small>
            Tầng {tierView} · {zoneOf(tierView) === 'shallow' ? 'Đất Nông' : zoneOf(tierView) === 'deep' ? 'Rễ Cổ Thụ' : 'Linh Mạch Sâu'}
          </small>
        </div>
        <div class="g-level" data-testid="garden-level" title={need ? `${g.xp}/${need} EXP` : 'Cấp tối đa'}>
          <span class="g-lv">Vườn {g.level}</span>
          <span class="g-xp">
            <i style={{ width: `${need ? Math.min(100, (g.xp * 100) / need) : 100}%` }} />
          </span>
          <small>{need ? `${g.xp}/${need}` : 'Tối đa'}</small>
        </div>
        <div class="g-gold" data-testid="garden-gold">
          <span aria-hidden="true">◈</span> {ch.gold.toLocaleString('vi-VN')}
        </div>
      </header>

      <nav class="garden-side">
        <button class={`g-side${sheet === 'seeds' ? ' on' : ''}`} data-testid="garden-seeds" onClick={() => setSheet(sheet === 'seeds' ? 'none' : 'seeds')}>
          <Icon id="seed-bag-H" size={34} />
          <span>Túi hạt</span>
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
            <span>Đơn hàng</span>
            {ordersReady > 0 ? <em>{ordersReady}</em> : ordersLeft > 0 && <em class="soft">{ordersLeft}</em>}
          </button>
        )}
        <button class={`g-side${sheet === 'store' ? ' on' : ''}`} data-testid="garden-store" onClick={() => setSheet(sheet === 'store' ? 'none' : 'store')}>
          <Icon id="produce-D" size={34} />
          <span>Kho</span>
          {produceOwned > 0 && <em>{produceOwned}</em>}
        </button>
        <button class={`g-side${sheet === 'book' ? ' on' : ''}`} data-testid="garden-book" onClick={() => setSheet(sheet === 'book' ? 'none' : 'book')}>
          <Icon id="tool-glove" size={34} />
          <span>Sách</span>
          <em class="soft">{Object.keys(g.book).length}/{cat.crop_order.length}</em>
        </button>
        {nextTier && (
          <button class={`g-side${sheet === 'tiers' ? ' on' : ''}${g.level >= nextTier.unlock_level ? ' ready' : ''}`} data-testid="garden-tiers" onClick={() => setSheet(sheet === 'tiers' ? 'none' : 'tiers')}>
            <Icon id="tool-shovel" size={34} />
            <span>Mở tầng</span>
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
function RootsTransition() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const cv = ref.current!;
    const ctx = cv.getContext('2d')!;
    const im = gardenImg('gd-transition-roots');
    const t0 = performance.now();
    let raf = 0;
    const draw = () => {
      const t = (performance.now() - t0) / 1000;
      // 0–0.5 s: rễ khép (khung 0→7); 0.5–1.0 s: mở lại (7→0).
      const f = t < 0.5 ? Math.floor(t * 16) : Math.max(0, 7 - Math.floor((t - 0.5) * 16));
      ctx.clearRect(0, 0, 960, 540);
      ctx.imageSmoothingEnabled = false;
      if (im.complete && im.naturalWidth > 0) ctx.drawImage(im, Math.min(7, f) * 960, 0, 960, 540, 0, 0, 960, 540);
      else {
        ctx.fillStyle = `rgba(10,7,5,${t < 0.5 ? t * 2 : Math.max(0, 2 - t * 2)})`;
        ctx.fillRect(0, 0, 960, 540);
      }
      if (t < 1.05) raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, []);
  return <canvas class="garden-roots" ref={ref} width={960} height={540} aria-hidden="true" />;
}

function SlotPanel(p: {
  cat: GardenCatalog;
  g: GardenState;
  gold: number;
  index: number;
  tier: number;
  slot: number;
  now: number;
  onClose: () => void;
  onAct: (a: 'water' | 'harvest' | 'pest') => void;
  onPick: () => void;
  onUpgrade: () => void;
  onSkin: (pot: string) => void;
}) {
  const cell = p.g.cells[p.index]!;
  const v = view(p.cat, cell, p.now);
  const crop = cell.crop ? p.cat.crops[cell.crop] : undefined;
  const pot = p.cat.pots[cell.pot]!;
  const up = nextPot(p.cat, cell.pot);
  const skins = potsOfGrade(p.cat, pot.grade).filter((x) => x.id !== pot.id);
  const mut = cell.mutation > 0 ? p.cat.rules.mutations[cell.mutation - 1] : undefined;
  const pest = cell.pest ? p.cat.rules.pests.find((x) => x.id === cell.pest) : undefined;
  const stageName = { empty: 'Chậu trống', seed: 'Hạt đang nảy mầm', sprout: 'Mầm non', grow: 'Đang lớn', sparkle: 'Sắp chín', ripe: 'Đã chín' }[v.stage];
  return (
    <section class="garden-panel" data-testid="garden-panel">
      <button class="g-x" aria-label="Đóng" onClick={p.onClose}>
        ✕
      </button>
      <div class="g-panel-head">
        {crop ? <CropArt id={crop.id} size={84} /> : <Icon id="tool-shovel" size={56} />}
        <div class="g-panel-txt">
          <b>
            {crop ? crop.name : 'Chậu trống'}
            {mut && <span class={`g-mut m${mut.level}`}>✦ {mut.name}</span>}
          </b>
          <small>
            Tầng {p.tier} · Chậu {p.slot} · {pot.name} (hạng {pot.grade}
            {pot.grow_cut_pct ? `, chín nhanh ${pot.grow_cut_pct}%` : ''}
            {pot.mutation_bonus_pct ? `, biến dị +${pot.mutation_bonus_pct}%` : ''})
          </small>
          {crop && (
            <>
              <div class="g-prog" aria-label={`Tiến độ ${v.pct}%`}>
                <i class={v.ripe ? 'ripe' : v.thirsty || v.pest ? 'stop' : ''} style={{ width: `${v.pct}%` }} />
                <span>
                  {stageName} · {v.pct}%
                </span>
              </div>
              <small class={v.thirsty || v.pest ? 'warn' : ''}>
                {v.ripe
                  ? `Thu được ${crop.yield_min}–${crop.yield_max}${mut ? ` ×${mut.yield_mul}` : ''} ${crop.name}`
                  : v.pest
                    ? `${pest?.name ?? 'Sâu'} đang cắn cây: cây ngừng lớn tới khi bắt sâu`
                    : v.thirsty
                      ? `Đất khô, cây ngừng lớn. Còn ${fmtDuration(v.remainingMs)} nếu được tưới`
                      : `Chín sau ${fmtDuration(v.remainingMs)}`}
              </small>
            </>
          )}
          {!crop && <small>Chạm "Gieo hạt" để chọn hạt giống.</small>}
        </div>
      </div>
      <div class="g-actions">
        {!crop && (
          <button class="btn primary" onClick={p.onPick}>
            Gieo hạt
          </button>
        )}
        {crop && v.pest && (
          <button class="btn primary" onClick={() => p.onAct('pest')}>
            Bắt sâu
          </button>
        )}
        {crop && v.ripe && (
          <button class="btn primary" onClick={() => p.onAct('harvest')}>
            Thu hoạch
          </button>
        )}
        {crop && !v.ripe && !v.pest && (
          <button class={`btn${v.thirsty ? ' primary' : ''}`} onClick={() => p.onAct('water')}>
            {v.thirsty ? 'Tưới nước' : 'Tưới thêm'}
          </button>
        )}
        {up && (
          <button
            class="btn"
            disabled={p.g.level < up.unlock_level || p.gold < up.upgrade_cost}
            title={p.g.level < up.unlock_level ? `Cần cấp vườn ${up.unlock_level}` : ''}
            onClick={p.onUpgrade}
          >
            Nâng chậu hạng {up.grade} · {up.upgrade_cost.toLocaleString('vi-VN')} ◈{p.g.level < up.unlock_level ? ` (cấp ${up.unlock_level})` : ''}
          </button>
        )}
        {skins.map((s) => (
          <button key={s.id} class="btn small" onClick={() => p.onSkin(s.id)}>
            Đổi sang {s.name}
          </button>
        ))}
      </div>
    </section>
  );
}

function SeedSheet(p: {
  cat: GardenCatalog;
  g: GardenState;
  gold: number;
  canPlant: boolean;
  onClose: () => void;
  onBuy: (id: string, n: number) => void;
  onPlant: (id: string) => void;
}) {
  const list = cropsFor(p.cat, p.g);
  const firstLocked = list.findIndex((x) => !x.unlocked);
  const shown = firstLocked < 0 ? list : list.slice(0, firstLocked + 3);
  return (
    <Sheet title="Túi hạt giống" onClose={p.onClose} testid="garden-seed-sheet">
      <p class="g-note">
        Hạt mở theo cấp vườn. Chạm <b>Gieo</b> để trồng vào chậu trống{p.canPlant ? ' đang chọn' : ' đầu tiên'}. Cây ngắn hợp lúc chơi nhiều, cây dài hợp lúc vắng nhà.
      </p>
      <div class="g-cards">
        {shown.map(({ crop, unlocked }) => (
          <SeedCard key={crop.id} crop={crop} selfWater={selfWatering(p.cat, crop.grow_s * 1000)} unlocked={unlocked} owned={p.g.seeds[crop.id] ?? 0} gold={p.gold} onBuy={p.onBuy} onPlant={p.onPlant} />
        ))}
      </div>
    </Sheet>
  );
}

function SeedCard({ crop, selfWater, unlocked, owned, gold, onBuy, onPlant }: { crop: GardenCrop; selfWater: boolean; unlocked: boolean; owned: number; gold: number; onBuy: (id: string, n: number) => void; onPlant: (id: string) => void }) {
  return (
    <div class={`g-card${unlocked ? '' : ' locked'}`} data-testid={`seed-${crop.id}`}>
      <div class="g-card-art">
        <CropArt id={crop.id} size={80} dark={!unlocked} />
        <Icon id={`seed-bag-${FAMILY_ICON[crop.family] ?? 'H'}`} size={22} />
      </div>
      <b>{unlocked ? crop.name : '???'}</b>
      <small>
        {unlocked
          ? `Chín ${fmtDuration(crop.grow_s * 1000)}${selfWater ? ' (không cần tưới)' : ''} · thu ${crop.yield_min}–${crop.yield_max} × ${crop.sell_price}◈ · ${crop.exp} EXP`
          : `Mở ở cấp vườn ${crop.unlock_level}`}
      </small>
      {unlocked && (
        <div class="g-card-act">
          <span class="g-owned">
            Có {owned}
            <small>{crop.seed_price}◈/hạt</small>
          </span>
          {owned > 0 && (
            <button class="btn small primary" onClick={() => onPlant(crop.id)}>
              Gieo
            </button>
          )}
          <div class="g-card-buy">
            {[1, 5, 10].map((n) => (
              <button key={n} class="btn small" disabled={gold < crop.seed_price * n} onClick={() => onBuy(crop.id, n)} title={`Mua ${n} hạt: ${crop.seed_price * n} vàng`}>
                +{n}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function StoreSheet({ cat, g, onClose, onSell, onSellAll }: { cat: GardenCatalog; g: GardenState; onClose: () => void; onSell: (id: string, n: number) => void; onSellAll: (items: [string, number][]) => void }) {
  const produce = cat.crop_order.filter((id) => (g.produce[id] ?? 0) > 0);
  const drops = cat.rules.pests.filter((p) => (g.drops[p.drop] ?? 0) > 0);
  // "Bán hết kho" chừa lại hàng cho đơn chưa giao; bán từng dòng vẫn bán được hết.
  const keep = reservedForOrders(g);
  const spare = (id: string) => Math.max(0, (g.produce[id] ?? 0) - (keep[id] ?? 0));
  const total = produce.reduce((s, id) => s + spare(id) * (cat.crops[id]?.sell_price ?? 0), 0) + drops.reduce((s, p) => s + (g.drops[p.drop] ?? 0) * p.drop_price, 0);
  const kept = produce.some((id) => (keep[id] ?? 0) > 0);
  return (
    <Sheet title="Kho nông sản" onClose={onClose} testid="garden-store-sheet">
      {produce.length === 0 && drops.length === 0 && <p class="g-note">Kho trống. Thu hoạch cây chín hoặc bắt sâu để có hàng bán.</p>}
      {(produce.length > 0 || drops.length > 0) && (
        <div class="g-store-head">
          <p class="g-note">
            {kept ? 'Phần dư' : 'Tổng giá trị'}: <b>{total.toLocaleString('vi-VN')} ◈</b>
          </p>
          <button
            class="btn primary"
            data-testid="garden-sell-all"
            disabled={total === 0}
            onClick={() =>
              onSellAll([...produce.filter((id) => spare(id) > 0).map((id) => [id, spare(id)] as [string, number]), ...drops.map((p) => [p.drop, g.drops[p.drop] ?? 0] as [string, number])])
            }
          >
            {kept ? 'Bán phần dư (chừa hàng cho đơn)' : 'Bán hết kho'} · {total.toLocaleString('vi-VN')} ◈
          </button>
          {kept && (
            <button
              class="btn small"
              data-testid="garden-sell-everything"
              onClick={() => onSellAll([...produce.map((id) => [id, g.produce[id] ?? 0] as [string, number]), ...drops.map((p) => [p.drop, g.drops[p.drop] ?? 0] as [string, number])])}
            >
              Bán cả hàng giữ cho đơn
            </button>
          )}
        </div>
      )}
      <div class="g-rows">
        {produce.map((id) => {
          const cr = cat.crops[id]!;
          const n = g.produce[id] ?? 0;
          return (
            <div class="g-row" key={id}>
              <CropArt id={id} size={44} />
              <span>
                <b>{cr.name}</b> ×{n}
                <small>
                  {cr.sell_price} ◈ mỗi cái{(keep[id] ?? 0) > 0 ? ` · đơn cần ${keep[id]}` : ''}
                </small>
              </span>
              <button class="btn small" onClick={() => onSell(id, 1)}>
                Bán 1
              </button>
              <button class="btn small primary" onClick={() => onSell(id, n)}>
                Bán hết · {n * cr.sell_price}◈
              </button>
            </div>
          );
        })}
        {drops.map((p) => {
          const n = g.drops[p.drop] ?? 0;
          return (
            <div class="g-row" key={p.drop}>
              <DropArt id={p.drop} size={40} />
              <span>
                <b>{p.drop_name}</b> ×{n}
                <small>Từ {p.name} · {p.drop_price} ◈</small>
              </span>
              <button class="btn small primary" onClick={() => onSell(p.drop, n)}>
                Bán hết · {n * p.drop_price}◈
              </button>
            </div>
          );
        })}
      </div>
    </Sheet>
  );
}

function OrdersSheet({ cat, g, now, onClose, onDeliver }: { cat: GardenCatalog; g: GardenState; now: number; onClose: () => void; onDeliver: (slot: number) => void }) {
  const done = g.orders.filter((o) => o.done).length;
  return (
    <Sheet title={`Đơn hàng · ${done}/${g.orders.length}`} onClose={onClose} testid="garden-orders-sheet">
      <p class="g-note">Giao nông sản để nhận EXP vườn (và ít vàng). Đơn mới sau {fmtDuration(msToNextOrders(cat, now))}.</p>
      <div class="g-rows">
        {g.orders.map((ord: GardenOrder, i) => {
          const ready = orderReady(g, ord);
          return (
            <div class={`g-order${ord.done ? ' done' : ready ? ' ready' : ''}`} key={i} data-testid={`garden-order-${i + 1}`}>
              <div class="g-order-items">
                {ord.items.map((it) => {
                  const have = g.produce[it.crop] ?? 0;
                  return (
                    <span class={`g-order-item${have >= it.qty || ord.done ? ' ok' : ''}`} key={it.crop} title={cat.crops[it.crop]?.name}>
                      <CropArt id={it.crop} size={40} />
                      <small>
                        {cat.crops[it.crop]?.name}
                        <b>{ord.done ? it.qty : `${Math.min(have, it.qty)}/${it.qty}`}</b>
                      </small>
                    </span>
                  );
                })}
              </div>
              <span class="g-order-reward">
                +{ord.exp} EXP vườn
                <small>+{ord.gold} ◈</small>
                {ord.seed_qty > 0 && ord.seed && <small>+{ord.seed_qty} hạt {cat.crops[ord.seed]?.name}</small>}
                {ord.crystals > 0 && <small>+{ord.crystals} Tinh Thạch</small>}
              </span>
              {ord.done ? (
                <span class="g-order-done">✓ Đã giao</span>
              ) : (
                <button class={`btn small${ready ? ' primary' : ''}`} disabled={!ready} data-testid={`garden-deliver-${i + 1}`} onClick={() => onDeliver(i + 1)}>
                  Giao
                </button>
              )}
            </div>
          );
        })}
      </div>
    </Sheet>
  );
}

function BookSheet({ cat, g, onClose }: { cat: GardenCatalog; g: GardenState; onClose: () => void }) {
  const known = Object.keys(g.book).length;
  return (
    <Sheet title={`Sách Linh Thảo · ${known}/${cat.crop_order.length}`} onClose={onClose} testid="garden-book-sheet">
      <p class="g-note">Thu hoạch lần đầu một loại cây để ghi vào sách.</p>
      <div class="g-book">
        {cat.crop_order.map((id) => {
          const cr = cat.crops[id]!;
          const n = g.book[id] ?? 0;
          return (
            <div class={`g-book-it${n ? '' : ' unknown'}`} key={id} title={n ? `${cr.full_name || cr.name}: đã thu ${n} lần` : `Mở ở cấp vườn ${cr.unlock_level}`}>
              <CropArt id={id} size={72} dark={!n} />
              <small>{n ? cr.name : `Lv ${cr.unlock_level}`}</small>
              {n > 0 && <em>{n}</em>}
            </div>
          );
        })}
      </div>
    </Sheet>
  );
}

function TierSheet({ cat, g, gold, onClose, onOpen }: { cat: GardenCatalog; g: GardenState; gold: number; onClose: () => void; onOpen: () => void }) {
  const next = cat.rules.tiers[g.tiers]!;
  const zone = zoneOf(next.tier);
  const okLv = g.level >= next.unlock_level;
  const okGold = gold >= next.unlock_cost;
  return (
    <Sheet title={next.sealed ? `Cổng phong ấn · Tầng ${next.tier}` : `Mở tầng ${next.tier}`} onClose={onClose} testid="garden-tier-sheet">
      <p class="g-note">
        {next.sealed
          ? 'Tầng cuối nằm sau cổng phong ấn của Linh Mạch. Phá ấn để có thêm 10 chậu sâu nhất.'
          : `Đào sâu thêm một tầng: thêm 10 chậu${zone === 'deep' ? ', bước vào vùng Rễ Cổ Thụ' : zone === 'abyss' ? ', bước vào vùng Linh Mạch Sâu' : ''}. Tầng sâu hơn gặp sâu bọ hiếm hơn.`}
      </p>
      <ul class="g-req">
        <li class={okLv ? 'ok' : 'no'}>Cấp vườn {next.unlock_level} (đang {g.level})</li>
        <li class={okGold ? 'ok' : 'no'}>
          {next.unlock_cost.toLocaleString('vi-VN')} ◈ (có {gold.toLocaleString('vi-VN')})
        </li>
      </ul>
      <button class="btn primary" disabled={!okLv || !okGold} onClick={onOpen} data-testid="garden-tier-open">
        {next.sealed ? 'Phá ấn' : `Mở tầng ${next.tier}`}
      </button>
    </Sheet>
  );
}

function Sheet({ title, onClose, children, testid }: { title: string; onClose: () => void; children: preact.ComponentChildren; testid: string }) {
  return (
    <section class="garden-sheet" data-testid={testid} role="dialog" aria-label={title}>
      <header>
        <b>{title}</b>
        <button class="g-x" aria-label="Đóng" onClick={onClose}>
          ✕
        </button>
      </header>
      <div class="garden-sheet-body">{children}</div>
    </section>
  );
}
