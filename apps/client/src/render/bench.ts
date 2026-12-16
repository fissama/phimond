import type { Engine } from './engine.ts';

/**
 * Đo hiệu năng tại chỗ (AD0, nợ P01 N08). Luôn có `window.__phimondBench()` (rẻ, chỉ đọc số đếm) để test/bench đọc;
 * overlay chỉ hiện khi URL có `?bench=1`. Không gửi số đo đi đâu.
 */
export interface BenchStats {
  /** FPS trung bình ~4 giây gần nhất. */
  fps: number;
  /** Thời gian khung chậm nhất trong ~4 giây (ms). */
  worstFrameMs: number;
  p95FrameMs: number;
  framesOver100Ms: number;
  firstWorldReadyMs: number | null;
  lastBattleArtMs: number | null;
  firstStrikeMs: number | null;
  /** Texture đang nằm trên GPU theo three.js (đếm, không phải byte). */
  gpuTextures: number;
  gpuGeometries: number;
  /** Bộ nhớ ước tính của cache texture ảnh (w×h×4), MB. */
  cacheMB: number;
  cacheCount: number;
  drawCalls: number;
  /** Thời gian tải map gần nhất (ms). */
  lastMapLoadMs: number | null;
  /** Số request ảnh/âm thanh/json đã gửi từ lúc mở trang, và tổng byte nhận qua mạng (0 khi lấy từ cache). */
  requests: { images: number; audio: number; json: number; transferKB: number };
  /** Heap JS (chỉ Chromium), MB. */
  heapMB: number | null;
}

let engine: Engine | null = null;
let firstWorldReadyMs: number | null = null;
let lastBattleArtMs: number | null = null;
let firstStrikeMs: number | null = null;
let strikeStart: number | null = null;
let measuredBattle: string | null = null;

/** Từ lúc bắt đầu phát đòn đầu tới phản hồi đầu tiên, bỏ thời gian người chơi suy nghĩ. */
export function recordStrikeEvent(battleId: string, type: string): void {
  if (battleId !== measuredBattle || firstStrikeMs !== null) return;
  if (type === 'skill_cast') strikeStart ??= performance.now();
  if (strikeStart !== null && ['damage', 'heal', 'miss', 'shield_absorb', 'buff_applied', 'status_applied'].includes(type)) {
    firstStrikeMs = Math.round(performance.now() - strikeStart);
  }
}

/** Từ lúc mở URL, bao gồm cả thời gian ở màn đăng nhập/chọn nhân vật. */
export function recordWorldReady(): void {
  firstWorldReadyMs ??= Math.round(performance.now());
}

/** Probe opt-in: đo từ lúc UI trận xuất hiện đến khi nền và atlas hai phe giải mã được. */
export function measureBattleArt(root: HTMLElement, battleId: string): () => void {
  const start = performance.now();
  let active = true;
  measuredBattle = battleId;
  strikeStart = null;
  firstStrikeMs = null;
  lastBattleArtMs = null;
  const bg = root.querySelector<HTMLImageElement>('img.bg');
  const urls = new Set<string>();
  for (const sprite of root.querySelectorAll<HTMLElement>('.fighter .sprite')) {
    const url = /^url\("(.*)"\)$/.exec(getComputedStyle(sprite).backgroundImage)?.[1];
    if (url) urls.add(url);
  }
  if (bg && urls.size) {
    const ready = [...urls].map((url) => {
      const image = new Image();
      image.src = url;
      return image.decode();
    });
    void Promise.all([bg.decode(), ...ready]).then(() => {
      if (active) lastBattleArtMs = Math.round(performance.now() - start);
    }).catch(() => {});
  }
  return () => {
    active = false;
    measuredBattle = null;
  };
}

export function attachBench(e: Engine): void {
  engine = e;
}

export function detachBench(e: Engine): void {
  if (engine === e) engine = null;
}

export function benchStats(): BenchStats | null {
  if (!engine) return null;
  const s = engine.stats();
  const ft = engine.frameTimes.filter((t) => t > 0).sort((a, b) => a - b);
  const avg = ft.length ? ft.reduce((a, b) => a + b, 0) / ft.length : 0;
  let images = 0;
  let audio = 0;
  let json = 0;
  let bytes = 0;
  for (const r of performance.getEntriesByType('resource') as PerformanceResourceTiming[]) {
    const path = r.name.split('?')[0]!;
    if (/\.(png|webp|jpe?g|gif|avif)$/i.test(path)) images++;
    else if (/\.(ogg|mp3|wav)$/i.test(path)) audio++;
    else if (/\.json$/i.test(path)) json++;
    else continue;
    bytes += r.transferSize || 0;
  }
  const mem = (performance as unknown as { memory?: { usedJSHeapSize: number } }).memory;
  return {
    fps: avg ? Math.round(1000 / avg) : 0,
    worstFrameMs: ft.length ? Math.round(Math.max(...ft)) : 0,
    p95FrameMs: Math.round(ft[Math.ceil(ft.length * 0.95) - 1] ?? 0),
    framesOver100Ms: ft.filter((ms) => ms > 100).length,
    firstWorldReadyMs,
    lastBattleArtMs,
    firstStrikeMs,
    gpuTextures: s.textures,
    gpuGeometries: s.geometries,
    cacheMB: s.cacheMB,
    cacheCount: s.cacheCount,
    drawCalls: s.calls,
    lastMapLoadMs: (window as unknown as { __phimondLastMapLoadMs?: number }).__phimondLastMapLoadMs ?? null,
    requests: { images, audio, json, transferKB: Math.round(bytes / 1024) },
    heapMB: mem ? Math.round(mem.usedJSHeapSize / 1048576) : null,
  };
}

if (typeof window !== 'undefined') {
  (window as unknown as { __phimondBench: typeof benchStats }).__phimondBench = benchStats;
  // Bộ đệm resource mặc định chỉ 250 mục: nâng lên để đếm đủ request của cả phiên.
  performance.setResourceTimingBufferSize?.(5000);
}

/** Overlay góc trái dưới khi URL có `?bench=1`. Gọi một lần lúc khởi động. */
export function mountBenchOverlay(): void {
  if (!new URLSearchParams(location.search).has('bench')) return;
  const el = document.createElement('pre');
  el.dataset.testid = 'bench';
  el.style.cssText =
    'position:fixed;left:4px;bottom:4px;z-index:99999;margin:0;padding:4px 6px;font:11px/1.35 ui-monospace,monospace;color:#d8ffd0;background:rgba(0,0,0,.72);pointer-events:none;white-space:pre';
  document.body.appendChild(el);
  setInterval(() => {
    const b = benchStats();
    if (!b) {
      el.textContent = 'bench: chưa vào thế giới';
      return;
    }
    el.textContent = [
      `FPS ${b.fps}  p95 ${b.p95FrameMs} ms  >100ms ${b.framesOver100Ms}  draw ${b.drawCalls}`,
      `GPU tex ${b.gpuTextures}  geo ${b.gpuGeometries}  cache ${b.cacheMB} MB / ${b.cacheCount} ảnh`,
      `mở URL → vào world ${b.firstWorldReadyMs ?? '-'} ms  ảnh trận ${b.lastBattleArtMs ?? '-'} ms`,
      `tải map ${b.lastMapLoadMs ?? '-'} ms  đòn đầu ${b.firstStrikeMs ?? '-'} ms  heap ${b.heapMB ?? '-'} MB`,
      `req ảnh ${b.requests.images}  âm ${b.requests.audio}  json ${b.requests.json}  mạng ${b.requests.transferKB} KB`,
    ].join('\n');
  }, 1000);
}
