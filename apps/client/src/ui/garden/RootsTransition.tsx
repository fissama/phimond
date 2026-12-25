import { useEffect, useRef } from 'preact/hooks';
import { gardenImg } from '../../garden/art.ts';

export function RootsTransition() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const cv = ref.current!;
    const ctx = cv.getContext('2d')!;
    const im = gardenImg('gd-transition-roots');
    const t0 = performance.now();
    let raf = 0;
    const draw = () => {
      const t = (performance.now() - t0) / 1000;
      // 0–0.5 s: rễ khép (khung 0→7); 0.5–1.0 s: mở lại (7→0).
      const f = t < 0.5 ? Math.floor(t * 16) : Math.max(0, 7 - Math.floor((t - 0.5) * 16));
      ctx.clearRect(0, 0, 960, 540);
      ctx.imageSmoothingEnabled = false;
      if (im.complete && im.naturalWidth > 0) ctx.drawImage(im, Math.min(7, f) * 960, 0, 960, 540, 0, 0, 960, 540);
      else {
        ctx.fillStyle = `rgba(10,7,5,${t < 0.5 ? t * 2 : Math.max(0, 2 - t * 2)})`;
        ctx.fillRect(0, 0, 960, 540);
      }
      if (t < 1.05) raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, []);
  return <canvas class="garden-roots" ref={ref} width={960} height={540} aria-hidden="true" />;
}
