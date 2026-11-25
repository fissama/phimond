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
  // Nút thường (nút chính giữ skin chung tới khi có gd-ui-btn-primary).
  const btn = (st: string, sel: string) =>
    add(
      `gd-ui-btn-${st}`,
      `${G} .btn:not(.primary)${sel}{${nine(`gd-ui-btn-${st}`, [40, 24, 40, 24], 0.5)}color:#f4ecd6;}${G} .btn.small:not(.primary)${sel}{border-width:8px 12px;border-image-width:8px 12px;padding:0 2px;}`,
    );
  btn('normal', '');
  btn('pressed', ':active:not(:disabled)');
  btn('disabled', ':disabled');
  const pbtn = (st: string, sel: string) => add(`gd-ui-btn-primary-${st}`, `${G} .btn.primary${sel}{${nine(`gd-ui-btn-primary-${st}`, [40, 24, 40, 24], 0.5)}color:#fff6e0;}`);
  pbtn('normal', '');
  pbtn('pressed', ':active:not(:disabled)');
  pbtn('disabled', ':disabled');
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
  // Gợi ý nổi, huy hiệu số, nút đóng.
  // Như biển trên: ảnh cao 56 px, cắt 22/22 để có lòng giữa kéo giãn được.
  add('gd-ui-hint', `${G} .garden-hint{${nine('gd-ui-hint', [28, 22, 28, 22], 0.5)}padding:0 4px;}`);
  add('gd-ui-badge', `${G} .g-side em:not(.soft){${sprite('gd-ui-badge')}min-width:24px;height:24px;padding:0 3px;line-height:24px;text-shadow:0 1px 1px #000;}`);
  add('gd-ui-close-normal', `${G} .g-x{${sprite('gd-ui-close-normal')}width:36px;height:36px;font-size:0;color:transparent;}`);
  add('gd-ui-close-pressed', `${G} .g-x:active{background-image:url(${url('gd-ui-close-pressed')});}`);
  if (!css.length) return;
  const el = document.createElement('style');
  el.id = 'garden-skin';
  el.textContent = css.join('\n');
  document.head.appendChild(el);
}
