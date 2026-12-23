import { assetUrl } from '../assetUrl.ts';
import { OPTIONAL_ART } from './art.ts';

/**
 * Khung giao diện riêng của vườn (kit `garden-f`, docs/garden/ART-BRIEF-v2b.md): gỗ sẫm + rễ + viền đồng thay cho
 * khung tối chung. Mỗi khung chỉ áp khi ảnh đó đã duyệt và cài (id có trong art-v2.gen.ts); chưa có thì giữ
 * kiểu CSS cũ trong style.css. Cách dựng giống ui/skin.ts: border-image 9-slice, sinh CSS lúc chạy để đường dẫn
 * đúng tên đã băm khi build.
 */
type Slice = [number, number, number, number]; // trái, trên, phải, dưới (px ảnh gốc, theo manifest garden-f)

const url = (id: string) => assetUrl(`hd2d/garden/${id}.png`);
const has = (id: string) => OPTIONAL_ART.has(id);

/** border-image 9-slice; `k` = tỷ lệ hiển thị so với px gốc. */
function nine(id: string, s: Slice, k: number): string {
  const [l, t, r, b] = s;
  const w = (n: number) => `${Math.round(n * k)}px`;
  return (
    `border-style:solid;border-width:${w(t)} ${w(r)} ${w(b)} ${w(l)};` +
    `border-image:url(${url(id)}) ${t} ${r} ${b} ${l} fill / ${w(t)} ${w(r)} ${w(b)} ${w(l)} stretch;` +
    `border-radius:0;background:none;box-shadow:none;image-rendering:pixelated;`
  );
}
const sprite = (id: string) => `background:url(${url(id)}) center/100% 100% no-repeat;image-rendering:pixelated;border:0;border-radius:0;box-shadow:none;`;

/** Gắn CSS khung vườn một lần (gọi khi mở màn vườn). */
export function installGardenSkin(): void {
  if (document.getElementById('garden-skin')) return;
  const css: string[] = [];
  const add = (id: string, rule: string) => {
    if (has(id)) css.push(rule);
  };
  const G = '.garden-screen';
  // Bảng lớn + dải tiêu đề.
  add('gd-ui-sheet', `${G} .garden-sheet{${nine('gd-ui-sheet', [56, 56, 56, 56], 0.46)}}${G} .garden-sheet>header{border-bottom:0;padding:0 44px 4px 0;}${G} .garden-sheet-body{padding:6px 4px 4px;}`);
  add('gd-ui-sheet-title', `${G} .garden-sheet>header b{display:inline-block;min-height:32px;line-height:32px;padding:0 6px;${nine('gd-ui-sheet-title', [96, 0, 96, 0], 0.5)}}`);
  // Bảng nhỏ khi chạm một chậu.
  add('gd-ui-panel', `${G} .garden-panel{${nine('gd-ui-panel', [40, 40, 40, 40], 0.42)}padding:2px 4px;}`);
  // Thẻ: hạt, dòng kho, đơn hàng, sách; đủ điều kiện / khóa.
  add('gd-ui-card', `${G} .g-card,${G} .g-row,${G} .g-order,${G} .g-book-it{${nine('gd-ui-card', [32, 32, 32, 32], 0.4)}}${G} .g-card{padding:0 2px;}${G} .g-row,${G} .g-order{padding:0 4px;}${G} .g-book-it{padding:0;}`);
  add('gd-ui-card-ready', `${G} .g-order.ready{border-image-source:url(${url('gd-ui-card-ready')});}`);
  add('gd-ui-card-locked', `${G} .g-card.locked,${G} .g-book-it.unknown{border-image-source:url(${url('gd-ui-card-locked')});}`);
  // Nút chữ và nút đóng dùng bộ chung (ui/skinBtn.ts).
  // "Lên mặt đất" là biển gỗ cùng hàng với tên vườn, không phải nút trong bảng.
  add('gd-ui-topbar', `${G} .btn.btn.g-back,${G} .btn.btn.g-back:hover{${nine('gd-ui-topbar', [96, 32, 96, 32], 0.3)}padding:0 4px;min-height:44px;color:#f6e3a8;}`);
  // Nút cạnh phải: thường / đang mở / có việc.
  // Màn thấp (điện thoại nằm ngang): bỏ ô vuông để 6 nút vẫn vừa chiều cao.
  add('gd-ui-side-normal', `${G} .g-side{${sprite('gd-ui-side-normal')}aspect-ratio:1;align-content:center;}@media (max-height:500px){${G} .g-side{aspect-ratio:auto;}}`);
  add('gd-ui-side-on', `${G} .g-side.on,${G} .g-side:hover{background-image:url(${url('gd-ui-side-on')});}`);
  add('gd-ui-side-ready', `${G} .g-side.ready{background-image:url(${url('gd-ui-side-ready')});}`);
  // Biển trên cùng (tên vườn, cấp, vàng) + thanh EXP.
  // Biển cao 80 px, manifest ghi slice 40/40 thì lòng giữa cao 0 (trong suốt khi kéo giãn): cắt 32/32 để có 16 px lòng.
  add('gd-ui-topbar', `${G} .g-title,${G} .g-level,${G} .g-gold{${nine('gd-ui-topbar', [96, 32, 96, 32], 0.3)}padding:0 2px;}`);
  add('gd-ui-xpbar', `${G} .g-level .g-xp{height:16px;overflow:visible;${nine('gd-ui-xpbar', [24, 16, 24, 16], 0.5)}}${G} .g-level .g-xp i{margin:-4px 0;height:8px;}`);
  add('gd-ui-xpbar-fill', `${G} .g-level .g-xp i{background:url(${url('gd-ui-xpbar-fill')}) left/8px 8px repeat-x;image-rendering:pixelated;}`);
  // Màn hẹp/thấp: cột nút phải có nền gỗ riêng (trước là dải đen trống cạnh cảnh).
  css.push(`@media (max-height:500px),(max-width:700px){${G}::after{content:'';position:absolute;z-index:22;top:0;bottom:0;right:0;width:calc(68px + var(--safe-r));background:linear-gradient(90deg,#3a2413,#1c1108 14%,#140c06);box-shadow:inset 2px 0 0 #8a5a2a,-6px 0 12px rgba(0,0,0,.5);}}`);
  // Gợi ý nổi, huy hiệu số.
  // Như biển trên: ảnh cao 56 px, cắt 22/22 để có lòng giữa kéo giãn được.
  add('gd-ui-hint', `${G} .garden-hint{${nine('gd-ui-hint', [28, 22, 28, 22], 0.5)}padding:0 4px;}`);
  add('gd-ui-badge', `${G} .g-side em:not(.soft){${sprite('gd-ui-badge')}min-width:24px;height:24px;padding:0 3px;line-height:24px;text-shadow:0 1px 1px #000;}`);
  if (!css.length) return;
  const el = document.createElement('style');
  el.id = 'garden-skin';
  el.textContent = css.join('\n');
  document.head.appendChild(el);
}
