import type { GardenCatalog, GardenState } from '@phimond/protocol';
import {
  zoneOf,
} from '../../garden/model.ts';
import { Sheet } from './common.tsx';

export function TierSheet({ cat, g, gold, onClose, onOpen }: { cat: GardenCatalog; g: GardenState; gold: number; onClose: () => void; onOpen: () => void }) {
  const next = cat.rules.tiers[g.tiers]!;
  const zone = zoneOf(next.tier);
  const okLv = g.level >= next.unlock_level;
  const okGold = gold >= next.unlock_cost;
  return (
    <Sheet title={next.sealed ? `Cổng phong ấn, tầng ${next.tier}` : `Đào sâu: tầng ${next.tier}`} onClose={onClose} testid="garden-tier-sheet">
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
        {next.sealed ? 'Phá ấn' : `Đào tầng ${next.tier}`}
      </button>
    </Sheet>
  );
}
