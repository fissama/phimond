import type { GardenCatalog } from '@phimond/protocol';
import { assetUrl } from '../../assetUrl.ts';
import { fmtDuration, msToNextTide, tideFamily } from '../../garden/model.ts';
import { DROP_ORDER, iconStyle } from '../../garden/art.ts';

/** Thứ tự ô trong crop-thumbs.png (= thứ tự roster, tools/garden/install_garden_art.py). */
let thumbOrder: string[] = [];
export function setThumbOrder(order: string[]): void {
  thumbOrder = order;
}
const THUMB = 160;
export const FAMILY_ICON: Record<string, string> = { H: 'H', F: 'F', D: 'D', R: 'R', N: 'N', T: 'T' };


/** Ảnh cây (khung chín, đặt đáy ô) từ tấm ảnh thu nhỏ gom 60 cây: một lần tải cho túi hạt/kho/sách. */
export function CropArt({ id, size = 64, dark = false }: { id: string; size?: number; dark?: boolean }) {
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

/** Biển Triều Mạch: họ được dâng tuần này, số cộng và bao lâu nữa đổi. Trả null khi tắt. */
export function TideBanner({ cat, now }: { cat: GardenCatalog; now: number }) {
  const fam = tideFamily(cat, now);
  const t = cat.rules.tide;
  if (!fam || !t) return null;
  const left = msToNextTide(now);
  return (
    <div class="g-tide" data-testid="garden-tide" data-family={fam}>
      <img class="g-tide-emblem" src={assetUrl(`hd2d/garden/gd-tide-emblem-${fam}.png`)} width={32} height={32} alt="" />
      <span>
        <b>Triều Mạch: họ {cat.rules.families[fam] ?? fam}</b>
        <small>
          Biến dị thêm {t.mutation_pct}%, EXP vườn thêm {t.exp_pct}%. Đổi sau {fmtDuration(left)}.
        </small>
      </span>
    </div>
  );
}

export function Icon({ id, size = 28 }: { id: string; size?: number }) {
  return <i class="g-icon" aria-hidden="true" style={iconStyle(id, size)} />;
}

export function DropArt({ id, size = 32 }: { id: string; size?: number }) {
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

export function Sheet({ title, onClose, children, testid, drawer = false }: { title: string; onClose: () => void; children: preact.ComponentChildren; testid: string; drawer?: boolean }) {
  return (
    <section class={`garden-sheet${drawer ? ' drawer' : ''}`} data-testid={testid} role="dialog" aria-label={title} data-drawer={drawer ? '' : undefined}>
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
