import { useEffect } from 'preact/hooks';
import { starterReveal } from '../state/ui.ts';
import { PetAnimated } from './PetArt.tsx';

const SHOW_MS = 2600;

/** Nhận linh thú đầu tiên: nó nhảy khỏi bệ, loé sáng, rồi hiện tên và đòn đầu tiên. Chỉ dùng CSS nên mức đồ hoạ nào cũng chạy. */
export function StarterReveal() {
  const r = starterReveal.value;
  useEffect(() => {
    if (!r) return;
    const t = window.setTimeout(r.done, SHOW_MS);
    // Bỏ qua sau một nhịp ngắn, để cú bấm "Chọn" vừa rồi không tắt luôn cảnh này.
    const from = performance.now() + 300;
    const skip = (e: Event) => {
      e.preventDefault();
      e.stopPropagation();
      if (performance.now() > from && !(e as KeyboardEvent).repeat) r.done();
    };
    window.addEventListener('keydown', skip, true);
    window.addEventListener('pointerdown', skip, true);
    return () => {
      window.clearTimeout(t);
      window.removeEventListener('keydown', skip, true);
      window.removeEventListener('pointerdown', skip, true);
    };
  }, [r]);
  if (!r) return null;
  const size = Math.round(Math.min(300, window.innerHeight * 0.52));
  return (
    <div class="reveal" data-testid="starter-reveal" style={{ ['--px' as string]: `${r.x}px`, ['--py' as string]: `${r.y}px` }}>
      <div class="rv-flash" />
      <div class="rv-glow" />
      <div class="rv-pet">
        <PetAnimated species={r.species} size={size} />
      </div>
      <div class="rv-plate">
        <b>{r.name}</b>
        <span>đã chọn bạn</span>
        {r.elder && <small>Hậu duệ của {r.elder}</small>}
        {r.skill && <small>Đòn đầu tiên: {r.skill}</small>}
      </div>
    </div>
  );
}
