import type { GardenCatalog, GardenState } from '@phimond/protocol';
import { BUG_ORDER, ICON_CELL, SEED_ROW, gardenImg, ready } from './art.ts';
import { orderReady, view, zoneOf, type CellView, type Zone } from './model.ts';

/**
 * Cảnh Căn Mạch Linh Viên: canvas 2D vẽ theo bố cục đã duyệt (tools/garden_scene, g2-stage2): rộng 1920, mỗi tầng
 * cao 330, 10 chậu/tầng cách 165. Cuộn dọc qua các tầng đã mở + một tầng khóa kế tiếp. Chỉ hiển thị; mọi hành động
 * đi qua GardenScreen → server.
 */

export const SCENE_W = 1920;
const TOP0 = 430; // đáy chậu tầng 1 (chừa chỗ cho thanh trên của màn vườn)
const PITCH = 330;
const SLOT_X0 = 142;
const SLOT_W = 165;
const CONTACT_Y = 175;
const CELL = 192;
/** Bảng đơn treo cạnh miệng giếng (art gd-board-orders 288×224): toạ độ cảnh, và ba tờ giấy dán sẵn trên bảng (px trong ảnh). */
const BOARD = { x: 1360, y: 30, w: 288, h: 224 };
const BOARD_PAPERS = [
  { x: 75, y: 91, w: 47, h: 59 },
  { x: 122, y: 120, w: 46, h: 57 },
  { x: 170, y: 152, w: 42, h: 49 },
] as const;
const CROP_THUMB = 160; // ô ảnh thu nhỏ trong crop-thumbs.png (khớp THUMB của install_garden_art.py)
const FONT = '"Phimond Text", Georgia, serif'; // cùng họ chữ với giao diện
const MOUTH_Y = 112;

const ZONE: Record<Zone, { walls: string[]; ledges: string[]; plaque: string; locked: string; tint: string; dark: number; pillar: string }> = {
  shallow: { walls: ['gd-wall-soil-01', 'gd-wall-soil-02', 'gd-wall-soil-03'], ledges: ['gd-ledge-mid-01', 'gd-ledge-mid-02'], plaque: 'gd-tier-plaque-blank-shallow', locked: 'gd-slot-locked-shallow', tint: '197,137,73', dark: 0, pillar: 'none' },
  deep: { walls: ['gd-wall-deep-01', 'gd-wall-deep-02', 'gd-wall-deep-03'], ledges: ['gd-ledge-deep-01', 'gd-ledge-deep-02'], plaque: 'gd-tier-plaque-blank-deep', locked: 'gd-slot-locked-deep', tint: '107,137,129', dark: 0.12, pillar: 'hue-rotate(150deg) saturate(.45) brightness(.8)' },
  abyss: { walls: ['gd-wall-abyss-01', 'gd-wall-abyss-02', 'gd-wall-abyss-03'], ledges: ['gd-ledge-abyss-01', 'gd-ledge-abyss-02'], plaque: 'gd-tier-plaque-blank-abyss', locked: 'gd-slot-locked-abyss', tint: '91,105,137', dark: 0.2, pillar: 'hue-rotate(185deg) saturate(.5) brightness(.72)' },
};

// Hàng atlas (garden-b): cây 0 sprout, 1 grow, 2 ripe, 3 harvest, 4 plant; chậu 0 idle, 1 wet, 2 water, 3 upgrade, 4 clear.
const CROP_ROW = { sprout: { r: 0, fps: 3 }, grow: { r: 1, fps: 3 }, ripe: { r: 2, fps: 4 }, harvest: { r: 3, fps: 10 }, plant: { r: 4, fps: 8 } } as const;
const POT_ROW = { idle: { r: 0, fps: 3 }, wet: { r: 1, fps: 4 }, water: { r: 2, fps: 8 }, upgrade: { r: 3, fps: 8 }, clear: { r: 4, fps: 10 } } as const;
// fx-seat (ô 128): 0 pot-seat (64,96), 1 plant-dirt (64,64), 2 harvest-dirt (64,68), 3 water-splash (64,64), 4 soil-collar S/M/L.
const SEAT = { 'pot-seat': { r: 0, px: 64, py: 96 }, 'plant-dirt': { r: 1, px: 64, py: 64 }, 'harvest-dirt': { r: 2, px: 64, py: 68 }, 'water-splash': { r: 3, px: 64, py: 64 } } as const;
// fx-big (ô 192, 8 cột).
const BIG = { 'water-rain': { r: 0, n: 6, fps: 8, px: 96, py: 112 }, 'harvest-glow': { r: 1, n: 8, fps: 10, px: 96, py: 168 }, 'pot-upgrade-flare': { r: 2, n: 8, fps: 8, px: 96, py: 112 }, 'level-up-ring': { r: 3, n: 8, fps: 8, px: 96, py: 168 } } as const;

type SeatFx = keyof typeof SEAT;
type BigFx = keyof typeof BIG;

interface SlotAnim {
  crop?: { row: 'harvest' | 'plant'; t0: number; id: string };
  pot?: { row: 'water' | 'upgrade'; t0: number };
  seat?: { row: SeatFx; t0: number };
  big?: { row: BigFx; t0: number };
  jiggle?: number;
  caught?: { bug: string; t0: number };
}

interface Floater {
  x: number;
  y: number;
  text: string;
  color: string;
  t0: number;
}

export interface SlotPick {
  tier: number;
  slot: number;
}

export class GardenScene {
  readonly canvas = document.createElement('canvas');
  private readonly ctx: CanvasRenderingContext2D;
  private g: GardenState | null = null;
  private now: () => number = () => Date.now();
  private anims = new Map<number, SlotAnim>();
  private floaters: Floater[] = [];
  private raf = 0;
  private scale = 1;
  private viewH = 0; // chiều cao khung nhìn (đơn vị cảnh)
  scrollY = 0;
  /** Màn dọc: cảnh phóng to hơn bề ngang màn nên kéo ngang được (0 ở màn ngang). */
  scrollX = 0;
  /** Điện thoại dọc: mỗi tầng gập thành 2 hàng × 5 chậu, vừa bề ngang, không kéo ngang. */
  private rows = 1;
  private sceneW = SCENE_W;
  private viewW = SCENE_W;
  private tiersSeen = 0;
  private targetScroll: number | null = null;
  selected = -1;
  private sealAnim: number | null = null;
  private rootSpan = new Map<string, number>();
  private readonly ro: ResizeObserver;
  /** Chiều cao (px CSS) phần đáy khung đang bị ngăn kéo che: cho phép cuộn thêm để chậu nào cũng nâng lên trên được. */
  private reservedBottom = 0;
  /** Gọi sau khi cuộn (để UI cập nhật tầng đang xem). */
  onScroll: (() => void) | null = null;

  constructor(
    private readonly host: HTMLElement,
    private readonly cat: GardenCatalog,
  ) {
    this.ctx = this.canvas.getContext('2d')!;
    this.canvas.className = 'garden-canvas';
    this.canvas.setAttribute('aria-label', 'Căn Mạch Linh Viên');
    host.appendChild(this.canvas);
    this.ro = new ResizeObserver(() => this.resize());
    this.ro.observe(host);
    this.resize();
    this.raf = requestAnimationFrame(this.loop);
  }

  dispose(): void {
    cancelAnimationFrame(this.raf);
    this.ro.disconnect();
    this.canvas.remove();
  }

  setState(g: GardenState, serverNow: () => number): void {
    const first = !this.g;
    this.g = g;
    this.now = serverNow;
    for (const c of g.cells) if (c.crop) gardenImg(c.crop);
    for (const c of g.cells) gardenImg(c.pot);
    this.clampScroll();
    if (first) this.scrollY = 0;
    if (this.tiersSeen !== this.visibleTiers()) {
      this.tiersSeen = this.visibleTiers(); // chiều cao cảnh đổi theo số tầng
      this.resize();
    }
    if (first && this.viewW < this.sceneW) this.scrollX = SLOT_X0 - 40;
  }

  // ------------------------------------------------------------ hình học
  get sceneH(): number {
    const tiers = this.visibleTiers();
    // Tầng cổng phong ấn còn khóa: chừa chỗ cho chân cổng lớn + bảng điều kiện treo dưới (b + 70).
    const sealedLocked = !!this.g && this.g.tiers < tiers && !!this.cat.rules.tiers[tiers - 1]?.sealed;
    return TOP0 + (tiers * this.rows - 1) * PITCH + 90 + (this.hasCover() ? 200 : 0) + (sealedLocked ? 150 : 0);
  }
  private visibleTiers(): number {
    const g = this.g;
    if (!g) return 1;
    return Math.min(this.cat.rules.tiers.length, g.tiers + 1);
  }
  private hasCover(): boolean {
    return !!this.g && this.g.tiers + 1 < this.cat.rules.tiers.length;
  }
  private base(t: number): number {
    return TOP0 + t * PITCH;
  }
  /** Gốc ô 192 của chậu ở (tầng t 0-based, chỗ i 0-based). */
  potOrigin(t: number, i: number): { x: number; y: number } {
    const perRow = this.cat.rules.slots_per_tier / this.rows;
    const row = Math.floor(i / perRow);
    const col = i % perRow;
    const cx = this.slotX0 + col * SLOT_W + SLOT_W / 2;
    return { x: cx - CELL / 2, y: this.base(t * this.rows + row) - CONTACT_Y };
  }
  private get slotX0(): number {
    return this.rows > 1 ? 0 : SLOT_X0;
  }
  /** Toạ độ màn hình (px CSS, so với host) của tâm miệng chậu: để đặt bảng/nút DOM cạnh ô. */
  slotScreen(index: number): { x: number; y: number } {
    const per = this.cat.rules.slots_per_tier;
    const o = this.potOrigin(Math.floor(index / per), index % per);
    return { x: (o.x + CELL / 2 - this.scrollX) * this.scale, y: (o.y + MOUTH_Y - this.scrollY) * this.scale };
  }
  /** Hộp thân chậu (px CSS so với host): chỗ không được để ngăn kéo hay bảng che. */
  potBox(index: number): { x: number; y: number; w: number; h: number } {
    const o = this.slotOrigin(index);
    return { x: (o.x + 32 - this.scrollX) * this.scale, y: (o.y + 50 - this.scrollY) * this.scale, w: 128 * this.scale, h: 120 * this.scale };
  }
  setReservedBottom(px: number): void {
    const v = Math.max(0, Math.round(px));
    if (v === this.reservedBottom) return;
    this.reservedBottom = v;
    this.clampScroll();
  }
  /** Đưa chậu vào vùng nhìn thấy, trên phần đáy đã dành cho ngăn kéo (dưới thanh trên ~56 px). */
  revealSlot(index: number): void {
    const o = this.slotOrigin(index);
    const k = this.scale;
    const winTop = this.scrollY + 56 / k;
    const winBot = this.scrollY + this.viewH - this.reservedBottom / k - 8 / k;
    const top = o.y + 20;
    const bot = o.y + CELL - 30;
    let y = this.scrollY;
    if (bot > winBot) y += bot - winBot;
    else if (top < winTop) y -= winTop - top;
    if (y !== this.scrollY) this.targetScroll = Math.max(0, Math.min(this.maxScroll(), y));
    const cx = o.x + CELL / 2;
    if (cx < this.scrollX + 60 || cx > this.scrollX + this.viewW - 60) {
      this.scrollX = cx - this.viewW / 2;
      this.clampScroll();
    }
  }
  /** Tầng (1-based) đang ở giữa khung nhìn. */
  centerTier(): number {
    const mid = this.scrollY + this.viewH / 2;
    const vt = Math.round((mid - TOP0 + PITCH / 2) / PITCH);
    return Math.max(1, Math.min(this.visibleTiers(), Math.floor(vt / this.rows) + 1));
  }

  private resize(): void {
    const w = Math.max(1, this.host.clientWidth);
    const h = Math.max(1, this.host.clientHeight);
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    // Màn dọc mà vừa bề ngang thì chậu chỉ còn ~27 px: phóng to theo chiều cao, thấy khoảng 3 chậu, kéo ngang để xem tiếp.
    const fold = h > w && w <= 600;
    this.rows = fold ? 2 : 1;
    this.sceneW = fold ? (this.cat.rules.slots_per_tier / 2) * SLOT_W : SCENE_W;
    this.scale = fold ? w / this.sceneW : h > w ? Math.max(w / SCENE_W, Math.min(0.66, h / this.sceneH)) : w / SCENE_W;
    this.viewH = h / this.scale;
    this.viewW = w / this.scale;
    this.canvas.style.width = `${w}px`;
    this.canvas.style.height = `${h}px`;
    this.canvas.width = Math.round(w * dpr);
    this.canvas.height = Math.round(h * dpr);
    this.clampScroll();
  }

  private get midX(): number {
    return this.scrollX + this.viewW / 2;
  }
  private maxScroll(): number {
    return Math.max(0, this.sceneH - this.viewH + this.reservedBottom / this.scale);
  }
  private clampScroll(): void {
    this.scrollY = Math.max(0, Math.min(this.maxScroll(), this.scrollY));
    this.scrollX = Math.max(0, Math.min(this.sceneW - this.viewW, this.scrollX));
  }
  scrollBy(dyCss: number, dxCss = 0): void {
    this.targetScroll = null;
    this.scrollY += dyCss / this.scale;
    this.scrollX += dxCss / this.scale;
    this.clampScroll();
    this.onScroll?.();
  }
  /** Cuộn mượt tới tầng (1-based) cho tầng nằm giữa khung. */
  scrollToTier(tier: number): void {
    const t = Math.max(1, Math.min(this.visibleTiers(), tier)) - 1;
    // Tầng cuối: cuộn hết xuống đáy (thấy trọn tầng khóa/cổng phong ấn + bảng điều kiện).
    const y = t === this.visibleTiers() - 1 ? this.maxScroll() : this.base(t * this.rows + (this.rows - 1) / 2) - 40 - this.viewH / 2;
    this.targetScroll = Math.max(0, Math.min(this.maxScroll(), y));
  }

  /** Bảng đơn chỉ treo ở bố cục một hàng (PC, điện thoại ngang); điện thoại dọc dùng nút Đơn hàng bên cạnh. */
  private boardVisible(): boolean {
    return this.rows === 1 && !!this.cat.rules.orders && !!this.g && this.g.orders.length > 0 && ready(gardenImg('gd-board-orders', true));
  }
  /** Hộp bảng đơn (px CSS so với host), null nếu không treo (cho test/UI). */
  boardBox(): { x: number; y: number; w: number; h: number } | null {
    if (!this.boardVisible()) return null;
    return { x: (BOARD.x - this.scrollX) * this.scale, y: (BOARD.y - this.scrollY) * this.scale, w: BOARD.w * this.scale, h: BOARD.h * this.scale };
  }
  /** Chạm trúng bảng đơn (toạ độ px CSS so với host). */
  pickBoard(px: number, py: number): boolean {
    if (!this.boardVisible()) return false;
    const x = px / this.scale + this.scrollX;
    const y = py / this.scale + this.scrollY;
    return x >= BOARD.x && x <= BOARD.x + BOARD.w && y >= BOARD.y && y <= BOARD.y + BOARD.h + 34;
  }
  /** Ô ở toạ độ màn hình (px CSS so với host); null nếu trúng chỗ trống. Ô của tầng khóa không trả về. */
  pick(px: number, py: number): SlotPick | null {
    if (!this.g) return null;
    const x = px / this.scale + this.scrollX;
    const y = py / this.scale + this.scrollY;
    const per = this.cat.rules.slots_per_tier;
    const perRow = per / this.rows;
    for (let t = 0; t < this.g.tiers; t++) {
      for (let r = 0; r < this.rows; r++) {
        const b = this.base(t * this.rows + r);
        if (y < b - 270 || y > b + 30) continue;
        const i = Math.floor((x - this.slotX0) / SLOT_W);
        if (i < 0 || i >= perRow) return null;
        return { tier: t + 1, slot: r * perRow + i + 1 };
      }
    }
    return null;
  }

  // ------------------------------------------------------------ hiệu ứng theo sự kiện
  private anim(i: number): SlotAnim {
    let a = this.anims.get(i);
    if (!a) this.anims.set(i, (a = {}));
    return a;
  }
  private clock(): number {
    return performance.now() / 1000;
  }
  playPlant(i: number, cropId: string): void {
    // Gieo từ bảng hạt có thể rơi vào chậu ngoài khung nhìn: đưa chậu đó vào giữa.
    const cx = this.slotOrigin(i).x + CELL / 2;
    if (cx < this.scrollX + 60 || cx > this.scrollX + this.viewW - 60) this.scrollX = cx - this.viewW / 2;
    this.clampScroll();
    const a = this.anim(i);
    const t = this.clock();
    a.crop = { row: 'plant', t0: t, id: cropId };
    a.seat = { row: 'plant-dirt', t0: t };
  }
  playWater(i: number): void {
    const a = this.anim(i);
    const t = this.clock();
    a.pot = { row: 'water', t0: t };
    a.seat = { row: 'water-splash', t0: t };
    a.big = { row: 'water-rain', t0: t };
    a.jiggle = t;
  }
  playHarvest(i: number, cropId: string, amount: number, mutation: number): void {
    const a = this.anim(i);
    const t = this.clock();
    a.crop = { row: 'harvest', t0: t, id: cropId };
    a.seat = { row: 'harvest-dirt', t0: t };
    a.big = { row: 'harvest-glow', t0: t };
    const o = this.slotOrigin(i);
    const label = mutation > 0 ? `+${amount} biến dị` : `+${amount}`;
    this.floaters.push({ x: o.x + 96, y: o.y + 40, text: label, color: mutation > 0 ? '#ffe9a8' : '#ffd774', t0: t });
  }
  playUpgrade(i: number): void {
    const a = this.anim(i);
    const t = this.clock();
    a.pot = { row: 'upgrade', t0: t };
    a.seat = { row: 'pot-seat', t0: t };
    a.big = { row: 'pot-upgrade-flare', t0: t };
  }
  playPestCaught(i: number, bug: string): void {
    const a = this.anim(i);
    a.caught = { bug, t0: this.clock() };
  }
  playLevelUp(i: number): void {
    const a = this.anim(i < 0 ? 0 : i);
    a.big = { row: 'level-up-ring', t0: this.clock() };
  }
  playSealBreak(): void {
    this.sealAnim = this.clock();
  }
  floatText(i: number, text: string, color = '#bfe7ff'): void {
    const o = this.slotOrigin(i);
    this.floaters.push({ x: o.x + 96, y: o.y + 10, text, color, t0: this.clock() + 0.25 });
  }
  private slotOrigin(i: number) {
    const per = this.cat.rules.slots_per_tier;
    return this.potOrigin(Math.floor(i / per), i % per);
  }

  // ------------------------------------------------------------ vẽ
  private readonly loop = (): void => {
    this.raf = requestAnimationFrame(this.loop);
    if (this.targetScroll !== null) {
      const d = this.targetScroll - this.scrollY;
      this.scrollY += Math.abs(d) < 1 ? d : d * 0.18;
      if (Math.abs(d) < 1) this.targetScroll = null;
      this.onScroll?.();
    }
    try {
      this.draw();
    } catch {
      // ảnh chưa tải xong/ngữ cảnh mất: vẽ lại khung sau
    }
  };

  private cellDraw(im: HTMLImageElement, row: number, col: number, size: number, dx: number, dy: number, w = size, h = size): void {
    if (!ready(im)) return;
    this.ctx.drawImage(im, col * size, row * size, w, h, Math.round(dx), Math.round(dy), w, h);
  }

  private draw(): void {
    const c = this.ctx;
    const k = this.canvas.width / this.viewW;
    c.setTransform(k, 0, 0, k, -this.scrollX * k, -this.scrollY * k);
    c.imageSmoothingEnabled = false;
    const now = this.clock();
    const top = this.scrollY;
    const bottom = this.scrollY + this.viewH;
    c.fillStyle = '#0d0907';
    c.fillRect(0, top, this.sceneW, this.viewH + 2);
    const g = this.g;
    if (!g) return;
    const R = this.rows;
    const tiers = this.visibleTiers() * R; // số hàng bệ (mỗi tầng gập thành R hàng)
    const opened = g.tiers * R;
    const serverNow = this.now();
    // Nền + bệ từng tầng (vẽ cả tầng khóa kế tiếp).
    // Hai lượt: tường mọi tầng trước, rồi bệ/trụ/đèn (tường tầng dưới không được đè lên bệ tầng trên).
    for (let t = 0; t < tiers; t++) {
      const b = this.base(t);
      if (b + 60 < top || b - PITCH - 120 > bottom) continue;
      this.drawTierWall(t, opened);
    }
    // Đáy giếng phía trên tầng 1 (art vòng 2): cho thấy vườn nằm ngay dưới giếng Điền Trang.
    const mouth = gardenImg('gd-well-mouth', true);
    if (ready(mouth) && top < 260) c.drawImage(mouth, this.sceneW / 2 - 320, 0, 640, 240);
    for (let t = 0; t < tiers; t++) {
      const b = this.base(t);
      if (b + 170 < top || b - PITCH > bottom) continue;
      this.drawTierFront(t, opened);
      // Dải chuyển vùng dưới bệ tầng 3 (nông → sâu) và tầng 6 (sâu → vực).
      const band = (t + 1) / R === 3 ? gardenImg('gd-band-shallow-deep', true) : (t + 1) / R === 6 ? gardenImg('gd-band-deep-abyss', true) : null;
      if (band && ready(band) && t + 1 < tiers) for (let x = 0; x < this.sceneW; x += 512) c.drawImage(band, x, b + 50, 512, 128);
    }
    if (this.hasCover()) this.drawCover(tiers, bottom);
    this.drawProps(tiers, opened, top, bottom, now);
    // Chậu + cây (tầng đã mở).
    const per = this.cat.rules.slots_per_tier;
    for (let t = 0; t < g.tiers; t++) {
      if (this.base(t * R + R - 1) + 60 < top || this.base(t * R) - 300 > bottom) continue;
      for (let i = 0; i < per; i++) this.drawSlot(t * per + i, t, i, now, serverNow);
    }
    this.drawBoard(now);
    // Tầng khóa kế tiếp: mô đất bị rễ phủ.
    if (g.tiers < this.cat.rules.tiers.length) this.drawLockedTier(g.tiers, now);
    this.drawLight(tiers, opened, now);
    this.drawFireflies(top, bottom, now);
    // Chữ bay.
    this.floaters = this.floaters.filter((f) => now - f.t0 < 1.4);
    for (const f of this.floaters) {
      const a = Math.max(0, (now - f.t0) / 1.4);
      if (now < f.t0) continue;
      c.globalAlpha = 1 - a * a;
      c.font = `700 34px ${FONT}`;
      c.textAlign = 'center';
      c.lineWidth = 6;
      c.strokeStyle = '#14100c';
      c.strokeText(f.text, f.x, f.y - a * 80);
      c.fillStyle = f.color;
      c.fillText(f.text, f.x, f.y - a * 80);
      c.globalAlpha = 1;
    }
    // Vignette theo khung nhìn.
    const vh = this.viewH;
    const vg = c.createRadialGradient(this.midX, top + vh / 2, vh * 0.25, this.midX, top + vh / 2, this.sceneW * 0.65);
    vg.addColorStop(0, 'rgba(0,0,0,0)');
    vg.addColorStop(1, 'rgba(0,0,0,0.22)');
    c.fillStyle = vg;
    c.fillRect(0, top, this.sceneW, vh);
  }

  /** Bảng đơn treo: mỗi tờ giấy là một đơn; đủ hàng thì viền vàng nhấp nháy, đã giao thì đóng dấu. */
  private drawBoard(now: number): void {
    const g = this.g;
    if (!g || !this.boardVisible()) return;
    const c = this.ctx;
    const board = gardenImg('gd-board-orders', true);
    const bob = Math.round(Math.sin(now * 1.3) * 2); // treo đung đưa rất nhẹ
    const by = BOARD.y + bob;
    c.drawImage(board, BOARD.x, by);
    const stamp = gardenImg('gd-stamp-done', true);
    const sheet = gardenImg('crop-thumbs');
    let nReady = 0;
    g.orders.slice(0, 3).forEach((ord, i) => {
      const r = BOARD_PAPERS[i]!;
      const px = BOARD.x + r.x;
      const py = by + r.y;
      if (ord.done) {
        c.fillStyle = 'rgba(30,18,10,.38)';
        c.fillRect(px, py, r.w, r.h);
        if (ready(stamp)) c.drawImage(stamp, 0, 0, 64, 48, Math.round(px + r.w / 2 - 28), Math.round(py + r.h / 2 - 21), 56, 42);
        return;
      }
      const it = ord.items[0];
      const idx = it ? this.cat.crop_order.indexOf(it.crop) : -1;
      if (idx >= 0 && ready(sheet)) {
        const size = 34;
        c.imageSmoothingEnabled = true;
        c.drawImage(sheet, (idx % 10) * CROP_THUMB, Math.floor(idx / 10) * CROP_THUMB, CROP_THUMB, CROP_THUMB, Math.round(px + r.w / 2 - size / 2), Math.round(py + r.h / 2 - size / 2), size, size);
        c.imageSmoothingEnabled = false;
      }
      if (orderReady(g, ord)) {
        nReady++;
        c.strokeStyle = `rgba(255,214,110,${0.55 + 0.4 * Math.sin(now * 5)})`;
        c.lineWidth = 3;
        c.strokeRect(px - 1.5, py - 1.5, r.w + 3, r.h + 3);
      }
    });
    c.font = `700 26px ${FONT}`;
    c.textAlign = 'center';
    c.lineJoin = 'round';
    c.lineWidth = 6;
    c.strokeStyle = '#14100c';
    const label = nReady > 0 ? `Bảng đơn: ${nReady} đã đủ hàng` : 'Bảng đơn';
    c.strokeText(label, BOARD.x + BOARD.w / 2, by + BOARD.h + 26);
    c.fillStyle = nReady > 0 ? '#ffe39a' : '#f0e2c2';
    c.fillText(label, BOARD.x + BOARD.w / 2, by + BOARD.h + 26);
  }

  private drawTierWall(t: number, opened: number): void {
    const c = this.ctx;
    const tier = Math.floor(t / this.rows) + 1;
    const z = ZONE[zoneOf(tier)];
    const b = this.base(t);
    const y0 = t === 0 ? Math.min(0, this.scrollY) : b - PITCH - 50;
    const y1 = b - 50;
    const wall = gardenImg(z.walls[t % z.walls.length]!);
    if (ready(wall)) {
      c.save();
      c.beginPath();
      c.rect(0, y0, this.sceneW, y1 - y0 + (t === this.visibleTiers() * this.rows - 1 ? 400 : 0));
      c.clip();
      // Ô 512 vẽ 514 để mép ô không lộ khe nền khi thu nhỏ không làm mịn.
      for (let y = Math.floor(y0 / 512) * 512; y < y1 + 400; y += 512) for (let x = 0; x < this.sceneW; x += 512) c.drawImage(wall, x, y, 514, 514);
      c.restore();
    }
    // Ấm màu + tối dần theo độ sâu; tầng khóa tối hơn.
    c.save();
    c.globalCompositeOperation = 'multiply';
    c.globalAlpha = 0.1;
    c.fillStyle = 'rgb(168,92,44)';
    c.fillRect(0, y0, this.sceneW, y1 - y0);
    c.globalAlpha = 0.05 + t * 0.005;
    c.fillStyle = `rgb(${z.tint})`;
    c.fillRect(0, y0, this.sceneW, y1 - y0);
    c.restore();
    const dark = z.dark + (t >= opened ? 0.35 : 0);
    if (dark > 0) {
      c.fillStyle = `rgba(5,8,14,${dark})`;
      c.fillRect(0, y0, this.sceneW, y1 - y0);
    }
    const glow = c.createLinearGradient(0, b - 250, 0, b);
    glow.addColorStop(0, 'rgba(0,0,0,0)');
    glow.addColorStop(1, t >= opened ? 'rgba(0,0,0,0)' : 'rgba(224,166,64,.06)');
    c.fillStyle = glow;
    c.fillRect(0, b - 250, this.sceneW, 250);
  }

  private drawTierFront(t: number, opened: number): void {
    const c = this.ctx;
    const tier = Math.floor(t / this.rows) + 1;
    const fold = this.rows > 1;
    const z = ZONE[zoneOf(tier)];
    const b = this.base(t);
    // Bệ: lát ngang, chồng 2px để không hở.
    const ledge = gardenImg(z.ledges[t % z.ledges.length]!);
    if (ready(ledge)) for (let x = -40; x < this.sceneW; x += 510) c.drawImage(ledge, Math.round(x), b - 50);
    if (t >= opened) {
      c.fillStyle = 'rgba(5,8,14,0.35)';
      c.fillRect(0, b - 50, this.sceneW, 168);
    }
    // Trụ che hai đầu bệ (đổi tông theo vùng nếu trình duyệt hỗ trợ filter).
    const left = gardenImg(t % 2 ? 'gd-pillar-02' : 'gd-pillar-01');
    const right = gardenImg(t % 2 ? 'gd-pillar-01' : 'gd-pillar-02');
    c.save();
    if (z.pillar !== 'none' && 'filter' in c) c.filter = z.pillar;
    if (!fold && ready(left)) c.drawImage(left, 0, b - 340);
    if (!fold && ready(right)) c.drawImage(right, this.sceneW - 160, b - 340);
    c.restore();
    if (fold) {
      // Gập 2 hàng: không trụ/đèn (chừa chỗ cho chậu), chỉ biển tầng ở hàng trên.
    } else if (t < opened) {
      const decor = gardenImg(t % 2 ? 'gd-decor-08' : 'gd-decor-07');
      if (ready(decor) && zoneOf(tier) === 'shallow') c.drawImage(decor, t % 2 ? this.sceneW - 164 : 0, b - 146);
      const lit = gardenImg('gd-lantern-lit');
      if (ready(lit)) {
        c.drawImage(lit, 42, b - 348);
        c.drawImage(lit, this.sceneW - 140, b - 348);
      }
    } else {
      const unlit = gardenImg('gd-lantern-unlit');
      if (ready(unlit)) c.drawImage(unlit, 42, b - 348);
    }
    // Biển tầng.
    // Biển tầng: phóng to + chữ viền tối để đọc được cả trên điện thoại (thay khi có biển nền tối, xem docs/garden/ART-BRIEF-v2.md).
    const px = fold ? -132 : Math.max(0, this.scrollX - SLOT_X0 + 40); // kéo ngang thì biển tầng đi theo
    if (fold && t % this.rows !== 0) return;
    const plaque2 = gardenImg(`${z.plaque.replace('-blank-', '-v2-')}`, true);
    const plaque = gardenImg(z.plaque);
    if (ready(plaque2)) c.drawImage(plaque2, 148 + px, b - 312, 192, 64);
    else if (ready(plaque)) c.drawImage(plaque, 160 + px, b - 308, 168, 60);
    c.font = `700 30px ${FONT}`;
    c.textAlign = 'center';
    c.lineJoin = 'round';
    c.lineWidth = 6;
    c.strokeStyle = '#1c1108';
    c.strokeText(`Tầng ${tier}`, 244 + px, b - 268);
    c.fillStyle = '#fff1cf';
    c.fillText(`Tầng ${tier}`, 244 + px, b - 268);
  }

  private drawLockedTier(t: number, now: number): void {
    const c = this.ctx;
    const tier = t + 1;
    const info = this.cat.rules.tiers[t];
    if (!info) return;
    const z = ZONE[zoneOf(tier)];
    const b = this.base(t * this.rows);
    const per = this.cat.rules.slots_per_tier;
    const gate2 = gardenImg('gd-seal-gate-v2', true);
    const roots = gardenImg('gd-lock-roots', true);
    if (ready(roots)) {
      // Một tấm rễ phủ kín cả tầng (art vòng 2) thay cho 10 ụ đất giống nhau.
      c.save();
      if (z.pillar !== 'none' && 'filter' in c) c.filter = z.pillar;
      for (let r = 0; r < this.rows; r++) for (let x = 0; x < this.sceneW; x += 384) c.drawImage(roots, x, this.base(t * this.rows + r) - 300, 384, 300);
      c.restore();
    }
    if (info.sealed && !this.sealAnim) {
      // Tầng cuối: cổng phong ấn ở giữa, rễ khóa hai bên.
      const f = Math.floor(now * 4) % 4;
      if (ready(gate2)) c.drawImage(gate2, f * 640, 0, 640, 320, this.sceneW / 2 - 320, b - 300, 640, 320);
      else {
        const gate = gardenImg('gd-seal-gate');
        if (ready(gate)) c.drawImage(gate, f * 256, 0, 256, 256, this.sceneW / 2 - 128, b - 240, 256, 256);
      }
    }
    const locked = gardenImg(z.locked);
    for (let i = 0; i < per && !ready(roots); i++) {
      if (info.sealed && (i === 4 || i === 5)) continue;
      const o = this.potOrigin(t, i);
      if (ready(locked)) c.drawImage(locked, o.x + 16, b - 200 + 20, 160, 200);
    }
    // Bảng điều kiện mở tầng (đỡ phải mở bảng Mở tầng mới biết cần gì).
    if (!this.sealAnim) {
      const bk = Math.min(1, (this.viewW * 0.92) / 560); // bảng luôn lọt trong khung nhìn
      const lv = this.g?.level ?? 0;
      const ok = lv >= info.unlock_level;
      const text = `${info.sealed ? 'Cổng phong ấn' : `Tầng ${tier}`}: cấp vườn ${info.unlock_level}, ${info.unlock_cost.toLocaleString('vi-VN')}◈`;
      const board = gardenImg('gd-lock-board', true);
      c.font = `700 32px ${FONT}`;
      // Trên bảng gỗ: vùng chữ rộng 460 px, chữ dài (cổng phong ấn) thì thu nhỏ cho vừa.
      const fit = ready(board) ? Math.min(32, Math.floor((32 * 460 * bk) / c.measureText(text).width)) : 32;
      c.font = `700 ${fit}px ${FONT}`;
      const w = c.measureText(text).width + 56;
      const y = info.sealed ? (ready(gate2) ? b + 70 : b - 300) : b - 130;
      if (ready(board)) c.drawImage(board, this.midX - 280 * bk, y - 68 * bk, 560 * bk, 120 * bk);
      else {
        c.fillStyle = 'rgba(16,10,6,.82)';
        c.strokeStyle = ok ? '#f0c55a' : 'rgba(214,178,96,.55)';
        c.lineWidth = 3;
        c.beginPath();
        c.roundRect(this.midX - w / 2, y - 34, w, 52, 26);
        c.fill();
        c.stroke();
      }
      c.textAlign = 'center';
      c.fillStyle = ok ? '#ffe39a' : '#e8d8b4';
      c.fillText(text, this.midX, y + 6);
    }
    if (this.sealAnim) {
      const gate = gardenImg('gd-seal-gate');
      const f = Math.min(7, Math.floor((this.clock() - this.sealAnim) * 8));
      if (ready(gate2)) c.drawImage(gate2, (f % 4) * 640, (1 + Math.floor(f / 4)) * 320, 640, 320, this.sceneW / 2 - 320, b - 300, 640, 320);
      else if (ready(gate)) c.drawImage(gate, (f % 4) * 256, (1 + Math.floor(f / 4)) * 256, 256, 256, this.sceneW / 2 - 128, b - 240, 256, 256);
      if (this.clock() - this.sealAnim > 1.4) this.sealAnim = null;
    }
  }

  /** Số giả ngẫu nhiên cố định theo n: đồ trang trí không nhảy chỗ giữa các khung hình. */
  private rnd(n: number): number {
    const v = Math.sin(n * 127.1 + 311.7) * 43758.5453;
    return v - Math.floor(v);
  }

  /** Đồ trang trí garden-h: dưới chậu thì rễ phát sáng + đồ vùng sâu, giữa các chậu thì nấm/dụng cụ. Chỉ khi bố cục 1 hàng. */
  private drawProps(tiers: number, opened: number, top: number, bottom: number, now: number): void {
    if (this.rows !== 1) return;
    const c = this.ctx;
    const per = this.cat.rules.slots_per_tier;
    // Giọt sương treo trên tường + nấm/dụng cụ ở khe giữa hai chậu (vẽ sau bệ, trước chậu nên chậu che bớt).
    for (let t = 0; t < Math.min(tiers, opened); t++) {
      const b = this.base(t);
      if (b + 60 < top || b - PITCH - 120 > bottom) continue;
      const tier = t + 1;
      if (zoneOf(tier) !== 'shallow') continue;
      const dew = gardenImg('gd-prop-shallow-dew', true);
      if (ready(dew)) {
        for (let k = 0; k < 3; k++) {
          const x = 470 + this.rnd(t * 7 + k) * 1200;
          c.globalAlpha = 0.78 + 0.2 * Math.sin(now * 1.6 + x);
          c.drawImage(dew, Math.round(x), b - PITCH - 40 + (t === 0 ? 150 : 0), 60, 110);
        }
        c.globalAlpha = 1;
      }
      const prop = gardenImg(t % 2 ? 'gd-prop-shallow-tools' : 'gd-prop-shallow-mushrooms', true);
      if (ready(prop)) {
        const w = t % 2 ? 84 : 104;
        const h = t % 2 ? 84 : 73;
        const gap = 1 + Math.floor(this.rnd(t + 40) * (per - 1)); // khe giữa chậu gap-1 và gap
        c.drawImage(prop, Math.round(SLOT_X0 + gap * SLOT_W - w / 2), b - 50 - h + 14, w, h);
      }
    }
    // Vùng tối dưới tầng cuối đã mở: rễ phát sáng nhịp thở + đồ trang trí vùng sâu.
    if (!this.hasCover()) return;
    const y = this.base(tiers - 1) + 70;
    if (y > bottom) return;
    const vein = gardenImg('gd-vein-glow', true);
    if (ready(vein)) {
      c.save();
      c.globalCompositeOperation = 'screen';
      c.globalAlpha = 0.5 + 0.3 * Math.sin(now * 1.1);
      for (let x = 0; x < this.sceneW; x += 512) c.drawImage(vein, x, y + 150, 512, 96);
      c.restore();
    }
    const kinds: { id: string; w: number; h: number }[] = [
      { id: 'gd-prop-deep-bucket', w: 128, h: 128 },
      { id: 'gd-prop-deep-lantern', w: 96, h: 128 },
      { id: 'gd-prop-deep-crystal', w: 128, h: 144 },
      { id: 'gd-prop-deep-chest', w: 160, h: 96 },
    ];
    const slots = [330, 760, 1180, 1600];
    for (let i = 0; i < slots.length; i++) {
      const k = kinds[(i + tiers) % kinds.length]!;
      const img = gardenImg(k.id, true);
      if (!ready(img)) continue;
      const x = slots[i]! + (this.rnd(i + tiers * 3) - 0.5) * 120;
      c.save();
      if ('filter' in c) c.filter = 'brightness(.8)';
      c.drawImage(img, Math.round(x - k.w / 2), y + 250 - k.h + (i % 2) * 24, k.w, k.h);
      c.restore();
      if (k.id === 'gd-prop-deep-crystal' || k.id === 'gd-prop-deep-lantern') {
        const gx = x;
        const gy = y + 250 - k.h * 0.5;
        const g = c.createRadialGradient(gx, gy, 4, gx, gy, 110);
        const a = 0.14 + 0.06 * Math.sin(now * 1.7 + i);
        g.addColorStop(0, k.id === 'gd-prop-deep-crystal' ? `rgba(120,190,255,${a})` : `rgba(255,200,110,${a})`);
        g.addColorStop(1, 'rgba(0,0,0,0)');
        c.save();
        c.globalCompositeOperation = 'screen';
        c.fillStyle = g;
        c.fillRect(gx - 110, gy - 110, 220, 220);
        c.restore();
      }
    }
  }

  /** Đom đóm lơ lửng: 4 khung 16 px, bay vòng chậm, nhấp nháy. */
  private drawFireflies(top: number, bottom: number, now: number): void {
    const img = gardenImg('gd-firefly', true);
    if (!ready(img)) return;
    const c = this.ctx;
    const n = this.rows === 1 ? 9 : 4;
    c.save();
    c.globalCompositeOperation = 'screen';
    for (let i = 0; i < n; i++) {
      const bx = this.rnd(i * 3 + 1) * this.sceneW;
      const by = top + this.rnd(i * 3 + 2) * Math.max(200, Math.min(bottom, this.sceneH) - top);
      const x = bx + Math.sin(now * (0.25 + this.rnd(i) * 0.2) + i * 2) * 60;
      const y = by + Math.cos(now * (0.2 + this.rnd(i + 9) * 0.2) + i) * 34;
      c.globalAlpha = 0.45 + 0.45 * Math.max(0, Math.sin(now * 1.3 + i * 1.7));
      const f = Math.floor(now * 6 + i) % 4;
      c.drawImage(img, f * 16, 0, 16, 16, Math.round(x), Math.round(y), 32, 32);
    }
    c.restore();
  }

  private drawCover(tiers: number, bottom: number): void {
    const c = this.ctx;
    const cover = gardenImg('gd-tier-lock-cover');
    const y = this.base(tiers - 1) + 70;
    if (y > bottom) return;
    if (ready(cover)) {
      c.save();
      if ('filter' in c) c.filter = 'brightness(.55) saturate(.65)';
      for (let yy = y; yy < Math.max(y + 1, bottom); yy += 330) for (let x = 0; x < this.sceneW; x += 192) c.drawImage(cover, 0, 0, 192, 512, x, yy, 192, 330);
      c.restore();
    }
    const fade = c.createLinearGradient(0, y + 60, 0, y + 330);
    fade.addColorStop(0, 'rgba(13,9,7,0)');
    fade.addColorStop(1, 'rgba(13,9,7,.86)');
    c.fillStyle = fade;
    c.fillRect(0, y, this.sceneW, Math.max(340, bottom - y + 2));
  }

  private drawLight(tiers: number, opened: number, now: number): void {
    const c = this.ctx;
    c.save();
    c.globalCompositeOperation = 'screen';
    for (let t = 0; t < Math.min(tiers, opened) && this.rows === 1; t++) {
      const b = this.base(t);
      for (const [x, ph] of [
        [90, t * 0.9],
        [this.sceneW - 92, t * 0.9 + 1.7],
      ] as const) {
        const pulse = 1 + Math.sin(now * ((2 * Math.PI) / 2.8) + ph) * 0.035;
        const y = b - 256;
        const r = 260;
        const grd = c.createRadialGradient(x, y, 0, x, y, r);
        grd.addColorStop(0, `rgba(255,190,100,${0.2 * pulse})`);
        grd.addColorStop(1, 'rgba(255,190,100,0)');
        c.fillStyle = grd;
        c.fillRect(x - r, y - r, 2 * r, 2 * r);
      }
    }
    c.restore();
  }

  /**
   * Bong bóng "chín"/"có sâu" 64×64 tại (cx, top). Dùng art `bubble-ripe` / `bubble-pest` (4 khung như bubble-thirsty)
   * khi đã có; chưa có thì vẽ tạm bằng canvas + icon trong icons.png.
   */
  private drawBubble(kind: 'ripe' | 'pest', cx: number, top: number, now: number): void {
    const c = this.ctx;
    const art = gardenImg(`bubble-${kind}`, true);
    // Vẽ 80 px (to hơn bong bóng khát 64 px): trên điện thoại cảnh thu còn ~0,4 lần, phải nhìn ra từ xa.
    if (ready(art)) {
      c.drawImage(art, (Math.floor(now * 4) % 4) * 64, 0, 64, 64, Math.round(cx - 40), Math.round(top - 16), 80, 80);
      return;
    }
    const bob = Math.round(Math.sin(now * 3.2) * 3);
    const y = top + 24 + bob;
    const ring = kind === 'ripe' ? '#f0c55a' : '#e2553f';
    if (kind === 'ripe') {
      const glow = c.createRadialGradient(cx, y, 6, cx, y, 54);
      glow.addColorStop(0, 'rgba(255,214,110,.55)');
      glow.addColorStop(1, 'rgba(255,214,110,0)');
      c.fillStyle = glow;
      c.fillRect(cx - 54, y - 54, 108, 108);
    }
    c.fillStyle = '#fff8e6';
    c.strokeStyle = ring;
    c.lineWidth = 4;
    c.beginPath();
    c.arc(cx, y, 30, 0, Math.PI * 2);
    c.moveTo(cx - 8, y + 28);
    c.lineTo(cx, y + 40);
    c.lineTo(cx + 8, y + 28);
    c.fill();
    c.stroke();
    const icons = gardenImg('icons');
    const [col, row] = ICON_CELL[kind === 'ripe' ? 'produce-D' : 'bug-badge']!;
    if (ready(icons)) c.drawImage(icons, col * 48, row * 48, 48, 48, cx - 22, y - 22, 44, 44);
  }

  /** Bề rộng gốc cây (px) đo từ khung sprout để chọn cỡ mô đất S/M/L. */
  private collarSize(cropId: string): number {
    const known = this.rootSpan.get(cropId);
    if (known !== undefined) return known;
    const im = gardenImg(cropId);
    if (!ready(im)) return 1;
    let size = 1;
    try {
      const cv = document.createElement('canvas');
      cv.width = CELL;
      cv.height = 7;
      const q = cv.getContext('2d', { willReadFrequently: true })!;
      q.drawImage(im, 0, 162, CELL, 7, 0, 0, CELL, 7);
      const d = q.getImageData(0, 0, CELL, 7).data;
      let lo = CELL;
      let hi = -1;
      for (let y = 0; y < 7; y++)
        for (let x = 0; x < CELL; x++)
          if (d[(y * CELL + x) * 4 + 3]! > 0) {
            lo = Math.min(lo, x);
            hi = Math.max(hi, x);
          }
      const w = hi >= lo ? hi - lo + 1 : 100;
      size = w <= 40 ? 0 : w <= 70 ? 1 : 2;
    } catch {
      size = 1;
    }
    this.rootSpan.set(cropId, size);
    return size;
  }

  private drawSlot(index: number, t: number, i: number, now: number, serverNow: number): void {
    const c = this.ctx;
    const g = this.g!;
    const cell = g.cells[index];
    if (!cell) return;
    const v = view(this.cat, cell, serverNow);
    const a = this.anims.get(index);
    const o = this.potOrigin(t, i);
    const ax = o.x + CELL / 2;
    const ay = o.y + MOUTH_Y;
    // Bóng chậu.
    const sh = gardenImg('gd-shadow-pot');
    if (ready(sh)) c.drawImage(sh, ax - 75, o.y + CONTACT_Y - 28, 150, 28);
    // Chậu (hàng một lần nếu đang chạy, không thì ẩm/nghỉ).
    const pot = gardenImg(cell.pot);
    let potRow: { r: number; fps: number } = v.moist && cell.crop ? POT_ROW.wet : POT_ROW.idle;
    let potT = now;
    let potLoop = true;
    if (a?.pot) {
      const def = POT_ROW[a.pot.row];
      if ((now - a.pot.t0) * def.fps < 4) {
        potRow = def;
        potT = now - a.pot.t0;
        potLoop = false;
      } else a.pot = undefined;
    }
    const pf = potLoop ? Math.floor(potT * potRow.fps) % 4 : Math.min(3, Math.floor(potT * potRow.fps));
    this.cellDraw(pot, potRow.r, pf, CELL, o.x, o.y);
    // Hào quang biến dị (lớp sau) khi cây đã lớn.
    const auraLv = cell.crop && cell.mutation > 0 && (v.stage === 'grow' || v.stage === 'sparkle' || v.stage === 'ripe') ? cell.mutation : 0;
    if (auraLv) this.drawAura(auraLv, 0, o, now);
    // Cây.
    const cropAnim = a?.crop && (now - a.crop.t0) * CROP_ROW[a.crop.row].fps < 4 ? a.crop : undefined;
    if (a && a.crop && !cropAnim) a.crop = undefined;
    const showCrop = cell.crop || cropAnim;
    if (showCrop) {
      const csh = gardenImg('gd-shadow-crop-small');
      if (ready(csh) && cell.crop) c.drawImage(csh, ax - 48, ay - 24, 96, 24);
      c.save();
      const jig = a?.jiggle !== undefined ? now - a.jiggle : 9;
      if (jig >= 0 && jig < 0.7) c.translate(Math.round(Math.sin(jig * 38) * 3 * (1 - jig / 0.7)), 0);
      if (cropAnim) {
        const def = CROP_ROW[cropAnim.row];
        this.cellDraw(gardenImg(cropAnim.id), def.r, Math.min(3, Math.floor((now - cropAnim.t0) * def.fps)), CELL, ax - 96, ay - 168);
      } else if (v.stage === 'seed') {
        const fam = this.cat.crops[cell.crop]?.family ?? 'H';
        this.cellDraw(gardenImg('seeds'), SEED_ROW[fam] ?? 0, Math.floor(now * 4) % 4, 96, ax - 48, ay - 84);
      } else if (cell.crop) {
        const def = v.stage === 'sprout' ? CROP_ROW.sprout : v.ripe ? CROP_ROW.ripe : CROP_ROW.grow;
        this.cellDraw(gardenImg(cell.crop), def.r, Math.floor(now * def.fps + index * 0.37) % 4, CELL, ax - 96, ay - 168);
      }
      c.restore();
      // Mô đất ôm gốc + nửa trước chậu để cây "cắm" vào chậu.
      if (cell.crop && v.stage !== 'seed') {
        const seat = gardenImg('fx-seat');
        this.cellDraw(seat, 4, this.collarSize(cell.crop), 128, ax - 64, ay - 96);
      }
      if (ready(pot)) c.drawImage(pot, pf * CELL, potRow.r * CELL + MOUTH_Y, CELL, CELL - MOUTH_Y, Math.round(o.x), Math.round(o.y + MOUTH_Y), CELL, CELL - MOUTH_Y);
    }
    if (auraLv) this.drawAura(auraLv, 1, o, now);
    // Lấp lánh 85–99%.
    if (v.stage === 'sparkle' && !cropAnim && !v.pest) {
      for (let s = 0; s < 6; s++) {
        const ph = now * 1.6 + s * 1.9 + index;
        if (Math.sin(ph * 3) <= 0.2) continue;
        const sx = ax + Math.round(Math.sin(s * 2.3 + index) * 44);
        const sy = ay - 40 - Math.round((ph * 20) % 70);
        c.fillStyle = s % 2 ? '#fff3b0' : '#e0a640';
        c.fillRect(sx, sy, 3, 3);
        c.fillStyle = '#fff';
        c.fillRect(sx + 1, sy - 3, 1, 3);
        c.fillRect(sx + 1, sy + 3, 1, 3);
        c.fillRect(sx - 3, sy + 1, 3, 1);
        c.fillRect(sx + 3, sy + 1, 3, 1);
      }
    }
    // Sâu: dấu cắn trên cây + sâu bò trên miệng chậu.
    if (v.pest && cell.pest && !cropAnim) {
      // Sâu bò trên miệng chậu; dấu hiệu chính là bong bóng "có sâu" phía trên (lá cắn cũ dễ nhầm thành cây khác nên bỏ).
      const sp = Math.max(0, BUG_ORDER.indexOf(cell.pest));
      const bx = ax + Math.round(Math.sin(now * 1.7 + index) * 34) - 44;
      const im = gardenImg('bugs');
      if (ready(im)) c.drawImage(im, (Math.floor(now * 6) % 4) * 64, (sp * 3 + 1) * 64, 64, 64, Math.round(bx), Math.round(ay - 70), 88, 88);
    }
    if (a?.caught) {
      const el = now - a.caught.t0;
      if (el * 8 < 4) {
        const sp = Math.max(0, BUG_ORDER.indexOf(a.caught.bug));
        const im = gardenImg('bugs');
        if (ready(im)) c.drawImage(im, Math.min(3, Math.floor(el * 8)) * 64, (sp * 3 + 2) * 64, 64, 64, ax - 44, ay - 70, 88, 88);
      } else a.caught = undefined;
    }
    // Bong bóng trạng thái, ưu tiên sâu > chín > khát (đúng thứ tự việc khi chạm).
    if (!cropAnim && (v.pest || v.ripe || v.thirsty)) {
      const h = v.stage === 'seed' ? 40 : v.stage === 'sprout' ? 64 : 110;
      if (v.pest) this.drawBubble('pest', ax, ay - h - 62, now + index * 0.3);
      else if (v.ripe) this.drawBubble('ripe', ax, ay - h - 62, now + index * 0.3);
      else this.cellDraw(gardenImg('bubble-thirsty'), 0, Math.floor(now * 4) % 4, 64, ax - 32, ay - h - 62);
    }
    // FX đặt chậu/gieo/thu/tưới (ô 128) và FX lớn (ô 192).
    if (a?.seat) {
      const def = SEAT[a.seat.row];
      const f = Math.floor((now - a.seat.t0) * 8);
      if (f < 4) {
        const anchorY = a.seat.row === 'pot-seat' ? o.y + CONTACT_Y : ay;
        this.cellDraw(gardenImg('fx-seat'), def.r, f, 128, ax - def.px, anchorY - def.py);
      } else a.seat = undefined;
    }
    if (a?.big) {
      const def = BIG[a.big.row];
      const f = Math.floor((now - a.big.t0) * def.fps);
      if (f < def.n) {
        const anchorY = def.py === 168 ? o.y + 168 + 0 : ay;
        this.cellDraw(gardenImg('fx-big'), def.r, f, 192, ax - def.px, anchorY - def.py);
      } else a.big = undefined;
    }
    if (index === this.selected) {
      c.save();
      c.strokeStyle = '#f0c55a';
      c.lineWidth = 4;
      c.setLineDash([10, 7]);
      c.lineDashOffset = -now * 18;
      c.strokeRect(o.x + 18, o.y - 40, 156, 220);
      c.restore();
    }
  }

  private drawAura(level: number, layer: 0 | 1, o: { x: number; y: number }, now: number): void {
    const c = this.ctx;
    if (layer === 0 && level <= 2) {
      // Hào quang cấp 1–2 mờ ở 1x: thêm quầng sáng cộng màu (đã duyệt 2026-11-19).
      const cx = o.x + 96;
      const cy = o.y + 80;
      const r = 70;
      const col = level === 1 ? '255,198,85' : '132,221,210';
      c.save();
      c.globalCompositeOperation = 'screen';
      const grd = c.createRadialGradient(cx, cy, 6, cx, cy, r);
      grd.addColorStop(0, `rgba(${col},${0.26 + Math.sin(now * 3) * 0.04})`);
      grd.addColorStop(1, `rgba(${col},0)`);
      c.fillStyle = grd;
      c.fillRect(cx - r, cy - r, r * 2, r * 2);
      c.restore();
    }
    this.cellDraw(gardenImg('mutation-aura'), (level - 1) * 2 + layer, Math.floor(now * 6) % 4, CELL, o.x, o.y + MOUTH_Y - 168);
  }

  /** Trạng thái hiển thị một ô (cho bảng thông tin). */
  cellView(index: number): CellView | null {
    const cell = this.g?.cells[index];
    return cell ? view(this.cat, cell, this.now()) : null;
  }
}
