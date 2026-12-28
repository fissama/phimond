import type { GardenCatalog, GardenState } from '@phimond/protocol';
import { CropArt, Sheet } from './common.tsx';

export function BookSheet({ cat, g, onClose }: { cat: GardenCatalog; g: GardenState; onClose: () => void }) {
  const known = Object.keys(g.book).length;
  return (
    <Sheet title={`Sổ linh thảo (${known}/${cat.crop_order.length})`} onClose={onClose} testid="garden-book-sheet">
      <p class="g-note">Thu hoạch lần đầu một loại cây để ghi vào sổ. Ô viền vàng là cây đã mở hạt, chưa thu lần nào.</p>
      <div class="g-book">
        {cat.crop_order.map((id) => {
          const cr = cat.crops[id]!;
          const n = g.book[id] ?? 0;
          const canSow = !n && g.level >= cr.unlock_level; // đã mở hạt nhưng chưa thu lần nào: mục tiêu gần nhất
          return (
            <div class={`g-book-it${n ? '' : canSow ? ' unknown near' : ' unknown'}`} key={id} title={n ? `${cr.full_name || cr.name}: đã thu ${n} lần` : `Mở ở cấp vườn ${cr.unlock_level}`}>
              <CropArt id={id} size={72} dark={!n} />
              <small>{n ? cr.name : canSow ? 'Chưa thu' : `Cấp ${cr.unlock_level}`}</small>
              {n > 0 && <em>{n}</em>}
            </div>
          );
        })}
      </div>
    </Sheet>
  );
}
