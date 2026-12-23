import { uiUrl } from './skin.ts';
import { band, DARK, GOLD, img, INK, oc } from './skinOc.ts';

/**
 * Bộ nút chung của cả game (2026-12-23). MỌI nút lấy hình dáng và trạng thái ở đây; file khác chỉ đặt vị trí/bề rộng.
 * Ảnh: bộ `hdp-ui-oc` đã duyệt (oc-tab, oc-tab-active, oc-row-select, oc-btn-select), không có ảnh mới.
 *
 *   .btn                phiến mực đêm, gạch kem ở đáy          việc phụ
 *   .btn.primary        dải vàng, chữ mực                      việc chính, mỗi màn tối đa một
 *   .btn.danger         phiến đỏ sẫm                           xoá, thả
 *   .btn.quiet          chỉ có chữ                             lùi, bỏ qua, xoá tài khoản
 *   .btn.small / .ico   cùng hình, hẹp hơn / vuông             trong hàng danh sách
 *   .seg > .btn, .f-stars > button   nhóm chọn một             đang chọn = gạch vàng + ngọc, chữ vàng
 *
 * Trạng thái (giống nhau ở mọi loại): rê = gạch vàng, chữ sáng; nhấn = lún 1 px và tối đi; khoá = phiến xám không gạch,
 * chữ vẫn đọc được (≥ 4,5:1); bàn phím = viền vàng 2 px bên ngoài. Vùng chạm ≥ 44 px, kể cả khi hình vẽ nhỏ hơn (::before/::after).
 */
const slab = () => `${oc('oc-tab', 8, 6)}border-width:0;`;
const slabOn = () => `${oc('oc-tab-active', 8, 6)}border-width:0;`;
/** Phiến phẳng (không ảnh) cùng dáng với oc-tab: dùng khi cần màu khác. */
const flat = (fill: string, line: string) => `border:0;border-image:none;background:linear-gradient(${line},${line}) bottom/100% 2px no-repeat,${fill};`;
/** Nới vùng chạm mà không đổi hình vẽ hay vị trí nút. */
const hit = (inset: string) => `content:'';position:absolute;inset:${inset};`;

export function buttonCss(): string[] {
  const seg = ':is(.seg>.btn.btn.btn,.f-stars.f-stars>button)';
  return [
    // ---------- Nút chữ ----------
    `.btn.btn{${slab()}border-radius:0;box-shadow:none;filter:none;display:inline-flex;align-items:center;justify-content:center;gap:8px;min-width:88px;min-height:44px;max-width:100%;padding:1px 20px 3px;font-weight:700;line-height:1.15;white-space:nowrap;color:${INK};text-shadow:0 1px 1px #000;}`,
    `.btn.btn:hover:not(:disabled){${slabOn()}color:#fff;filter:none;}`,
    `.btn.btn.primary{${band()}color:${DARK};text-shadow:none;padding:0 32px;}`,
    `.btn.btn.primary:hover:not(:disabled){${band()}color:#120b00;filter:brightness(1.14);}`,
    `.btn.btn.danger{${flat('#5b1c12', '#e58a72')}color:#ffd9cf;}`,
    `.btn.btn.danger:hover:not(:disabled){${flat('#7d2716', '#ffb29c')}color:#fff;}`,
    `.btn.btn.quiet{border:0;border-image:none;background:none;color:#c9bfa6;min-width:44px;padding:0 12px;font-weight:500;}`,
    `.btn.btn.quiet:hover:not(:disabled){border:0;border-image:none;background:none;color:#fff;text-decoration:underline;text-underline-offset:5px;}`,
    `.btn.btn.quiet.danger{color:#ff9f88;}`,
    `.btn.btn.small{min-width:64px;padding:1px 14px 3px;font-size:15px;}.btn.btn.small.primary{padding:0 24px;}`,
    `.btn.btn.ico.ico{min-width:44px;width:44px;padding:0;}`,
    `.btn.btn.btn:active:not(:disabled){transform:translateY(1px);filter:brightness(.82);}`,
    `.btn.btn.btn:disabled{${flat('#312f29', '#4b473d')}color:#aaa18c;text-shadow:none;opacity:1;filter:none;cursor:default;}`,
    `.btn.btn.btn.quiet:disabled{background:none;color:#8f8775;}`,
    `.btn.btn.primary:disabled{${flat('#3d3520', '#6d5d33')}color:#b9ac86;}`,
    // Trong danh sách và khối dọc, nút rộng theo chữ, không kéo hết chiều ngang (trước đây làm gãy thư và nhiệm vụ).
    `:is(.dialog,.s-svc) .item>.btn{flex:none;}:is(.dialog,.s-svc) .list>.btn,.dialog>.btn:not(.btn-close){justify-self:start;}`,

    // ---------- Nhóm chọn một ----------
    `.seg:has(>.btn){gap:2px;}`,
    `${seg}{${slab()}appearance:none;color:#cfc6ae;min-width:64px;min-height:44px;padding:1px 16px 3px;font-size:15.5px;font-weight:500;text-shadow:0 1px 1px #000;}`,
    `${seg}:hover:not(:disabled){${slab()}color:#fff;}`,
    `:is(.seg>.btn.btn.btn,.f-stars.f-stars>button).on{${slabOn()}color:${GOLD};font-weight:700;}`,

    // ---------- Nút chữ trơn và nút biểu tượng ----------
    `.linkbtn.linkbtn,.login-box a{color:${GOLD}!important;}.linkbtn.linkbtn{min-height:44px;padding:0 12px!important;}`,
    `.t-step.t-step{${slab()}color:${INK};}.t-step.t-step:hover:not(:disabled){${slabOn()}color:#fff;}.t-step.t-step:active:not(:disabled){filter:brightness(.82);}.t-step.t-step:disabled{${flat('#312f29', '#4b473d')}color:#8f8775;}`,
    `.btn-close.btn-close,.garden-screen .g-x.g-x{${img('oc-close')}background-size:24px 24px;border:0;border-radius:0;width:44px;height:44px;font-size:0;}.btn-close.btn-close:hover,.garden-screen .g-x.g-x:hover{background-image:url(${uiUrl('oc-close-hover')});}.btn-close.btn-close:active,.garden-screen .g-x.g-x:active{transform:scale(.9);background-image:url(${uiUrl('oc-close-hover')});}`,
    `.login-box .eye.eye{width:44px;height:42px;right:0;}`,

    // ---------- HUD: cùng một vòng với Chọn / Trở về ----------
    // Nút điều khiển (Menu) lòng đen; nơi đến (Linh thú, Túi…) giữ hình minh hoạ, bỏ vành hoa văn cũ bằng cách cắt lấy phần lòng.
    `.hud-menu .rbtn.rbtn{${img('oc-btn-select')}isolation:isolate;}`,
    `.hud-menu .rbtn.rbtn:is(.pet,.bag,.quest,.settings,.crystal)::before{content:'';position:absolute;inset:9%;z-index:-1;border-radius:50%;background:center/136% 136% no-repeat;image-rendering:pixelated;}`,
    ...([['pet', 'menu-pet'], ['bag', 'menu-inventory'], ['quest', 'menu-quest'], ['settings', 'menu-settings'], ['crystal', 'menu-shop']] as const).map(([c, id]) => `.hud-menu .rbtn.rbtn.${c}::before{background-image:url(${uiUrl(id)});}`),
    `.hud-menu .rbtn.rbtn:is(.pet,.bag,.quest,.settings,.crystal){background-image:none;box-shadow:0 0 0 1px #0c0d10;}.hud-menu .rbtn.rbtn:is(.pet,.bag,.quest,.settings,.crystal)::after{content:'';position:absolute;inset:0;border-radius:50%;box-shadow:inset 0 0 0 2px #f3e7c4,inset 0 0 0 4px #14161b,inset 0 0 0 5px ${GOLD};pointer-events:none;}`,
    `.hud-menu .rbtn.rbtn{border-radius:50%;}.hud-menu .rbtn.rbtn.main::before{color:${GOLD};font-size:22px;margin-top:-4px;}`,
    `.hud-menu.open{z-index:70;}.hud-menu .rbtn.rbtn:hover{filter:brightness(1.18);}.hud-menu .rbtn.rbtn:active{transform:scale(.94);filter:brightness(.85);}`,
    // Thư, Linh Viên: chưa có hình minh hoạ riêng, đặt icon trên cùng nền xanh đêm với các nơi đến khác.
    `.hud-menu .rbtn.rbtn:is(.mail,.garden){background:radial-gradient(circle at 50% 38%,#1f5c8c,#0d3557 72%);box-shadow:0 0 0 1px #0c0d10;}.hud-menu .rbtn.rbtn:is(.mail,.garden)::after{content:'';position:absolute;inset:0;border-radius:50%;box-shadow:inset 0 0 0 2px #f3e7c4,inset 0 0 0 4px #14161b,inset 0 0 0 5px ${GOLD};pointer-events:none;}.hud-menu .fan-glyph.mail-ico{width:30px;height:30px;background:url(${uiUrl('gift_box')}) center/contain no-repeat;image-rendering:pixelated;}`,
    // Tab chat: chữ không còn bị khung chat cắt mất nửa dưới; vùng chạm nới lên trên.
    `.chat .tabs{margin-bottom:0;}.chat .tabs button.chat-tab.chat-tab{${slab()}position:relative;height:28px;padding:0 8px 3px;font-size:13px;color:#cfc6ae;}.chat .tabs button.chat-tab.on{${slabOn()}color:${GOLD};font-weight:700;}`,
    `.chat .tabs button.chat-tab.fold{flex:0 0 44px;}`,
    `.chat .tabs button.chat-tab::after{${hit('-16px 0 0 0')}}`,
    // D-pad: hình giữ nguyên, mỗi mũi tên nhận chạm rộng hơn ra phía ngoài (và một ít về tâm; nút đã xoay nên "trên" luôn là phía ngoài).
    `.dpad button::after{${hit('-18px -14px -16px -14px')}}`,

    // ---------- Trận đấu ----------
    `.battle .speed.speed{${slab()}color:${INK};height:32px;min-width:54px;padding:0 10px 2px;font-weight:700;filter:none;}.battle .speed.speed.on{${slabOn()}color:${GOLD};filter:none;}.battle .speed.speed::after{${hit('-8px -6px')}}`,
    `.battle .bbtn.auto.on{filter:none!important;}.battle .cmds .bbtn.auto.on{${slabOn()}}.battle .cmds .bbtn.auto.on span{color:${GOLD}!important;}`,
    `.battle .cmdsub .btn.btn{justify-content:flex-start;padding:1px 16px 3px;}`,

    // ---------- Bàn phím ----------
    `:is(.btn,.t-step,.btn-close,.g-x,.rbtn,.tab,.bag-tab,.s-tab,.s-link,.s-back,.linkbtn,.speed,.chat-tab,.f-stars button,.gear-slot,.cs-slot,.cs-gender,.g-side):focus-visible{outline:2px solid #ffe7a8!important;outline-offset:2px;}`,

    // ---------- Màn nhỏ ----------
    `@media (max-width:760px){.btn.btn{padding:1px 14px 3px;}.btn.btn.primary{padding:0 22px;}.login-box .btn.btn,.cs-box .btn.btn{min-width:0;padding-left:10px;padding-right:10px;}}`,
    // Điện thoại dọc: mở bảng con thì bảng con thay chỗ lệnh, không đẩy lệnh lên đè linh thú.
    // Điện thoại dọc và màn thấp: menu quạt xếp hai cột để mục cuối không nằm dưới khung chat hay nút Chọn.
    `@media (max-width:520px),(min-height:560px) and (max-height:860px){.hud-menu .fan{position:absolute;right:0;top:100%;margin-top:26px;display:grid;grid-template-columns:repeat(2,54px);gap:26px 18px;padding:12px 10px 26px;background:linear-gradient(90deg,rgba(14,13,12,.5),rgba(14,13,12,.84) 22%);}}`,
    `@media (max-width:520px){.battle .cmdwrap:has(.cmdsub) .cmds{display:none!important;}.battle .cmdsub{width:min(340px,90vw);}}`,
  ];
}
