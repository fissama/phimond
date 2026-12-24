import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { clipMs, PET_CLIPS, type PetRow } from './battlePlayback.ts';
import { petArt, petAtlas, petUrl } from '../render/assets.ts';

/** Ô vuông chân dung linh thú cắt từ atlas nhỏ (khung idle đầu tiên). */
export function PetPortrait({ species, size = 44, bust = false, pad = 1 }: { species: string; size?: number; bust?: boolean; pad?: number }) {
  const atlas = petAtlas();
  const art = petArt(species);
  if (!atlas || !art) return <div class="portrait" style={{ width: size, height: size }} />;
  if (bust) {
    // Cắt phần thân trên: lấy khung idle đầu, ô vuông L quanh phần thân thật (bỏ khoảng trống quanh con thú).
    const cell = atlas.cell;
    const w = art.width[0]?.[0] ?? cell * 0.5;
    const feet = art.feet[0]?.[0] ?? 0;
    // `height` trong manifest đo từ đáy ô tới đỉnh con thú (gồm cả khoảng trống dưới chân).
    const h = Math.max(cell * 0.12, (art.height[0]?.[0] ?? cell * 0.5) - feet);
    const L = Math.min(cell, Math.max(w * 1.02, h * 0.8) * pad);
    const top = Math.max(0, cell - feet - h - L * 0.04);
    const x0 = Math.min(cell - L, Math.max(0, cell / 2 - L / 2));
    const y0 = Math.min(cell - L, top);
    const k = size / L;
    return (
      <div
        class="portrait"
        style={{
          width: size,
          height: size,
          backgroundImage: `url(${petUrl(art.small)})`,
          backgroundSize: `${cell * atlas.cols * k}px ${cell * atlas.rows * k}px`,
          backgroundPosition: `${-x0 * k}px ${-y0 * k}px`,
        }}
      />
    );
  }
  return (
    <div
      class="portrait"
      style={{
        width: size,
        height: size,
        backgroundImage: `url(${petUrl(art.small)})`,
        backgroundSize: `${size * atlas.cols}px ${size * atlas.rows}px`,
        backgroundPosition: '0 0',
      }}
    />
  );
}

/** Linh thú hoạt họa (Web Animations) cho màn trận đấu. `row`: idle/move/attack/cast/down. */
/**
 * HDP P2 — ảnh linh thú trong trận. Tấm atlas gốc ô 281 px nhưng hiện ở ~120–200 px CSS; trước đây trình duyệt thu nhỏ
 * bằng `pixelated` (lấy điểm gần nhất) nên nét đứt, lấm tấm — trông "thô". Nay thu nhỏ trước một lần bằng bộ lọc chất
 * lượng cao xuống đúng nửa số pixel màn hình, cắt alpha cứng (viền gọn), rồi hiện phóng ×2 `pixelated` → khối pixel to,
 * sạch, cùng cỡ pixel với nhân vật ngoài bản đồ (uSL_Px = 2). Cache theo (ảnh, cỡ ô).
 */
const chunkyCache = new Map<string, Promise<string | null>>();
/** Bản đã xong, lấy được ngay trong lần vẽ đầu: đổi động tác (gắn lại phần tử) không nháy mất hình chờ giải mã. */
const chunkyDone = new Map<string, string>();
export const chunkyReady = (url: string, cellOut: number): string | null => chunkyDone.get(`${url}@${cellOut}`) ?? null;
export function chunkySheet(url: string, cols: number, rows: number, cellOut: number): Promise<string | null> {
  const key = `${url}@${cellOut}`;
  let p = chunkyCache.get(key);
  if (!p) {
    p = new Promise<string | null>((resolve) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        try {
          const W = cols * cellOut;
          const H = rows * cellOut;
          // Thu nhỏ từng nửa (mỗi bước ≥ 0.5) để giữ chi tiết, tránh răng cưa của một lần thu nhỏ mạnh.
          let src: CanvasImageSource = img;
          let sw = img.naturalWidth;
          let sh = img.naturalHeight;
          while (sw / 2 >= W && sh / 2 >= H) {
            const c = document.createElement('canvas');
            c.width = Math.round(sw / 2);
            c.height = Math.round(sh / 2);
            const g = c.getContext('2d')!;
            g.imageSmoothingQuality = 'high';
            g.drawImage(src, 0, 0, c.width, c.height);
            src = c;
            sw = c.width;
            sh = c.height;
          }
          const c = document.createElement('canvas');
          c.width = W;
          c.height = H;
          const g = c.getContext('2d', { willReadFrequently: true })!;
          g.imageSmoothingQuality = 'high';
          g.drawImage(src, 0, 0, W, H);
          const d = g.getImageData(0, 0, W, H);
          const px = d.data;
          for (let i = 3; i < px.length; i += 4) px[i] = px[i]! >= 110 ? 255 : 0;
          g.putImageData(d, 0, 0);
          const out = c.toDataURL('image/png');
          chunkyDone.set(key, out);
          resolve(out);
        } catch {
          resolve(null);
        }
      };
      img.onerror = () => resolve(null);
      img.src = url;
    });
    chunkyCache.set(key, p);
  }
  return p;
}

/** Cỡ ô đã thu nhỏ (pixel ảnh) cho một ô hiện `size` px CSS: nửa số pixel thiết bị, tối đa bằng ô gốc. */
export function chunkyCell(size: number, cell: number): number {
  const dpr = typeof window === 'undefined' ? 1 : Math.min(3, window.devicePixelRatio || 1);
  return Math.max(16, Math.min(cell, Math.round((size * dpr) / 2)));
}

export function PetAnimated({ species, size, row = 'idle', once = false, fast = false, left = 0, top = 0 }: { species: string; size: number; row?: PetRow; once?: boolean; fast?: boolean; left?: number; top?: number }) {
  const atlas = petAtlas();
  const art = petArt(species);
  const sprite = useRef<HTMLDivElement>(null);
  const cols = atlas?.cols ?? 0;
  useLayoutEffect(() => {
    if (!sprite.current || !art || !cols) return;
    const poses = PET_CLIPS[row].poses;
    const frames = Array.from({ length: cols }, (_, i) => ({
      backgroundPositionX: `${-size * i}px`,
      offset: cols === poses.length ? poses[i] : i / cols,
      easing: 'steps(1, end)',
    }));
    // Giữ tư thế cuối tới hết clip, kể cả khi động tác gục chỉ chạy một lần.
    frames.push({ ...frames[cols - 1]!, offset: 1 });
    const animation = sprite.current.animate(frames, { duration: clipMs(row, fast), iterations: once ? 1 : Infinity, fill: 'forwards' });
    return () => animation.cancel();
  }, [row, size, once, fast, cols, art?.file]);
  const url = art ? petUrl(art.file) : '';
  const cellOut = atlas ? chunkyCell(size, atlas.cell) : 0;
  const [chunky, setChunky] = useState<string | null>(() => chunkyReady(url, cellOut));
  useEffect(() => {
    if (!atlas || !art) return;
    let live = true;
    void chunkySheet(url, atlas.cols, atlas.rows, cellOut).then((u) => live && setChunky(u));
    return () => {
      live = false;
    };
  }, [url, cellOut]);
  if (!atlas || !art) return <div class="sprite" />;
  const r = Math.max(0, atlas.rowNames.indexOf(row));
  return (
    <div
      ref={sprite}
      class="sprite"
      style={{
        width: size,
        height: size,
        backgroundImage: `url(${chunky ?? url})`,
        backgroundSize: `${size * atlas.cols}px ${size * atlas.rows}px`,
        backgroundPositionY: `${-r * size}px`,
        ...(left || top ? { position: 'relative', left, top } : {}),
      }}
    />
  );
}
