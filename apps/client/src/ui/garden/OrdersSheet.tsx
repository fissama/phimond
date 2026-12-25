import type { GardenCatalog, GardenOrder, GardenState } from '@phimond/protocol';
import {
  fmtDuration,
  msToNextOrders,
  orderReady,
} from '../../garden/model.ts';
import { CropArt, Sheet } from './common.tsx';

export function OrdersSheet({ cat, g, now, onClose, onDeliver }: { cat: GardenCatalog; g: GardenState; now: number; onClose: () => void; onDeliver: (slot: number) => void }) {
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
