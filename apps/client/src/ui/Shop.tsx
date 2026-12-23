import { useState } from 'preact/hooks';
import type { Character } from '@phimond/protocol';
import type { GameWorld } from '../game/world.ts';
import { ITEM_KIND_VI, ItemName, RARITY_VI, lowerFirst, itemDef, itemDesc, itemIcon, num } from './items.tsx';
import { DetailHead, Row, Screen } from './Screen.tsx';
import { iconFor } from './skin.ts';

/** Cửa hàng NPC (mua/bán bằng vàng) và Tiệm Tinh Thạch, cùng một bàn giao dịch. */
type Stock = Record<string, { stock: { item: string; price: number; daily_limit?: number }[] }>;
const shopsOf = (world: GameWorld) => (world.content.cat as unknown as { shops?: Stock }).shops ?? {};

export type ShopMode = 'buy' | 'sell';
export function ShopTrade({ world, ch, npcId, mode }: { world: GameWorld; ch: Character; npcId: string; mode: ShopMode }) {
  const stock =
    shopsOf(world)[npcId]?.stock ??
    Object.values(world.content.cat.items)
      .filter((i) => (i.price ?? 0) > 0)
      .map((i) => ({ item: i.id, price: i.price ?? 0 }));
  if (mode === 'buy')
    return (
      <Trade
        key="buy"
        world={world}
        entries={stock.map(({ item, price }) => ({ id: item, price, have: ch.inventory[item] ?? 0 }))}
        cur="gold"
        wallet={ch.gold}
        buying
        testPrefix="buy"
        empty="Tiệm chưa có hàng."
        onDo={(id, q) => void world.intent('shop.buy', { item_id: id, quantity: q, npc_id: npcId })}
      />
    );
  const sellable = Object.entries(ch.inventory).filter(([id, n]) => {
    const it = itemDef(world, id);
    return n > 0 && it && it.binding !== 'bound' && (it.sell_price ?? 0) > 0;
  });
  return (
    <Trade
      key="sell"
      world={world}
      entries={sellable.map(([id, n]) => ({ id, price: itemDef(world, id)?.sell_price ?? 0, have: n }))}
      cur="gold"
      wallet={ch.gold}
      testPrefix="sell"
      empty="Không có món nào bán được."
      onDo={(id, q) => void world.intent('item.sell', { item_id: id, quantity: q, npc_id: npcId })}
    />
  );
}

/** P19c: quầy Tinh Thạch (mở từ menu, không cần NPC). Tinh Thạch chỉ có từ event, admin, mốc. */
export function CrystalShop({ world, ch }: { world: GameWorld; ch: Character }) {
  const daily = (ch as unknown as { shop_daily?: { day?: string; count?: Record<string, number> } }).shop_daily;
  // Ngày theo giờ Việt Nam (khớp server); khác ngày thì bộ đếm cũ không còn tính.
  const today = new Date(Date.now() + 7 * 3600_000).toISOString().slice(0, 10);
  return (
    <Screen cls="s-crystal" title="Tiệm Tinh Thạch" sub="Tinh Thạch đến từ sự kiện, quà và các mốc. Đồ mua ở đây không bán, không giao dịch được." ch={ch} crystals hints={[['↑ ↓', 'Chọn'], ['Enter', 'Mua'], ['Esc', 'Lùi lại']]}>
      <Trade
        world={world}
        entries={(shopsOf(world).crystal?.stock ?? []).map(({ item, price, daily_limit }) => {
          const used = daily?.day === today ? (daily.count?.[item] ?? 0) : 0;
          return { id: item, price, have: ch.inventory[item] ?? 0, max: daily_limit ? Math.max(0, daily_limit - used) : undefined, note: daily_limit ? `${Math.max(0, daily_limit - used)}/${daily_limit}` : undefined };
        })}
        cur="crystal"
        wallet={ch.crystals ?? 0}
        buying
        testPrefix="crystal-buy"
        empty="Tiệm chưa mở."
        onDo={(id, q) => void world.intent('shop.buy', { item_id: id, quantity: q, npc_id: 'crystal' })}
      />
    </Screen>
  );
}

type Entry = { id: string; price: number; have: number; note?: string; max?: number };
function Trade({ world, entries, cur, wallet, buying = false, testPrefix, onDo, empty }: { world: GameWorld; entries: Entry[]; cur: 'gold' | 'crystal'; wallet: number; buying?: boolean; testPrefix: string; onDo: (id: string, qty: number) => void; empty: string }) {
  const [sel, setSel] = useState<string | null>(null);
  const [qty, setQty] = useState(1);
  const e = entries.find((x) => x.id === sel) ?? entries[0];
  const it = e ? itemDef(world, e.id) : undefined;
  if (!e || !it) return <p class="s-none">{empty}</p>;
  const unit = cur === 'gold' ? 'vàng' : 'Tinh Thạch';
  const coin = iconFor(cur === 'gold' ? 'currency-gold' : 'currency-crystal') ?? '';
  // Mua: giới hạn theo ví và giới hạn ngày; bán: theo số đang có.
  const cap = Math.max(1, Math.min(99, buying ? Math.min(e.max ?? 99, Math.floor(wallet / Math.max(1, e.price)) || 1) : e.have));
  const q = Math.min(qty, cap);
  const total = e.price * q;
  const sold = (e.max ?? 1) <= 0;
  const poor = buying && wallet < total;
  const verb = buying ? 'Mua' : 'Bán';
  return (
    <>
      <section class="s-list">
        <div class="s-rows two" data-testid={`${testPrefix}-grid`}>
          {entries.map((x) => (
            <Row
              key={x.id}
              on={x === e}
              testid={`${testPrefix}-slot-${x.id}`}
              icon={itemIcon(world, x.id) ? <img src={itemIcon(world, x.id)!} alt="" /> : <span class="noicon">?</span>}
              name={world.content.itemName(x.id)}
              rarity={itemDef(world, x.id)?.rarity ?? 1}
              sub={x.have > 0 ? `Đang có ${num(x.have)}` : undefined}
              dim={buying && (wallet < x.price || (x.max ?? 1) <= 0)}
              end={
                <span class="price">
                  <img src={coin} alt={unit} />
                  {num(x.price)}
                </span>
              }
              onClick={() => (setSel(x.id), setQty(1))}
            />
          ))}
        </div>
      </section>
      <aside class="s-detail" data-testid={`${testPrefix}-detail`}>
        <div class="d-scroll">
          <DetailHead src={itemIcon(world, e.id)} rarity={it.rarity ?? 1} name={<ItemName world={world} id={e.id} />} sub={`${RARITY_VI[it.rarity ?? 1] ?? ''}, ${lowerFirst(ITEM_KIND_VI[it.kind] ?? 'vật phẩm')}`} />
          <p class="d-desc">{itemDesc(world, e.id)}</p>
          {e.note && (
            <dl class="d-facts">
              <div>
                <dt>Còn mua được hôm nay</dt>
                <dd>{e.note}</dd>
              </div>
            </dl>
          )}
        </div>
        <div class="d-act trade">
          <div class="t-qty">
            <button class="t-step" aria-label="Bớt" disabled={q <= 1} onClick={() => setQty(Math.max(1, q - 1))}>
              −
            </button>
            <b data-testid={`${testPrefix}-qty`}>{q}</b>
            <button class="t-step" aria-label="Thêm" disabled={q >= cap} onClick={() => setQty(Math.min(cap, q + 1))}>
              +
            </button>
            <button class="s-link" disabled={q >= cap} onClick={() => setQty(cap)}>
              Tối đa
            </button>
            <span class={`t-total${poor ? ' short' : ''}`}>
              <img src={coin} alt={unit} />
              {num(total)}
            </span>
          </div>
          {(poor || sold) && <p class="d-why">{sold ? 'Hôm nay đã mua hết lượt.' : `Thiếu ${num(total - wallet)} ${unit}.`}</p>}
          <button class="btn primary" data-primary disabled={poor || sold} data-testid={`${testPrefix}-${e.id}`} onClick={() => onDo(e.id, q)}>
            {verb}
            {q > 1 ? ` ${q} món` : ''}
          </button>
        </div>
      </aside>
    </>
  );
}
