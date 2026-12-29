import type { GardenCatalog, GardenCrop, GardenState } from '@phimond/protocol';
import {
  visibleSeeds,
  fmtDuration,
  selfWatering,
  tideFamily,
} from '../../garden/model.ts';
import { CropArt, Icon, FAMILY_ICON, Sheet } from './common.tsx';

export function SeedSheet(p: {
  cat: GardenCatalog;
  g: GardenState;
  gold: number;
  now: number;
  canPlant: boolean;
  onClose: () => void;
  onBuy: (id: string, n: number) => void;
  onPlant: (id: string) => void;
}) {
  const { open, next } = visibleSeeds(p.cat, p.g);
  const cheapest = open.length ? Math.min(...open.map((c) => c.seed_price)) : 0;
  const broke = open.length > 0 && p.gold < cheapest;
  const tide = tideFamily(p.cat, p.now);
  return (
    <Sheet title="Giỏ hạt" onClose={p.onClose} testid="garden-seed-sheet" drawer>
      {broke ? (
        <p class="g-note g-why">Không đủ vàng mua hạt. Thu hoạch rồi bán ở Nhà kho.</p>
      ) : (
        <p class="g-note">
          Hạt mở dần theo cấp vườn. Bấm <b>Gieo</b> để trồng vào chậu trống{p.canPlant ? ' đang chọn' : ' đầu tiên'}.
        </p>
      )}
      <div class="g-cards rack">
        {open.map((crop) => (
          <SeedCard key={crop.id} crop={crop} selfWater={selfWatering(p.cat, crop.grow_s * 1000)} tide={crop.family === tide} unlocked owned={p.g.seeds[crop.id] ?? 0} gold={p.gold} onBuy={p.onBuy} onPlant={p.onPlant} />
        ))}
        {next && <SeedCard key={next.id} crop={next} selfWater={false} tide={false} unlocked={false} owned={0} gold={p.gold} onBuy={p.onBuy} onPlant={p.onPlant} />}
      </div>
    </Sheet>
  );
}

function SeedCard({ crop, selfWater, tide, unlocked, owned, gold, onBuy, onPlant }: { crop: GardenCrop; selfWater: boolean; tide: boolean; unlocked: boolean; owned: number; gold: number; onBuy: (id: string, n: number) => void; onPlant: (id: string) => void }) {
  return (
    <div class={`g-card${unlocked ? '' : ' locked'}`} data-testid={`seed-${crop.id}`}>
      <div class="g-card-art">
        <CropArt id={crop.id} size={80} dark={!unlocked} />
        <Icon id={`seed-bag-${FAMILY_ICON[crop.family] ?? 'H'}`} size={22} />
      </div>
      <b>
        {unlocked ? crop.name : '???'}
        {unlocked && tide && <span class="g-seed-tide">Triều Mạch</span>}
      </b>
      <small>
        {unlocked
          ? `Chín sau ${fmtDuration(crop.grow_s * 1000)}${selfWater ? ', không cần tưới' : ''}. Thu ${crop.yield_min} đến ${crop.yield_max} quả, mỗi quả ${crop.sell_price}◈, ${crop.exp} EXP.`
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
