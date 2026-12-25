import type { GardenCatalog, GardenState } from '@phimond/protocol';
import {
  fmtDuration,
  nextPot,
  potsOfGrade,
  view,
} from '../../garden/model.ts';
import { CropArt, Icon } from './common.tsx';

export function SlotPanel(p: {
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
  // Vì sao nút Nâng chậu đang khoá: nói rõ thiếu gì, không để người chơi đoán.
  const upgradeWhy = !up ? '' : p.g.level < up.unlock_level ? `Nâng chậu cần cấp vườn ${up.unlock_level}.` : p.gold < up.upgrade_cost ? `Còn thiếu ${(up.upgrade_cost - p.gold).toLocaleString('vi-VN')} ◈ để nâng chậu.` : '';
  const stageName = { empty: 'Chậu trống', seed: 'Hạt đang nảy mầm', sprout: 'Mầm non', grow: 'Đang lớn', sparkle: 'Sắp chín', ripe: 'Đã chín' }[v.stage];
  return (
    <section class="garden-panel" data-testid="garden-panel" data-drawer>
      <button class="g-x" aria-label="Đóng" onClick={p.onClose}>
        ✕
      </button>
      <div class="g-panel-head">
        {crop ? <CropArt id={crop.id} size={84} /> : <Icon id="tool-shovel" size={56} />}
        <div class="g-panel-txt">
          <b>
            {crop ? crop.name : 'Chậu trống'}
            {mut && <span class={`g-mut m${mut.level}`}>{mut.name}</span>}
          </b>
          <small>
            Tầng {p.tier}, chậu {p.slot}: {pot.name} (hạng {pot.grade}
            {pot.grow_cut_pct ? `, chín nhanh ${pot.grow_cut_pct}%` : ''}
            {pot.mutation_bonus_pct ? `, biến dị +${pot.mutation_bonus_pct}%` : ''})
          </small>
          {crop && (
            <>
              <div class="g-prog-row">
                <span>{stageName}</span>
                <b>{v.pct}%</b>
              </div>
              <div class="g-prog" role="progressbar" aria-valuenow={v.pct} aria-valuemin={0} aria-valuemax={100} aria-label="Tiến độ chín">
                <i class={v.ripe ? 'ripe' : v.thirsty || v.pest ? 'stop' : ''} style={{ width: `${v.pct}%` }} />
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
            Tưới
          </button>
        )}
        {up && (
          <button
            class="btn"
            disabled={!!upgradeWhy}
            aria-describedby={upgradeWhy ? 'g-why' : undefined}
            onClick={p.onUpgrade}
          >
            Nâng chậu hạng {up.grade}, {up.upgrade_cost.toLocaleString('vi-VN')} ◈
          </button>
        )}
        {skins.map((s) => (
          <button key={s.id} class="btn small" onClick={() => p.onSkin(s.id)}>
            Đổi sang {s.name}
          </button>
        ))}
      </div>
      {upgradeWhy && (
        <small class="g-why" id="g-why">
          {upgradeWhy}
        </small>
      )}
    </section>
  );
}
