import { uiUrl } from './skin.ts';

/**
 * HDP F1–F6 — ngôn ngữ UI kiểu Octopath (owner chốt Q11 "đổi sang kiểu Octopath tối giản").
 * Bộ ảnh `hdp-ui-oc` (art/src/hd2d/hdp-ui-oc, Claude duyệt vòng 2–3 ngày 2026-12-16) vẽ ×3, slice trong manifest theo px logic.
 * Khối này nạp SAU bộ P03-UK nên đè lên: nền mực đêm phẳng, viền mảnh kem/vàng, hàng chọn là dải vàng nhạt, chữ sáng.
 *
 * Khác `nine()` trong skin.ts: `oc()` chỉ đặt border-image (nguồn, slice, bề rộng vẽ) — bề rộng viền bố cục giữ nguyên
 * như cũ nên không làm xô lệch layout các bảng đã duyệt; ảnh được vẽ đúng 1/3 kích thước gốc (nét pixel 1:1 với logic).
 */
type Rep = 'stretch' | 'repeat' | 'round';
const S = 3;
function oc(id: string, l: number, t = l, r = l, b = t, fill = true, rep: Rep = 'stretch'): string {
  const px = (n: number) => `${n}px`;
  return `border-style:solid;border-image-source:url(${uiUrl(id)});border-image-slice:${t * S} ${r * S} ${b * S} ${l * S}${fill ? ' fill' : ''};border-image-width:${px(t)} ${px(r)} ${px(b)} ${px(l)};border-image-repeat:${rep};border-image-outset:0;image-rendering:pixelated;background:none;`;
}
/** Như `oc()` nhưng đặt luôn bề rộng viền bằng slice (dùng cho phần tử mới, không có bố cục cũ cần giữ). */
const ocb = (id: string, l: number, t = l, r = l, b = t, fill = true, rep: Rep = 'stretch') => `border-width:${t}px ${r}px ${b}px ${l}px;${oc(id, l, t, r, b, fill, rep)}`;
const img = (id: string) => `background:url(${uiUrl(id)}) center/100% 100% no-repeat;image-rendering:pixelated;`;

/** Thêm !important cho mọi khai báo (để thắng các quy tắc !important cũ trong style.css). */
const imp = (css: string) => css.replace(/;/g, '!important;');
const INK = '#f2ead2';
const GOLD = '#e8c77a';
const DARK = '#241a08';

/** Dải vàng tan mép (hàng đang chọn, nút chính): mép chấm lát lại theo chiều dọc nên hạt pixel luôn vuông dù hàng cao hay thấp. */
const band = () => `${oc('oc-row-select', 30, 0, 30, 0, true, 'round')}border-image-repeat:stretch round;border-width:0;`;

export function octopathCss(): string[] {
  return [
    // ---------- F1: bảng — mọi loại bảng một khung mực đêm, chữ sáng (bỏ nền da/giấy/ngọc của P03-UK) ----------
    ...['dialogue', 'large', 'small', 'settings', 'shop', 'quest', 'bag', 'pets', 'learn', 'confirm'].map(
      (k) => `.skin-${k}{${oc('oc-frame', 12)}background:rgba(10,13,15,.62);background-clip:padding-box;color:${INK};}.skin-${k} .muted{color:#b9b19c;opacity:1}`,
    ),
    // Sổ nhiệm vụ / học kỹ năng trước là giấy sáng chữ nâu → nay nền tối: đổi màu chữ.
    `.skin-quest h2,.skin-learn h2{color:${GOLD}!important;text-shadow:0 1px 1px #000!important}`,
    `.qdetail,.qdesc,.qobj .qhint,.qrw.slots .qrw-text{color:${INK}!important}.qdesc{color:#d8cfb8!important}.qtitle{color:${GOLD}!important}`,
    `.qsec{color:${GOLD}!important;border-bottom-color:rgba(232,199,122,.25)!important}.qdetail{border-left-color:rgba(232,199,122,.25)!important}`,
    `.qrow{color:${INK}}.qrow.on,.qrow.on .qprog{color:${DARK}}`,
    // Nút của cả game (thay nút đỏ hoa văn vàng P03-UK và ô viền trắng): chính = dải vàng tan mép, phụ = dải tối có gạch vàng
    // ở đáy, bỏ/thả/xoá = dải đỏ sẫm. Không viền hộp nên nhiều nút cạnh nhau không thành lưới ô.
    `.btn.btn{border:0;border-image:none;border-radius:0;box-shadow:none;min-height:40px;padding:0 18px;font-weight:700;color:${INK};text-shadow:0 1px 1px #000;background:linear-gradient(90deg,transparent,rgba(232,199,122,.75) 20%,rgba(232,199,122,.75) 80%,transparent) bottom/100% 1px no-repeat,linear-gradient(90deg,rgba(243,234,211,.05),rgba(243,234,211,.13) 50%,rgba(243,234,211,.05));}`,
    `.btn.btn:hover:not(:disabled){filter:none;color:#fff;background:linear-gradient(90deg,transparent,${GOLD} 14%,${GOLD} 86%,transparent) bottom/100% 2px no-repeat,linear-gradient(90deg,rgba(232,199,122,.12),rgba(232,199,122,.34) 50%,rgba(232,199,122,.12));}`,
    `.btn.btn.small{min-height:44px;padding:0 12px;}.btn.btn.btn:active:not(:disabled),.btn.btn.btn.on{border:0;border-image:none;}.btn.btn:active:not(:disabled){transform:translateY(1px)}`,
    `.btn.btn.primary{${band()}color:${DARK};text-shadow:none;padding:0 32px;}`,
    `.btn.btn.primary:hover:not(:disabled){${band()}color:#120b00;filter:brightness(1.14);}`,
    `.btn.btn.danger{color:#ffd0c4;background:linear-gradient(90deg,rgba(134,40,24,.35),rgba(134,40,24,.85) 30%,rgba(134,40,24,.85) 70%,rgba(134,40,24,.35));}`,
    `.btn.btn.danger:hover:not(:disabled){background:linear-gradient(90deg,rgba(170,52,30,.5),#a8361f 30%,#a8361f 70%,rgba(170,52,30,.5));}`,
    `.btn.btn.quiet{background:none;color:#aaa18b;padding:0 12px;}.btn.btn.quiet:hover:not(:disabled){background:none;color:#ff9f88;}`,
    `.btn.btn.btn:disabled{border:0;border-image:none;background:linear-gradient(90deg,transparent,rgba(243,234,211,.07) 30%,rgba(243,234,211,.07) 70%,transparent);color:#8b8474;text-shadow:none;opacity:1;}`,
    // Màn quản lý (menu.css): hàng đang chọn và lệnh đang trỏ dùng dải vàng đã duyệt, con trỏ ▶ bên trái.
    `.s-row.on::before,.s-row.cmd:hover::before,.s-row.cmd:focus-visible::before{background:none!important;${band()}}`,
    `.s-row.cmd:hover{color:${DARK}}`,
    // Danh sách nhiệm vụ dùng chung dải vàng, icon nằm trong phần đặc của dải.
    `.scrim .qrow.qrow{border:0;border-image:none;padding:4px 18px 4px 34px;}.scrim .qrow.qrow.on,.scrim .qrow.qrow:hover{${band()}}.scrim .qrow.qrow.on::before{left:6px;}`,
    `.s-row.on::after,.s-row.cmd:focus-visible::after{content:'';position:absolute;left:-12px;top:50%;width:14px;height:14px;margin-top:-7px;${img('oc-cursor-1')}animation:occur .8s steps(1) infinite;pointer-events:none;}`,
    // F6: mở bảng giữa màn → HUD và tên NPC lùi lại; hội thoại đáy → ẩn khung chat (đỡ chữ xuyên khung).
    `.game:has(.scrim:not(.bottom)) :is(.hud-status,.hud-map,.hud-minimap,.hud-menu,.hud-net){opacity:.35;transition:opacity .2s}`,
    `.game:has(.scrim:not(.bottom)) .world-labels,.game:has(.scrim) .chat{opacity:0;transition:opacity .2s;pointer-events:none}`,
    // Tiêu đề bảng: chữ vàng trên một đường kẻ trang trí (không còn bảng tên).
    `.dialog:not(.bottom)>h2:first-of-type,.dialog:not(.bottom) .bag-head>h2{border:0;border-image:none;background:none;display:block;min-height:0;padding:0 0 8px;margin:0 0 10px;color:${GOLD};font-size:var(--t-lg);letter-spacing:.04em;text-shadow:0 1px 1px #000;position:relative;}`,
    `.dialog:not(.bottom)>h2:first-of-type::after,.dialog:not(.bottom) .bag-head>h2::after{content:'';position:absolute;left:0;right:0;bottom:0;height:6px;${oc('oc-divider-h', 24, 0, 24, 0, true)}border-width:0 24px;box-sizing:border-box;}`,
    `.uk-divider{height:6px;border-width:0 24px;${oc('oc-divider-h', 24, 0, 24, 0, true)}}`,
    // Nút đóng: chữ X mảnh.
    `.btn-close{${img('oc-close')}border:0;width:36px;height:36px;background-size:24px 24px;}.btn-close:hover{background-image:url(${uiUrl('oc-close-hover')})}.btn-close:active{transform:scale(.92)}`,
    // Tab: thẻ phẳng, tab đang chọn có gạch vàng ở đáy.
    `.tab,.bag-tab{${oc('oc-tab', 8, 6)}color:#cfc6ae;text-shadow:0 1px 1px #000;}`,
    `.tab:hover:not(:disabled),.bag-tab:hover{${oc('oc-tab-active', 8, 6)}color:${INK};filter:none;}`,
    `.tab.on,.bag-tab.on{${oc('oc-tab-active', 8, 6)}color:${GOLD};font-weight:700;text-shadow:0 1px 1px #000;}`,
    // Hàng danh sách: bình thường không khung (chỉ đường kẻ mờ), rê/chọn = dải vàng nhạt + con trỏ ▶ bên trái.
    `.dialog .item,.qrow{border-image:none;border-color:transparent;background:none;box-shadow:inset 0 -1px 0 rgba(232,199,122,.16);color:${INK};position:relative;}`,
    `.skin-quest .item,.skin-learn .item{border-image:none;color:${INK}}`,
    `.qrow:hover,.dialog .item:hover{${oc('oc-row-select', 30, 0, 30, 0)}color:${DARK};text-shadow:none;filter:none;}`,
    `.qrow:hover .muted,.dialog .item:hover .muted,.qrow.on .muted{color:#4a3a1c}`,
    `.qrow.on{${oc('oc-row-select', 30, 0, 30, 0)}color:${DARK};text-shadow:none;}`,
    `.qrow.on::before,.dialog .list .item:hover::before{content:'';position:absolute;left:-14px;top:50%;width:14px;height:14px;margin-top:-7px;${img('oc-cursor-1')}animation:occur .8s steps(1) infinite;pointer-events:none;}`,
    `@keyframes occur{50%{background-image:url(${uiUrl('oc-cursor-2')});transform:translateX(2px)}}`,
    // Ô đánh dấu, thanh cuộn, tooltip, giếng lõm.
    `.qcheck{${img('oc-check-off')}}.qcheck.on{background-image:url(${uiUrl('oc-check-on')})}`,
    `.dialog::-webkit-scrollbar{width:8px}.dialog::-webkit-scrollbar-track{background:rgba(0,0,0,.25)}.dialog::-webkit-scrollbar-thumb{${img('oc-scroll-thumb')}border:0}`,
    `.dialog{scrollbar-color:#cdb36c rgba(0,0,0,.25)}`,
    `.bag-detail,.ui-tip{${oc('oc-frame-thin', 6)}color:${INK};}`,
    `.uk-inset,.prow,.gear-slot{${oc('oc-frame-thin', 6)}}`,

    // ---------- F2: HUD nổi trên cảnh, không còn dải đáy ----------
    // Màn ngang/desktop: cảnh tràn hết màn, nút nổi trên cảnh (không còn dải đáy). Màn dọc hẹp giữ dải (chat nằm trên nút).
    `@media (min-width:521px){.hud-bar{display:none!important}.game.game{--bar-h:0px}}`,
    `.uf{${oc('oc-frame-thin', 6)}color:${INK};}`,
    `.hud-map{${oc('oc-frame-thin', 6)}color:${GOLD};letter-spacing:.06em;}`,
    `.chat .body{${oc('oc-chat-frame', 8)}}`,
    `.chat .tabs button{${oc('oc-tab', 8, 6)}color:#cfc6ae;}.chat .tabs button.on{${oc('oc-tab-active', 8, 6)}color:${GOLD};}`,
    `.battle .log{${oc('oc-chat-frame', 8)}}`,
    `.toast,.hud-net{${oc('oc-frame-thin', 6)}color:${INK};}`,
    // Nút cảm ứng: D-pad một khối tối, mũi tên kem; Chọn = vòng vàng, Trở về = vòng đỏ.
    `.dpad{${img('oc-dpad')}}`,
    `.dpad button,.dpad button.up,.dpad button.down,.dpad button.left,.dpad button.right{${img('oc-dpad-arrow')}background-size:22px 22px;background-color:transparent;border:0;border-radius:0;box-shadow:none;}`,
    `.dpad button.on,.dpad button.up.on,.dpad button.down.on,.dpad button.left.on,.dpad button.right.on{background-image:url(${uiUrl('oc-dpad-arrow-pressed')})}`,
    `.dpad button.down{transform:rotate(180deg)}.dpad button.left{transform:rotate(-90deg)}.dpad button.right{transform:rotate(90deg)}`,
    `.dpad .center{display:none}`,
    `.round.a{${img('oc-btn-select')}border:0;width:84px;height:84px;color:${GOLD};text-shadow:0 1px 2px #000;}.round.a:active{${img('oc-btn-select-pressed')}}`,
    `.round.b{${img('oc-btn-back')}border:0;width:68px;height:68px;color:#f0c4b8;text-shadow:0 1px 2px #000;}.round.b:active{${img('oc-btn-back-pressed')}}`,
    // F5: bản đồ nhỏ trong khung mảnh.
    `.hud-minimap{${oc('oc-minimap-frame', 10, 10, 10, 10, false)}border-radius:0;box-shadow:none;background:rgba(14,18,20,.82);}`,
    `.hud-minimap canvas{border-radius:0}`,
    // F4: theo dõi nhiệm vụ — mảnh giấy da sẫm mép rách, ghim đỏ; chữ sáng.
    // Khung vẽ bằng lớp ::before (không đặt border-image lên chính khối chữ: chữ co giãn/cắt 2 dòng tự do bên trong).
    `.hud .hud-goal,.hud .hud-status .hud-goal{${imp('position:relative;isolation:isolate;border:0;border-image:none;background:none;border-radius:0;box-shadow:none;padding:9px 14px 9px 12px;color:#e8dfc6;text-shadow:0 1px 1px #000;')}}`,
    `.hud .hud-goal::before{content:'';position:absolute;inset:0;z-index:-1;pointer-events:none;${ocb('quest-tracker', 12, 10)}}`,
    `.hud .hud-goal b{color:${GOLD}!important}.hud .hud-goal span{color:#e8dfc6!important}`,

    // ---------- F3: bảng tên NPC — biểu tượng vai trò + dấu !/? kiểu Octopath ----------
    `.label-npc span{display:inline-flex;align-items:center;gap:3px;padding:1px 6px 1px 4px;${ocb('npc-plate', 6, 4)}}`,
    `.label-npc[data-role] span::before{content:'';width:12px;height:12px;flex:none;display:none;image-rendering:pixelated;background:center/100% 100% no-repeat;}`,
    `.label-npc[data-role='quest'] span::before{display:block;background-image:url(${uiUrl('npc-role-main')})}`,
    `.label-npc[data-role='shop'] span::before{display:block;background-image:url(${uiUrl('npc-role-shop')})}`,
    `.label-npc[data-role='heal'] span::before{display:block;background-image:url(${uiUrl('npc-role-heal')})}`,
    ...['learn', 'teleport', 'guild'].map((r) => `.label-npc[data-role='${r}'] span::before{display:block;background-image:url(${uiUrl('npc-role-service')})}`),
    `.label-npc .lq{width:12px;height:20px}`,
    // HDP O2: NPC ở xa — tên ẩn, chỉ còn bong bóng nhỏ chứa biểu tượng vai trò (NPC không vai trò thì ẩn hẳn, trừ khi có dấu nhiệm vụ).
    `.label-npc[data-far='1'] span{font-size:0;gap:0;padding:1px 2px;}`,
    `.label-npc[data-far='1'][data-role=''] span{display:none}`,
    `.label-npc[data-q='new'] .lq{background-image:url(${uiUrl('mark-quest-new-1')});animation:lqbob 1.1s ease-in-out infinite,ocnew 1.1s steps(1) infinite;}`,
    `.label-npc[data-q='done'] .lq{display:block;background-image:url(${uiUrl('mark-quest-done-1')});animation:lqbob 1.1s ease-in-out infinite,ocdone 1.1s steps(1) infinite;}`,
    `.label-npc[data-q='active'] .lq{display:block;background-image:url(${uiUrl('mark-quest-active')});animation:none;}`,
    `@keyframes ocnew{50%{background-image:url(${uiUrl('mark-quest-new-2')})}}@keyframes ocdone{50%{background-image:url(${uiUrl('mark-quest-done-2')})}}`,
    `.qbadge.new{${img('mark-quest-new-1')}}.qbadge.done{${img('mark-quest-done-1')}}.qbadge.active{${img('mark-quest-active')}}`,
    `@media (prefers-reduced-motion: reduce){.label-npc .lq,.qrow.on::before{animation:none!important}}`,

    // ---------- G1: hộp thoại NPC ở đáy — khung ấm có hoa văn góc, bảng tên lệch trái, ▼ nhấp nháy ----------
    `.dialog.bottom{${oc('oc-dialog-frame', 16)}background:rgba(10,12,13,.72);background-clip:padding-box;color:${INK};}`,
    `.nb-name{${oc('oc-dialog-name', 10, 6)}color:${GOLD};}`,
    `.nb-sock{${img('oc-dialog-portrait')}}`,
    `.nb-choice{${oc('oc-dialog-choice', 10, 4)}color:${INK};}.nb-choice:hover,.nb-choice:focus-visible{${oc('oc-dialog-choice-hover', 10, 4)}color:${DARK};}`,
    `.nb-line .more{background:url(${uiUrl('oc-dialog-next-1')}) center/12px 10px no-repeat;image-rendering:pixelated;animation:ocnext .7s steps(1) infinite;}`,
    `@keyframes ocnext{50%{background-image:url(${uiUrl('oc-dialog-next-2')});transform:translateY(2px)}}`,

    // ---------- HDP O5: lệnh trận dạng danh sách chữ dọc kiểu Octopath (owner chọn 2026-12-22) ----------
    // Màn ngang/desktop: cột tấm tối mảnh ở mép phải cảnh, ngang tầm quân mình; rê/chọn = dải vàng + bàn tay trỏ.
    // Bảng con (kỹ năng, vật phẩm, phù) mở thành cột thứ hai bên trái cột lệnh. Màn dọc hẹp: hai cột ở đáy.
    `.battle .cmdwrap:has(.cmds){left:auto;right:max(1.5vw,calc(var(--safe-r,0px) + 8px));top:50%;bottom:auto;transform:translateY(-46%);display:flex;flex-direction:row;align-items:center;gap:10px;justify-items:initial}`,
    `.battle .cmds{display:flex;flex-direction:column;gap:3px;padding:0!important;background:none!important;border:0!important;border-radius:0!important;box-shadow:none!important}`,
    `.battle .cmds .bbtn{border:0;border-image:none;width:172px;height:34px;display:flex;align-items:center;justify-content:flex-start;gap:8px;padding:0 10px 0 8px;background:linear-gradient(90deg,rgba(8,10,14,.86),rgba(8,10,14,.62));box-shadow:inset 0 -1px 0 rgba(232,199,122,.28),inset 3px 0 0 rgba(232,199,122,.18);color:${INK};position:relative;transition:transform .08s,background .08s}`,
    `.battle .cmds .bbtn img{width:22px;height:22px;flex:none}`,
    `.battle .cmds .bbtn span{position:static;font-size:14px;font-weight:600;letter-spacing:.02em;text-shadow:0 1px 1px #000;bottom:auto}`,
    `.battle .cmds .bbtn:hover:not(:disabled),.battle .cmds .bbtn:focus-visible{${oc('oc-row-select', 30, 0, 30, 0)}color:${DARK};transform:translateX(-6px)}`,
    `.battle .cmds .bbtn:hover:not(:disabled) span,.battle .cmds .bbtn:focus-visible span{color:${DARK};text-shadow:none}`,
    `.battle .cmds .bbtn:hover:not(:disabled)::before,.battle .cmds .bbtn:focus-visible::before{content:'';position:absolute;left:-22px;top:50%;width:18px;height:18px;margin-top:-9px;${img('oc-cursor-1')}animation:occur .8s steps(1) infinite}`,
    `.battle .cmds .bbtn:active:not(:disabled){transform:translateX(-6px) scale(.98)}`,
    `.battle .cmds .bbtn:disabled{background:linear-gradient(90deg,rgba(8,10,14,.7),rgba(8,10,14,.45));color:#857f72}.battle .cmds .bbtn:disabled span{color:#8f887a}`,
    `.battle .cmds .bbtn.auto{box-shadow:inset 0 -1px 0 rgba(94,234,255,.35)}.battle .cmds .bbtn.auto.on{filter:none;background:linear-gradient(90deg,rgba(20,60,70,.9),rgba(10,30,36,.7))}`,
    `.battle .cmdsub{display:flex;flex-direction:column;flex-wrap:nowrap;gap:3px;padding:6px!important;max-height:min(62vh,420px);overflow:auto;border-radius:0!important;${oc('oc-frame-thin', 6)}background:rgba(8,10,14,.82)!important;background-clip:padding-box!important}`,
    `.battle .cmdsub .btn{flex:none;min-width:200px;text-align:left;justify-content:flex-start}`,
    // Điện thoại ngang: 7 hàng cao 44 px (vùng chạm tối thiểu) không vừa chiều cao → 2 cột ở góc dưới-phải.
    `@media (max-height:460px){.battle .cmdwrap:has(.cmds){top:auto;bottom:calc(8px + var(--safe-b,0px));transform:none;align-items:flex-end}.battle .cmds{display:grid;grid-template-columns:repeat(2,124px);gap:3px}.battle .cmds .bbtn{width:124px;height:44px;padding:0 6px}.battle .cmds .bbtn span{font-size:13px}.battle .cmds .bbtn img{width:20px;height:20px}.battle .cmdsub{max-height:calc(100vh - 80px)}}`,
    `@media (max-width:520px){.battle .cmdwrap:has(.cmds){left:50%;right:auto;top:auto;bottom:calc(10px + var(--safe-b,0px));transform:translateX(-50%);flex-direction:column-reverse}.battle .cmds{display:grid;grid-template-columns:1fr 1fr}.battle .cmds .bbtn{width:44vw;height:40px}}`,
    // ---------- G2: thẻ tên khu vực khi vào map ----------
    `.area-card{position:absolute;left:50%;top:22%;transform:translateX(-50%);width:min(640px,88vw);aspect-ratio:320/56;${img('area-title')}display:grid;place-items:center;pointer-events:none;z-index:30;animation:areacard 3.2s ease-out forwards;}`,
    `.area-card b{font-size:clamp(18px,3.4vw,28px);letter-spacing:.14em;color:#f6e7bd;text-shadow:0 2px 3px #000,0 0 8px rgba(0,0,0,.6);font-weight:700;}`,
    `.area-card i{position:absolute;left:50%;top:100%;transform:translateX(-50%);margin-top:2px;font-style:normal;font-size:clamp(14px,1.6vw,17px);font-weight:700;letter-spacing:.22em;color:#ffe9b0;white-space:nowrap;text-shadow:0 1px 2px #000,0 0 6px rgba(0,0,0,.8);}`,
    `.area-card i::after{content:'';display:block;margin:3px auto 0;width:min(260px,52vw);aspect-ratio:200/20;${img('area-title-sub')}}`,
    `@keyframes areacard{0%{opacity:0;transform:translateX(-50%) translateY(6px)}12%{opacity:1;transform:translateX(-50%)}78%{opacity:1}100%{opacity:0}}`,
    `.game:has(.area-card) .world-labels{opacity:0;transition:opacity .3s}`,
    `@media (prefers-reduced-motion: reduce){.area-card{animation:areacard-r 3.2s linear forwards}@keyframes areacard-r{0%,85%{opacity:1}100%{opacity:0}}}`,
    // G3: gợi ý hành động trong thế giới ("Chọn · Nói chuyện") và mũi tên điểm đến.
    `.world-prompt{position:absolute;transform:translate(-50%,-100%);display:inline-flex;align-items:center;gap:6px;padding:2px 8px 2px 4px;${ocb('npc-plate', 6, 4)}color:${INK};font-size:12px;white-space:nowrap;pointer-events:none;text-shadow:0 1px 1px #000;}`,
    `.world-prompt::before{content:'';width:14px;height:14px;${img('oc-cursor-1')}}`,
    `.label-npc[data-talk='1']::after{content:'\\25B8  Chọn · Nói chuyện';white-space:pre;order:3;margin-top:3px;display:inline-flex;align-items:center;padding:1px 6px;${ocb('npc-plate', 6, 4)}font-size:11px;font-weight:600;color:${GOLD};animation:ocprompt .25s ease-out;}`,
    `@keyframes ocprompt{from{opacity:0;transform:translateY(-3px)}}`,
  ];
}
