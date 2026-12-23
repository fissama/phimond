import { useEffect, useRef, useState } from 'preact/hooks';
import type { Character, GearItem } from '@phimond/protocol';
import type { GameWorld } from '../game/world.ts';
import { viName } from '../game/content.ts';
import { SLOT_VI, bagGear, betterForPets, gearIconId, gearLabel, mergedLineTexts } from '../game/gear.ts';
import { ITEM_KIND_VI, ItemName, RARITY_VI, lowerFirst, SlotQty, itemDef, itemDesc, itemIcon, num } from './items.tsx';
import { GearFacts, petStarOf } from './GearParts.tsx';
import { EggInBag, EggRow, eggIcon, eggName } from './Eggs.tsx';
import { DetailHead, Row, Screen } from './Screen.tsx';
import { PetPortrait } from './PetArt.tsx';
import { iconFor } from './skin.ts';
import { partyOf } from '../game/party.ts';
import { useBack } from './useBack.ts';

/** Nhóm lọc trong túi; thứ tự nhóm cũng là thứ tự xếp. */
const BAG_TABS: { id: string; label: string; kinds: string[] | null }[] = [
  { id: 'all', label: 'Tất cả', kinds: null },
  { id: 'use', label: 'Tiêu hao', kinds: ['heal', 'mp', 'cure', 'revive'] },
  { id: 'seal', label: 'Phù bắt', kinds: ['capture'] },
  { id: 'mat', label: 'Nguyên liệu', kinds: ['breeding', 'blessing', 'forge_material', 'equip_enhance', 'special_material', 'reroll'] },
  { id: 'bp', label: 'Bản vẽ', kinds: ['blueprint'] },
  { id: 'gear', label: 'Trang bị', kinds: [] },
  { id: 'egg', label: 'Trứng', kinds: [] },
  { id: 'etc', label: 'Khác', kinds: [] },
];
const tabOf = (kind: string) => BAG_TABS.find((t) => t.kinds?.includes(kind))?.id ?? 'etc';

const MAX_DOTS = 8;

/** P20: bản vẽ trùng — không học được nữa, giữ lại để bán. */
const KNOWN_RECIPE = 'known';
type Sort = 'kind' | 'rarity' | 'name';
type View = 'list' | 'grid';
const SORT_VI: Record<Sort, string> = { kind: 'Loại', rarity: 'Độ hiếm', name: 'Tên' };
const stored = <T extends string>(key: string, ok: readonly T[], def: T): T => {
  try {
    const v = localStorage.getItem(key) as T | null;
    return v && ok.includes(v) ? v : def;
  } catch {
    return def;
  }
};
const store = (key: string, v: string) => {
  try {
    localStorage.setItem(key, v);
  } catch {
    /* trình duyệt chặn lưu: chỉ đổi trong phiên */
  }
};

/**
 * Túi đồ: danh sách có tên và số lượng (mặc định) hoặc lưới ô, chi tiết + thao tác ở bên phải.
 * Sức chứa vẫn tính theo ô như server (một chồng vượt giới hạn chiếm nhiều ô, mỗi trang bị một ô).
 */
export function Bag({ world, ch }: { world: GameWorld; ch: Character }) {
  const [tab, setTab] = useState('all');
  const [sel, setSel] = useState<string | null>(null);
  const [selGear, setSelGear] = useState<string | null>(null);
  const [selEgg, setSelEgg] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<string | null>(null);
  const [tp, setTp] = useState<string | null>(null);
  const [sortBy, setSortBy] = useState<Sort>(() => stored('phimond.bag.sort', ['kind', 'rarity', 'name'], 'kind'));
  const [view, setView] = useState<View>(() => stored('phimond.bag.view', ['list', 'grid'], 'list'));
  const seen = useSeen(ch);
  const pet = ch.pets.find((p) => p.id === ch.active_pet_id);
  const fxType = (id: string) => String(itemDef(world, id)?.use?.effect?.type ?? '');
  // Nút Dùng theo loại tác dụng (server vẫn kiểm lại). null = không có nút (đồ chỉ dùng trong trận, nguyên liệu…).
  const usable = (id: string) => {
    const it = itemDef(world, id);
    if (!it || !it.use?.contexts?.includes('field')) return null;
    const t = fxType(id);
    if (t === 'heal_hp') return !pet ? null : pet.hp < pet.max_hp ? '' : 'HP đang đầy';
    if (t === 'restore_mp') return !pet ? null : pet.mp < pet.max_mp ? '' : 'MP đang đầy';
    if (t === 'revive') return !pet ? null : pet.hp <= 0 ? '' : 'linh thú chưa gục';
    if (t === 'learn_blueprint') return ch.blueprints.includes(it.ref?.species_id ?? '') ? KNOWN_RECIPE : '';
    return '';
  };
  // P19e: Phù Truyền Tống — chọn nơi đã từng đến (trừ map hiện tại và sảnh triệu hồi chỉ vào một lần).
  const places = ((ch as unknown as { visited?: string[] }).visited ?? []).filter((m) => m !== ch.map_id && world.content.map(m) && world.content.map(m)?.kind !== 'transit_once');
  const bag = ch.bag ?? { used: 0, max: 48 };
  const order = (id: string) => BAG_TABS.findIndex((t) => t.id === tabOf(itemDef(world, id)?.kind ?? ''));
  const inTab = (id: string) => tab === 'all' || (tab !== 'gear' && tab !== 'egg' && tabOf(itemDef(world, id)?.kind ?? '') === tab);
  const items = Object.entries(ch.inventory)
    .filter(([id, n]) => n > 0 && inTab(id))
    .sort(([a], [b]) => {
      const rar = (itemDef(world, b)?.rarity ?? 1) - (itemDef(world, a)?.rarity ?? 1);
      const name = world.content.itemName(a).localeCompare(world.content.itemName(b), 'vi');
      return sortBy === 'rarity' ? rar || order(a) - order(b) || name : sortBy === 'name' ? name : order(a) - order(b) || rar || name;
    });
  // P14: trang bị trong túi (sao cao trước, rồi cấp cường hoá).
  const gears = tab === 'all' || tab === 'gear' ? bagGear(ch).sort((a, b) => b.star - a.star || b.plus - a.plus || a.slot.localeCompare(b.slot)) : [];
  // P16: trứng, sao cao trước.
  const eggs = tab === 'all' || tab === 'egg' ? [...ch.eggs].sort((a, b) => b.pet.star - a.pet.star || a.pet.name.localeCompare(b.pet.name, 'vi')) : [];
  const curEgg = eggs.find((g) => g.id === selEgg) ?? (items.length === 0 && gears.length === 0 ? eggs[0] : undefined);
  const curGear = curEgg ? undefined : (gears.find((g) => g.id === selGear) ?? (items.length === 0 ? gears[0] : undefined));
  const cur = curEgg || curGear ? null : sel && items.some(([id]) => id === sel) ? sel : (items[0]?.[0] ?? null);
  const it = cur ? itemDef(world, cur) : undefined;
  const n = cur ? (ch.inventory[cur] ?? 0) : 0;
  const u = cur ? usable(cur) : null;
  const isTp = !!cur && fxType(cur) === 'teleport';
  const why = u === null ? '' : u || (isTp && places.length === 0 ? 'chưa đến nơi nào khác' : '');
  const reset = () => (setConfirm(null), setTp(null));
  useBack(confirm !== null || tp !== null, reset);
  useFocusFirst(tp !== null);
  // Trang bị: dòng chỉ số ngay dưới tên, mũi tên xanh khi hơn món linh thú trong đội đang mặc.
  const party = partyOf(ch);
  const upFor = (g: GearItem) => (world.content.cat.gear ? betterForPets(world.content.cat.gear, ch, g, party.filter((p) => petStarOf(world, p) === g.star).map((p) => p.id)) : []);
  const freshCount = items.filter(([id, c]) => seen.isNew(id, c)).length;
  // Nhận cả loạt đồ thì chấm nào cũng đỏ là vô nghĩa: đổi thành một câu đếm.
  const dots = freshCount <= MAX_DOTS;
  const pick = (id: string) => (setSel(id), setSelGear(null), setSelEgg(null), reset(), seen.mark(id));
  const pickGear = (id: string) => (setSelGear(id), setSelEgg(null), reset());
  const pickEgg = (id: string) => (setSelEgg(id), reset());
  const nextSort = () => {
    const k: Sort = sortBy === 'kind' ? 'rarity' : sortBy === 'rarity' ? 'name' : 'kind';
    setSortBy(k);
    store('phimond.bag.sort', k);
  };
  const flip = () => {
    const v: View = view === 'list' ? 'grid' : 'list';
    setView(v);
    store('phimond.bag.view', v);
  };
  const img = (src: string | null) => (src ? <img src={src} alt="" /> : <span class="noicon">?</span>);
  const emptyText = tab === 'egg' ? 'Chưa có trứng. Bắt linh thú ngoài đồng sẽ được trứng.' : tab === 'gear' ? 'Chưa có trang bị trong túi. Rèn ở Thợ Rèn Gorun, Thương Phố.' : tab === 'all' ? 'Túi trống. Đánh quái hoặc ghé cửa hàng để có đồ.' : 'Chưa có vật phẩm nhóm này.';
  return (
    <Screen
      title="Túi đồ"
      ch={ch}
      crystals
      cls="s-bag"
      tabs={BAG_TABS.map((t) => ({ id: t.id, label: t.label, testid: `bag-tab-${t.id}`, on: tab === t.id, onClick: () => (setTab(t.id), reset()) }))}
      hints={[['↑ ↓', 'Chọn'], ['Q E', 'Đổi nhóm'], ['Enter', 'Dùng'], ['I', 'Đóng']]}
      tail={
        <>
          <button class="s-link" data-testid="bag-sort" title="Đổi cách sắp xếp" onClick={nextSort}>
            Xếp: {SORT_VI[sortBy]}
          </button>
          <button class="s-link" data-testid="bag-view" title="Đổi kiểu xem" onClick={flip}>
            {view === 'list' ? 'Lưới' : 'Danh sách'}
          </button>
          <Capacity used={bag.used} max={bag.max} />
        </>
      }
    >
      <section class="s-list">
        <EffectsLine ch={ch} />
        {!dots && <p class="s-fresh" data-testid="bag-fresh">Có {freshCount} món mới từ lần xem trước.</p>}
        {view === 'list' ? (
          <div class="s-rows two" data-testid="bag-grid">
            {items.map(([id, c]) => (
              <Row
                key={id}
                on={cur === id}
                testid={`bag-${id}`}
                icon={img(itemIcon(world, id))}
                name={world.content.itemName(id)}
                rarity={itemDef(world, id)?.rarity ?? 1}
                end={<SlotQtyAlways n={c} />}
                dot={dots && seen.isNew(id, c) ? `bag-new-${id}` : undefined}
                onClick={() => pick(id)}
              />
            ))}
            {gears.map((g) => (
              <Row key={g.id} on={curGear?.id === g.id} testid={`bag-gear-${g.id}`} icon={img(iconFor(gearIconId(g.slot, g.star)))} name={gearLabel(g)} rarity={g.star} sub={gearBrief(g)} end={<GearEnd star={g.star} up={upFor(g).length > 0} />} onClick={() => pickGear(g.id)} />
            ))}
            {eggs.map((g) => (
              <EggRow key={g.id} world={world} g={g} on={curEgg?.id === g.id} onClick={() => pickEgg(g.id)} />
            ))}
          </div>
        ) : (
          <div class="s-grid" data-testid="bag-grid">
            {items.map(([id, c]) => (
              <button key={id} data-nav="row" class={`bslot r${itemDef(world, id)?.rarity ?? 1}${cur === id ? ' on' : ''}`} data-testid={`bag-${id}`} title={world.content.itemName(id)} onClick={() => pick(id)}>
                {itemIcon(world, id) ? <img class="icon" src={itemIcon(world, id)!} alt="" /> : <span class="noicon">?</span>}
                <SlotQty n={c} />
                {dots && seen.isNew(id, c) && <i class="newdot" data-testid={`bag-new-${id}`} />}
              </button>
            ))}
            {gears.map((g) => (
              <button key={g.id} data-nav="row" class={`bslot r${g.star}${curGear?.id === g.id ? ' on' : ''}`} data-testid={`bag-gear-${g.id}`} title={gearLabel(g)} onClick={() => pickGear(g.id)}>
                {img(iconFor(gearIconId(g.slot, g.star)))}
                {g.plus > 0 && <span class="qty">+{g.plus}</span>}
              </button>
            ))}
            {eggs.map((g) => (
              <button key={g.id} data-nav="row" class={`bslot r${g.pet.star}${curEgg?.id === g.id ? ' on' : ''}`} data-testid={`egg-${g.id}`} title={eggName(g)} onClick={() => pickEgg(g.id)}>
                {img(eggIcon(world, g))}
              </button>
            ))}
            {tab === 'all' && Array.from({ length: Math.max(0, bag.max - bag.used) }, (_, i) => <span key={`e${i}`} class="bslot empty" />)}
          </div>
        )}
        {items.length === 0 && gears.length === 0 && eggs.length === 0 && <p class="s-none">{emptyText}</p>}
      </section>
      <aside class="s-detail" data-testid="bag-detail">
        {curEgg ? (
          <EggInBag key={curEgg.id} world={world} g={curEgg} />
        ) : curGear ? (
          <GearInBag key={curGear.id} world={world} ch={ch} g={curGear} />
        ) : cur && it ? (
          <>
            <div class="d-scroll">
              <DetailHead src={itemIcon(world, cur)} rarity={it.rarity ?? 1} name={<ItemName world={world} id={cur} />} sub={`${RARITY_VI[it.rarity ?? 1] ?? ''}, ${lowerFirst(ITEM_KIND_VI[it.kind] ?? 'vật phẩm')}`} />
              <p class="d-desc">{itemDesc(world, cur)}</p>
              <dl class="d-facts">
                {(it.sell_price ?? 0) > 0 && it.binding !== 'bound' && (
                  <div>
                    <dt>Bán được</dt>
                    <dd>
                      <i class="coin" />
                      {num(it.sell_price)}
                    </dd>
                  </div>
                )}
                {it.binding === 'bound' && (
                  <div>
                    <dt>Giao dịch</dt>
                    <dd>Không (đã khóa)</dd>
                  </div>
                )}
                {u !== null && pet && ['heal_hp', 'restore_mp', 'revive'].includes(fxType(cur)) && (
                  <div>
                    <dt>Dùng cho</dt>
                    <dd>
                      {viName(pet.name)}, {fxType(cur) === 'restore_mp' ? `MP ${pet.mp}/${pet.max_mp}` : `HP ${pet.hp}/${pet.max_hp}`}
                    </dd>
                  </div>
                )}
              </dl>
              {tp === cur && (
                <div class="d-picks" data-testid="teleport-places">
                  {places.map((m) => (
                    <Row key={m} act name={world.content.mapName(m)} testid={`teleport-${m}`} onClick={() => (setTp(null), void world.intent('item.use', { item_id: cur, map_id: m }))} />
                  ))}
                </div>
              )}
            </div>
            <div class="d-act">
              {why && (
                <p class="d-why" data-testid="use-why">
                  {why === KNOWN_RECIPE ? 'Bạn đã biết công thức này' : `Chưa dùng được: ${why}`}.
                </p>
              )}
              {confirm === cur ? (
                <>
                  <p class="d-why">Bỏ đi là mất hẳn.</p>
                  <button class="btn danger" data-testid={`discard-confirm-${cur}`} onClick={() => (setConfirm(null), void world.intent('item.discard', { item_id: cur, quantity: n }))}>
                    {n > 1 ? `Bỏ hết ${n}` : 'Bỏ'}
                  </button>
                  {n > 1 && (
                    <button class="btn danger" data-testid={`discard-one-${cur}`} onClick={() => (setConfirm(null), void world.intent('item.discard', { item_id: cur, quantity: 1 }))}>
                      Bỏ 1
                    </button>
                  )}
                  <button class="btn" onClick={() => setConfirm(null)}>
                    Giữ lại
                  </button>
                </>
              ) : (
                <>
                  {u !== null && (
                    <button class="btn primary" data-primary data-testid={`use-${cur}`} disabled={why !== ''} onClick={() => (isTp ? setTp(tp === cur ? null : cur) : void world.intent('item.use', { item_id: cur }))}>
                      {isTp ? 'Chọn nơi đến' : fxType(cur) === 'learn_blueprint' ? 'Học' : 'Dùng'}
                    </button>
                  )}
                  {it.discardable !== false && (
                    <button class="btn quiet" data-testid={`discard-${cur}`} onClick={() => setConfirm(cur)}>
                      Bỏ
                    </button>
                  )}
                </>
              )}
            </div>
          </>
        ) : (
          <p class="s-none">Chọn một món để xem chi tiết.</p>
        )}
      </aside>
    </Screen>
  );
}

/** "Tấn công +2 và +5%, Phép +2 và +5%": đủ để phân biệt hai món cùng tên mà không phải bấm từng món. */
const gearBrief = (g: GearItem) => [...mergedLineTexts(g.main), ...(g.subs.length ? [`${g.subs.length} dòng phụ`] : [])].join(', ');

function GearEnd({ star, up }: { star: number; up: boolean }) {
  return (
    <small class="g-end">
      {up && <i class="up" title="Hơn món linh thú trong đội đang mặc" aria-label="Hơn món đang mặc" />}
      {star}★
    </small>
  );
}

/** Mở danh sách chọn bằng bàn phím thì đưa con trỏ vào mục đầu; dùng chuột hay chạm thì để yên. */
function useFocusFirst(open: boolean) {
  useEffect(() => {
    if (open && document.activeElement?.matches(':focus-visible')) document.querySelector<HTMLElement>('.d-picks [data-nav]')?.focus();
  }, [open]);
}

/** Trong danh sách luôn ghi số lượng (kể cả 1) để cột số thẳng hàng. */
function SlotQtyAlways({ n }: { n: number }) {
  return n > 1 ? <SlotQty n={n} /> : <span class="qty">1</span>;
}

function Capacity({ used, max }: { used: number; max: number }) {
  const full = used >= max;
  return (
    <span class={`s-cap${full ? ' full' : used >= max * 0.85 ? ' near' : ''}`} data-testid="bag-slots" title={full ? 'Túi đầy: đồ mới sẽ vào hòm thư. Dùng Túi Càn Khôn để mở thêm 8 ô.' : 'Số ô đã dùng / sức chứa túi'}>
      <i>
        <b style={{ width: `${Math.min(100, (used / Math.max(1, max)) * 100)}%` }} />
      </i>
      {used}/{max} ô{full ? ', đầy' : ''}
    </span>
  );
}

/** Trang bị đang chọn trong túi: chỉ số, mặc cho linh thú đúng sao, bỏ. */
function GearInBag({ world, ch, g }: { world: GameWorld; ch: Character; g: GearItem }) {
  const [mode, setMode] = useState<'none' | 'wear' | 'drop'>('none');
  useBack(mode !== 'none', () => setMode('none'));
  useFocusFirst(mode === 'wear');
  const pets = ch.pets.filter((p) => !p.retired && !(p as { held_by_mail?: string }).held_by_mail && petStarOf(world, p) === g.star);
  return (
    <>
      <div class="d-scroll">
        <GearFacts ch={ch} g={g} />
        {mode === 'wear' && (
          <div class="d-picks" data-testid="gear-wear-pets">
            {pets.map((p) => {
              const cur = (ch.gear ?? []).find((x) => x.pet_id === p.id && x.slot === g.slot);
              return (
                <Row
                  key={p.id}
                  act
                  testid={`gear-wear-${g.id}-${p.id}`}
                  icon={<PetPortrait species={p.species_id} bust size={36} />}
                  name={viName(p.name)}
                  sub={cur ? `Thay ${gearLabel(cur)}, ${mergedLineTexts(cur.main)[0] ?? ''}` : `Ô ${(SLOT_VI[g.slot] ?? '').toLowerCase()} đang trống`}
                  end={<small>Lv {p.level}</small>}
                  onClick={() => (setMode('none'), void world.intent('gear.equip', { gear_id: g.id, pet_id: p.id }))}
                />
              );
            })}
          </div>
        )}
      </div>
      <div class="d-act">
        {mode === 'drop' ? (
          <>
            <p class="d-why">Bỏ đi là mất hẳn. Phân giải ở Thợ Rèn Gorun thì nhận lại một phần nguyên liệu.</p>
            <button class="btn danger" data-testid={`gear-discard-confirm-${g.id}`} onClick={() => void world.intent('gear.discard', { gear_id: g.id })}>
              Bỏ
            </button>
            <button class="btn" onClick={() => setMode('none')}>
              Giữ lại
            </button>
          </>
        ) : (
          <>
            {pets.length === 0 && <p class="d-why">Chưa có linh thú {g.star}★ nào để mặc món này.</p>}
            <button class="btn primary" data-primary data-testid={`gear-wear-${g.id}`} disabled={pets.length === 0} onClick={() => setMode(mode === 'wear' ? 'none' : 'wear')}>
              Mặc cho linh thú
            </button>
            <button class="btn quiet" data-testid={`gear-discard-${g.id}`} onClick={() => setMode('drop')}>
              Bỏ
            </button>
          </>
        )}
      </div>
    </>
  );
}

/** P03-UK: chấm "mới" — nhớ số lượng đã xem của từng món (theo nhân vật, trong trình duyệt).
 *  Lần đầu mở túi: coi mọi thứ là đã xem. Món tăng số lượng so với lần xem trước → chấm đỏ tới khi chọn ô đó hoặc đóng túi. */
function useSeen(ch: Character) {
  const key = `phimond.bag.seen.${ch.id}`;
  const [seen, setSeen] = useState<Record<string, number>>(() => {
    try {
      const raw = localStorage.getItem(key);
      if (raw) return JSON.parse(raw) as Record<string, number>;
    } catch {
      /* hỏng hoặc bị chặn: coi như mới */
    }
    return { ...ch.inventory };
  });
  const latest = useRef(ch.inventory);
  latest.current = ch.inventory;
  useEffect(
    () => () => {
      // Đóng túi: mọi thứ coi như đã xem.
      try {
        localStorage.setItem(key, JSON.stringify(latest.current));
      } catch {
        /* bị chặn lưu */
      }
    },
    [key],
  );
  return {
    isNew: (id: string, n: number) => n > (seen[id] ?? 0),
    mark: (id: string) => setSeen((o) => ({ ...o, [id]: ch.inventory[id] ?? 0 })),
  };
}

const effectLabel = (kind: string, m: number) =>
  kind === 'exp_share' ? 'Chia EXP' : kind === 'exp_boost' ? `Nhân ${m} EXP` : kind === 'gold_boost' ? `Thêm ${m - 100}% vàng` : kind === 'drop_boost' ? `Thêm ${m - 100}% rơi đồ` : kind;

/** P19c: hiệu ứng chia/nhân EXP đang có (phút còn lại; đứng yên khi offline hoặc khi bị mức nhân cao hơn che). */
function EffectsLine({ ch }: { ch: Character }) {
  const fx = ch.effects ?? [];
  if (fx.length === 0) return null;
  return (
    <div class="s-fx" data-testid="effects">
      {fx.map((f) => (
        <span key={f.kind + f.multiplier} class={f.running ? '' : 'paused'}>
          {`${effectLabel(f.kind, f.multiplier)}: còn ${Math.ceil(f.remaining_ms / 60000)} phút${f.running ? '' : ' (tạm dừng)'}`}
        </span>
      ))}
    </div>
  );
}
