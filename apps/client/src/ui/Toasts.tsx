import { overlay, toasts } from '../state/ui.ts';

/** Lớp thông báo ngắn, nằm ngoài HUD để không bị ẩn khi mở màn quản lý. */
export function Toasts() {
  return (
    <div class={`toasts${overlay.value.kind === 'none' ? '' : ' over'}`} data-testid="toasts" role="status" aria-live="polite">
      {toasts.value.map((t) => (
        <div key={t.id} class={`toast ${t.tone}`}>
          {t.text}
        </div>
      ))}
    </div>
  );
}
