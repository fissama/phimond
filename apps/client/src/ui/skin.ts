import { assetUrl, fetchAsset } from '../assetUrl.ts';
import { octopathCss } from './skinOc.ts';
/**
 * Giao diện dùng bộ UI HD-2D đã duyệt (art-src batch 06 HUD, 07 trận, 08 menu, 09 icon, 10 logo/tải).
 * Ảnh nằm ở public/ui (sinh bằng tools/p01/sync_client_assets.py). CSS được sinh lúc chạy để đường dẫn
 * đúng với BASE_URL ở cả bản dev và bản build (tên đã băm khi build, xem `assetUrl`).
 */
export const uiUrl = (id: string) => assetUrl(`ui/${id}.png`);

type Slice = [number, number, number, number]; // trái, trên, phải, dưới (theo manifest)

/** border-image 9-slice; `k` = tỷ lệ hiển thị so với px gốc. */
function nine(id: string, s: Slice, k: number, fill = true, repeat: 'stretch' | 'repeat' | 'round' = 'stretch'): string {
  const [l, t, r, b] = s;
  const w = (n: number) => `${Math.round(n * k)}px`;
  return `border-style:solid;border-width:${w(t)} ${w(r)} ${w(b)} ${w(l)};border-image:url(${uiUrl(id)}) ${t} ${r} ${b} ${l} ${fill ? 'fill' : ''} / ${w(t)} ${w(r)} ${w(b)} ${w(l)} ${repeat};image-rendering:pixelated;background:none;`;
}
/** P03-UK: bộ khung chung vẽ ×3 (ui_scale 3) — slice ghi theo px logic, ảnh hiển thị đúng 1/3 (khối 3×3 → nét). */
const uk = (id: string, l: number, t = l, r = l, b = t, fill = true, repeat: 'stretch' | 'repeat' | 'round' = 'stretch') => nine(id, [l * 3, t * 3, r * 3, b * 3], 1 / 3, fill, repeat);
const ukSprite = (id: string) => `background:url(${uiUrl(id)}) center/100% 100% no-repeat;image-rendering:pixelated;border:0;`;
const sprite = (id: string) => `background:url(${uiUrl(id)}) center/100% 100% no-repeat;image-rendering:pixelated;border:0;`;

// P03-UK (2026-12-03): mọi bảng dùng MỘT khung đồng-vàng viền mỏng, chỉ đổi nền (da, giấy dó, ngọc, mực đêm).
// Thay bộ khung riêng từng bảng của UXR-0 (dày, ô chữ vẽ sẵn → tràn chữ).
const PANELS: Record<string, [surface: string, color: string]> = {
  dialogue: ['night', 'var(--text)'],
  large: ['night', 'var(--text)'],
  small: ['night', 'var(--text)'],
  settings: ['night', 'var(--text)'],
  shop: ['leather', '#f6e9cc'],
  quest: ['parchment', '#3a2a14'],
  bag: ['leather', '#f6e9cc'],
  pets: ['jade', '#eaf6e4'],
  learn: ['parchment', '#3a2a14'],
  confirm: ['night', 'var(--text)'],
};

export function installSkin(): void {
  if (document.getElementById('phimond-skin')) return;
  const css: string[] = [];
  for (const [cls, [surface, color]] of Object.entries(PANELS)) {
    css.push(`.skin-${cls}{${uk(`uk-panel-${surface}`, 12, 12, 12, 12, true, 'repeat')}color:${color};}`);
    if (color !== 'var(--text)') css.push(`.skin-${cls} .muted{color:${color};opacity:.72}`);
  }
  css.push(
    // Nút
    `.btn{${nine('button-secondary-normal', [75, 42, 75, 42], 0.3)}padding:0 6px;min-height:36px;color:#f4ecd6;text-shadow:0 1px 1px #000;}`,
    `.btn:active:not(:disabled),.btn.on{${nine('button-secondary-pressed', [75, 42, 75, 42], 0.3)}}`,
    `.btn:disabled{${nine('button-secondary-disabled', [75, 42, 75, 42], 0.3)}opacity:1;color:#9a9a9a;}`,
    `.btn.primary{${nine('button-primary-normal', [75, 42, 75, 42], 0.3)}color:#fff6e0;font-weight:700;}`,
    `.btn.primary:active:not(:disabled){${nine('button-primary-pressed', [75, 42, 75, 42], 0.3)}}`,
    `.btn.primary:disabled{${nine('button-primary-disabled', [75, 42, 75, 42], 0.3)}}`,
    `.btn.danger{${nine('button-primary-normal', [75, 42, 75, 42], 0.3)}}`,
    `.btn.small{min-height:30px;font-size:13px;}`,
    `.btn-close{${sprite('button-close')}width:40px;height:40px;flex:none;}`,
    `.btn-close:active{transform:scale(.94)}`,
    // Hàng danh sách, tab
    `.dialog .item{${nine('row-normal', [120, 35, 120, 35], 0.22)}padding:0 2px;min-height:44px;}`,
    `.skin-quest .item,.skin-learn .item{border-image-source:url(${uiUrl('row-selected')});color:#3a2a14}`,
    `.tab{${sprite('tab-normal')}min-width:96px;height:38px;padding:0 10px;color:#f1ead6;font-size:14px;}`,
    `.tab.on{${sprite('tab-selected')}color:#2a1d08;font-weight:700;}`,
    // HUD
    `.hud-map{${nine('map-name-panel', [120, 49, 120, 49], 0.24)}padding:0 6px;}`,
    `.fbar{${sprite('frame-bars')}background-size:100% 300%;}`,
    `.ring{${sprite('frame-portrait')}width:64px;height:64px;display:grid;place-items:center;flex:none;position:relative;}`,
    `.ring .portrait{width:46px;height:46px;border-radius:50%;border:0;}`,
    `.badge{${sprite('badge-level')}position:absolute;left:-6px;bottom:-6px;width:30px;height:30px;display:grid;place-items:center;font-size:11px;font-weight:800;color:#fff3cf;text-shadow:0 1px 1px #000;}`,
    `:root{--fill-hp:url(${uiUrl('hp-fill')});--fill-mp:url(${uiUrl('mp-fill')});--fill-xp:url(${uiUrl('xp-fill')});}`,
    `.uibar{position:relative;height:13px;width:132px;${sprite('bar-track')}}`,
    `.uibar>i{position:absolute;left:0;top:0;bottom:0;background-size:132px 100%;background-repeat:no-repeat;image-rendering:pixelated;transition:width .3s;}`,
    `.uibar.hp>i{background-image:url(${uiUrl('hp-fill')})}.uibar.mp>i{background-image:url(${uiUrl('mp-fill')})}.uibar.xp>i{background-image:url(${uiUrl('xp-fill')})}`,
    `.dialog .item .slot{${sprite('slot-normal')}flex:none;width:46px;height:46px;display:grid;place-items:center;}.dialog .item .slot .icon{width:28px;height:28px;image-rendering:pixelated;}`,
    // P19e: túi đồ dạng lưới — ô dùng bộ slot đã duyệt (batch 08), bảng chi tiết dùng khung tooltip.
    `.bslot{${sprite('slot-normal')}}.bslot.on{background-image:url(${uiUrl('slot-selected')})}.bslot.locked{background-image:url(${uiUrl('slot-locked')})}`,
    `.bag-detail{${nine('tooltip', [96, 72, 96, 72], 0.22)}}`,
    // UXR-0: tab lọc và nhãn hiệu ứng dùng ảnh pixel đã duyệt, không dùng hình CSS phẳng.
    // P03 UXR-6: tab chat cũng dùng sprite tab (thay khối bo góc CSS).
    `.chat .tabs button{${sprite('tab-normal')}border-radius:0;}.chat .tabs button.on{${sprite('tab-selected')}color:#2a1d08;}`,
    `.bag-tab{${sprite('tab-normal')}min-width:84px;height:34px;padding:0 10px;color:#f1ead6;}.bag-tab.on{${sprite('tab-selected')}color:#2a1d08;font-weight:700;}`,
    `.fx-chip{${nine('toast-panel', [84, 51, 84, 51], 0.14)}padding:0 4px;}`,
    `.cry{${sprite('currency-crystal')}display:inline-block;width:12px;height:16px;vertical-align:-3px;margin-right:4px;}`,
    `.coin{${sprite('currency-gold')}display:inline-block;width:16px;height:16px;vertical-align:-3px;margin-right:3px;}`,
    `.hud-menu .rbtn{${sprite('button-round')}width:58px;height:58px;display:grid;place-items:center;position:relative;}`,
    `.hud-menu .rbtn.main{${sprite('button-round')}}.hud-menu .rbtn.main::before{content:'\\2630';font-size:24px;color:#f6e3a8;text-shadow:0 1px 2px #000;margin-top:-6px}.hud-menu .rbtn.pet{${sprite('button-pet')}}.hud-menu .rbtn.bag{${sprite('menu-inventory')}}.hud-menu .rbtn.quest{${sprite('menu-quest')}}.hud-menu .rbtn.settings{${sprite('menu-settings')}}`,
    `.hud-bar{background:url(${uiUrl('hud-underlay')}) center/106% 122% no-repeat;}`,
    `.hud-menu .rbtn:active{transform:scale(.94)}`,
    `.hud-menu .rbtn span{position:absolute;bottom:-14px;left:50%;transform:translateX(-50%);font-size:11px;font-weight:700;white-space:nowrap;color:#fff3cf;text-shadow:0 1px 2px #000,0 0 3px #000;}`,
    `.dpad{${sprite('dpad-base')}}`,
    `.dpad button{${sprite('dpad-up-normal')}border-radius:50%;color:transparent;}`,
    ...(['up', 'down', 'left', 'right'] as const).map(
      (d) => `.dpad button.${d}{background-image:url(${uiUrl(`dpad-${d}-normal`)})}.dpad button.${d}.on{background-image:url(${uiUrl(`dpad-${d}-pressed`)})}`,
    ),
    `.dpad .center{${sprite('dpad-center')}position:absolute;left:52px;top:52px;width:46px;height:46px;pointer-events:none;}`,
    `.round{border:0;color:#fff3cf;text-shadow:0 1px 2px #000;font-weight:800;}`,
    `.round.a{${sprite('confirm-normal')}width:96px;height:90px;}.round.a:active{${sprite('confirm-pressed')}}`,
    `.round.b{${sprite('back-normal')}width:78px;height:72px;font-size:13px;}.round.b:active{${sprite('back-pressed')}}`,
    // UXR-1: nhật ký trận dùng khung chat tối (khung sáng xanh cũ chói, lạc tông cảnh); khung trạng thái pet mình dùng bảng tên trận.
    `.battle .log{${nine('chat-panel', [100, 80, 100, 80], 0.2)}}`,
    // P03 UXR-1: nút tốc độ trận bằng khung nút pixel (thay viên thuốc CSS phẳng).
    `.battle .speed{${nine('button-secondary-normal', [75, 42, 75, 42], 0.2)}border-radius:0;box-shadow:none;}`,
    // P03 UXR-2: theo dõi nhiệm vụ trong khung pixel (thay khối CSS phẳng).
    `.hud-goal{${nine('chat-panel', [100, 80, 100, 80], 0.16)}}`,
    `.battle .my-status{${nine('battle_nameplate', [72, 72, 72, 60], 0.3)}}`,
    `.chat .body{${nine('chat-panel', [100, 80, 100, 80], 0.26)}}`,
    `.chat .tabs button{${sprite('chat-tab-normal')}color:#e9e1c8;}`,
    `.chat .tabs button.on{${sprite('chat-tab-selected')}color:#fff;}`,
    `.toast{${nine('toast-panel', [84, 51, 84, 51], 0.26)}padding:0 8px;}`,
    `.hud-net{${nine('notification-banner', [236, 40, 236, 40], 0.18)}padding:0 8px;}`,
    // Trận đấu
    `.bbtn{${sprite('battle_button_normal')}width:64px;height:60px;display:grid;place-items:center;position:relative;color:#fff;}`,
    `.bbtn:active:not(:disabled){${sprite('battle_button_pressed')}}.bbtn:disabled{${sprite('battle_button_locked')}opacity:1;}`,
    `.bbtn img{width:34px;height:34px;image-rendering:pixelated;}.bbtn:disabled img{filter:grayscale(1) brightness(.6)}`,
    `.bbtn span{position:absolute;bottom:-15px;font-size:11px;font-weight:700;white-space:nowrap;text-shadow:0 1px 2px #000;}`,
    `.banner{width:min(420px,80vw);aspect-ratio:600/180;image-rendering:pixelated;display:grid;place-items:center;}`,
    `.dmg{display:inline-flex;align-items:center;height:44px;}.dmg img{height:44px;image-rendering:pixelated;margin:0 -8px}`,
    `.dmg.heal img{filter:sepia(1) hue-rotate(70deg) saturate(3)}.dmg.hurt img{filter:sepia(1) hue-rotate(-30deg) saturate(4) brightness(1.1)}`,
    // Đăng nhập, tải
    `.cs-box{${nine('dialogue-panel', [222, 87, 222, 87], 0.22)}}`,
    `.login-box{${nine('login-frame', [80, 80, 80, 80], 0.425, false)}}`,
    `.input{${nine('text-input', [132, 34, 132, 34], 0.3)}color:#f4ecd6;font-size:16px;padding:0 6px;min-height:40px;}`,
    `.loadbar{${nine('loading-bar-frame', [48, 48, 48, 48], 0.25)}width:min(360px,70vw);height:28px;}`,
    `.icon{width:28px;height:28px;image-rendering:pixelated;flex:none;}`,
    // ================= P03-UK: bộ khung chung (đè các quy tắc cũ phía trên) =================
    // Tiêu đề bảng: bảng tên mực đêm co giãn theo chữ.
    `.dialog:not(.bottom)>h2:first-of-type,.dialog:not(.bottom) .bag-head>h2{${uk('uk-panel-title', 28, 10)}display:inline-flex;align-items:center;min-height:36px;padding:0 6px;margin:0 0 10px;color:#ffe7a8;font-size:var(--t-lg);text-shadow:0 1px 1px #000;}`,
    // Nút: phụ (mặc định), chính, nguy hiểm — 4 trạng thái; cao 40 px (vùng chạm).
    ...(['secondary', 'primary', 'danger'] as const).map((k) => {
      // Mọi trạng thái khai báo đủ khung (không chỉ đổi ảnh) để thắng các quy tắc cũ cụ thể hơn.
      const sel = k === 'secondary' ? '.btn' : `.btn.${k}`;
      const f = (st: string) => uk(`uk-btn-${k}-${st}`, 14, 10);
      return [
        `${sel}{${f('normal')}min-height:40px;padding:0 8px;color:${k === 'danger' ? '#ffc9bd' : '#f4ecd6'};font-weight:${k === 'secondary' ? 600 : 700};text-shadow:0 1px 1px #000;}`,
        `${sel}:hover:not(:disabled){${f('hover')}filter:none;}`,
        `${sel}:active:not(:disabled),${sel}.on{${f('pressed')}}`,
        `${sel}:disabled{${f('disabled')}color:#a9a39a;opacity:1;}`,
      ].join('');
    }),
    `.btn.small{min-height:32px;font-size:13px;}`,
    `.btn-close{${ukSprite('uk-close-normal')}width:36px;height:36px;flex:none;}.btn-close:hover{background-image:url(${uiUrl('uk-close-hover')})}.btn-close:active{background-image:url(${uiUrl('uk-close-pressed')});transform:none}`,
    // Tab tự giãn theo chữ.
    `.tab,.bag-tab{${uk('uk-tab-normal', 14, 10)}min-width:0;width:auto;height:auto;min-height:40px;padding:0 6px;color:#e9e1c8;font-size:14px;white-space:nowrap;}`,
    `.tab:hover:not(:disabled),.bag-tab:hover{${uk('uk-tab-hover', 14, 10)}filter:none;}`,
    `.tab.on,.bag-tab.on{${uk('uk-tab-active', 14, 10)}color:#3a2a14;font-weight:700;text-shadow:none;}`,
    // Hàng danh sách.
    `.dialog .item,.qrow{${uk('uk-row-normal', 10, 8)}min-height:40px;padding:0 4px;color:#f1ecda;}`,
    `.qrow:hover,.dialog .item:hover{${uk('uk-row-hover', 10, 8)}filter:none;}`,
    `.qrow.on{${uk('uk-row-selected', 10, 8)}color:#2a1d08;}`,
    `.skin-quest .item,.skin-learn .item{${uk('uk-row-normal', 10, 8)}color:#f1ecda}`,
    // Ô vật phẩm + viền độ hiếm (lớp phủ riêng).
    `.bslot{${ukSprite('uk-slot')}position:relative;}.bslot:not(.empty):not(.locked):hover{background-image:url(${uiUrl('uk-slot-hover')});filter:none;}.bslot.on{background-image:url(${uiUrl('uk-slot-selected')})}.bslot.locked{background-image:url(${uiUrl('uk-slot-locked')})}.bslot.empty{opacity:.78}`,
    ...[1, 2, 3, 4, 5].map((r) => `.bslot.r${r}:not(.empty):not(.locked):not(.on)::after{content:'';position:absolute;inset:0;${ukSprite(`uk-rim-r${r}`)}pointer-events:none;}`),
    // Bảng chi tiết, tooltip, giếng lõm.
    `.bag-detail,.ui-tip{${uk('uk-tooltip', 10)}color:#f1ecda;}`,
    `.uk-inset,.prow,.gear-slot{${uk('uk-inset', 6)}}`,
    `.party-role{${uk('uk-tab-normal', 14, 10)}color:#e9e1c8;font-size:12.5px;min-height:32px;display:inline-flex;align-items:center;}.party-role.main{${uk('uk-tab-active', 14, 10)}color:#3a2a14;}`,
    `.uk-divider{height:6px;background:url(${uiUrl('uk-divider-h')}) 0 0/64px 6px repeat-x;image-rendering:pixelated;border:0;}`,
    // HUD
    `.uf{${uk('uk-unit-frame', 10)}color:var(--text);}`,
    `.uf-ring.l{${ukSprite('uk-ring-l')}width:64px;height:64px;}.uf-ring.s{${ukSprite('uk-ring-s')}width:40px;height:40px;}`,
    `.uf-lv{${ukSprite('uk-level-badge')}}`,
    `.ukbar{${uk('uk-bar-track', 6, 4)}position:relative;}`,
    `.ukbar>i{position:absolute;left:0;top:0;bottom:0;background-repeat:repeat-x;background-size:16px 100%;image-rendering:pixelated;transition:width .3s;}`,
    ...(['hp', 'mp', 'xp'] as const).map((k) => `.ukbar.${k}>i{background-image:url(${uiUrl(`uk-bar-fill-${k}`)})}`),
    `.hud-map{${uk('uk-mapname-plate', 24, 8)}padding:0 4px;}`,
    `.hud-minimap{${uk('uk-minimap-frame', 10, 10, 10, 10, false)}}`,
    `.chat .body{${uk('uk-chat-frame', 10, 8)}}`,
    `.chat .tabs button{${uk('uk-chat-tab-normal', 12, 8)}color:#e9e1c8;}.chat .tabs button.on{${uk('uk-chat-tab-active', 12, 8)}color:#fff;}`,
    // Hộp thoại NPC
    `.dialog.bottom{${uk('uk-dialog-frame', 14)}}`,
    `.nb-name{${uk('uk-dialog-name', 20, 8)}}`,
    `.nb-sock{${ukSprite('uk-dialog-portrait')}}`,
    `.nb-choice{${uk('uk-dialog-choice-normal', 14, 10)}}.nb-choice:hover,.nb-choice:focus-visible{${uk('uk-dialog-choice-hover', 14, 10)}}`,
    `.nb-line .more{background:url(${uiUrl('uk-dialog-next')}) 0 0/32px 16px no-repeat;image-rendering:pixelated;}`,
    // Trận đấu cũng dùng bộ chung: nhật ký = khung chat, trạng thái pet mình = khung cụm HUD.
    `.battle .log{${uk('uk-chat-frame', 10, 8)}}`,
    `.battle .my-status{${uk('uk-unit-frame', 10)}}`,
    // HDP: thanh thứ tự dùng dải tối kiểu Octopath trong style.css, không còn khung vàng.
    `.qcheck{${ukSprite('uk-check-off')}}.qcheck.on{background-image:url(${uiUrl('uk-check-on')})}`,
    // P03-R04 bàn dung hợp: khung bạc khi ô trống, vàng khi đã đặt linh thú; vòng kết quả; nét nối.
    `.altar-req .req{${uk('uk-inset', 6)}}`,
    `.altar-slot::after{${ukSprite('uk-rim-r1')}}.altar-seat.filled .altar-slot::after{background-image:url(${uiUrl('uk-rim-r5')})}.altar-ring::after{${ukSprite('uk-ring-l')}}.altar-stage::before{background:url(${uiUrl('uk-divider-h')}) 0 0/64px 6px repeat-x;image-rendering:pixelated;}`,
    `.qbadge.new{${ukSprite('uk-badge-quest-new')}}.qbadge.done{${ukSprite('uk-badge-quest-done')}}.qbadge.active{${ukSprite('uk-badge-quest-active')}}.newdot{${ukSprite('uk-badge-new')}}`,
  );
  // HDP F/G: ngôn ngữ Octopath đè lên bộ P03-UK (xem skinOc.ts).
  css.push(...octopathCss());
  const el = document.createElement('style');
  el.id = 'phimond-skin';
  el.textContent = css.join('\n');
  document.head.appendChild(el);
}

/** Ảnh số sát thương (font batch 07). */
export function damageGlyphs(text: string): string[] {
  const map: Record<string, string> = { '+': 'damage_plus', '-': 'damage_minus' };
  return [...text].map((ch) => uiUrl(map[ch] ?? (/\d/.test(ch) ? `damage_${ch}` : 'damage_miss')));
}

/** Icon cho vật phẩm/kỹ năng/trạng thái/NPC theo id (batch 09); null nếu không có. */
const known = new Set<string>();
export async function loadUiManifest(): Promise<void> {
  try {
    const r = await fetchAsset('ui/ui.json');
    if (r.ok) Object.keys((await r.json()) as Record<string, unknown>).forEach((k) => known.add(k));
  } catch {
    /* thiếu manifest: chỉ mất icon */
  }
}
export function iconFor(id: string): string | null {
  return known.has(id) ? uiUrl(id) : null;
}
