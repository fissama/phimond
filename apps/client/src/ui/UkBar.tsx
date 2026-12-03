/** P03-UK: thanh pixel (rãnh 9-slice + ruột lặp) co giãn theo bề rộng khung. */
export function UkBar({ kind, v, max, label, testId }: { kind: 'hp' | 'mp' | 'xp'; v: number; max: number; label: string; testId?: string }) {
  const p = Math.max(0, Math.min(100, (v / Math.max(1, max)) * 100));
  return (
    <div class={`ukbar ${kind} ${kind === 'hp' && p < 25 && p > 0 ? 'low' : ''}`} title={`${label} ${Math.floor(v)}/${max}`} data-testid={testId ?? `mini-${kind}`}>
      <i style={{ width: `${p}%` }} />
    </div>
  );
}
