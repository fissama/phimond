import type { MapDef } from '@phimond/protocol';
import { specOf } from '../render/regionThemes.ts';

/**
 * HDP G2 — thẻ tên khu vực kiểu Octopath: khi bước vào map mới (không phải tải lại cảnh), tên map hiện giữa màn trên
 * dải hoa văn vàng, kèm dòng phụ (cấp khu vực hoặc loại nơi chốn), mờ dần sau ~3 giây. Chỉ là DOM trang trí,
 * không chặn chạm. Không hiện lại khi vào lại cùng map liên tiếp.
 */
let last = '';
export function areaSubtitle(map: Pick<MapDef, 'kind' | 'theme' | 'level'>): string {
  const lv = map.level;
  if (lv && lv.length >= 2 && lv[1]! > 0) return lv[0] === lv[1] ? `Cấp ${lv[0]}` : `Cấp ${lv[0]}–${lv[1]}`;
  if (lv && lv.length === 1 && lv[0]! > 0) return `Cấp ${lv[0]}`;
  const t = map.theme;
  if (t === 'city') return 'Thành thị';
  if (t === 'hall' || t === 'room') return 'Trong nhà';
  if (t === 'forest' || t === 'deep_forest') return 'Rừng';
  if (t === 'beach') return 'Bến cảng an toàn';
  if (t === 'desert') return 'Thành cổ an toàn';
  if (t === 'windrock') return 'Trại núi an toàn';
  const spec = specOf(t);
  if (spec) return spec.hub;
  if (t === 'arena') return 'Đấu trường';
  return '';
}

export function showAreaCard(map: Pick<MapDef, 'id' | 'name' | 'kind' | 'theme' | 'level'>, host: HTMLElement = document.body): void {
  if (last === map.id) return;
  last = map.id;
  host.querySelector('.area-card')?.remove();
  const d = document.createElement('div');
  d.className = 'area-card';
  d.style.setProperty('--n', String([...map.name].length)); // tên dài thì chữ nhỏ lại để không đè lên hoa văn hai đầu
  d.dataset.testid = 'area-card';
  d.setAttribute('aria-live', 'polite');
  const b = document.createElement('b');
  b.textContent = map.name;
  d.append(b);
  const sub = areaSubtitle(map);
  if (sub) {
    const i = document.createElement('i');
    i.textContent = sub;
    d.append(i);
  }
  host.appendChild(d);
  // Gỡ khi hiệu ứng mờ dần xong (dự phòng 6 s nếu trình duyệt không phát animationend).
  d.addEventListener('animationend', () => d.remove(), { once: true });
  setTimeout(() => d.remove(), 6000);
}
