import { useEffect, useRef } from 'preact/hooks';
import { innerBack } from '../state/ui.ts';

/** Khi `active`, Esc / nút lùi gọi `run` thay vì rời màn (vd đóng câu hỏi lại, về danh sách). */
export function useBack(active: boolean, run: () => void): void {
  const fn = useRef(run);
  fn.current = run;
  useEffect(() => {
    if (!active) return;
    const h = { run: () => fn.current() };
    innerBack.value = [...innerBack.value, h];
    return () => {
      innerBack.value = innerBack.value.filter((x) => x !== h);
    };
  }, [active]);
}
