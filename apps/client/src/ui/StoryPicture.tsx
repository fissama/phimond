import { useEffect, useRef } from 'preact/hooks';
import { assetUrl } from '../assetUrl.ts';
import type { PictureItem, StoryPicture } from '../game/story.ts';
import { asset, hd2dUrl, petArt, petAtlas, petUrl } from '../render/assets.ts';

/** Cỡ vẽ của tranh; CSS phóng nguyên khối pixel. */
const W = 480;
const H = 300;
const images = new Map<string, Promise<HTMLImageElement>>();
const load = (url: string): Promise<HTMLImageElement> => {
  let p = images.get(url);
  if (!p) {
    p = new Promise((ok, no) => {
      const i = new Image();
      i.onload = () => ok(i);
      i.onerror = () => (images.delete(url), no(new Error(url)));
      i.src = url;
    });
    images.set(url, p);
  }
  return p;
};

/** Khung cắt trong ảnh gốc: [ảnh, x, y, rộng, cao, chân] — chân là khoảng trống dưới chân tính từ đáy khung. */
async function source(it: PictureItem, player: string): Promise<[HTMLImageElement, number, number, number, number, number] | null> {
  if (it.pet) {
    const at = petAtlas();
    const art = petArt(it.pet);
    if (!at || !art) return null;
    const img = await load(petUrl(art.file));
    const c = img.naturalWidth / at.cols;
    return [img, 0, 0, c, c, ((art.feet[0]?.[0] ?? 0) * c) / at.cell];
  }
  const id = it.player ? player : it.sprite!;
  if (it.crop) return [await load(hd2dUrl(id)), ...it.crop, 0];
  const a = asset(id);
  const img = await load(hd2dUrl(id));
  return [img, 0, 0, img.naturalWidth, img.naturalHeight, a ? a.px[1]! - a.pivot_px[1]! : 0];
}

async function paint(g: CanvasRenderingContext2D, art: StoryPicture, player: string): Promise<void> {
  const [bg, ...src] = await Promise.all([load(art.bg ? (art.bg.includes('/') ? assetUrl(`${art.bg}.png`) : hd2dUrl(art.bg)) : assetUrl('battle/battle-bg-beach.png')), ...art.items.map((it) => (it.glow ? null : source(it, player)))]);
  g.imageSmoothingEnabled = true;
  g.imageSmoothingQuality = 'high';
  const k = Math.max(W / bg.naturalWidth, H / bg.naturalHeight) * (art.bg ? 1.55 : 1.35); // cắt gần hơn cho chim thấy rõ cả ở khung nhỏ
  g.drawImage(bg, (W - bg.naturalWidth * k) * (art.bg ? 0.7 : 0.5), (H - bg.naturalHeight * k) * (art.bg ? 0.95 : 0.62), bg.naturalWidth * k, bg.naturalHeight * k);
  if (art.items.some((i) => i.reflect)) {
    // Vũng nước triều phẳng như gương trước mặt họ.
    const y = Math.max(...art.items.filter((i) => i.reflect).map((i) => i.y)) * 0.01 * H;
    const w = g.createLinearGradient(0, y - 4, 0, H);
    w.addColorStop(0, '#8fc7d6');
    w.addColorStop(1, '#3f86a6');
    g.fillStyle = w;
    g.fillRect(0, y - 2, W, H - y + 2);
    g.fillStyle = 'rgba(240, 252, 255, 0.55)';
    g.fillRect(0, y - 3, W, 2);
  }
  const each = (f: (it: PictureItem, s: NonNullable<(typeof src)[number]>) => void) => art.items.forEach((it, i) => src[i] && f(it, src[i]!));
  const put = (it: PictureItem, [img, sx, sy, sw, sh, feet]: NonNullable<(typeof src)[number]>, mirror: boolean) => {
    const s = ((it.h / 100) * H) / (sh - feet);
    g.save();
    g.translate((it.x / 100) * W, (it.y / 100) * H);
    g.scale(it.flip ? -1 : 1, mirror ? -0.8 : 1);
    g.drawImage(img, sx, sy, sw, sh, (-sw * s) / 2, -(sh - feet) * s, sw * s, sh * s);
    g.restore();
  };
  g.globalAlpha = 0.42;
  each((it, s) => it.reflect && put(it, s, true));
  if (art.items.some((i) => i.reflect)) {
    // Vài vệt sóng lăn tăn cắt ngang bóng nước.
    g.globalAlpha = 0.3;
    g.fillStyle = '#eafaff';
    for (let i = 0; i < 26; i++) g.fillRect((i * 97) % W, H * 0.69 + ((i * 41) % 88), 14 + ((i * 13) % 34), 1.5);
  }
  g.globalAlpha = 1;
  each((it, s) => put(it, s, false));
  if (art.tint === 'night') {
    g.globalCompositeOperation = 'multiply';
    g.fillStyle = '#4a5c9a';
    g.fillRect(0, 0, W, H);
  }
  g.globalCompositeOperation = 'lighter';
  for (const it of art.items) {
    if (!it.glow) continue;
    const x = (it.x / 100) * W;
    const y = (it.y / 100) * H;
    const r = (it.h / 100) * H;
    const l = g.createRadialGradient(x, y, 0, x, y, r);
    l.addColorStop(0, it.glow);
    l.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = l;
    g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  g.globalCompositeOperation = 'source-over';
}

/** Bức tranh ghép từ hình có sẵn trong game (P17 chương 3: tranh của Sen, giấc mơ của đồng vàng). */
export function Picture({ art, player = 'player-male' }: { art: StoryPicture; player?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = document.createElement('canvas');
    c.width = W;
    c.height = H;
    let live = true;
    void paint(c.getContext('2d')!, art, player)
      .then(() => live && ref.current?.getContext('2d')?.drawImage(c, 0, 0))
      .catch(() => undefined);
    return () => void (live = false);
  }, [art, player]);
  return <canvas ref={ref} width={W} height={H} class="story-art" />;
}
