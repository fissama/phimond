import { useEffect, useRef, useState } from 'preact/hooks';
import type { ItemDef } from '@phimond/protocol';
import type { GameWorld } from '../game/world.ts';
import { ITEM_DESC } from '../game/content.ts';
import { iconFor } from './skin.ts';

/** Phần dùng chung của mọi màn có vật phẩm: túi, cửa hàng, hòm thư, thưởng nhiệm vụ. */

export const itemDef = (world: GameWorld, id: string) => world.content.cat.items[id] as ItemDef | undefined;
/** P19: mô tả item — ưu tiên catalog server, rồi bảng client. */
export const itemDesc = (world: GameWorld, id: string) => itemDef(world, id)?.description ?? ITEM_DESC[id] ?? '';
/** Icon vật phẩm: theo trường icon của catalog (160 bản vẽ dùng chung 8 icon tộc), rồi theo id. */
export const itemIcon = (world: GameWorld, id: string) => iconFor((itemDef(world, id) as { icon?: string } | undefined)?.icon ?? id) ?? iconFor(id);

export const RARITY_VI = ['', 'Thường', 'Khá', 'Hiếm', 'Quý', 'Huyền thoại'];
export const ITEM_KIND_VI: Record<string, string> = {
  heal: 'Hồi HP', mp: 'Hồi MP', cure: 'Thuốc giải', revive: 'Hồi sinh', capture: 'Phù bắt', breeding: 'Nguyên liệu dung hợp', blessing: 'Nguyên liệu chúc phúc',
  forge_material: 'Nguyên liệu rèn', equip_enhance: 'Cường hoá trang bị', blueprint: 'Bản vẽ linh thú', exp_share: 'Chia EXP', exp_boost: 'Nhân EXP',
  expansion: 'Mở rộng', utility: 'Tiện ích', quest: 'Nhiệm vụ',
};

/** Tên vật phẩm tô màu theo độ hiếm (thay nhãn chữ bên cạnh). */
export function ItemName({ world, id }: { world: GameWorld; id: string }) {
  const r = itemDef(world, id)?.rarity ?? 1;
  return <b class={`rn r${r}`}>{itemDef(world, id) ? world.content.itemName(id) : 'Vật phẩm cũ'}</b>;
}

/** Chỉ hạ chữ đầu, giữ nguyên HP/MP/EXP. */
export const lowerFirst = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);
export const num = (n: number) => n.toLocaleString('vi-VN');

/** P03 UXR-5: chênh lệch gần nhất của một số (vàng, Tinh Thạch, số lượng) để hiện số bay/nháy. */
export function useDelta(v: number): { d: number; k: number } {
  const prev = useRef(v);
  const [st, setSt] = useState({ d: 0, k: 0 });
  useEffect(() => {
    if (v !== prev.current) {
      const d = v - prev.current;
      prev.current = v;
      setSt((o) => ({ d, k: o.k + 1 }));
      const t = setTimeout(() => setSt((o) => ({ ...o, d: 0 })), 900);
      return () => clearTimeout(t);
    }
    return undefined;
  }, [v]);
  return st;
}

/** Ví (vàng/Tinh Thạch) có số bay +/- khi thay đổi. */
export function Wallet({ v, icon, suffix, testId }: { v: number; icon: string; suffix?: string; testId?: string }) {
  const { d, k } = useDelta(v);
  const src = iconFor(icon);
  return (
    <span class="wallet" data-testid={testId} title={icon === 'currency-gold' ? 'Vàng' : 'Tinh Thạch'}>
      {src && <img src={src} alt="" />}
      <b key={k} class={d ? 'tick' : ''}>{num(v)}</b>
      {suffix ? ` ${suffix}` : null}
      {d !== 0 && (
        <i key={`f${k}`} class={`wfloat ${d > 0 ? 'up' : 'down'}`}>
          {d > 0 ? `+${num(d)}` : num(d)}
        </i>
      )}
    </span>
  );
}

/** Số lượng: nháy khi đổi. */
export function SlotQty({ n }: { n: number }) {
  const { d, k } = useDelta(n);
  return n > 1 || d ? <span key={k} class={`qty${d ? ' bump' : ''}`}>{n}</span> : null;
}
