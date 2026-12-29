import type { GardenCatalog, GardenOrder, GardenState } from '@phimond/protocol';
import {
  fmtDuration,
  msToNextOrders,
  orderReady,
} from '../../garden/model.ts';
import { CropArt, Sheet, TideBanner } from './common.tsx';

export function OrdersSheet({ cat, g, now, onClose, onDeliver }: { cat: GardenCatalog; g: GardenState; now: number; onClose: () => void; onDeliver: (slot: number) => void }) {
  const done = g.orders.filter((o) => o.done).length;
  return (
    <Sheet title={`Bảng đơn (${done}/${g.orders.length})`} onClose={onClose} testid="garden-orders-sheet">
      <TideBanner cat={cat} now={now} />
      <p class="g-note">Giao nông sản để nhận EXP vườn (và ít vàng). Đơn mới sau {fmtDuration(msToNextOrders(cat, now))}.</p>
      <div class="g-rows">
        {g.orders.map((ord: GardenOrder, i) => {
          const ready = orderReady(g, ord);
          const featured = i === g.orders.length - 1 && (ord.seed_qty > 0 || ord.crystals > 0); // đơn cuối ngày: đơn nổi bật
          return (
            <div class={`g-order${featured ? ' featured' : ''}${ord.done ? ' done' : ready ? ' ready' : ''}`} key={i} data-testid={`garden-order-${i + 1}`}>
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
                {!featured && ord.seed_qty > 0 && ord.seed && <small>+{ord.seed_qty} hạt {cat.crops[ord.seed]?.name}</small>}
                {!featured && ord.crystals > 0 && <small>+{ord.crystals} Tinh Thạch</small>}
                {featured && (
                  <span class="g-prizes">
                    {ord.seed_qty > 0 && ord.seed && (
                      <span class="g-prize" title={`${ord.seed_qty} hạt ${cat.crops[ord.seed]?.name ?? ''}`}>
                        <CropArt id={ord.seed} size={40} />
                        <b>×{ord.seed_qty}</b>
                        <small>hạt</small>
                      </span>
                    )}
                    {ord.crystals > 0 && (
                      <span class="g-prize" title={`${ord.crystals} Tinh Thạch`}>
                        <i class="g-gem" aria-hidden="true" />
                        <b>×{ord.crystals}</b>
                        <small>Tinh Thạch</small>
                      </span>
                    )}
                  </span>
                )}
              </span>
              {ord.done ? (
                <span class="g-order-done">Đã giao</span>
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
