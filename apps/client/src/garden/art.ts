import { assetCandidates, assetUrl } from '../assetUrl.ts';
import { INSTALLED_V2 } from './art-v2.gen.ts';

/** Ảnh vườn trong public/hd2d/garden (tên = id asset). Tải lười, thử lần lượt các nguồn như mọi asset khác. */
const cache = new Map<string, HTMLImageElement>();

/**
 * Art vòng 2 (docs/garden/ART-BRIEF-v2.md) đã cài vào public/hd2d/garden. Chưa có thì cảnh vẽ tạm bằng canvas;
 * tools/garden/install_garden_art.py cài art đã duyệt và tự ghi danh sách vào art-v2.gen.ts.
 */
export const OPTIONAL_ART = new Set<string>(INSTALLED_V2);
const MISSING = new Image();

/** Ảnh vườn theo id. `optional`: art vòng 2 có thể chưa có, chưa cài thì trả ảnh rỗng (không gửi request 404). */
export function gardenImg(id: string, optional = false): HTMLImageElement {
  if (optional && !OPTIONAL_ART.has(id)) return MISSING;
  let im = cache.get(id);
  if (im) return im;
  im = new Image();
  im.decoding = 'async';
  const list = assetCandidates(assetUrl(`hd2d/garden/${id}.png`));
  let i = 0;
  im.onerror = () => {
    if (++i < list.length) im!.src = list[i]!;
  };
  im.src = list[0]!;
  cache.set(id, im);
  return im;
}

export function ready(im: HTMLImageElement | undefined): boolean {
  return !!im && im.complete && im.naturalWidth > 0;
}

/** Ảnh nền/khung luôn cần khi mở vườn (cây và chậu tải theo ô đang có). */
export const GARDEN_CORE = [
  'gd-wall-soil-01', 'gd-wall-soil-02', 'gd-wall-soil-03', 'gd-ledge-mid-01', 'gd-ledge-mid-02', 'gd-pillar-01', 'gd-pillar-02',
  'gd-lantern-lit', 'gd-lantern-unlit', 'gd-shadow-pot', 'gd-shadow-crop-small', 'gd-decor-07', 'gd-decor-08', 'seeds',
  'bubble-thirsty', 'fx-seat', 'fx-big', 'gd-tier-plaque-blank-shallow', 'gd-slot-locked-shallow', 'gd-slot-dig-spot',
  'gd-tier-lock-cover', 'icons', 'gd-transition-roots',
];

export function preloadGarden(ids: string[]): Promise<void> {
  return Promise.all(
    ids.map(
      (id) =>
        new Promise<void>((res) => {
          const im = gardenImg(id);
          if (ready(im)) return res();
          const done = () => res();
          im.addEventListener('load', done, { once: true });
          im.addEventListener('error', () => setTimeout(done, 1500), { once: true });
          setTimeout(done, 6000);
        }),
    ),
  ).then(() => undefined);
}

/** Ô icon trong icons.png (48×48, lưới 4 cột) theo id (garden-d/icons.anim.json). */
export const ICON_CELL: Record<string, [number, number]> = {
  'seed-bag-H': [0, 0], 'seed-bag-F': [1, 0], 'seed-bag-D': [3, 0], 'seed-bag-R': [2, 0], 'seed-bag-N': [0, 1], 'seed-bag-T': [1, 1],
  'produce-H': [2, 1], 'produce-F': [3, 1], 'produce-D': [1, 2], 'produce-R': [0, 2], 'produce-N': [2, 2], 'produce-T': [3, 2],
  'tool-watering-can': [0, 3], 'tool-shovel': [1, 3], 'tool-glove': [2, 3], 'pot-locked-icon': [3, 3],
  'mutation-badge-1': [0, 4], 'mutation-badge-2': [1, 4], 'mutation-badge-3': [2, 4], 'bug-badge': [3, 4],
};

/** Style CSS hiện một icon 48×48 ở kích thước size px. */
export function iconStyle(id: string, size = 32): Record<string, string> {
  const [cx, cy] = ICON_CELL[id] ?? [0, 0];
  const k = size / 48;
  return {
    width: `${size}px`,
    height: `${size}px`,
    backgroundImage: `url(${assetUrl('hd2d/garden/icons.png')})`,
    backgroundSize: `${192 * k}px ${240 * k}px`,
    backgroundPosition: `${-cx * 48 * k}px ${-cy * 48 * k}px`,
    imageRendering: 'pixelated',
  };
}

/** Thứ tự loài trong bugs.png (6 loài × 3 hàng idle/crawl/caught, ô 64). */
export const BUG_ORDER = ['bug-sau-xanh', 'bug-bo-rua', 'bug-oc-sen', 'bug-buom-dem', 'bug-dom-dom', 'bug-ve-linh'];
/** Thứ tự vật phẩm trong bug-drop-icon.png (6 ô 32). */
export const DROP_ORDER = ['drop-sau-xanh', 'drop-bo-rua', 'drop-oc-sen', 'drop-buom-dem', 'drop-dom-dom', 'drop-ve-linh'];
/** Hàng hạt theo họ trong seeds.png. */
export const SEED_ROW: Record<string, number> = { H: 0, F: 1, D: 2, R: 3, N: 4, T: 5 };
