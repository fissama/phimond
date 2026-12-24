import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { assetUrl } from '../assetUrl.ts';
import { chunkyCell, chunkyReady, chunkySheet } from './PetArt.tsx';
import { FX_META, FX_MS, FX_OFFSETS } from './battlePlayback.ts';

const CELL = 192;
const COLS = 6;
const urlOf = (sheet: string) => assetUrl(`battle/${sheet}.png`);
const reduced = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

const readyOf = (sheet: string, size: number) => chunkyReady(urlOf(sheet), chunkyCell(size, CELL));

/** Thu nhỏ sẵn về cùng cỡ hạt pixel với linh thú, để lúc cần vẽ được ngay từ khung đầu. */
export function warmFx(sheet: string, size: number): void {
  void chunkySheet(urlOf(sheet), COLS, 1, chunkyCell(size, CELL));
}

/** Một lần phát bảng hiệu ứng 6 khung trên con thú. Quái (enemy) đứng bên trái, phe mình bên phải. */
export function FxSprite({ sheet, size, bottom, side, fast }: { sheet: string; size: number; bottom: number; side: 'player' | 'enemy'; fast: boolean }) {
  const el = useRef<HTMLSpanElement>(null);
  const [src, setSrc] = useState(() => readyOf(sheet, size) ?? urlOf(sheet));
  useEffect(() => {
    if (!readyOf(sheet, size)) void chunkySheet(urlOf(sheet), COLS, 1, chunkyCell(size, CELL)).then((u) => u && setSrc(u));
  }, []);
  useLayoutEffect(() => {
    if (!el.current || reduced()) return; // giảm chuyển động: đứng yên ở khung mạnh nhất (CSS)
    const frames: Keyframe[] = FX_OFFSETS.map((offset, i) => ({ backgroundPositionX: `${-size * i}px`, opacity: 1, offset, easing: 'steps(1, end)' }));
    frames.push({ backgroundPositionX: `${-size * (COLS - 1)}px`, opacity: 0, offset: 1 });
    const a = el.current.animate(frames, { duration: fast ? FX_MS / 2 : FX_MS, fill: 'forwards' });
    return () => a.cancel();
  }, []);
  return (
    <span
      ref={el}
      class="fx sheet"
      data-fx={sheet}
      aria-hidden="true"
      style={{
        width: size,
        height: size,
        bottom,
        backgroundImage: `url(${src})`,
        backgroundSize: `${size * COLS}px ${size}px`,
        backgroundPositionX: `${-size * 2}px`,
        ...(FX_META[sheet]?.dir === side ? { transform: 'translateX(-50%) scaleX(-1)' } : {}),
      }}
    />
  );
}
