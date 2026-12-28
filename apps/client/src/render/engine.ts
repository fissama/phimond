import * as THREE from 'three';
import type { NpcDecor } from '../game/quests.ts';
import type { StoryPropDef } from '../game/story.ts';
import { Beacon, Spring, StorySky, type StorySkyMode } from './storySky.ts';
import type { Actor as OtherPlayer, MapDef, Npc, WildSpawn } from '@phimond/protocol';
import { PRESETS, settings, type FpsCap, type Quality } from '../state/settings.ts';
import { INDOOR, lightAt, type Light } from './daylight.ts';
import { Post } from './post.ts';
import { applySun, paintedShadow, sunFor } from './shadows.ts';
import { asset, disposeTree, textures } from './assets.ts';
import { Footsteps } from './footsteps.ts';
import { Follower } from './follower.ts';
import { Others } from './others.ts';
import { buildScene, THEMES, type BuiltScene } from './scene.ts';
import { blobShadow, CharacterSprite, foeRing, PetSprite, animate, propSprite } from './sprites.ts';
import type { Cell, Direction } from '../world/coords.ts';
import { follow } from '../world/smooth.ts';
import { setSpriteLightEnabled, setSpriteLightTone, setSpritePixelScale } from './spriteLight.ts';
import { attachBench, detachBench } from './bench.ts';

/** Nhãn bãi quái; warn = cảnh báo quái hơn cấp quá nhiều, rỗng là không có. */
export interface SpawnTag {
  text: string;
  warn: string;
}
export interface PortalLabel {
  name: string;
  sub?: string;
  /** Người chơi chưa đủ cấp. */
  short?: boolean;
}

/** Nhịp đi loanh quanh của quái (chỉ hình ảnh, trong tầm ±0,7 ô quanh điểm luật): 4 chặng, mỗi chặng đi ~1,4 s rồi nghỉ. */
function patrol(t: number, seed: number): { x: number; z: number; moving: boolean; right: boolean } {
  const rnd = (n: number) => {
    const v = Math.sin((seed + n) * 127.1) * 43758.5453;
    return v - Math.floor(v);
  };
  const LEG = 3.2 + rnd(9) * 1.6;
  const u = Math.max(0, t) / LEG;
  const i = Math.floor(u);
  const f = Math.min(1, ((u - i) * LEG) / 1.4);
  const at = (n: number) => ({ x: (rnd((n % 4) + 1) - 0.5) * 1.4, z: (rnd((n % 4) + 5) - 0.5) * 0.7 });
  const a = at(i);
  const b = at(i + 1);
  const s = f * f * (3 - 2 * f);
  return { x: a.x + (b.x - a.x) * s, z: a.z + (b.z - a.z) * s, moving: f < 1, right: b.x > a.x };
}

export type Pick =
  | { kind: 'ground'; cell: Cell }
  | { kind: 'npc'; id: string }
  | { kind: 'spawn'; id: string }
  | { kind: 'player'; id: string }
  | { kind: 'story'; id: string }
  | { kind: 'pedestal'; index: number }
  | { kind: 'pillar'; to?: string; goal?: string };

interface Actor {
  root: THREE.Group;
  label: HTMLDivElement | null;
}

/**
 * HDP R4 — camera. `classic`: góc hiện hành (gần như nhìn thẳng từ trên, ống kính tele). `hd2d`: gần và thấp hơn, góc rộng
 * hơn để mặt đất có phối cảnh và thấy vách/nền phía sau (giữ bề ngang vùng chơi ≈ như cũ). Owner chốt `hd2d` làm mặc định
 * (2026-12-15) và giữ cho bản đồ (2026-12-22: map cố ý nhỏ, không kéo xa như Octopath); thử camera khác bằng
 * `?cam=octo` / `?cam=classic` hoặc `localStorage['phimond.cam']`.
 */
const CAMS = {
  classic: { pitch: 0.5, dist: 19, fov: 24, topMargin: 3, px: 1 },
  // Góc thấp hơn nhìn xa hơn về phía sau: giữ tâm camera xa mép trên map thêm một đoạn để không lộ khoảng trống ngoài map.
  // px = cỡ gộp khối pixel của sprite. 1 = hiện đúng ảnh gốc: gộp 2×2 (P1) làm vỡ mặt và chi tiết, owner bỏ 2026-12-23.
  hd2d: { pitch: 0.42, dist: 15, fov: 30, topMargin: 5, px: 1 },
  // HDP O4 — chỉ để thử (`?cam=octo`): owner giữ camera `hd2d` cho bản đồ vì map Phimond cố ý nhỏ (2026-12-22); tỉ lệ Octopath — camera xa và dốc hơn, nhân vật ~10% chiều cao màn, pixel khối 3×3.
  octo: { pitch: 0.52, dist: 23, fov: 30, topMargin: 6, px: 3 },
} as const;
const CAM_KEY = ((): keyof typeof CAMS => {
  try {
    const q = new URLSearchParams(location.search).get('cam') ?? localStorage.getItem('phimond.cam');
    return q === 'classic' || q === 'octo' ? q : 'hd2d';
  } catch {
    return 'hd2d';
  }
})();
const PITCH = CAMS[CAM_KEY].pitch; // rad, góc nhìn xuống
const DIST = CAMS[CAM_KEY].dist;
const FOV = CAMS[CAM_KEY].fov;
const TOP_MARGIN = CAMS[CAM_KEY].topMargin;
/** Độ nhạy đuổi theo vị trí logic của hình người chơi (1/giây): ~40ms trễ, đủ mượt mà không thấy lệch. */
/** Ảnh trưng bày trên ba bệ ở Triệu Linh Điện, theo `display` của bệ. */
const SHOWCASE_ART: Record<string, string> = { species_0144: 'showcase-flower', species_0149: 'showcase-unicorn', species_0151: 'showcase-scorpion' };
const PLAYER_FOLLOW = 24;

/**
 * Renderer world: cảnh HD-2D, camera bám người chơi, NPC/quái/người chơi, chọn đối tượng bằng chạm/click,
 * nhãn tên (DOM), giới hạn FPS và mức đồ họa.
 */
export type { NpcDecor };

function writeTag(el: HTMLDivElement, t: SpawnTag): void {
  el.className = `label label-spawn${t.warn ? ' strong' : ''}`;
  el.textContent = t.text;
  if (!t.warn) return;
  const w = document.createElement('i');
  w.textContent = t.warn;
  el.append(w);
}

/** Đĩa đá xoay một phần tư vòng: đủ thấy ba ô tròn đổi chỗ. */
const SPIN_TURN = Math.PI / 2;

export class Engine {
  readonly renderer: THREE.WebGLRenderer;
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(FOV, 1, 0.5, 160);
  private readonly hemi = new THREE.HemisphereLight(0xffffff, 0x5a5048, 1);
  private readonly sun = new THREE.DirectionalLight(0xffffff, 1.2);
  private world: BuiltScene | null = null;
  private map: MapDef | null = null;
  private player: CharacterSprite | null = null;
  private readonly playerRoot = new THREE.Group();
  private steps: Footsteps | null = null;
  private frameDt = 1 / 60;
  private summon: { t: number; beam: THREE.Mesh } | null = null;
  private readonly npcs = new Map<string, Actor & { sprite: CharacterSprite | THREE.Object3D }>();
  private readonly spawns = new Map<string, Actor & { sprite: PetSprite; base: Cell; t: number; flip: boolean }>();
  /** Thần thú 5★ trưng bày trên bệ đá (chỉ là mô hình, không nhận được). */
  private readonly showcases: { root: THREE.Group; sprite: { setRow(n: 'idle' | 'move' | 'attack' | 'cast' | 'down'): void; update(dt: number, flip?: boolean): void }; t: number; baseY: number }[] = [];
  private readonly portalTags: { el: HTMLDivElement; x: number; z: number }[] = [];
  private readonly labels: HTMLDivElement;
  private readonly target = new THREE.Vector3();
  private readonly ray = new THREE.Raycaster();
  private readonly resizeObs: ResizeObserver;
  private post: Post | null = null;
  private lightClock = 0;
  private indoor = false;
  /** Dịch tâm camera theo trục dọc (âm = nhìn lên phía sau): sảnh cần thấy hàng cột và thành phố phía trên. */
  private camBias = 0;
  private raf = 0;
  private last = 0;
  private cap: FpsCap = 60;
  private quality: Quality = 'medium';
  private frameCb: ((dt: number) => void) | null = null;
  /** Thời gian khung gần nhất (ms) để đo/HUD debug. */
  readonly frameTimes: number[] = [];

  constructor(private readonly host: HTMLElement) {
    this.renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.domElement.dataset.testid = 'world-canvas';
    this.renderer.domElement.style.display = 'block';
    host.appendChild(this.renderer.domElement);
    this.labels = document.createElement('div');
    this.labels.style.cssText = 'position:absolute;inset:0;pointer-events:none;overflow:hidden';
    this.labels.className = 'world-labels';
    host.appendChild(this.labels);
    this.sun.position.set(-8, 14, 10);
    this.scene.add(this.hemi, this.sun, this.sun.target, this.playerRoot);
    this.resizeObs = new ResizeObserver(() => this.resize());
    attachBench(this);
    this.resizeObs.observe(host);
  }

  setFpsCap(cap: FpsCap): void {
    this.cap = cap;
  }

  setQuality(q: Quality): void {
    // Chỉ tạo lại nhân vật khi đổi giữa bóng chiếu và shadow map.
    if (this.player && (q === 'high') !== (this.quality === 'high')) {
      this.playerRoot.remove(this.player.root);
      disposeTree(this.player.root);
      this.player = null;
    }
    this.quality = q;
    const P = PRESETS[q];
    setSpriteLightEnabled(q !== 'low');
    setSpritePixelScale(CAMS[CAM_KEY].px);
    textures.budget = P.textureBudgetMB * 1024 * 1024;
    this.renderer.shadowMap.enabled = P.shadows === 'real';
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    if (!this.renderer.shadowMap.enabled && this.sun.shadow.map) {
      this.sun.shadow.map.dispose();
      this.sun.shadow.map = null;
    }
    this.sun.castShadow = P.shadows === 'real';
    if (P.post === 'none') {
      this.post?.dispose();
      this.post = null;
    } else {
      this.post ??= new Post(this.renderer, this.scene, this.camera);
      this.post.setQuality(q);
    }
    if (P.shadowMapSize) this.sun.shadow.mapSize.set(P.shadowMapSize, P.shadowMapSize);
    this.resize();
  }

  get currentQuality(): Quality {
    return this.quality;
  }

  onFrame(cb: (dt: number) => void): void {
    this.frameCb = cb;
  }

  /** Dựng cảnh map mới (giải phóng cảnh cũ). NPC/quái/người chơi được dựng lại theo dữ liệu map. */
  async loadMap(map: MapDef, npcs: Npc[], playerAsset: string, spawnLabel?: (s: WildSpawn) => SpawnTag, portalLabel?: (p: MapDef['portals'][number]) => PortalLabel | null): Promise<void> {
    this.unloadMap();
    this.map = map;
    const T = THEMES[map.theme] ?? THEMES.forest!;
    this.scene.background = new THREE.Color(T.sky);
    // HDP O4: khoảng sương theo map được chỉnh cho camera cũ (cách ~15); camera xa hơn thì lùi sương theo tỉ lệ để nền không bị phủ trắng.
    const fogK = DIST / 15;
    this.scene.fog = T.fog && PRESETS[this.quality].backdrop ? new THREE.Fog(T.fog[0], T.fog[1] * fogK, T.fog[2] * fogK) : null;
    this.hemi.intensity = T.ambient;
    this.sun.intensity = T.sun;
    this.sun.color.set(T.sunColor);
    const W = map.width;
    const H = map.height || map.width;
    const sc = this.sun.shadow.camera;
    sc.left = -W;
    sc.right = W;
    sc.top = H;
    sc.bottom = -H;
    sc.far = 120;
    this.sun.position.set(W / 2 - 10, 24, H / 2 + 16);
    this.sun.target.position.set(W / 2, 0, H / 2);
    sc.updateProjectionMatrix();

    const real = PRESETS[this.quality].shadows === 'real';
    const blob = PRESETS[this.quality].shadows === 'blob';
    this.world = await buildScene(map, this.quality);
    this.scene.add(this.world.group);
    if (this.world.fgRoot) {
      this.scene.add(this.camera);
      this.camera.add(this.world.fgRoot);
    }
    if (PRESETS[this.quality].fx) this.steps = await Footsteps.create(this.scene, map.theme).catch(() => null);
    this.indoor = T.indoor === true;
    this.camBias = T.camBias ?? 0;
    if (!this.player) {
      this.player = await CharacterSprite.create(playerAsset, { castShadow: real, projectShadow: !real });
      this.player.enableSilhouette();
      this.playerRoot.add(this.player.root);
    }

    await Promise.all(
      npcs.map(async (n) => {
        const id = `npc-${n.id}`;
        let sprite: CharacterSprite | THREE.Object3D;
        const root = new THREE.Group();
        if (asset(id)?.category === 'npc') {
          const cs = await CharacterSprite.create(id, { castShadow: real, projectShadow: !real, tint: T.tint });
          sprite = cs;
          root.add(cs.root);
        } else {
          // Hòm thư là vật thể, không phải NPC.
          const prop = n.id === 'sq_mailbox' ? await propSprite('city-mailbox', { castShadow: real }) : null;
          sprite = prop ?? new THREE.Mesh(new THREE.BoxGeometry(0.6, 1.4, 0.6), new THREE.MeshBasicMaterial({ color: 0xc9a24a }));
          if (!prop) (sprite as THREE.Mesh).position.y = 0.7;
          root.add(sprite);
        }
        if (n.face === 'left' && sprite instanceof CharacterSprite) sprite.setMotion(false, true);
        if (blob && !(sprite instanceof CharacterSprite)) root.add((await paintedShadow('small', 0.95)) ?? blobShadow(0.42));
        root.position.set(n.x + 0.5, 0, n.y + 0.5);
        root.traverse((o) => (o.userData = { ...o.userData, kind: 'npc', id: n.id }));
        this.scene.add(root);
        this.npcs.set(n.id, { root, sprite, label: this.makeLabel(n.name, 'npc', n.id) });
      }),
    );

    await Promise.all(map.wild_spawns.map((s) => this.addSpawn(s, real, spawnLabel?.(s))));
    await Promise.all(
      map.pedestals.map(async (p) => {
        const display = (p as { display?: string }).display;
        if (!display) return;
        // Ảnh trưng bày riêng (GPT 2026-10-28, đã duyệt): hoa, kỳ lân, bọ cạp. Thiếu thì dùng atlas linh thú.
        const solid = SHOWCASE_ART[display];
        const mesh = solid && asset(solid) ? await propSprite(solid, { castShadow: real, ppu: 112, tilt: -0.3 }) : null;
        const sprite = mesh ? { root: mesh, setRow: () => undefined, update: () => undefined } : await PetSprite.create(display, { castShadow: real, scale: 0.95 });
        const root = new THREE.Group();
        root.add(sprite.root);
        const baseY = 0.62;
        root.position.set(p.x + 0.5, baseY, p.y + 0.5);
        root.traverse((o) => (o.userData = { ...o.userData, kind: 'pedestal', index: p.index }));
        this.scene.add(root);
        this.showcases.push({ root, sprite, t: Math.random() * 6, baseY });
      }),
    );
    if (portalLabel) this.setPortalLabels(portalLabel);
    this.updateLight(0, true);
    // Map mới đã giữ (pin) đủ texture của nó: trả bớt texture của map cũ ngay, không chờ tràn budget (AD2).
    textures.trim();
  }

  /** Viết lại nhãn quái khi cấp linh thú dẫn đầu đổi. */
  setSpawnTags(tag: (s: WildSpawn) => SpawnTag): void {
    for (const s of this.map?.wild_spawns ?? []) {
      const l = this.spawns.get(s.id)?.label;
      if (l) writeTag(l, tag(s));
    }
  }

  /** Biển tên cổng; gọi lại khi người chơi lên cấp để bỏ cảnh báo thiếu cấp. */
  setPortalLabels(portalLabel: (p: MapDef['portals'][number]) => PortalLabel | null): void {
    for (const p of this.portalTags) p.el.remove();
    this.portalTags.length = 0;
    for (const p of this.map?.portals ?? []) {
      const l = p.rect && portalLabel?.(p);
      if (!l) continue;
      const d = document.createElement('div');
      d.className = `label label-portal${l.short ? ' short' : ''}`;
      d.dataset.testid = `portal-label-${p.id}`;
      const n = document.createElement('b');
      n.textContent = l.name;
      d.append(n);
      if (l.sub) {
        const i = document.createElement('i');
        i.textContent = l.sub;
        d.append(i);
      }
      d.style.cssText = 'position:absolute;transform:translate(-50%,-100%);';
      this.labels.appendChild(d);
      this.portalTags.push({ el: d, x: p.rect![0] + p.rect![2] / 2, z: p.rect![1] - 0.4 });
    }
  }

  private async addSpawn(s: WildSpawn, real: boolean, tag?: SpawnTag): Promise<void> {
    // Quái gác tầng tháp to hơn hẳn quái thường để nhận ra từ xa.
    const sprite = await PetSprite.create(s.species_id, { castShadow: real, projectShadow: !real, ...(s.zone === 'guard' ? { scale: 1.05 } : {}) });
    const root = new THREE.Group();
    root.add(sprite.root);
    // Vòng đỏ dưới chân: quái hoang đụng vào là vào trận, khác hẳn đồ trang trí (đánh giá v1.0.0).
    const ring = foeRing();
    ring.name = 'foe-ring';
    root.add(ring);
    // Ngoài bãi luôn một con cho mỗi điểm quái; chạm vào mới gặp cả đàn 2–3 con trong trận (owner 2026-12-23).
    root.position.set(s.x + 0.5, 0, s.y + 0.5);
    root.traverse((o) => (o.userData = { ...o.userData, kind: 'spawn', id: s.id }));
    this.scene.add(root);
    // P15-D02: nhãn bãi quái "Loài · Lv N" để người chơi chọn đúng bãi cho cấp pet.
    let label: HTMLDivElement | null = null;
    if (tag?.text) {
      label = document.createElement('div');
      label.dataset.testid = `spawn-label-${s.id}`;
      writeTag(label, tag);
      label.style.cssText = 'position:absolute;transform:translate(-50%,-100%);';
      this.labels.appendChild(label);
    }
    this.spawns.set(s.id, { root, sprite, label, base: { x: s.x, y: s.y }, t: Math.random() * 40, flip: false });
  }

  unloadMap(): void {
    this.others?.clear();
    this.steps?.dispose();
    this.steps = null;
    if (this.world) {
      this.scene.remove(this.world.group);
      if (this.world.fgRoot) this.camera.remove(this.world.fgRoot);
      this.world.dispose();
      this.world = null;
    }
    for (const a of [...this.npcs.values(), ...this.spawns.values()]) {
      this.scene.remove(a.root);
      a.label?.remove();
      disposeTree(a.root);
    }
    this.npcs.clear();
    this.spawns.clear();
    this.setStoryProps([]);
    this.dismissPet(true);
    this.hush = null;
    this.sceneSky = null;
    this.propSky = null;
    this.skyNow = true;
    this.landed = 0;
    this.lift = this.liftWant = 0;
    this.sky.set(null, true);
    this.onRain(false);
    for (const p of this.portalTags) p.el.remove();
    this.portalTags.length = 0;
    for (const c of this.showcases) {
      this.scene.remove(c.root);
      disposeTree(c.root);
    }
    this.showcases.length = 0;
    textures.unpinAll();
  }

  /** Vị trí hiển thị người chơi (số thực, theo ô) + trạng thái để chọn khung. */
  /** Đặt thẳng vào ô (vào map, dịch chuyển): không trượt từ chỗ cũ. */
  placePlayer(pos: { x: number; y: number }): void {
    this.playerRoot.position.set(pos.x + 0.5, 0, pos.y + 0.5);
  }

  /** Nhân vật hiện ra giữa vòng triệu hồi: cột sáng hạ xuống rồi dáng người hiện dần từ chân lên. */
  summonIn(): void {
    if (this.summon) {
      this.scene.remove(this.summon.beam);
      this.summon.beam.geometry.dispose();
      (this.summon.beam.material as THREE.Material).dispose();
    }
    const mat = new THREE.MeshBasicMaterial({ color: 0xffe2a0, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.7, 4.2, 24, 1, true), mat);
    beam.position.set(this.playerRoot.position.x, 2.1, this.playerRoot.position.z);
    beam.renderOrder = 15;
    this.scene.add(beam);
    this.summon = { t: 0, beam };
    this.player?.root.scale.set(1, 0.02, 1);
  }

  private stepSummon(dt: number): void {
    const s = this.summon;
    if (!s) return;
    s.t += dt;
    const k = Math.min(1, s.t / 1.3);
    const body = 1 - Math.pow(1 - Math.max(0, (s.t - 0.35) / 0.95), 3); // hiện dần từ chân lên
    this.player?.root.scale.set(1, Math.max(0.02, Math.min(1, body)), 1);
    (s.beam.material as THREE.MeshBasicMaterial).opacity = Math.sin(Math.PI * Math.min(1, s.t / 1.7)) * 0.45;
    s.beam.scale.set(1 + 0.25 * k, 1, 1 + 0.25 * k);
    s.beam.position.set(this.playerRoot.position.x, 2.1, this.playerRoot.position.z);
    if (s.t > 1.7) {
      this.player?.root.scale.set(1, 1, 1);
      this.scene.remove(s.beam);
      s.beam.geometry.dispose();
      (s.beam.material as THREE.Material).dispose();
      this.summon = null;
    }
  }

  /** Người chơi khác cùng map (P06). Mức đồ hoạ thấp vẽ ít người hơn, chọn người gần nhất. */
  private others: Others | null = null;
  setOthers(list: ReadonlyMap<string, OtherPlayer>): void {
    if (!this.others && !list.size) return;
    this.others ??= new Others(this.scene, this.labels, (a) => (a.gender === 'female' ? 'player-female' : 'player-male'));
    this.others.sync(list, PRESETS[this.quality].shadows === 'real');
  }

  private readonly otherAt = new THREE.Vector3();
  private stepOthers(dt: number): void {
    if (!this.others?.size) return;
    const w = this.host.clientWidth;
    const h = this.host.clientHeight;
    this.others.step(dt, this.playerRoot.position, { low: 12, medium: 24, high: 40 }[this.quality], (label, at) => {
      const v = this.otherAt.set(at.x, 1.75, at.z).project(this.camera);
      const x = ((v.x + 1) / 2) * w;
      const y = ((1 - v.y) / 2) * h;
      if (v.z >= 1 || x < 0 || x > w || y < 0 || y > h || this.underHud(x, y, 40)) return false;
      label.style.left = `${x}px`;
      label.style.top = `${y}px`;
      return true;
    });
  }

  /** Linh thú đang dắt đi theo sau người chơi; cảnh truyện gọi nó ra diễn thì con đi theo tạm ẩn. */
  private follower: Follower | null = null;
  setFollower(species: string): void {
    if (!this.follower && !species) return;
    this.follower ??= new Follower(this.scene);
    this.follower.set(species, PRESETS[this.quality].shadows === 'real');
  }

  setPlayer(pos: { x: number; y: number }, moving: boolean, facing: Direction): void {
    const p = this.playerRoot.position;
    const tx = pos.x + 0.5;
    const tz = pos.y + 0.5;
    const gap = Math.hypot(tx - p.x, tz - p.z);
    // Hình đuổi theo vị trí logic (đuôi ~40ms) nên bước ô/nhịp khung hình không gây giật; dịch chuyển xa thì đặt thẳng.
    const near = gap < 3;
    const nx = near ? follow(p.x, tx, this.frameDt, PLAYER_FOLLOW) : tx;
    const nz = near ? follow(p.z, tz, this.frameDt, PLAYER_FOLLOW) : tz;
    const d = near ? Math.hypot(nx - p.x, nz - p.z) : 0;
    this.player?.travel(d);
    this.steps?.travel(d, nx, nz, facing === 'left');
    p.set(nx, 0, nz);
    // Còn đang trượt về đích thì vẫn là đang đi (không hiện dáng đứng khi chân còn di chuyển).
    const running = moving || Math.hypot(tx - nx, tz - nz) > 0.04;
    this.player?.setMotion(running, facing === 'left' ? true : facing === 'right' ? false : undefined, facing === 'up' ? 'up' : facing === 'down' ? 'down' : null);
  }

  /** Nhân vật mờ/nháy (1 = bình thường): báo đang miễn chạm quái sau khi Chạy. */
  setPlayerFade(alpha: number): void {
    if (alpha === this.playerFade || !this.player) return;
    this.playerFade = alpha;
    this.player.setOpacity(alpha);
  }
  private playerFade = 1;

  setSpawnVisible(id: string, visible: boolean): void {
    const s = this.spawns.get(id);
    if (s) s.root.visible = visible && !this.cleared.has(id);
  }
  /** Thú dữ đã tản đi nhường chỗ cho đoạn truyện. */
  private readonly cleared = new Set<string>();

  snapCamera(): void {
    this.updateCamera(1);
  }

  /** Chọn đối tượng tại tọa độ màn hình: NPC/quái/bệ/trụ trước, rồi đến ô mặt đất. */
  pick(clientX: number, clientY: number): Pick | null {
    const rect = this.renderer.domElement.getBoundingClientRect();
    const ndc = new THREE.Vector2(((clientX - rect.left) / rect.width) * 2 - 1, -((clientY - rect.top) / rect.height) * 2 + 1);
    this.ray.setFromCamera(ndc, this.camera);
    const objs: THREE.Object3D[] = [];
    for (const a of this.npcs.values()) if (a.root.visible) objs.push(a.root);
    for (const a of this.spawns.values()) if (a.root.visible) objs.push(a.root);
    if (this.others) objs.push(...this.others.targets());
    for (const c of this.showcases) objs.push(c.root);
    for (const a of this.story.values()) if (!a.gone && !a.beacon) objs.push(a.root);
    if (this.world) objs.push(...this.world.pickables);
    const hits = this.ray.intersectObjects(objs, true);
    for (const h of hits) {
      const u = h.object.userData as { kind?: string; id?: string; index?: number };
      if (u.kind === 'npc' && u.id) return { kind: 'npc', id: u.id };
      if (u.kind === 'story' && u.id) return { kind: 'story', id: u.id };
      if (u.kind === 'player' && u.id) return { kind: 'player', id: u.id };
      if (u.kind === 'spawn' && u.id) return { kind: 'spawn', id: u.id };
      if (u.kind === 'pedestal' && u.index !== undefined) return { kind: 'pedestal', index: u.index };
      if (u.kind === 'pillar') return { kind: 'pillar' };
    }
    const p = new THREE.Vector3();
    if (this.ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), p)) return { kind: 'ground', cell: { x: Math.floor(p.x), y: Math.floor(p.z) } };
    return null;
  }

  /**
   * Tạm ngừng vẽ cảnh 3D (P02-R08): màn trận phủ kín và làm mờ cảnh phía sau, nên giữ nguyên khung cuối thay vì
   * vẽ lại 30–60 lần/giây dưới lớp blur — đỡ GPU/pin trên điện thoại ở mọi mức Low/Medium/High.
   */
  suspended = false;

  start(): void {
    const tick = (t: number) => {
      this.raf = requestAnimationFrame(tick);
      if (this.suspended || document.hidden) {
        this.last = 0; // tiếp tục vẽ lại không bị bước thời gian dài
        return;
      }
      const minDt = 1000 / this.cap - 1.5;
      if (this.last && t - this.last < minDt) return;
      const dt = this.last ? Math.min(0.1, (t - this.last) / 1000) : 1 / 60;
      if (this.last) this.frameTimes.push(t - this.last);
      if (this.frameTimes.length > 240) this.frameTimes.shift();
      this.last = t;
      this.frame(dt);
    };
    this.raf = requestAnimationFrame(tick);
  }

  dispose(): void {
    detachBench(this);
    cancelAnimationFrame(this.raf);
    this.unloadMap();
    this.follower?.dispose();
    this.resizeObs.disconnect();
    this.post?.dispose();
    disposeTree(this.playerRoot);
    this.sun.shadow.dispose();
    this.renderer.dispose();
    this.renderer.domElement.remove();
    this.labels.remove();
  }

  stats(): { calls: number; triangles: number; textures: number; geometries: number; cacheMB: number; cacheCount: number } {
    const i = this.renderer.info;
    const c = textures.stats();
    return { calls: i.render.calls, triangles: i.render.triangles, textures: i.memory.textures, geometries: i.memory.geometries, cacheMB: c.mb, cacheCount: c.count };
  }

  /** HDP G3: dấu điểm đến khi chạm đất — vòng vàng mảnh co lại rồi tan (~0.9 s). */
  private destMark: { mesh: THREE.Mesh; t: number } | null = null;
  markDestination(x: number, z: number): void {
    if (!this.destMark) {
      const mat = new THREE.MeshBasicMaterial({ color: 0xf0cf7c, transparent: true, depthWrite: false });
      const mesh = new THREE.Mesh(new THREE.RingGeometry(0.3, 0.38, 24), mat);
      mesh.rotation.x = -Math.PI / 2;
      mesh.renderOrder = 2;
      this.destMark = { mesh, t: 1 };
    }
    const d = this.destMark;
    if (d.mesh.parent !== this.scene) this.scene.add(d.mesh);
    d.mesh.position.set(x + 0.5, 0.04, z + 0.5);
    d.t = 0;
    d.mesh.visible = true;
  }
  private stepDestMark(dt: number): void {
    const d = this.destMark;
    if (!d || !d.mesh.visible) return;
    d.t += dt / 0.9;
    if (d.t >= 1) {
      d.mesh.visible = false;
      return;
    }
    const k = 1.25 - 0.45 * Math.min(1, d.t * 2.2);
    d.mesh.scale.set(k, k, 1);
    (d.mesh.material as THREE.MeshBasicMaterial).opacity = (1 - d.t) * 0.9;
  }

  // ------------------------------------------------------------ cốt truyện (P17)
  private readonly story = new Map<string, { root: THREE.Group; sprite: CharacterSprite | PetSprite | null; mesh: THREE.Object3D | null; flip: boolean; label: HTMLDivElement | null; top: number; quest: string; gone: number; beacon: Beacon | null; spring: Spring | null; run: number; spin: { mesh: THREE.Mesh; to: number; shake: number } | null; at: THREE.Vector3; calm: number; clear: boolean; down: boolean; enter: StoryPropDef['enter']; land: number; fall: number }>();
  private storyWant = new Set<string>();
  /** null = bình thường; 'still' = mọi con thú đứng im; 'turn' = cùng quay về phía biển (đông). */
  private hush: 'still' | 'turn' | null = null;
  private lead: { sprite: PetSprite; root: THREE.Group; side: -1 | 1; t: number; leaving: boolean } | null = null;
  private leadSeq = 0;
  private readonly rings: { mesh: THREE.Mesh; t: number; size: number }[] = [];

  /** Trời của bước đang làm (theo vật `sky`) và trời do câu trong cảnh đặt tạm. */
  private readonly sky = new StorySky(this.scene);
  private propSky: StorySkyMode | null = null;
  private sceneSky: StorySkyMode | 'calm' | null = null;
  private landed = 0;
  /** Ngước máy quay lên trong lúc diễn (đèn hải đăng, đàn rồng trên trời). */
  private lift = 0;
  private liftWant = 0;
  /** NPC đang rời chỗ thường ngày vì có mặt trong đoạn truyện. */
  readonly awayNpcs = new Set<string>();

  setSky(mode: StorySkyMode | 'calm' | null, now = false): void {
    this.sceneSky = mode;
    this.sky.set(this.indoor || mode === 'calm' ? null : (mode ?? this.propSky), now);
    this.onRain(this.sky.raining);
  }
  setLift(on: boolean): void {
    this.liftWant = on ? 1 : 0;
  }
  /** Mưa bắt đầu hoặc tạnh (tiếng mưa do lớp ngoài phát). */
  onRain: (on: boolean) => void = () => undefined;
  /** Con kế tiếp trên trời đáp xuống (hoặc món đồ rơi khỏi tay). */
  landNext(): void {
    this.landed++;
    for (const a of this.story.values()) if (a.land && a.land <= this.landed && !a.fall) a.fall = 0.001;
  }
  /** Đèn hải đăng bị che. */
  douse(): void {
    for (const a of this.story.values()) if (a.beacon) a.beacon.out = true;
  }
  /** Cả đàn trong truyện chạy về phía đông rồi khuất (con đang nằm thì ở lại). */
  herdRun(quest: string): void {
    let i = 0;
    for (const a of this.story.values()) if (a.quest === quest && a.sprite instanceof PetSprite && !a.down) a.run = -0.18 * i++ || 0.001;
  }
  /** Đĩa đá: `false` = đẩy không nổi, chỉ rung; `true` = xoay hẳn. */
  spinDisc(turn: boolean): void {
    for (const a of this.story.values()) if (a.spin) turn ? (a.spin.to = SPIN_TURN) : (a.spin.shake = 1);
  }
  /** Quái đậu gần người trong truyện thì để yên cho cảnh diễn. */
  storyNear(x: number, y: number): boolean {
    return [...this.story.values()].some((a) => a.calm && !a.gone && Math.abs(a.at.x - x) <= a.calm && Math.abs(a.at.z - y) <= a.calm);
  }

  setHush(h: 'still' | 'turn' | null): void {
    this.hush = h;
  }

  /** Đặt lại các vật của đoạn truyện đang làm; vật đã có thì giữ nguyên. */
  setStoryProps(props: (StoryPropDef & { key: string; quest: string })[]): void {
    this.storyWant = new Set(props.map((p) => p.key));
    for (const [k, a] of this.story)
      if (!this.storyWant.has(k)) {
        this.scene.remove(a.root);
        a.label?.remove();
        disposeTree(a.root);
        this.story.delete(k);
      }
    const real = props.filter((p) => !p.sky);
    for (const p of real) {
      const a = this.story.get(p.key);
      if (!a) void this.addStoryProp(p);
      else if (p.landed && a.land && !a.fall) a.fall = 0.001;
    }
    this.awayNpcs.clear();
    for (const p of real) if (p.npc && this.npcs.has(p.npc)) this.awayNpcs.add(p.npc);
    for (const [id, n] of this.npcs) n.root.visible = !this.awayNpcs.has(id);
    const was = [...this.cleared];
    this.cleared.clear();
    const stage = real.filter((p) => p.clear);
    if (stage.length) for (const w of this.map?.wild_spawns ?? []) if (stage.some((p) => Math.abs(p.x - w.x) <= 7 && Math.abs(p.y - w.y) <= 7)) this.cleared.add(w.id);
    for (const id of this.cleared) this.setSpawnVisible(id, false);
    for (const id of was) this.setSpawnVisible(id, true);
    const sky = props.find((p) => p.sky)?.sky ?? null;
    if (sky !== this.propSky) {
      this.propSky = sky;
      if (!this.sceneSky) this.setSky(null, this.skyNow);
    }
    this.skyNow = false;
  }
  /** Vừa vào map: trời của truyện có sẵn ngay, không tối dần trước mắt. */
  private skyNow = true;

  private async addStoryProp(p: StoryPropDef & { key: string; quest: string }): Promise<void> {
    const map = this.map;
    const real = PRESETS[this.quality].shadows === 'real';
    const root = new THREE.Group();
    const a = { root, sprite: null as CharacterSprite | PetSprite | null, mesh: null as THREE.Object3D | null, flip: p.face === 'right', label: null as HTMLDivElement | null, top: 1.75, quest: p.quest, gone: 0, beacon: null as Beacon | null, spring: null as Spring | null, run: 0, spin: null as { mesh: THREE.Mesh; to: number; shake: number } | null, at: new THREE.Vector3(p.x, p.up ?? 0, p.y), calm: p.clear ? 7 : p.calm ? 3 : 0, clear: !!p.clear, down: !!(p.down || p.lying), enter: p.enter, land: p.land ?? 0, fall: p.landed ? 99 : 0 };
    this.story.set(p.key, a);
    if (p.glow === 'spring') {
      a.spring = new Spring(p.scale);
      root.add(a.spring.root);
    } else if (p.glow) {
      a.beacon = new Beacon(0);
      root.add(a.beacon.root);
    } else if (p.npc) {
      const cs = await CharacterSprite.create(`npc-${p.npc}`, { castShadow: real, projectShadow: !real });
      cs.setMotion(false, p.face === 'left');
      a.sprite = cs;
      root.add(cs.root);
    } else if (p.pet) {
      const ps = await PetSprite.create(p.pet, { castShadow: real, projectShadow: !real, scale: 0.62 * (p.scale ?? 1), tint: p.tint });
      if (p.down || p.lying) ps.lieDown(p.lying);
      else ps.setRow('idle');
      a.sprite = ps;
      root.add(ps.root);
    } else if (p.sprite) {
      const ppu = 128 / (p.scale ?? 1);
      const mesh = await propSprite(p.sprite, p.flat ? { ppu, tilt: -Math.PI / 2, tint: p.tint, light: null } : { ppu, tint: p.tint, castShadow: real });
      if (mesh && p.flat) {
        mesh.scale.y = p.deep ?? 1;
        mesh.position.set(0, 0.03, ((mesh.geometry.boundingBox ?? (mesh.geometry.computeBoundingBox(), mesh.geometry.boundingBox))!.getSize(new THREE.Vector3()).y * mesh.scale.y) / 2);
        mesh.renderOrder = 1;
        const m = mesh.material as THREE.MeshBasicMaterial;
        m.transparent = true;
        m.alphaTest = 0.02;
        m.depthWrite = false;
      }
      if (mesh && p.spin) {
        // Khoét đĩa tròn từ chính ảnh ấy, xoay quanh tâm; phần khung là vật có sẵn của map.
        const def = asset(p.sprite)!;
        const g = new THREE.CircleGeometry(p.spin.r / ppu, 48);
        const pos = g.attributes.position!;
        const uv = g.attributes.uv!;
        for (let i = 0; i < pos.count; i++) uv.setXY(i, (p.spin.x + pos.getX(i) * ppu) / def.px[0], 1 - (p.spin.y - pos.getY(i) * ppu) / def.px[1]);
        const disc = new THREE.Mesh(g, mesh.material);
        disc.position.set((p.spin.x - def.pivot_px[0]!) / ppu, (def.pivot_px[1]! - p.spin.y) / ppu, 0.015);
        const plate = new THREE.Group();
        plate.rotation.x = mesh.rotation.x;
        plate.add(disc);
        mesh.geometry.dispose();
        root.add(plate);
        a.spin = { mesh: disc, to: p.landed ? SPIN_TURN : 0, shake: 0 };
        disc.rotation.z = a.spin.to;
      } else if (mesh) {
        root.add(mesh);
        a.mesh = mesh;
      }
    }
    // Đổi map hoặc xong bước trong lúc tải ảnh: bỏ.
    if (this.map !== map || this.story.get(p.key) !== a) return disposeTree(root);
    root.position.set(p.x + 0.5, p.up ?? 0, p.y + 0.5);
    root.traverse((o) => (o.userData = { ...o.userData, kind: 'story', id: p.quest }));
    this.scene.add(root);
    if (p.label) {
      a.label = this.makeLabel(p.label, 'npc', `story-${p.key}`);
      a.label.dataset.q = 'new';
    }
  }

  /** Người trong truyện quay lưng đi rồi khuất hẳn. */
  storyVanish(quest: string): void {
    for (const a of this.story.values())
      if (a.quest === quest && a.sprite instanceof CharacterSprite) {
        a.gone = 0.001;
        a.label?.remove();
        a.label = null;
        a.sprite.setMotion(true, false);
      }
  }

  /** Nút Chọn lúc này là nói chuyện: gắn gợi ý lên NPC gần nhất. */
  talkHint = true;

  /** Linh thú dẫn đội chạy tới đứng cạnh người chơi trong lúc diễn cảnh. */
  callPet(species: string, side: -1 | 1 = -1): void {
    this.dismissPet(true);
    const seq = ++this.leadSeq;
    const real = PRESETS[this.quality].shadows === 'real';
    void PetSprite.create(species, { castShadow: real, projectShadow: !real }).then((sprite) => {
      if (seq !== this.leadSeq) return disposeTree(sprite.root);
      const root = new THREE.Group();
      root.add(sprite.root);
      this.scene.add(root);
      this.lead = { sprite, root, side, t: 0, leaving: false };
    });
  }

  dismissPet(now = false): void {
    this.leadSeq++;
    if (!this.lead) return;
    if (!now) {
      this.lead.leaving = true;
      this.lead.t = 0;
      return;
    }
    this.scene.remove(this.lead.root);
    disposeTree(this.lead.root);
    this.lead = null;
  }

  /** Huýt sáo: hai vòng sáng nhỏ rồi một vòng lớn lan ra từ người chơi. Có ở mọi mức đồ hoạ. */
  whistle(): void {
    for (const [delay, size] of [[0, 1.5], [0.32, 1.5], [0.7, 5.5]] as const) {
      const mesh = new THREE.Mesh(new THREE.RingGeometry(0.94, 1, 64), new THREE.MeshBasicMaterial({ color: 0xffe9b0, transparent: true, opacity: 0, depthWrite: false }));
      mesh.rotation.x = -Math.PI / 2;
      mesh.position.set(this.playerRoot.position.x, 0.05, this.playerRoot.position.z);
      mesh.renderOrder = 3;
      this.scene.add(mesh);
      this.rings.push({ mesh, t: -delay, size });
    }
  }

  private stepStory(dt: number): void {
    for (const a of this.story.values()) {
      if (a.mesh) animate(a.mesh, dt); // lửa cháy
      a.beacon?.update(dt, this.light.night);
      a.spring?.update(dt, a.land ? Math.min(1, a.fall / 1.4) : 1);
      if (a.spin) {
        const d = a.spin;
        const r = d.mesh.rotation;
        const left = d.to - r.z;
        if (Math.abs(left) > 0.001) r.z += Math.sign(left) * Math.min(Math.abs(left), dt * (0.12 + 0.75 * Math.min(1, Math.abs(r.z) * 2.5, Math.abs(left) * 1.6)));
        d.shake = Math.max(0, d.shake - dt / 0.9);
        d.mesh.position.x = d.mesh.userData.x ??= d.mesh.position.x;
        if (d.shake > 0 || Math.abs(left) > 0.02) d.mesh.position.x += Math.sin(this.air * 70) * 0.012;
      }
      if (a.land && a.fall < 90) this.stepLanding(a, dt);
      if (a.run && a.sprite instanceof PetSprite) {
        a.run += dt;
        if (a.run > 0) {
          a.flip = true;
          a.sprite.setRow('move');
          a.root.position.x += dt * Math.min(5.5, 1.5 + a.run * 5);
          a.root.position.y = Math.abs(Math.sin(a.run * 11)) * 0.12;
          if (a.run > 3) (a.root.visible = false), (a.run = 0);
        }
      }
      if (a.gone) {
        a.gone += dt;
        a.root.position.x += dt * 1.6;
        if (a.sprite instanceof CharacterSprite) a.sprite.travel(dt * 1.6), a.sprite.setOpacity(Math.max(0, 1 - a.gone / 1.1));
        if (a.gone > 1.1) a.root.visible = false;
      }
      if (a.sprite instanceof PetSprite) a.sprite.update(this.hush ? 0 : dt, this.hush === 'turn' || a.flip);
      else a.sprite?.update(dt);
    }
    for (let i = this.rings.length - 1; i >= 0; i--) {
      const r = this.rings[i]!;
      r.t += dt / (r.size > 3 ? 1.5 : 0.7);
      const k = Math.max(0, Math.min(1, r.t));
      const e = 1 - (1 - k) ** 2;
      r.mesh.scale.setScalar(0.3 + e * r.size);
      (r.mesh.material as THREE.MeshBasicMaterial).opacity = r.t <= 0 ? 0 : (1 - k) * 0.85;
      if (k >= 1) {
        this.scene.remove(r.mesh);
        r.mesh.geometry.dispose();
        (r.mesh.material as THREE.Material).dispose();
        this.rings.splice(i, 1);
      }
    }
    const l = this.lead;
    if (!l) return;
    l.t += dt;
    const k = Math.min(1, l.t / 0.8);
    const e = 1 - (1 - k) ** 2;
    const p = this.playerRoot.position;
    const off = l.side * (l.leaving ? 0.95 + e * 4 : 4.5 - 3.55 * e);
    l.root.position.set(p.x + off, 0, p.z + 0.25);
    l.sprite.setRow(k < 1 ? 'move' : 'idle');
    l.sprite.update(this.hush ? 0 : dt, this.hush === 'turn' || (l.side < 0) !== l.leaving);
    if (l.leaving && k >= 1) this.dismissPet(true);
  }

  private air = 0;
  /** Chưa tới lượt: rồng lượn vòng trên đầu, đồ thì chưa thấy. Tới lượt: sà xuống chỗ của nó. */
  private stepLanding(a: { root: THREE.Group; sprite: CharacterSprite | PetSprite | null; at: THREE.Vector3; land: number; fall: number; flip: boolean; spring: Spring | null; enter: StoryPropDef['enter'] }, dt: number): void {
    const x = a.at.x + 0.5;
    const z = a.at.z + 0.5;
    if (a.spring) return void (a.fall &&= Math.min(80, a.fall + dt));
    if (a.enter) {
      a.root.visible = a.fall > 0;
      if (!a.fall) return;
      a.fall += dt;
      const k = Math.min(1, a.fall / (a.enter === 'dig' ? 0.9 : 1.9));
      const e = 1 - (1 - k) ** 2;
      if (a.enter === 'dig') a.sprite ? a.root.position.set(x, -1.1 * (1 - e), z) : a.root.scale.setScalar(Math.max(0.01, e));
      else {
        a.flip = a.enter === 'left';
        a.root.position.set(x + (a.enter === 'left' ? -9 : 9) * (1 - e), 0, z);
      }
      if (a.sprite instanceof PetSprite) a.sprite.setRow(k < 1 ? 'move' : 'idle');
      if (k >= 1) (a.fall = 99), (a.flip = a.at.x < this.target.x);
      return;
    }
    if (!(a.sprite instanceof PetSprite)) {
      a.root.visible = a.fall > 0;
      if (a.fall) a.fall += dt;
      const k = Math.min(1, a.fall / 0.42);
      a.root.position.set(x, a.at.y + 1.05 * (1 - k * k), z);
      if (k >= 1) a.fall = 99;
      return;
    }
    const turn = this.air * 0.75 + a.land * 1.9;
    const fly = { x: x + Math.cos(turn) * 2.4, y: 3.5 + Math.sin(this.air * 1.7 + a.land) * 0.25 + (a.land % 3) * 0.35, z: z - 1.5 + Math.sin(turn) * 1.1 };
    if (!a.fall) {
      a.flip = Math.sin(turn) < 0;
      a.root.position.set(fly.x, fly.y, fly.z);
      a.sprite.setRow('move');
      return;
    }
    if (a.fall < 0.01) a.root.userData.from = a.root.position.clone(), (a.flip = a.root.position.x < x);
    a.fall += dt;
    const from = a.root.userData.from as THREE.Vector3;
    const k = Math.min(1, a.fall / 1.5);
    const e = 1 - (1 - k) ** 2;
    a.root.position.set(from.x + (x - from.x) * e, from.y * (1 - e), from.z + (z - from.z) * e);
    if (k >= 1) {
      a.fall = 99;
      a.sprite.setRow('idle');
    }
  }

  private frame(dt: number): void {
    this.frameDt = dt;
    this.air += dt;
    this.stepDestMark(dt);
    this.stepStory(dt);
    this.frameCb?.(dt);
    this.player?.update(dt);
    this.stepSummon(dt);
    for (const n of this.npcs.values()) if (n.sprite instanceof CharacterSprite) n.sprite.update(dt);
    for (const s of this.spawns.values()) {
      // Quái đi lắc nhẹ quanh điểm của nó (không rời ô: vị trí luật vẫn là điểm cố định).
      if (this.hush) {
        // P17: cả rừng im — đứng nguyên tại chỗ, rồi cùng quay một phía.
        if (this.hush === 'turn') s.flip = true;
        s.sprite.setRow('idle');
        s.sprite.update(0, s.flip);
        continue;
      }
      s.t += dt;
      // Đi một đoạn, đứng nghỉ, quay lại — mỗi con một nhịp, lệch cả chiều sâu để bãi không đi đều như một.
      const w = patrol(s.t, s.base.x * 7 + s.base.y * 13);
      s.root.position.x = s.base.x + 0.5 + w.x;
      s.root.position.z = s.base.y + 0.5 + w.z;
      if (w.moving) s.flip = w.right;
      s.sprite.setRow(w.moving ? 'move' : 'idle');
      s.sprite.update(dt, s.flip);
      const ring = s.root.getObjectByName('foe-ring') as THREE.Mesh | undefined;
      if (ring) (ring.material as THREE.MeshBasicMaterial).opacity = 0.45 + 0.3 * Math.sin(s.t * 3);
    }
    for (const c of this.showcases) {
      // Thần thú lơ lửng nhẹ trên bệ.
      c.t += dt;
      c.root.position.y = c.baseY + Math.sin(c.t * 1.6) * 0.05;
      c.sprite.setRow('idle');
      c.sprite.update(dt, false);
    }
    this.steps?.update(dt);
    this.updateCamera(1 - Math.exp(-dt * 9));
    this.stepOthers(dt);
    this.follower?.step(dt, this.playerRoot.position, !!this.player && !this.summon && !this.lead);
    this.world?.update(dt, this.playerRoot.position, this.camera);
    this.updateLight(dt, this.sky.step(dt, this.target, this.camera, !this.post));
    if (this.post) {
      this.post.hasFg = !!this.world?.hasFg;
      // Ngước lên thì lấy nét vào hàng xa (hải đăng, đàn rồng), không phải chỗ đứng.
      this.post.focusDist = this.camera.position.distanceTo(this.target) + this.lift * Math.max(0, this.target.z - 2.5);
      this.post.render(dt);
    }
    else this.renderer.render(this.scene, this.camera);
    this.updateLabels();
  }

  private updateCamera(k: number): void {
    const map = this.map;
    const p = this.playerRoot.position;
    let tx = p.x;
    let tz = p.z;
    if (map) {
      const W = map.width;
      const H = map.height || map.width;
      const halfW = DIST * Math.tan(THREE.MathUtils.degToRad(FOV / 2)) * this.camera.aspect;
      tx = W <= halfW * 2 ? W / 2 : THREE.MathUtils.clamp(tx, halfW - 0.5, W - halfW + 0.5);
      // HDP O4: chặn tâm camera để mép dưới màn không nhìn quá bờ trước của map (camera xa thấy sâu hơn).
      const hgt = 0.8 + DIST * Math.sin(PITCH);
      const lowRay = PITCH + THREE.MathUtils.degToRad(FOV / 2);
      const tzBottom = H + 0.7 - DIST * Math.cos(PITCH) + hgt / Math.tan(lowRay);
      const lo = Math.min(TOP_MARGIN, H / 2);
      const hi = CAM_KEY === 'octo' ? Math.min(H - 1.5, tzBottom) : H - 1.5;
      tz = (hi < lo ? (lo + hi) / 2 : THREE.MathUtils.clamp(tz, lo, hi)) + this.camBias;
    }
    this.target.x += (tx - this.target.x) * k;
    this.target.z += (tz - this.target.z) * k;
    this.lift += (this.liftWant - this.lift) * Math.min(1, this.frameDt * 2.2);
    this.target.y = 0.8 + this.lift * 1.35;
    this.camera.position.set(this.target.x, this.target.y + DIST * Math.sin(PITCH), this.target.z + DIST * Math.cos(PITCH));
    this.camera.lookAt(this.target);
  }

  /** P03-UK: trang trí nhãn NPC — màu theo vai trò, huy hiệu nhiệm vụ (! nhận được, ? báo cáo, ! bạc đang làm). */
  private decor: Record<string, NpcDecor> = {};

  setNpcDecor(decor: Record<string, NpcDecor>): void {
    this.decor = decor;
    for (const [id, n] of this.npcs) if (n.label) this.paintLabel(n.label, id);
  }

  private paintLabel(d: HTMLDivElement, id: string): void {
    const x = this.decor[id];
    d.dataset.role = x?.role ?? '';
    d.dataset.q = x?.mark ?? '';
  }

  private makeLabel(text: string, kind: 'npc', id: string): HTMLDivElement {
    const d = document.createElement('div');
    d.className = `label label-${kind}`;
    d.dataset.testid = `npc-label-${id}`;
    const q = document.createElement('i');
    q.className = 'lq';
    const t = document.createElement('span');
    t.textContent = text;
    d.append(q, t);
    d.style.cssText = 'position:absolute;transform:translate(-50%,-100%);';
    this.paintLabel(d, id);
    this.labels.appendChild(d);
    return d;
  }

  /** Khung HUD đang hiện (px trong vùng vẽ), đo lại mỗi nửa giây: khung mục tiêu cao thấp theo nội dung nên không ghi số cứng được. */
  private hudBoxes: { l: number; t: number; r: number; b: number }[] = [];
  private hudAt = -1e9;
  private underHud(x: number, top: number, half: number, height = 20): { b: number } | undefined {
    const now = performance.now();
    if (now - this.hudAt > 500) {
      this.hudAt = now;
      const o = this.host.getBoundingClientRect();
      this.hudBoxes = [...document.querySelectorAll('.hud .uf, .hud .hud-goal, .hud .hud-heal, .hud .hud-minimap')].map((e) => e.getBoundingClientRect()).filter((r) => r.width > 0).map((r) => ({ l: r.left - o.left, t: r.top - o.top, r: r.right - o.left, b: r.bottom - o.top }));
    }
    return this.hudBoxes.find((r) => x + half > r.l && x - half < r.r && top > r.t && top - height < r.b);
  }

  private updateLabels(): void {
    const w = this.host.clientWidth;
    const h = this.host.clientHeight;
    const v = new THREE.Vector3();
    // Quái đứng sát nhau: con gần người chơi giữ nhãn, nhãn nào chờm lên nhãn đã đặt thì ẩn.
    const px = this.playerRoot.position;
    const away = (o: THREE.Object3D) => Math.hypot(o.position.x - px.x, o.position.z - px.z);
    const placed: [number, number, number][] = [];
    for (const sp of [...this.spawns.values()].sort((a, b) => away(a.root) - away(b.root))) {
      if (!sp.label) continue;
      v.set(sp.root.position.x, 1.35, sp.root.position.z).project(this.camera);
      const on = sp.root.visible && v.z < 1 && Math.abs(v.x) < 1.05 && Math.abs(v.y) < 1.05;
      sp.label.style.display = on ? '' : 'none';
      if (!on) continue;
      const d = Math.hypot(sp.root.position.x - this.playerRoot.position.x, sp.root.position.z - this.playerRoot.position.z);
      // Bãi đông: chỉ hiện tên quái ở gần, xa thì để trống cho cảnh thoáng.
      if (d > 5.5) {
        sp.label.style.display = 'none';
        continue;
      }
      const topPx = ((1 - v.y) / 2) * h;
      const leftPx = ((v.x + 1) / 2) * w;
      if (topPx < 200 && (leftPx < 270 || leftPx > w - 230)) {
        sp.label.style.display = 'none';
        continue;
      }
      const half = ((sp.label.textContent?.length ?? 12) * 7 + 14) / 2;
      if (this.underHud(leftPx, topPx, half) || placed.some(([x, y, r]) => Math.abs(x - leftPx) < r + half && Math.abs(y - topPx) < 21)) {
        sp.label.style.display = 'none';
        continue;
      }
      placed.push([leftPx, topPx, half]);
      sp.label.style.left = `${leftPx}px`;
      sp.label.style.top = `${topPx}px`;
    }
    for (const p of this.portalTags) {
      v.set(p.x, 3.15, p.z).project(this.camera);
      const on = v.z < 1 && Math.abs(v.x) < 1.02 && Math.abs(v.y) < 1.1;
      p.el.style.display = on ? '' : 'none';
      if (!on) continue;
      const half = p.el.offsetWidth / 2 + 6;
      const left = ((v.x + 1) / 2) * w;
      p.el.style.left = `${Math.max(half, Math.min(w - half, left))}px`;
      // Không chui xuống dưới HUD góc trên.
      const top = Math.max(left < 270 || left > w - 230 ? (h < 500 ? 84 : 250) : 40, ((1 - v.y) / 2) * h);
      const over = this.underHud(Math.max(half, Math.min(w - half, left)), top, half, 30);
      p.el.style.top = `${over ? over.b + 34 : top}px`;
    }
    // HDP G3: NPC gần nhất trong tầm nói chuyện (kề bên) hiện gợi ý "Chọn · Nói chuyện" dưới tên.
    let talk: HTMLDivElement | null = null;
    let talkD = 1.9;
    if (this.talkHint) for (const n of this.npcs.values()) {
      if (!n.label || !n.root.visible || !(n.sprite instanceof CharacterSprite)) continue;
      const d = Math.hypot(n.root.position.x - this.playerRoot.position.x, n.root.position.z - this.playerRoot.position.z);
      if (d < talkD) {
        talkD = d;
        talk = n.label;
      }
    }
    for (const n of [...this.npcs.values(), ...this.story.values()]) {
      if (!n.label) continue;
      if ((n.label === talk) !== (n.label.dataset.talk === '1')) n.label.dataset.talk = n.label === talk ? '1' : '';
      v.set(n.root.position.x, 1.75, n.root.position.z).project(this.camera);
      const on = n.root.visible && v.z < 1 && Math.abs(v.x) < 1.1 && Math.abs(v.y) < 1.1;
      n.label.style.display = on ? '' : 'none';
      if (!on) continue;
      // Tên NPC rõ khi người chơi lại gần, mờ và nhỏ khi ở xa (đỡ rối ở Quảng Trường); không tràn mép màn.
      const d = Math.hypot(n.root.position.x - this.playerRoot.position.x, n.root.position.z - this.playerRoot.position.z);
      const near = d < 4.5;
      // NPC có nhiệm vụ luôn rõ để người chơi tìm thấy từ xa.
      n.label.style.opacity = near || n.label.dataset.q ? '1' : d < 8 ? '0.7' : '0.45';
      // HDP O2 (Octopath không hiện tên NPC ở xa): ngoài tầm gần chỉ còn bong bóng biểu tượng vai trò/dấu nhiệm vụ.
      const far = near ? '' : '1';
      if (n.label.dataset.far !== far) n.label.dataset.far = far;
      n.label.style.fontSize = near ? '13px' : '11px';
      n.label.style.zIndex = near ? '2' : '1';
      const half = n.label.offsetWidth / 2 + 6;
      // Tránh vùng HUD hai góc trên (thẻ trạng thái, bản đồ nhỏ, nút Menu).
      const topPx = ((1 - v.y) / 2) * h;
      if ((topPx < 200 && (((v.x + 1) / 2) * w < 270 || ((v.x + 1) / 2) * w > w - 230)) || this.underHud(Math.max(half, Math.min(w - half, ((v.x + 1) / 2) * w)), topPx, half, 34)) {
        n.label.style.display = 'none';
        continue;
      }
      n.label.style.left = `${Math.max(half, Math.min(w - half, ((v.x + 1) / 2) * w))}px`;
      n.label.style.top = `${((1 - v.y) / 2) * h}px`;
    }
  }

  private resize(): void {
    const w = this.host.clientWidth || 1;
    const h = this.host.clientHeight || 1;
    const P = PRESETS[this.quality];
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, P.maxPixelRatio) * P.renderScale);
    this.renderer.setSize(w, h, false);
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.post?.setSize(w, h, this.renderer.getPixelRatio());
  }

  /** Cập nhật ánh sáng theo giờ (mỗi giây một lần): hậu kỳ + đèn/tia nắng trong cảnh. */
  private updateLight(dt: number, force = false): void {
    this.lightClock -= dt;
    if (this.lightClock > 0 && !force) return;
    this.lightClock = 1;
    const l: Light = this.indoor ? INDOOR : this.sky.light(lightAt(settings.value.time));
    this.post?.setLight(l);
    this.post?.setTheme(this.map?.theme ?? 'forest', l.day);
    this.world?.setLight(l);
    this.light = l;
    applySun(this.scene, l.hour, l.night);
    // Bóng thật (mức Cao): đặt đèn mặt trời cùng phía với bóng vẽ để hai mức nhất quán.
    const s = sunFor(l.hour, l.night);
    setSpriteLightTone(this.map?.theme ?? 'forest', l, this.indoor, s.dx, s.dz);
    const t = this.sun.target.position;
    this.sun.position.set(t.x - s.dx * 14, 24 / Math.max(0.8, s.stretch * 0.6), t.z - s.dz * 14 + 6);
  }
  /** Ánh sáng hiện tại (cho debug/test). */
  light: Light = INDOOR;
}
