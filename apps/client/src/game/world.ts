import { effect, signal } from '@preact/signals';
import type { Character, IntentMap, IntentOp, MapDef } from '@phimond/protocol';
import type { Batch, Session } from '../net/session.ts';
import { recordWorldReady } from '../render/bench.ts';
import { Engine, type Pick, type PortalLabel, type SpawnTag } from '../render/engine.ts';
import { FleeGrace } from './fleeGrace.ts';
import { npcDecor } from './quests.ts';
import { assetUrl } from '../assetUrl.ts';
import { battleBgPath } from './battleBg.ts';
import { routes, type Goal } from './guide.ts';
import { spawnGap, spawnLabel } from './xp.ts';
import { atlasPageUrls, prefetch, hd2dUrl } from '../render/assets.ts';
import { isRegion } from '../render/regions.ts';
import { settings } from '../state/settings.ts';
import { noticeOf } from './notice.ts';
import { battleResultOpen, closeOverlay, enhanceResult, fatal, loading, starterRite, mailUnclaimed, openOverlay, overlay, pushLog, storyScene, takeErrand, toast } from '../state/ui.ts';
import { footstep, sfx, rainSfx } from '../ui/sound.ts';
import { showAreaCard } from '../ui/areaCard.ts';
import { chebyshev, type Cell, type Direction } from '../world/coords.ts';
import { Mover } from '../world/mover.ts';
import { around, findPath, rectCells } from '../world/path.ts';
import { Content, eventText, viName } from './content.ts';
import { guardianOf } from './guardians.ts';
import { activeSteps, inReach, stepLabel, stepPlace, storyProps, type ActiveStep, type StoryScene } from './story.ts';
import { partyOf } from './party.ts';
import { bindSocial } from '../state/social.ts';

const currentTheme = (c: Content, id?: string | null): string => (id ? (c.map(id)?.theme ?? '') : '');

/** Map và vị trí đang hiển thị (cho HUD). */
export const currentMap = signal<MapDef | null>(null);

/** Gợi ý hành động của nút "Chọn" (null = không có gì ở gần). Cập nhật khi nhân vật đổi ô. */
export const interactHint = signal<string | null>(null);
/** Chỉ cho e2e: không diễn cảnh truyện (localStorage `phimond.story` = `skip`), server vẫn đi đủ bước. */
const autoSkip = (): boolean => {
  try {
    return localStorage.getItem('phimond.story') === 'skip';
  } catch {
    return false;
  }
};
/** Số ô quanh điểm chạm để tìm ô đi được gần nhất khi chạm vào ô bị chặn (đánh giá T3). */
const SNAP_RADIUS = 2;

/**
 * Điều phối world phía client: nhận trạng thái server, điều khiển di chuyển, tự kích hoạt cổng/quái khi đứng đúng chỗ,
 * tương tác NPC/bệ/trụ, chuyển map. Server luôn là nguồn sự thật; ở đây chỉ chọn intent để gửi.
 */
export class GameWorld {
  mover: Mover | null = null;
  private serverOffset = 0;
  private hidden: Record<string, number> = {};
  private portalLatch: string | null = null;
  private lockedLatch: string | null = null;
  private contactLatch = new Set<string>();
  /** Quái vừa bị người khác giành mất: khi nó hiện lại, người đang đứng cạnh được giành tiếp mà không phải bước ra. */
  private lostRace = new Set<string>();
  /** Miễn chạm quái 2 giây sau khi bấm Chạy. */
  private readonly grace = new FleeGrace();
  private busy = false;
  private loadingMap: string | null = null;
  private npcLines: Record<string, string> = {};
  private readonly unsub: (() => void)[] = [];
  private hiddenTab = false;

  constructor(
    readonly engine: Engine,
    readonly content: Content,
    readonly session: Session,
    private readonly playerAsset: string,
  ) {}

  async start(): Promise<void> {
    const ch = this.session.character.value!;
    this.engine.setQuality(settings.value.quality);
    this.engine.setFpsCap(settings.value.fps);
    this.unsub.push(this.session.onBatch((b) => void this.onBatch(b)));
    this.refreshMail();
    // Thư do admin gửi chỉ INSERT vào bảng, không có sự kiện đẩy: hỏi lại mỗi 60 giây để chấm đỏ hiện khi đang chơi.
    const mailTimer = window.setInterval(() => { if (!document.hidden) this.refreshMail(); }, 60_000);
    this.unsub.push(() => window.clearInterval(mailTimer));
    this.unsub.push(
      effect(() => {
        const s = settings.value;
        this.engine.setFpsCap(s.fps);
        if (s.quality !== this.engine.currentQuality) void this.reloadScene(s.quality);
      }),
    );
    // P03-UK: nhãn NPC trên bản đồ — màu theo vai trò, huy hiệu nhiệm vụ theo tiến độ của nhân vật.
    this.unsub.push(
      effect(() => {
        const c = this.session.character.value;
        if (!c) return;
        this.engine.setNpcDecor(npcDecor(c, this.content));
      }),
    );
    this.engine.onRain = rainSfx;
    this.unsub.push(() => rainSfx(false));
    // P17: vật và người của đoạn truyện đang làm, chỉ người chơi này thấy.
    this.unsub.push(
      effect(() => {
        const c = this.session.character.value;
        const map = currentMap.value;
        if (!c || !map) return;
        this.engine.setStoryProps(c.map_id === map.id ? storyProps(c, this.content, map.id) : []);
        this.hintKey = ''; // xong một bước thì chữ trên nút phải đổi dù không đi đâu
      }),
    );
    // Bãi quái chung: server đẩy tin khi có người giành hoặc trả quái.
    this.unsub.push(
      effect(() => {
        const c = this.session.character.value;
        if (!c) return;
        this.absorb(c);
        if (c.map_id === currentMap.peek()?.id) this.refreshSpawns();
      }),
    );
    // P06: người chơi khác cùng map (server chỉ gửi khi bật GAME_PRESENCE).
    this.unsub.push(
      effect(() => {
        const o = this.session.others.value;
        const map = currentMap.value;
        if (map && loading.value === null) this.engine.setOthers(o.mapId === map.id ? o.actors : new Map());
      }),
      bindSocial(this.session),
      // Con đang ra trận đi theo sau lưng (owner 2026-12-28: chỉ một con).
      effect(() => {
        const c = this.session.character.value;
        this.engine.setFollower(c?.pets.find((p) => p.id === c.active_pet_id)?.species_id ?? '');
      }),
    );
    // Mở lớp phủ/hiện trận/mất focus → dừng di chuyển ngay (P01-R03).
    this.unsub.push(
      effect(() =>
        this.updatePause(
          overlay.value.kind !== 'none' || storyScene.value !== null || !!this.session.character.value?.garden?.inside,
          this.session.character.value?.battle != null || battleResultOpen.value,
          loading.value !== null,
        ),
      ),
    );
    // Tự kết nối lại khi mất kết nối (không gửi lại intent nào): 2s, 4s, 8s… tối đa 30s.
    let retry: ReturnType<typeof setTimeout> | null = null;
    let backoff = 2000;
    this.unsub.push(
      effect(() => {
        const st = this.session.status.value;
        if (st === 'online') backoff = 2000;
        if (st !== 'offline' || retry || !this.session.loggedIn) return;
        retry = setTimeout(() => {
          retry = null;
          void this.session.connect().catch(() => (backoff = Math.min(30000, backoff * 2)));
        }, backoff);
      }),
      () => retry && clearTimeout(retry),
    );
    const onVis = () => {
      this.hiddenTab = document.visibilityState === 'hidden';
      this.mover?.stop();
    };
    const onBlur = () => this.mover?.stop();
    document.addEventListener('visibilitychange', onVis);
    window.addEventListener('blur', onBlur);
    this.unsub.push(() => document.removeEventListener('visibilitychange', onVis), () => window.removeEventListener('blur', onBlur));
    this.engine.onFrame((dt) => this.frame(dt));
    this.engine.start();
    this.absorb(ch);
    this.newStory(ch);
    this.welcome(ch);
    await this.enterMap(ch);
  }

  /** Vài dòng hệ thống đầu tiên để hộp chat không trống và người mới biết cách chơi (đánh giá G2/L1). */
  private welcome(ch: Character): void {
    pushLog('Chào mừng đến Phimond!');
    if (!ch.pets.some((p) => !p.retired) && ch.eggs.length === 0) pushLog('Hãy chạm vào một bệ đá trong Triệu Linh Điện để nhận linh thú đầu tiên.');
    pushLog(
      matchMedia('(hover: none), (pointer: coarse)').matches
        ? 'Chạm vào chỗ muốn tới để đi, chạm vào nhân vật để nói chuyện. Cũng có thể dùng nút điều hướng và nút Chọn.'
        : 'Di chuyển: bấm vào cảnh, phím mũi tên/WASD hoặc nút điều hướng. Tương tác: nút Chọn, phím E hoặc Space.',
    );
  }

  dispose(): void {
    this.unsub.forEach((u) => u());
    this.engine.dispose();
  }

  // ------------------------------------------------------------ trạng thái server
  private leadLevel = 0;
  private absorb(ch: Character): void {
    if (ch.server_time_ms) this.serverOffset = ch.server_time_ms - Date.now();
    this.hidden = { ...ch.spawn_hidden };
    // Đổi con dẫn đầu hoặc lên cấp thì cảnh báo trên nhãn quái đổi theo.
    const lead = partyOf(ch)[0]?.level ?? 0;
    if (lead !== this.leadLevel) {
      this.leadLevel = lead;
      if (this.mover?.mapId === ch.map_id) this.engine.setSpawnTags((w) => this.spawnTag(ch.map_id, w));
    }
  }

  /** P19: đếm thư chưa nhận (lỗi mạng bỏ qua, lần sau thử lại). */
  refreshMail(): void {
    void this.session
      .mailbox()
      .then((r) => (mailUnclaimed.value = r.unclaimed))
      .catch(() => undefined);
  }

  private async onBatch(b: Batch): Promise<void> {
    const ch = b.character;
    this.absorb(ch);
    this.newStory(ch);
    // Khoá ngay từ gói tin, không chờ màn trận dựng xong bảng kết quả: cảnh truyện sau trận không được chen lên trước.
    if (b.presentation?.completed_battle) battleResultOpen.value = true;
    const fight = (b.presentation?.completed_battle ?? ch.battle) as { units?: { id: string; name: string }[] } | null | undefined;
    const unitName = (id?: string) => viName(fight?.units?.find((u) => u.id === id)?.name ?? '');
    for (const e of b.events) {
      this.grace.onEvent(e.type);
      if (e.type === 'level_gap') pushLog(e.message, 'system'); // báo ở khung chat, không hiện trong màn trận
      if (ch.battle || e.type === 'battle_start' || e.type === 'level_gap' || e.type === 'battle_capture' || ['damage', 'heal', 'miss', 'skill_cast', 'status_applied', 'defend'].includes(e.type)) continue;
      if (e.type === 'npc_dialogue') {
        // Server chọn câu theo việc người chơi đang làm: "Tên NPC: câu".
        if (e.actor_id) this.npcLines[e.actor_id] = e.message.slice(e.message.indexOf(': ') + 2);
        continue;
      }
      if (e.type === 'mail_new') this.refreshMail();
      if (e.type === 'quest_complete' || e.type === 'quest_accept') sfx('level');
      else if (e.type === 'item_spend' || e.type === 'auto_care' || e.type === 'pet_heal') sfx('magic');
      else if (e.type === 'gear_enhance') {
        enhanceResult.value = { seq: (enhanceResult.value?.seq ?? 0) + 1, detail: e.detail ?? '', plus: e.amount ?? 0 };
        sfx(e.detail === 'success' ? 'sparkle' : e.detail === 'drop' ? 'lose' : 'miss');
      } else if (e.type === 'gear_forge') sfx('level');
      else if (e.type === 'gear_equip') sfx('confirm');
      else if (e.type === 'currency_gain' && !b.presentation?.completed_battle) sfx('coin');
      pushLog(eventText(e, unitName), e.type === 'map_enter' ? 'area' : 'system');
    }
    // Đang mở màn quản lý thì khung chat bị che: báo kết quả bằng thông báo nổi.
    if (overlay.value.kind !== 'none' && !ch.battle && !b.presentation?.completed_battle) {
      const n = noticeOf(b.events, (e) => eventText(e as Parameters<typeof eventText>[0]));
      if (n) toast(n.text, n.tone === 'bad' ? 4200 : 2600, n.tone, n.key);
    }
    if (!this.mover) return;
    if (ch.map_id !== this.mover.mapId) {
      await this.enterMap(ch);
      return;
    }
    this.mover.setAuthoritative(ch.map_id, { x: ch.x, y: ch.y });
    if (ch.level !== this.labelLevel) {
      this.labelLevel = ch.level;
      this.engine.setPortalLabels((p) => this.portalLabel(p));
    }
  }
  private labelLevel = 0;

  private async enterMap(ch: Character): Promise<void> {
    const map = this.content.map(ch.map_id);
    const grid = this.content.grid(ch.map_id);
    if (!map || !grid) {
      // Thường do server đang chạy bản cũ (catalog chưa có map P01/lưới đi): báo rõ thay vì đứng im.
      fatal.value = map
        ? `Server chưa có dữ liệu va chạm của "${map.name}". Hãy build lại và chạy server bản mới (apps/game-server).`
        : `Server gửi map "${ch.map_id}" không có trong dữ liệu P01. Hãy build lại và chạy server bản mới (apps/game-server), rồi tải lại trang.`;
      return;
    }
    if (this.loadingMap === map.id) return;
    this.loadingMap = map.id;
    loading.value = map.name;
    const t0 = performance.now();
    await this.engine.loadMap(map, this.content.npcsOn(map.id), this.playerAsset, (w) => this.spawnTag(map.id, w), (p) => this.portalLabel(p));
    const latest = this.session.character.value ?? ch;
    if (!this.mover) {
      this.mover = new Mover(grid, map.id, { x: latest.x, y: latest.y }, (dir) => this.sendMove(dir));
      this.mover.onBlocked = (msg) => toast(msg);
      this.mover.stopAt = (c) => this.stopAtTrigger(c);
    } else {
      this.mover.setAuthoritative(map.id, { x: latest.x, y: latest.y }, grid);
    }
    this.mover.facing = 'down';
    this.portalLatch = this.portalAt(this.mover.cell)?.id ?? null;
    this.contactLatch.clear();
    this.lostRace.clear();
    currentMap.value = map;
    this.engine.placePlayer(this.mover.pos);
    this.engine.setPlayer(this.mover.pos, false, this.mover.facing);
    this.engine.snapCamera();
    if (map.theme === 'hall') this.engine.summonIn(); // vào Triệu Linh Điện: hiện ra giữa vòng triệu hồi
    this.refreshSpawns();
    // Giữ màn tải tối thiểu một chút để không nháy; ghi thời gian tải để đo (R08).
    const spent = performance.now() - t0;
    (window as unknown as { __phimondLastMapLoadMs?: number }).__phimondLastMapLoadMs = Math.round(spent);
    setTimeout(() => {
      loading.value = null;
      recordWorldReady();
      // HDP G2: thẻ tên khu vực sau khi màn tải tắt.
      const host = document.querySelector<HTMLElement>('.game');
      if (host) showAreaCard(map, host);
    }, Math.max(0, 250 - spent));
    this.loadingMap = null;
    this.prefetchNeighbors(map);
    if (map.wild_spawns.length) {
      // Nền trận nặng 1–2 MB: giải mã sẵn để trận đầu tiên trong map không mờ.
      this.battleBg = new Image();
      this.battleBg.src = assetUrl(battleBgPath(map.id, map.theme));
      void this.battleBg.decode().catch(() => undefined);
    }
  }
  private battleBg: HTMLImageElement | null = null;

  private async reloadScene(q: typeof settings.value.quality): Promise<void> {
    const ch = this.session.character.value;
    const map = ch && this.content.map(ch.map_id);
    this.engine.setQuality(q);
    if (!map) return;
    loading.value = map.name;
    await this.engine.loadMap(map, this.content.npcsOn(map.id), this.playerAsset, (w) => this.spawnTag(map.id, w), (p) => this.portalLabel(p));
    this.refreshSpawns();
    loading.value = null;
  }

  /** Nhãn bãi quái: loài, cấp, và cảnh báo khi quái hơn linh thú dẫn đầu quá nhiều cấp. */
  private spawnTag(mapId: string, w: { zone?: string; species_id: string }): SpawnTag {
    const lead = partyOf(this.session.character.value!)[0];
    const pct = spawnGap(this.content.cat, mapId, w.zone, lead?.level ?? 0);
    return { text: spawnLabel(this.content.cat, mapId, w.zone, this.content.speciesName(w.species_id)), warn: pct > 0 ? `Đánh đau hơn ${pct}%` : '' };
  }

  /** Biển tên trên cổng vòm: đi đâu, cấp quái, và cấp người chơi còn thiếu. */
  private portalLabel(p: MapDef['portals'][number]): PortalLabel | null {
    if (!isRegion(currentTheme(this.content, this.loadingMap ?? currentMap.value?.id))) return null;
    const to = this.content.map(p.to);
    if (!to) return null;
    const need = to.min_level ?? 0;
    const short = (this.session.character.value?.level ?? 1) < need;
    const lv = to.level;
    return { name: to.name, short, sub: short ? `Cần nhân vật cấp ${need}` : lv ? `Quái Lv ${lv[0] === lv[1] ? lv[0] : `${lv[0]}–${lv[1]}`}` : to.kind === 'safe_hub' ? 'An toàn' : undefined };
  }

  private prefetchNeighbors(map: MapDef): void {
    const next = new Set<string>();
    for (const p of map.portals) {
      if (p.locked) continue;
      next.add(p.to);
      if (p.redirect) next.add(p.redirect.to);
    }
    const urls: string[] = [];
    for (const id of next) {
      const m = this.content.map(id);
      if (m?.backdrop) urls.push(hd2dUrl(m.backdrop));
      urls.push(...atlasPageUrls(id, this.engine.currentQuality)); // bản build: trang atlas của map kề (AD5)
    }
    prefetch(urls);
  }

  // ------------------------------------------------------------ vòng khung hình
  private frame(dt: number): void {
    const m = this.mover;
    if (!m) return;
    const now = performance.now();
    this.grace.tick(now, m.paused);
    this.engine.setPlayerFade(!m.paused && this.grace.active(now) ? 0.75 + 0.25 * Math.cos(now / 80) : 1);
    m.update(dt);
    this.engine.setPlayer(m.pos, m.moving, m.facing);
    if (Math.random() < 0.05) this.refreshSpawns();
    if (m.settled && !this.busy) this.checkTriggers();
    const key = `${m.cell.x},${m.cell.y}`;
    if (key !== this.hintKey) {
      this.hintKey = key;
      interactHint.value = this.nearby()?.label ?? null;
      this.engine.talkHint = interactHint.value === 'Nói';
    }
  }

  private hintKey = '';

  /** Thứ gần nhất trong tầm 1 ô mà nút "Chọn" sẽ tương tác. */
  private nearby(): { label: string; run: () => void } | null {
    const m = this.mover;
    const map = currentMap.value;
    if (!m || !map) return null;
    const c = m.cell;
    const st = this.stepHere();
    if (st) return { label: stepLabel(st.step), run: () => void this.runStep(st) };
    const npc = this.content.npcsOn(map.id).find((n) => chebyshev(n, c) <= 1 && !this.engine.awayNpcs.has(n.id));
    if (npc) return { label: 'Nói', run: () => void this.talk(npc.id) };
    const ped = map.pedestals.find((p) => chebyshev(p, c) <= 1);
    if (ped) return { label: 'Chọn bệ', run: () => openOverlay({ kind: 'pedestal', index: ped.index }) };
    if (map.pillar && chebyshev(map.pillar, c) <= 1) return { label: map.pillar.npc ? 'Dùng trụ' : 'Chạm bia', run: () => openOverlay({ kind: 'pillar' }) };
    const well = this.gardenWell(map.id);
    if (well && chebyshev(well, c) <= 1) return { label: 'Xuống vườn', run: () => void this.enterGarden('well') };
    return null;
  }

  /** Giếng Linh Mạch (lối xuống Căn Mạch Linh Viên) nếu nằm trên map này. */
  gardenWell(mapId: string): Cell | null {
    const w = this.content.cat.garden?.rules.entrance;
    return w && w.map === mapId ? { x: w.x, y: w.y } : null;
  }

  /** Xuống Căn Mạch Linh Viên (giếng ở Điền Trang hoặc nút Menu). Server kiểm điều kiện. */
  async enterGarden(source: 'well' | 'menu'): Promise<boolean> {
    if (!this.content.cat.garden) {
      toast('Căn Mạch Linh Viên chưa mở');
      return false;
    }
    this.mover?.stop();
    closeOverlay();
    const ok = await this.intent('garden.enter', { source });
    if (ok) sfx('open');
    return ok;
  }

  /** Rời vườn: server luôn đưa về Quảng Trường. */
  async leaveGarden(): Promise<boolean> {
    return this.intent('garden.leave', {});
  }

  /** Ô đi được gần nhất (Chebyshev ≤ SNAP_RADIUS), ưu tiên ô gần điểm chạm rồi gần người chơi. */
  private snapWalkable(grid: { walkable(x: number, y: number): boolean }, c: Cell, from: Cell): Cell | null {
    let best: Cell | null = null;
    let bd = Infinity;
    for (let dy = -SNAP_RADIUS; dy <= SNAP_RADIUS; dy++)
      for (let dx = -SNAP_RADIUS; dx <= SNAP_RADIUS; dx++) {
        const q = { x: c.x + dx, y: c.y + dy };
        if (!grid.walkable(q.x, q.y)) continue;
        const d = Math.hypot(dx, dy) * 10 + chebyshev(q, from) * 0.1;
        if (d < bd) (bd = d), (best = q);
      }
    return best;
  }

  serverNow(): number {
    return Date.now() + this.serverOffset;
  }

  private refreshSpawns(): void {
    const map = currentMap.value;
    if (!map) return;
    const now = this.serverNow();
    for (const s of map.wild_spawns) this.engine.setSpawnVisible(s.id, !((this.hidden[s.id] ?? 0) > now));
  }

  private spawnVisible(id: string): boolean {
    return !((this.hidden[id] ?? 0) > this.serverNow());
  }

  private portalAt(c: Cell) {
    const map = currentMap.value;
    return map?.portals.find((p) => p.rect && c.x >= p.rect[0] && c.x < p.rect[0] + p.rect[2] && c.y >= p.rect[1] && c.y < p.rect[1] + p.rect[3]);
  }

  /**
   * Vừa bước vào vùng cổng hoặc kề quái (theo vị trí dự đoán): dừng lại để server xác nhận hết các bước,
   * rồi checkTriggers mới gửi intent (server xét vị trí đã xác nhận).
   */
  private stopAtTrigger(c: Cell): boolean {
    const map = currentMap.value;
    if (!map) return false;
    const portal = this.portalAt(c);
    const hitPortal = portal && !portal.locked && portal.id !== this.portalLatch;
    const hitBeast = map.wild_spawns.some((w) => chebyshev(w, c) <= 1 && this.spawnVisible(w.id) && !this.engine.storyNear(w.x, w.y) && !this.contactLatch.has(w.id) && this.grace.allows(w.id, performance.now()));
    return !!(hitPortal || hitBeast);
  }

  /** Đứng yên đúng vị trí server: tự đi qua cổng hoặc chạm quái kề bên. */
  private checkTriggers(): void {
    const m = this.mover!;
    const map = currentMap.value;
    if (!map || m.paused) return;
    const c = m.cell;
    const auto = this.stepHere('scene');
    if (auto && !starterRite.value && this.autoLatch !== `${auto.quest}:${auto.slot}`) {
      this.autoLatch = `${auto.quest}:${auto.slot}`; // một lần; lỗi mạng thì bấm nút để xem lại
      void this.runStep(auto);
      return;
    }
    const portal = this.portalAt(c);
    if (!portal) this.portalLatch = null;
    if (portal && portal.id !== this.portalLatch) {
      this.portalLatch = portal.id;
      if (portal.locked) {
        toast(`${this.content.mapName(portal.to)}: khu vực này chưa mở`);
      } else {
        m.stop();
        sfx('portal');
        void this.intent('world.portal', { portal_id: portal.id });
      }
      return;
    }
    // Cổng khóa: báo khi đứng kề (không có ô đi vào).
    const near = map.portals.find((p) => p.locked && p.rect && rectCells(p.rect).some((q) => chebyshev(q, c) <= 1));
    if (near && near.id !== this.lockedLatch) {
      this.lockedLatch = near.id;
      toast(`${this.content.mapName(near.to)}: khu vực này chưa mở`);
    } else if (!near) this.lockedLatch = null;

    for (const id of [...this.contactLatch]) {
      const s = map.wild_spawns.find((w) => w.id === id);
      const lost = this.lostRace.has(id) && !this.spawnVisible(id);
      if (!s || chebyshev(s, c) > 1 || lost) {
        this.contactLatch.delete(id);
        this.lostRace.delete(id);
      }
    }
    const s = map.wild_spawns.find((w) => chebyshev(w, c) <= 1 && this.spawnVisible(w.id) && !this.engine.storyNear(w.x, w.y) && !this.contactLatch.has(w.id) && this.grace.allows(w.id, performance.now()));
    if (s) {
      this.contactLatch.add(s.id);
      m.stop();
      void this.intent('world.encounter', { spawn_id: s.id }).then((ok) => {
        if (!ok && this.lastCode === 'beast_taken') this.lostRace.add(s.id);
      });
    }
  }

  private updatePause(overlayOpen: boolean, inBattle: boolean, isLoading: boolean): void {
    this.mover?.setPaused(overlayOpen || inBattle || isLoading || this.hiddenTab);
    this.engine.suspended = inBattle;
  }

  // ------------------------------------------------------------ gửi intent
  private async sendMove(dir: Direction) {
    const theme = currentMap.value?.theme;
    footstep(theme === 'forest' || theme === 'deep_forest' || theme === 'arena' || theme === 'beach' || theme === 'desert' ? 'soil' : 'stone');
    const r = await this.session.send('world.move', { direction: dir });
    return r.ok ? ({ ok: true } as const) : ({ ok: false, message: r.message } as const);
  }

  private lastCode: string | undefined;

  /** Gửi một intent không phải di chuyển (một cái một lúc). Trả true nếu được chấp nhận. */
  async intent<K extends IntentOp>(op: K, data: IntentMap[K]): Promise<boolean> {
    if (this.busy) return false;
    this.busy = true;
    try {
      const r = await this.session.send(op, data);
      this.lastCode = r.ok ? undefined : r.code;
      if (!r.ok) {
        toast(r.message, 3200, 'bad', 'act');
        sfx('error');
        return false;
      }
      return true;
    } finally {
      this.busy = false;
    }
  }

  // ------------------------------------------------------------ điều khiển
  setHeld(dir: Direction | null): void {
    if (!this.mover) return;
    if (dir && this.mover.paused && overlay.value.kind !== 'none') toast('Đóng bảng đang mở để tiếp tục di chuyển');
    if (dir) {
      this.mover.path = [];
      this.mover.tap = dir;
    }
    this.mover.held = dir;
  }

  /** Chạm/click vào cảnh. */
  tap(clientX: number, clientY: number): void {
    const p = this.engine.pick(clientX, clientY);
    if (p) this.act(p);
  }

  act(p: Pick): void {
    const m = this.mover;
    const map = currentMap.value;
    if (!m || !map) return;
    if (m.paused) {
      // Menu/hội thoại/trận đang mở: nói rõ vì sao nhân vật không đi (đánh giá T2).
      if (overlay.value.kind !== 'none') toast('Đóng bảng đang mở để tiếp tục di chuyển');
      return;
    }
    const grid = this.content.grid(map.id)!;
    // Chạm để đi thì vòng qua quái (đi trong tầm 1 ô của quái là vào trận); chỉ đi sát khi chính con đó là đích hoặc hết đường.
    const aim = p.kind === 'spawn' ? p.id : null;
    this.grace.wanted = aim;
    const beasts = map.wild_spawns.filter((w) => w.id !== aim && this.spawnVisible(w.id));
    const avoid = beasts.length ? (x: number, y: number) => (beasts.some((w) => Math.abs(w.x - x) <= 1 && Math.abs(w.y - y) <= 1) ? 12 : 0) : undefined;
    const goTo = (goals: Cell[], then: () => void) => {
      const path = findPath(grid, m.cell, goals, 6000, avoid);
      if (!path) return toast('Không đi tới được');
      m.walkTo(path, () => {
        // Chờ server xác nhận hết các bước rồi mới tương tác.
        const wait = () => (m.settled ? then() : m.pending > 0 || m.moving ? setTimeout(wait, 40) : then());
        wait();
      });
    };
    switch (p.kind) {
      case 'ground': {
        let target = p.cell;
        const well = this.gardenWell(map.id);
        if (well && well.x === target.x && well.y === target.y) return goTo(around(well), () => void this.enterGarden('well'));
        if (!grid.walkable(target.x, target.y)) {
          const npcHere = this.content.npcsOn(map.id).find((n) => n.x === p.cell.x && n.y === p.cell.y);
          if (npcHere) return this.act({ kind: 'npc', id: npcHere.id });
          const near = this.snapWalkable(grid, target, m.cell);
          if (!near) return toast('Không đi vào đó được');
          target = near;
        }
        const path = findPath(grid, m.cell, [target], 6000, avoid);
        if (!path) return toast('Không đi tới được');
        this.engine.markDestination(target.x, target.y);
        m.walkTo(path);
        return;
      }
      case 'npc': {
        const n = this.content.cat.npcs[p.id];
        if (!n) return;
        return goTo(around(n), () => void this.talk(p.id));
      }
      case 'player': {
        // Người khác: mở bảng ngay, không cần đi tới (họ có thể đang chạy).
        const a = this.session.others.value.actors.get(p.id);
        if (a) openOverlay({ kind: 'player', id: a.id, name: a.name });
        return;
      }
      case 'pedestal': {
        const ped = map.pedestals.find((q) => q.index === p.index);
        if (!ped) return;
        return goTo(around(ped), () => openOverlay({ kind: 'pedestal', index: ped.index }));
      }
      case 'story': {
        const a = this.steps().find((s) => s.quest === p.id);
        const at = a && stepPlace(a.step, this.content);
        if (!a || !at || at.map !== map.id) return;
        // Đứng ngang hàng bên cạnh để không che và không giẫm lên vật; hai bên bị chặn thì đứng quanh đó.
        const taken = storyProps(this.session.character.value!, this.content, map.id);
        const free = (x: number, y: number) => grid.walkable(x, y) && !taken.some((q) => q.x === x && q.y === y && !q.flat);
        const cells: Cell[] = [];
        for (let y = at.y - at.r; y <= at.y + at.r; y++) for (let x = at.x - at.r; x <= at.x + at.r; x++) if ((x !== at.x || y !== at.y) && free(x, y)) cells.push({ x, y });
        const beside = cells.filter((q) => q.y === at.y && Math.abs(q.x - at.x) === 1);
        return goTo(beside.length ? beside : cells, () => {
          const now = this.stepHere();
          if (now?.quest === p.id) void this.runStep(now);
        });
      }
      case 'pillar': {
        const pl = map.pillar;
        if (!pl) return;
        return goTo(around(pl), () => openOverlay({ kind: 'pillar', to: p.to, goal: p.goal }));
      }
      case 'spawn': {
        const s = map.wild_spawns.find((w) => w.id === p.id);
        if (!s) return;
        this.contactLatch.delete(s.id);
        return goTo([s, ...around(s)], () => undefined);
      }
    }
  }

  /** Dẫn đường theo nhiệm vụ: tới NPC hoặc bãi quái trong map này; đích ở map khác thì tới cổng/trụ của chặng kế. */
  guideTo(goal: Goal): void {
    const map = currentMap.value;
    const m = this.mover;
    const ch = this.session.character.value;
    if (!map || !m || !ch) return;
    if (goal.map === map.id) {
      if (goal.npc) return this.act({ kind: 'npc', id: goal.npc });
      if (goal.story) return this.act({ kind: 'story', id: goal.story });
      const near = map.wild_spawns
        .filter((w) => (!goal.species || w.species_id === goal.species) && w.zone !== 'guard' && this.spawnVisible(w.id))
        .sort((a, b) => chebyshev(a, m.cell) - chebyshev(b, m.cell))[0];
      return near ? this.act({ kind: 'spawn', id: near.id }) : void toast('Quái vừa bị đánh hết, chờ vài giây');
    }
    const hop = routes(this.content, ch, map.id).get(goal.map);
    if (!hop) return void toast('Chưa có đường tới đó');
    if ('pillar' in hop) return this.act({ kind: 'pillar', to: hop.pillar, goal: goal.map });
    const [x, y, w, h] = hop.portal.rect!;
    this.act({ kind: 'ground', cell: { x: x + Math.floor((w - 1) / 2), y: y + Math.floor((h - 1) / 2) } });
  }

  /** Nút "Chọn": tương tác với thứ gần nhất trong tầm 1 ô (NPC, bệ, trụ). */
  primary(): void {
    if (this.mover?.paused) return; // bảng kết quả trận hoặc cảnh truyện còn mở
    const t = this.nearby();
    if (t) return t.run();
    toast('Không có gì để tương tác ở gần');
  }

  async talk(npcId: string): Promise<void> {
    if (this.engine.awayNpcs.has(npcId)) return toast(`${this.content.cat.npcs[npcId]!.name} đang đi vắng, xem mục tiêu ở góc trái`);
    const ok = await this.intent('npc.interact', { npc_id: npcId });
    if (!ok) return;
    const step = this.steps().find((a) => a.step.npc === npcId);
    const tab = takeErrand(npcId);
    if (step && !tab) return this.playStep(step); // đang nhờ dẫn tới làm việc khác (ấp trứng…) thì mở việc đó trước
    const n = this.content.cat.npcs[npcId]!;
    const line = this.npcLines[npcId] || n.dialogue || '…';
    openOverlay({ kind: 'npc', npcId, line, tab });
  }

  // ------------------------------------------------------------ cốt truyện (P17)
  private autoLatch = '';
  private foughtStep = '';
  private known: Set<string> | null = null;

  private steps(): ActiveStep[] {
    const ch = this.session.character.value;
    return ch ? activeSteps(ch, this.content) : [];
  }

  /** Bước truyện làm được ngay tại chỗ đang đứng. */
  private stepHere(kind?: string): ActiveStep | null {
    const m = this.mover;
    const map = currentMap.value;
    if (!m || !map) return null;
    return this.steps().find((a) => (!kind || a.step.kind === kind) && inReach(a, this.content, map.id, m.cell)) ?? null;
  }

  private runStep(a: ActiveStep): Promise<void> {
    return a.step.npc ? this.talk(a.step.npc) : this.playStep(a);
  }

  /** Diễn cảnh rồi mới báo server: tải lại giữa cảnh thì xem lại từ đầu, không mất và không nhân thưởng. */
  private async playStep(a: ActiveStep): Promise<void> {
    if (storyScene.value) return;
    this.mover?.stop();
    const scene = this.content.cat.story_scenes?.[a.step.scene] as StoryScene | undefined;
    // Thua trận truyện rồi quay lại: vào trận luôn, không bắt nghe lại lời dặn.
    const again = a.step.kind === 'battle' && this.foughtStep === `${a.quest}:${a.slot}`;
    if (a.step.kind === 'battle') this.foughtStep = `${a.quest}:${a.slot}`;
    if (scene && !again && !autoSkip()) {
      const ch = this.session.character.value!;
      const lead = partyOf(ch)[0];
      const at = stepPlace(a.step, this.content);
      // Linh thú đứng phía bên kia người chơi so với người/vật đang xem, để không che.
      if (!scene.stage && lead) this.engine.callPet(lead.species_id, at && at.x > (this.mover?.cell.x ?? 0) ? -1 : at && at.x === this.mover?.cell.x ? -1 : 1);
      await new Promise<void>((done) => (storyScene.value = { quest: a.quest, slot: a.slot, scene, done }));
      // Rừng im từ cảnh này sang cảnh sau (rồi mới huýt sáo): chỉ hết im khi cảnh có câu kết thúc.
      const last = scene.lines.findLast((l) => l.fx === 'hush' || l.fx === 'turn' || l.fx === 'hush_end')?.fx;
      this.engine.setHush(last === 'hush' || last === 'turn' ? 'turn' : null);
      this.engine.setLift(false);
      this.engine.dismissPet();
    }
    const q = this.content.cat.quests[a.quest] as unknown as { name: string; gold?: number };
    // Chim dữ vừa đậu yên quanh người trong truyện: hết cảnh cũng chưa nhào vào ngay.
    const here = this.mover?.cell;
    if (here) for (const w of currentMap.value?.wild_spawns ?? []) if (chebyshev(w, here) <= 1 && this.engine.storyNear(w.x, w.y)) this.contactLatch.add(w.id);
    const ok = await this.intent('story.act', { quest_id: a.quest, slot: a.slot });
    storyScene.value = null;
    this.engine.setSky(null);
    if (ok && this.session.character.value?.quests[a.quest]?.claimed) toast(`Xong: ${q.name}${q.gold ? ` · +${q.gold} vàng` : ''}`, 3200, 'good');
  }

  /** Server tự nhận nhiệm vụ truyện mới: báo tên chuyện để người chơi biết có việc. */
  private newStory(ch: Character): void {
    const now = new Set(activeSteps(ch, this.content).map((a) => a.quest));
    const fresh = this.known ? [...now].filter((id) => !this.known!.has(id)) : [];
    this.known = now;
    for (const id of fresh) {
      const q = this.content.cat.quests[id] as unknown as { name: string; story: { optional?: boolean; steps: { kind: string; hint: string }[] } };
      if (q.story.steps[0]!.kind === 'scene') continue; // diễn ngay, khỏi báo
      pushLog(`Chuyện mới: ${q.name}. ${q.story.steps[0]!.hint}.`);
      // Mỗi lúc một thông báo: chuyện bên lề và chuyện mở ngay sau cảnh chỉ ghi vào khung chat, mục tiêu HUD đã đổi rồi.
      if (!q.story.optional && !storyScene.value) toast(`Chuyện mới: ${q.name}`, 3600, 'good');
    }
  }

  async chooseStarter(index: number): Promise<void> {
    const ped = currentMap.value?.pedestals.find((p) => p.index === index);
    const guardian = ped && guardianOf(ped.display as string | undefined);
    // Lễ trao hậu duệ che lúc đổi map; server từ chối thì tắt ngay để thấy lý do.
    if (ped && guardian) starterRite.value = { guardian, species: ped.starter };
    const ok = await this.intent('starter.choose', { pedestal: index });
    if (ok) closeOverlay();
    else starterRite.value = null;
  }

  async travel(mapId: string): Promise<void> {
    const ok = await this.intent('pillar.travel', { map_id: mapId });
    if (ok) closeOverlay();
  }
}

