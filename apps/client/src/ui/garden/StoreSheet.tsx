import type { GardenCatalog, GardenState } from '@phimond/protocol';
import {
  reservedForOrders,
} from '../../garden/model.ts';
import { CropArt, DropArt, Sheet } from './common.tsx';

export function StoreSheet({ cat, g, onClose, onSell, onSellAll }: { cat: GardenCatalog; g: GardenState; onClose: () => void; onSell: (id: string, n: number) => void; onSellAll: (items: [string, number][]) => void }) {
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
