import * as THREE from 'three';
import type { MapDef } from '@phimond/protocol';
import { asset, hd2dUrl, ownedClone, textures } from './assets.ts';
import { LANDMARKS, REGION_SPECS, specOf, type GenTheme } from './regionThemes.ts';

/**
 * Vùng Bãi biển, Sa Mạc và Mỏm Đá Gió (dựng 2026-12-23): bảng ký tự → asset, lớp sàn mép tự nhiên (splat), mặt biển động, nền xa,
 * cổng vòm và cây đá ngoài rìa map. Lưới đi vẫn là của server; mọi thứ ở đây chỉ để nhìn. Vùng từ Lv25 trở lên khai báo ở regionThemes.ts.
 */
type CoreTheme = 'beach' | 'desert' | 'windrock';
export type RegionTheme = CoreTheme | GenTheme;
export const isRegion = (theme: string): theme is RegionTheme => theme === 'beach' || theme === 'desert' || theme === 'windrock' || theme in REGION_SPECS;

/** Ký tự bố cục riêng của vùng (tools/p01/regions.py). `x` = thân vật rộng, chặn nhưng không vẽ. */
const PROPS: Record<CoreTheme, Record<string, string[]>> = {
  beach: {
    T: ['palm-01', 'palm-02', 'palm-03'],
    t: ['driftwood'],
    b: ['shore-rock-small'],
    r: ['shore-rock-medium'],
    D: ['shore-rock-large'],
    H: ['fisher-hut'],
    L: ['lighthouse'],
    n: ['drying-net-rack'],
    k: ['fishing-boat-01'],
    j: ['fishing-boat-02'],
    X: ['barrel'],
    Q: ['prosperity-treasure-chest'],
    c: ['coral-branching'],
    e: ['coral-brain'],
    u: ['coral-tube'],
    i: ['kelp'],
    f: ['shell-spiral', 'shell-scallop', 'shell-conch', 'shell-clam', 'starfish-ochre', 'starfish-coral'],
    g: ['seagrass'],
  },
  desert: {
    T: ['desert-cactus-tall', 'desert-cactus-03'],
    t: ['desert-cactus-01'],
    b: ['desert-small-cactus-01', 'desert-small-cactus-02', 'desert-small-cactus-03'],
    r: ['desert-small-rock-01', 'desert-small-rock-02', 'desert-small-rock-03'],
    D: ['desert-boulder-01'],
    V: ['desert-boulder-03'],
    C: ['desert-ruins-pillar'],
    y: ['desert-ruins-pillar-fallen'],
    z: ['desert-ruins-wall'],
    A: ['desert-ruins-wall-arch'],
    S: ['desert-ancient-stele'],
    W: ['desert-dry-well'],
    n: ['desert-nomad-stake-banner'],
    H: ['desert-nomad-tent-large'],
    h: ['desert-nomad-tent'],
    k: ['desert-camp-wood-crate'],
    X: ['desert-camp-canvas-pack'],
    q: ['desert-camp-charcoal-stove'],
    o: ['desert-pottery-urn-broken'],
    B: ['desert-monster-bones'],
    M: ['desert-cactus-dead'],
    P: ['desert-wind-spire'],
    Y: ['desert-palm'],
    u: ['desert-sand-dune-medium'],
    G: ['desert-chasm-ravine-02'],
    f: ['desert-tumbleweed-01', 'desert-tumbleweed-02', 'desert-small-skull', 'desert-small-ribs'],
  },
  windrock: {
    T: ['windrock-spire-pillar-tall-01'],
    t: ['windrock-wind-flag'],
    b: ['windrock-tuft-01', 'windrock-tuft-02'],
    r: ['windrock-boulder-snow-02'],
    D: ['windrock-range-serrated-ridge'],
    M: ['windrock-bridge-stone-abutment'],
    P: ['windrock-trail-cairn'],
    S: ['windrock-ancient-stele'],
    A: ['windrock-stone-stairs'],
    u: ['windrock-path-switchback-ledge'],
    n: ['windrock-signpost-blank'],
    H: ['windrock-camp-tent'],
    W: ['windrock-camp-windchime'],
    L: ['windrock-camp-lantern'],
    X: ['windrock-supply-crate'],
    k: ['windrock-supply-keg'],
    q: ['windrock-firewood-stack'],
    o: ['windrock-supply-basket'],
    y: ['windrock-wooden-fence'],
    s: ['windrock-snow-sled'],
    c: ['windrock-camp-pot'],
    B: ['windrock-bedroll'],
    f: ['windrock-tuft-03', 'windrock-tuft-04', 'windrock-tuft-05', 'windrock-tuft-06'],
  },
};
/** Mốc của từng map (`E`). */
const LANDMARK: Record<string, string> = {
  treasure_beach_west_beach: 'treasure_beach_west_beach-landmark-01',
  treasure_beach_deep_sea: 'treasure_beach_deep_sea-landmark-01',
  desert_entrance: 'desert-entrance-wind-gate',
  desert_shicheng_ruins: 'desert-shicheng-dome-ruin',
  desert_sealed_land: 'desert-sealed-land-disk',
  desert_hulu_tribe: 'desert-hulu-gourd-pavilion',
  desert_barren_sands: 'desert-barren-compass-cairn',
  desert_disaster_sands: 'desert-disaster-fossil-chasm',
  windrock_mountain_camp: 'windrock-camp-stone-door-hut',
  windrock_mountain_stone_bridge: 'windrock-bridge-stone-abutment',
  windrock_mountain_howling_canyon: 'windrock-canyon-whistling-rock',
  windrock_mountain_mountain_range: 'windrock-range-serrated-ridge',
  windrock_mountain_mountain_path: 'windrock-path-switchback-ledge',
  windrock_mountain_summit: 'windrock-summit-wind-cairn',
};
export function regionProps(theme: string, ch: string, mapId: string): string[] | null {
  if (!isRegion(theme)) return null;
  if (ch === 'O' && theme === 'ship') return ['teleport-pillar-high']; // trụ dịch chuyển trên boong
  const spec = specOf(theme);
  if (ch === 'E') return LANDMARK[mapId] ? [LANDMARK[mapId]!] : LANDMARKS[mapId] ? [LANDMARKS[mapId]!] : (spec?.props.E ?? []);
  return (spec ? spec.props : PROPS[theme as CoreTheme])[ch] ?? [];
}

/** Cọ = thân + tán: ngọn thân (px từ gốc dưới-giữa của ảnh thân) là chỗ gắn cuống tán. */
export const PALMS: Record<string, [number, number]> = {
  'palm-01': [139 - 100, 376 - 8 - 72],
  'palm-02': [173 - 116, 376 - 8 - 72],
  'palm-03': [84 - 70, 376 - 8 - 72],
  'desert-palm': [137 - 128, 704 - 104 - 104 - 60],
};

/** Sàn nền (phủ cả map) và màu nhân; bãi cát ấm/lạnh theo map. */
export function regionFloor(theme: RegionTheme, mapId: string): { id: string; tint: number } {
  const spec = specOf(theme);
  if (spec) return { id: spec.floor ?? `${spec.kit}-ground`, tint: theme === 'ship' ? 0xe8e4e6 : 0xffffff };
  if (theme === 'desert') return { id: 'desert-sand-soft', tint: mapId === 'desert_disaster_sands' ? 0xf2d6bc : 0xffffff };
  if (theme === 'windrock') {
    // Càng lên cao càng nhiều tuyết: trại, cầu và hẻm lát phiến đá; sống núi, sơn đạo và đỉnh là đá vỉa bám tuyết.
    const high = mapId === 'windrock_mountain_mountain_range' || mapId === 'windrock_mountain_mountain_path' || mapId === 'windrock_mountain_summit';
    return { id: high ? 'windrock-ground-snow' : 'windrock-ground-slab', tint: 0xffffff };
  }
  const warm = mapId === 'treasure_beach_west_beach' || mapId === 'treasure_beach_prosperity_island';
  return { id: 'sand-dry-cool', tint: mapId === 'treasure_beach_deep_sea' ? 0xdfe4e4 : warm ? 0xffecc4 : 0xfff6e2 };
}

/** Vật quá lớn so với nhân vật thì thu nhỏ lại. */
export const REGION_SCALE: Record<string, number> = {
  'tomb-sandstone-boulder': 0.8,
  'nightmare-wisp-lantern': 0.8,
  'windrock-ancient-stele': 0.85,
  'desert-cactus-03': 0.72,
  'desert-cactus-tall': 0.8,
  'desert-cactus-01': 0.85,
  'desert-cactus-02': 0.75,
  'desert-boulder-03': 0.8,
  'desert-small-cactus-01': 0.9,
  'desert-wind-spire': 0.75,
  'desert-cactus-dead': 0.68,
  'desert-ruins-pillar': 0.85,
  'pier-post': 0.62,
  'windrock-camp-lantern': 0.5,
  'windrock-supply-keg': 0.78,
  'windrock-supply-crate': 0.85,
  'windrock-supply-basket': 0.55,
  'windrock-firewood-stack': 0.8,
  'windrock-bedroll': 0.5,
  'windrock-camp-pot': 0.7,
  'windrock-signpost-blank': 0.8,
  'windrock-camp-windchime': 0.85,
  'windrock-snow-sled': 0.75,
  'windrock-boulder-snow-02': 0.8,
  'windrock-wooden-fence': 0.9,
};
/** Hố sụt nằm trong mặt đất: không đổ bóng, không mờ đi khi người chơi đứng sau. */
export const REGION_FLAT = new Set(['desert-chasm-ravine-02']);

const DECALS: Record<string, [string, number, number, number][]> = {
  desert_entrance: [['desert-decal-wind-sand-01', 9, 8.4, 0.9], ['desert-decal-footprints', 26, 6.2, 0.7], ['desert-decal-wind-sand-02', 20, 4.6, 0.8], ['desert-decal-pebbles-desert', 15, 9.4, 0.9]],
  desert_shicheng_ruins: [['desert-decal-pottery-shards', 21.6, 11, 0.8], ['desert-decal-sandstone-rubble', 6.2, 4.6, 0.8], ['desert-decal-sunken-bricks', 11, 9.6, 0.8], ['desert-decal-wind-sand-01', 22.4, 6.4, 0.7]],
  desert_sealed_land: [['desert-decal-ancient-rune-faded', 26.5, 7, 1.3], ['desert-decal-sandstone-rubble', 18.4, 4.6, 0.8], ['desert-decal-wind-sand-01', 11, 8.6, 0.9], ['desert-decal-sunken-bricks', 16.5, 9.6, 0.9]],
  desert_hulu_tribe: [['desert-decal-footprints', 18.5, 6.2, 0.7], ['desert-decal-pottery-shards', 11.6, 10.4, 0.7], ['desert-decal-wind-sand-02', 8, 8, 0.9], ['desert-decal-pebbles-desert', 27, 6.6, 0.8]],
  desert_barren_sands: [['desert-decal-wind-sand-01', 16, 6, 1], ['desert-decal-wind-sand-02', 22, 8.4, 1], ['desert-decal-bones-scatter', 13.5, 9.6, 0.8], ['desert-decal-wind-sand-01', 26, 9.4, 0.8], ['desert-decal-pebbles-desert', 9, 6.4, 0.9]],
  desert_disaster_sands: [['desert-decal-cracked-earth-patch', 13, 6.8, 1.1], ['desert-decal-cracked-earth-patch', 21.5, 6.2, 1], ['desert-decal-bones-scatter', 8.5, 6.6, 0.9], ['desert-decal-cracked-earth-patch', 26, 9, 0.9], ['desert-decal-sandstone-rubble', 18, 5, 0.8]],
  windrock_mountain_camp: [['windrock-decal-snow-scatter-01', 5.5, 9.4, 0.8], ['windrock-decal-moss-stone-fragments-01', 24, 4.4, 0.7], ['windrock-decal-snow-drift-01', 18, 10.7, 0.8], ['windrock-decal-snow-chips-02', 11.5, 7.4, 0.8]],
  windrock_mountain_stone_bridge: [['windrock-decal-rock-fissure-01', 10, 9, 0.9], ['windrock-decal-moss-seam-02', 27, 8.6, 0.8], ['windrock-decal-snow-scatter-01', 6, 9, 0.8], ['windrock-decal-moss-stone-fragments-01', 24.5, 4.6, 0.7]],
  windrock_mountain_howling_canyon: [['windrock-decal-rock-fissure-01', 14, 4.8, 1], ['windrock-decal-moss-stone-fragments-01', 27, 9.4, 0.9], ['windrock-decal-ice-chips-01', 20, 9.6, 0.7], ['windrock-decal-moss-seam-02', 6, 9, 0.8]],
  windrock_mountain_mountain_range: [['windrock-decal-snow-drift-01', 9, 9.4, 1], ['windrock-decal-ice-patch-01', 23.5, 4.8, 0.7], ['windrock-decal-snow-footprints-03', 27.5, 6.2, 0.7], ['windrock-decal-snow-scatter-01', 17, 9.6, 0.9]],
  windrock_mountain_mountain_path: [['windrock-decal-snow-footprints-04', 18, 8, 0.7], ['windrock-decal-snow-drift-01', 25, 4.8, 0.9], ['windrock-decal-ice-patch-02', 9, 9.6, 0.7], ['windrock-decal-rock-fissure-01', 15.5, 5, 0.8]],
  windrock_mountain_summit: [['windrock-decal-ice-patch-01', 21, 4.8, 0.8], ['windrock-decal-snow-drift-01', 16, 9.2, 1.1], ['windrock-decal-ice-chips-01', 9.5, 7, 0.7], ['windrock-decal-snow-footprints-03', 24, 6.4, 0.7], ['windrock-decal-snow-drift-01', 27, 9, 0.9]],
};
const DECOR_BEACH: Record<string, [string, number, number, number][]> = Object.fromEntries(
  ['east_beach', 'west_beach', 'deep_sea', 'prosperity_island', 'fishermen_beach'].map((m, i) => [
    `treasure_beach_${m}`,
    [0, 1, 2].map((k) => [`beach-decal-0${((i + k * 2) % 6) + 1}`, 8 + k * 7 + i, 5.4 + ((i + k) % 3) * 2, 1] as [string, number, number, number]),
  ]),
);

const M = 24;
const hash = (x: number, y: number) => {
  let h = (x * 374761393 + y * 668265263) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
};
const noise = (x: number, y: number) => {
  const i = Math.floor(x);
  const j = Math.floor(y);
  const s = (t: number) => t * t * (3 - 2 * t);
  const u = s(x - i);
  const v = s(y - j);
  return (hash(i, j) * (1 - u) + hash(i + 1, j) * u) * (1 - v) + (hash(i, j + 1) * (1 - u) + hash(i + 1, j + 1) * u) * v;
};

/** Khoảng cách có dấu (ô) tới mép vùng `inside`, lấy mẫu `R` điểm/ô trên [x0, x0+w) × [z0, z0+h). */
export function signedDistance(inside: (cx: number, cz: number) => boolean, x0: number, z0: number, w: number, h: number, R: number): { data: Float32Array; nx: number; nz: number } {
  const nx = Math.round(w * R);
  const nz = Math.round(h * R);
  const inn = new Uint8Array(nx * nz);
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) inn[j * nx + i] = inside(Math.floor(x0 + (i + 0.5) / R), Math.floor(z0 + (j + 0.5) / R)) ? 1 : 0;
  const field = (target: number) => {
    const d = new Float32Array(nx * nz);
    for (let k = 0; k < d.length; k++) d[k] = inn[k] === target ? 0 : 1e6;
    const rel = (k: number, i: number, j: number, di: number, dj: number, c: number) => {
      const a = i + di;
      const b = j + dj;
      if (a >= 0 && b >= 0 && a < nx && b < nz) d[k] = Math.min(d[k]!, d[b * nx + a]! + c);
    };
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) for (const [a, b, c] of [[-1, 0, 1], [0, -1, 1], [-1, -1, 1.414], [1, -1, 1.414]] as const) rel(j * nx + i, i, j, a, b, c);
    for (let j = nz - 1; j >= 0; j--) for (let i = nx - 1; i >= 0; i--) for (const [a, b, c] of [[1, 0, 1], [0, 1, 1], [1, 1, 1.414], [-1, 1, 1.414]] as const) rel(j * nx + i, i, j, a, b, c);
    return d;
  };
  const out = field(1);
  const ins = field(0);
  let data = new Float32Array(nx * nz);
  for (let k = 0; k < data.length; k++) data[k] = (ins[k]! - out[k]!) / R;
  // Làm mềm góc vuông của lưới ô.
  for (let p = 0; p < 3; p++) {
    const t = new Float32Array(data.length);
    for (let j = 0; j < nz; j++)
      for (let i = 0; i < nx; i++) {
        let s = 0;
        for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) s += data[Math.min(nz - 1, Math.max(0, j + b)) * nx + Math.min(nx - 1, Math.max(0, i + a))]!;
        t[j * nx + i] = s / 9;
      }
    data = t;
  }
  return { data, nx, nz };
}

export interface RegionCtx {
  map: MapDef;
  theme: RegionTheme;
  layout: string[];
  W: number;
  H: number;
  group: THREE.Group;
  lit: boolean;
  receiveShadow: boolean;
  backdrop: boolean;
  fx: boolean;
  decor: number;
  frontZ: number | null;
  elev: (x: number, z: number) => number;
  place: (id: string, x: number, y: number, opts?: { decor?: boolean; jitter?: boolean; scaleX?: number; scale?: number }) => void;
  decal: (id: string, x: number, z: number, scale?: number, spin?: number) => Promise<void>;
  jobs: Promise<void>[];
  disposables: { dispose(): void }[];
}

/** Dựng phần riêng của vùng; trả hàm cập nhật mỗi khung (sóng, ánh cổng). */
export function dressRegion(c: RegionCtx): (dt: number) => void {
  const { map, theme, layout, W, H, group } = c;
  const ticks: ((dt: number) => void)[] = [];
  const at = (x: number, y: number) => layout[Math.min(H - 1, Math.max(0, y))]?.[Math.min(W - 1, Math.max(0, x))] ?? '#';
  const front = c.frontZ ?? H + M;
  const flat = (geo: THREE.BufferGeometry, mat: THREE.Material, x: number, y: number, z: number, order = 0) => {
    const m = new THREE.Mesh(geo, mat);
    m.rotation.x = -Math.PI / 2;
    m.position.set(x, y, z);
    m.renderOrder = order;
    m.receiveShadow = c.receiveShadow;
    group.add(m);
    c.disposables.push(geo, mat);
    return m;
  };

  /** Lớp sàn thứ hai phủ các ô `cells`, mép gợn tự nhiên theo nhiễu và cắt theo điểm ảnh (32 px/ô). */
  const splat = (id: string, cells: (ch: string) => boolean, y: number, rough: number, grow = 0.12) => {
    if (!layout.some((r) => [...r].some(cells))) return;
    c.jobs.push(
      (async () => {
        const tex = await textures.get(hd2dUrl(id), { repeat: true });
        const R = 32;
        const sd = signedDistance((x, z) => x >= 0 && z >= 0 && x < W && z < H && cells(at(x, z)), 0, 0, W, H, 4);
        const px = new Uint8Array(W * R * H * R * 4);
        for (let j = 0; j < H * R; j++)
          for (let i = 0; i < W * R; i++) {
            const d = sd.data[Math.min(sd.nz - 1, j >> 3) * sd.nx + Math.min(sd.nx - 1, i >> 3)]!;
            const n = (noise(i / 26, j / 20) - 0.5) * rough + (noise(i / 6, j / 5) - 0.5) * rough * 0.7 + (hash(i >> 1, j >> 1) - 0.5) * rough * 0.35;
            const v = d + grow + n > 0 ? 255 : 0;
            px.fill(v, (j * W * R + i) * 4, (j * W * R + i) * 4 + 4);
          }
        const mask = new THREE.DataTexture(px, W * R, H * R);
        mask.magFilter = THREE.NearestFilter;
        mask.minFilter = THREE.LinearFilter;
        mask.flipY = false;
        const geo = new THREE.PlaneGeometry(W, H);
        const uv = geo.getAttribute('uv') as THREE.BufferAttribute;
        for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) * W) / 4, -((1 - uv.getY(i)) * H) / 4);
        // Mặt nạ dùng chung UV của sàn: đổi về 0..1 bằng ma trận riêng (v = −z/4 → z/H).
        mask.repeat.set(4 / W, -4 / H);
        mask.wrapS = mask.wrapT = THREE.ClampToEdgeWrapping;
        mask.needsUpdate = true;
        const o = { map: tex, alphaMap: mask, alphaTest: 0.5 };
        flat(geo, c.lit ? new THREE.MeshLambertMaterial(o) : new THREE.MeshBasicMaterial(o), W / 2, y, H / 2);
        c.disposables.push(mask);
      })(),
    );
  };

  /** Dải nền xa đứng, lặp ngang, đáy ở độ cao `y`. */
  const band = (id: string, z: number, y: number, ppu: number, color: number, shift = 0, gain = 1) => {
    const a = asset(id);
    if (!a || !c.backdrop) return;
    c.jobs.push(
      (async () => {
        const tex = ownedClone(await textures.get(hd2dUrl(id), { repeat: true }));
        const w = a.px[0] / ppu;
        const h = a.px[1] / ppu;
        const span = W + 2 * M;
        tex.repeat.set(span / w, 1);
        tex.offset.x = shift;
        tex.wrapT = THREE.ClampToEdgeWrapping;
        tex.needsUpdate = true;
        const geo = new THREE.PlaneGeometry(span, h);
        const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, alphaTest: 0.04, color: new THREE.Color(color).multiplyScalar(gain), fog: false });
        const m = new THREE.Mesh(geo, mat);
        m.position.set(W / 2, y + h / 2, z);
        m.renderOrder = -2;
        group.add(m);
        c.disposables.push(geo, mat);
      })(),
    );
  };

  const spec = specOf(theme);
  if (spec) {
    if (theme === 'ship') ticks.push(makeSea(c, front, true));
    else {
      splat(`${spec.kit}-slab`, (ch) => ch === ':', 0.004, 0.7, 0.2);
      splat(`${spec.kit}-path`, (ch) => ch === ',', 0.006, 0.9);
      const tick = abyss();
      if (tick) ticks.push(tick);
    }
    for (const [id, z, dy, ppu, gain] of spec.bands) band(id, z, c.elev(0, z) + dy, ppu, 0xffffff, hash(W, map.id.length + ppu) * 0.9, gain);
    if (c.fx && spec.motes) ticks.push(motes(spec.motes));
    scatterDecals(spec.decals);
    if (theme === 'ship') shipRail();
  } else if (theme === 'beach') {
    ticks.push(makeSea(c, front));
    band('sea-islands-far', -9, -0.55, 64, 0xffffff, hash(W, map.id.length) * 0.8);
    boardwalk();
  } else if (theme === 'windrock') {
    splat('windrock-ground-gravel', (ch) => ch === ':', 0.004, 0.8, 0.2);
    splat('windrock-ground-path', (ch) => ch === ',', 0.006, 0.9);
    band('windrock-peaks-mid', -2.2, c.elev(0, -2.2) - 0.3, 128, 0xf2f1ee, hash(W, map.id.length) * 0.9, 1.7);
    band('windrock-peaks-wall-far', -10, c.elev(0, -10) + 0.2, 50, 0xf0f2f6, hash(map.id.length, W) * 0.7, 1.15);
    const tick = abyss();
    if (tick) ticks.push(tick);
    ropeBridge();
    if (c.fx) ticks.push(windSnow());
  } else {
    splat('desert-sand-packed', (ch) => ch === ',', 0.004, 0.9);
    splat('desert-flagstone', (ch) => ch === ':', 0.006, 0.7, 0.2);
    band('desert-dunes-mid', -1.6, c.elev(0, -1.6) - 0.35, 128, 0xf4ece4, hash(W, map.id.length) * 0.9);
    band('desert-horizon-gradient-02', -7, c.elev(0, -7) + 0.4, 40, 0xf2ece2, 0.3);
  }

  for (const [id, x, z, s] of (theme === 'beach' ? DECOR_BEACH : DECALS)[map.id] ?? []) c.jobs.push(c.decal(id, x, z, s));

  // Rìa map: đá, cọ, xương rồng thưa ở hai bên và mép trước để không lộ khoảng trống.
  const rock = theme === 'windrock';
  const side = spec ? spec.side : rock ? ['windrock-boulder-snow-02', 'windrock-spire-pillar-tall-01', 'windrock-tuft-02', 'windrock-range-serrated-ridge', 'windrock-tuft-01', 'windrock-boulder-snow-02'] : theme === 'beach' ? ['palm-01', 'shore-rock-large', 'palm-03', 'seagrass', 'shore-rock-medium', 'palm-02'] : ['desert-boulder-02', 'desert-cactus-tall', 'desert-small-rock-01', 'desert-boulder-03', 'desert-cactus-02', 'desert-sand-dune-medium'];
  const low = spec ? spec.low : rock ? ['windrock-tuft-01', 'windrock-tuft-03', 'windrock-tuft-05', 'windrock-tuft-02', 'windrock-tuft-06'] : theme === 'beach' ? ['seagrass', 'shore-rock-small', 'seagrass', 'driftwood', 'seagrass'] : ['desert-small-rock-02', 'desert-small-cactus-02', 'desert-small-rock-03', 'desert-small-cactus-01', 'desert-tumbleweed-01'];
  const pick = (l: string[], x: number, y: number) => l[Math.floor(hash(x * 3 + 7, y * 5 + 1) * l.length)]!;
  for (let y = 2; y < H; y++)
    for (let x = -9; x < W + 9; x++) {
      if (!side.length || at(x, y) === '~' || ((rock || spec) && (at(x - 1, y) === '~' || at(x + 1, y) === '~'))) continue;
      const out = x < 0 || x >= W;
      const r = hash(x + 211, y + 87);
      if (out && y < H - 2 && r < 0.16) c.place(pick(side, x, y), x, y, { jitter: true });
      else if (y >= H - 2 && (x + y * 3) % 2 === 0 && r < 0.42) c.place(pick(low, x, y), x, y, { jitter: true, decor: true });
    }
  // Gờ trên vách: đá và khóm cỏ, chừa phía trên biển mây.
  if (rock) for (let x = -8; x < W + 8; x += 2) if (hash(x, 5) < 0.6 && at(x, 0) !== '~' && at(x + 1, 0) !== '~') c.place(pick(['windrock-tuft-02', 'windrock-boulder-snow-02', 'windrock-tuft-01', 'windrock-tuft-05', 'windrock-spire-pillar-tall-01'], x, 0), x, 0.4, { jitter: true });
  if (spec?.ledge.length)
    for (let x = -8; x < W + 8; x += 2) if (hash(x, 5) < (spec.ledgeP ?? 0.6) && at(x, 2) !== '~') c.place(pick(spec.ledge, x, 0), x, 0.4, { jitter: true });
  if (theme === 'desert') for (let x = -8; x < W + 8; x += 2) if (hash(x, 5) < 0.42) c.place(pick(['desert-cactus-01', 'desert-small-rock-02', 'desert-boulder-02', 'desert-cactus-02', 'desert-small-cactus-03'], x, 0), x, 0.4, { jitter: true });

  for (const p of map.portals ?? []) if (p.rect) gate(p.rect as [number, number, number, number]);

  return (dt) => ticks.forEach((t) => t(dt));

  /** Cổng vòm đứng sau vùng chạm; lòng vòm có màn sáng thở nhẹ. */
  function gate([x, y, w]: [number, number, number, number]): void {
    const cx = x + w / 2;
    const own = spec?.portal ?? `${theme}-portal-active`;
    const has = !!asset(own);
    if (has) c.place(own, cx - 0.5, y - 0.45, { scale: spec?.portalScale ?? (theme === 'beach' ? 0.78 : undefined) });
    else for (const s of [-1, 1]) c.place('pier-post', cx - 0.5 + s * 1.15, y - 0.45);
    const cv = document.createElement('canvas');
    cv.width = 32;
    cv.height = 48;
    const g = cv.getContext('2d')!;
    for (let j = 0; j < 48; j++)
      for (let i = 0; i < 32; i++) {
        const u = (i - 15.5) / 16;
        const v = (j - 26) / 26;
        const r = Math.hypot(u, v * (j < 26 ? 1 : 0.5));
        const swirl = 0.5 + 0.5 * Math.sin(Math.atan2(v, u) * 3 + r * 9);
        const edge = Math.min(1, (1 - Math.abs(u)) * 3) * Math.min(1, j / 6) * Math.min(1, (47 - j) / 9);
        const k = Math.max(0, 1 - r) * edge * (0.55 + 0.45 * swirl);
        g.fillStyle = spec ? `rgba(${spec.glow},${k})` : theme !== 'desert' ? `rgba(${rock ? '150,210,255' : '120,235,240'},${k})` : `rgba(255,205,120,${k})`;
        g.fillRect(i, j, 1, 1);
      }
    const tex = new THREE.CanvasTexture(cv);
    tex.magFilter = THREE.NearestFilter;
    const geo = new THREE.PlaneGeometry(theme === 'desert' ? 2.0 : 1.9, theme === 'desert' ? 2.4 : 2.1);
    const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
    const m = new THREE.Mesh(geo, mat);
    m.rotation.x = -0.42;
    m.position.set(cx, 1.08, y - 0.3);
    m.renderOrder = 6;
    group.add(m);
    c.disposables.push(geo, mat, tex);
    let t = cx;
    ticks.push((dt) => {
      t += dt;
      mat.opacity = 0.4 + 0.12 * Math.sin(t * 1.8);
    });
    // Vệt sáng trên đất ngay trước cổng: chỉ rõ chỗ bước vào.
    const pg = new THREE.PlaneGeometry(2.6, 1.7);
    const pm = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.22, fog: false });
    flat(pg, pm, cx, 0.045, y + 0.75, 3);
  }

  /**
   * Khe vực / biển mây (ô `~`): mặt nằm tính theo khoảng cách tới mép. Mép bắc lộ vách đá tối dần xuống đáy; ở Đỉnh Thiên Phong
   * đáy là mây sáng. Một lớp sương trôi phía trên cho có chiều sâu.
   */
  function abyss(): ((dt: number) => void) | null {
    if (!layout.some((r) => r.includes('~'))) return null;
    const open = at(0, 5) === '~'; // vực mở ra ngoài mép map
    const water = spec?.pool.kind === 'water';
    const R = 32;
    const x0 = open ? -M : 0;
    const w = W - x0;
    const h = open ? front : H;
    const cell = (x: number, z: number) => /[~=]/.test(at(x, z)) && (z < H || open);
    const sd = signedDistance(cell, x0, 0, w, Math.ceil(h), 4);
    const nx = w * R;
    const nz = Math.round(h * R);
    const col = document.createElement('canvas');
    col.width = nx;
    col.height = nz;
    const mist = document.createElement('canvas');
    mist.width = 256;
    mist.height = 128;
    const mg = mist.getContext('2d')!;
    const mi = mg.createImageData(256, 128);
    const wrap = (x: number, y: number, f: number) => {
      const u = x / 256;
      return noise((x / 256) * f, y / 26) * (1 - u) + noise((x / 256 - 1) * f, y / 26) * u;
    };
    for (let j = 0; j < 128; j++)
      for (let i = 0; i < 256; i++) {
        const n = wrap(i, j, 7) * 0.65 + wrap((i + 40) % 256, j * 2.3, 15) * 0.35;
        const q = Math.floor(Math.max(0, n - 0.42) * 14) / 14;
        mi.data.set([...(spec?.pool.mist ?? [222, 234, 246]), Math.min(255, q * 520)], (j * 256 + i) * 4);
      }
    mg.putImageData(mi, 0, 0);
    const uT = { value: 0 };
    c.jobs.push(
      (async () => {
        const face = await textures.get(hd2dUrl(spec ? `${spec.kit}-cliff` : 'windrock-cliff-face'), { repeat: true });
        const img = face.image as CanvasImageSource & { width: number; height: number };
        const fc = document.createElement('canvas');
        fc.width = 512;
        fc.height = 256;
        const fg = fc.getContext('2d')!;
        fg.drawImage(img, 0, 0, 512, 256);
        const fd = fg.getImageData(0, 0, 512, 256).data;
        const g = col.getContext('2d')!;
        const out = g.createImageData(nx, nz);
        const top = new Int32Array(nx).fill(-1); // hàng px của mép bắc theo từng cột
        for (let j = 0; j < nz; j++)
          for (let i = 0; i < nx; i++) {
            const d = sd.data[Math.min(sd.nz - 1, j >> 3) * sd.nx + Math.min(sd.nx - 1, i >> 3)]!;
            const e = d + 0.1 + (noise(i / 24, j / 20) - 0.5) * 0.8 + (noise(i / 7, j / 7) - 0.5) * 0.24;
            const k = (j * nx + i) * 4;
            if (e <= 0) {
              top[i] = -1;
              continue;
            }
            if (top[i]! < 0) top[i] = j;
            const depth = (j - top[i]!) / R; // ô, tính từ mép bắc xuống
            const f = ((Math.min(255, Math.floor(depth * 104)) & ~1) * 512 + ((i * 4) & 510)) * 4;
            const deep = open ? [150, 176, 204] : (spec?.pool.colors[0] ?? [10, 11, 16]);
            if (water) {
              // Mặt nước đứng: viền sáng sát mép, ba nấc nông → sâu, gợn ngang.
              const wet = spec!.pool.colors;
              const s = e + (noise(i / 15, j / 6) - 0.5) * 0.5;
              const wv = noise(i / 20, j / 4.5) > 0.7 ? 1.14 : 1;
              const cw = wet[s < 0.42 ? 0 : s < 0.95 ? 1 : 2]!;
              const lip = depth < 0.34 && top[i]! > 2; // gờ đất tối ở mép bắc
              const bright = e < 0.1;
              for (let q = 0; q < 3; q++) out.data[k + q] = Math.min(255, lip ? fd[(((j * 2) & 254) * 512 + ((i * 4) & 510)) * 4 + q]! * (depth < 0.08 ? 0.95 : 0.6) : bright ? cw[q]! * 0.55 + 118 : cw[q]! * wv);
              out.data[k + 3] = 255;
              continue;
            }
            // Mây: bốn nấc sáng, cụm kéo ngang.
            const cloud = open ? noise(i / 90, j / 26) * 0.5 + noise(i / 34, j / 11 + 9) * 0.3 + noise(i / 11, j / 5 + 3) * 0.2 : 0;
            const base = cloud > 0.6 ? [236, 242, 248] : cloud > 0.52 ? [214, 226, 238] : cloud > 0.44 ? [188, 206, 226] : deep;
            // Vách: mép bắc lộ nhiều nhất, hai bên và mép nam chỉ lộ một gờ; tối dần theo nấc cho hợp pixel art.
            const north = 1 - depth / (open ? 3.4 : 4.6);
            const side = open ? 0 : (1 - (e + (noise(i / 9, j / 9) - 0.5) * 0.5) / 1.25) * 0.8;
            const step = Math.ceil(Math.max(0, north, side) * 8) / 8;
            const onWall = step > 0 && !(open && top[i] === 0);
            const rim = e < 0.13;
            for (let q = 0; q < 3; q++) {
              const v = onWall ? fd[f + q]! * (0.35 + 0.65 * step) * step + base[q]! * (1 - step) : base[q]!;
              out.data[k + q] = Math.min(255, rim ? v * 0.55 + (open ? 60 : 16) : v);
            }
            out.data[k + 3] = 255;
          }
        g.putImageData(out, 0, 0);
        const tex = new THREE.CanvasTexture(col);
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.magFilter = THREE.NearestFilter;
        const o = { map: tex, alphaTest: 0.5 };
        flat(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial(o), x0 + w / 2, 0.01, h / 2);
        c.disposables.push(tex);
        // Sương trôi, cắt đúng theo miệng vực (mặt nạ lấy từ kênh alpha của ảnh vực).
        const mt = new THREE.CanvasTexture(mist);
        mt.colorSpace = THREE.SRGBColorSpace;
        mt.wrapS = mt.wrapT = THREE.RepeatWrapping;
        mt.magFilter = THREE.NearestFilter;
        const mm = new THREE.ShaderMaterial({
          transparent: true,
          depthWrite: false,
          uniforms: { uM: { value: mt }, uA: { value: tex }, uT, uS: { value: new THREE.Vector2(w / 9, h / 5) }, uK: { value: open ? 0.95 : water ? 0.3 : spec ? 0.24 : 0.14 } },
          vertexShader: 'varying vec2 vU; void main(){ vU=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
          fragmentShader: `uniform sampler2D uM,uA; uniform float uT,uK; uniform vec2 uS; varying vec2 vU;
            void main(){ if(texture2D(uA,vU).a<.5) discard;
              vec4 a=texture2D(uM,vU*uS+vec2(-uT*.016,0.)); vec4 b=texture2D(uM,vU*uS*.6+vec2(-uT*.028,.4));
              gl_FragColor=vec4(mix(a.rgb,b.rgb,.5),max(a.a,b.a*.8)*uK);
              #include <colorspace_fragment>
            }`,
        });
        flat(new THREE.PlaneGeometry(w, h), mm, x0 + w / 2, 0.016, h / 2, 1);
        c.disposables.push(mt);
      })(),
    );
    return (dt) => {
      uT.value += dt;
    };
  }

  /** Rải mảnh vụn trên sàn theo mẫu cố định của map, tránh vật chặn, cổng và hồ. */
  function scatterDecals(ids: string[]): void {
    if (!ids.length) return;
    const seed = [...map.id].reduce((s, ch) => (s * 31 + ch.charCodeAt(0)) | 0, 7);
    const used: [number, number][] = [];
    for (let i = 0, n = 0; i < 60 && n < Math.round(W / 5); i++) {
      const x = 3 + hash(seed + i, 3) * (W - 6);
      const z = 3.8 + hash(seed + i, 9) * 6;
      const cells = [-1, 0, 1].map((d) => at(Math.floor(x) + d, Math.floor(z)));
      if (cells.some((ch) => !'.,:f'.includes(ch)) || used.some(([a, b]) => Math.hypot(a - x, b - z) < 4)) continue;
      used.push([x, z]);
      c.jobs.push(c.decal(ids[(Math.floor(hash(seed, 5) * 90) + n) % ids.length]!, x, z, 0.62 + hash(seed + i, 21) * 0.2));
      n++;
    }
  }

  /** Đốm sáng trôi chậm (hồn đèn, phấn hoa, bụi sao). */
  function motes(rgb: string): (dt: number) => void {
    const n = 34;
    const pos = new Float32Array(n * 3);
    const cv = document.createElement('canvas');
    cv.width = cv.height = 8;
    const g = cv.getContext('2d')!;
    for (const [r, a] of [[3, 0.3], [2, 0.6], [1, 1]] as const) {
      g.fillStyle = `rgba(${rgb},${a})`;
      g.fillRect(4 - r, 4 - r, r * 2, r * 2);
    }
    const tex = new THREE.CanvasTexture(cv);
    tex.magFilter = THREE.NearestFilter;
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const mat = new THREE.PointsMaterial({ map: tex, size: 0.13, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
    const pts = new THREE.Points(geo, mat);
    pts.frustumCulled = false;
    pts.renderOrder = 5;
    group.add(pts);
    c.disposables.push(geo, mat, tex);
    let t = 0;
    return (dt) => {
      t += dt;
      for (let i = 0; i < n; i++) {
        const p = hash(i, 77);
        pos[i * 3] = hash(i, 11) * (W + 6) - 3 + Math.sin(t * (0.18 + p * 0.2) + i) * 1.4;
        pos[i * 3 + 1] = 0.3 + ((p * 3 + t * (0.05 + p * 0.07)) % 3);
        pos[i * 3 + 2] = 2 + hash(i, 31) * (H - 3) + Math.cos(t * 0.21 + i * 2.1) * 0.7;
      }
      geo.attributes.position!.needsUpdate = true;
      mat.opacity = 0.62 + 0.2 * Math.sin(t * 1.1);
    };
  }

  /** Lan can boong tàu: thành gỗ sau, trước và hai đầu. */
  function shipRail(): void {
    c.jobs.push(
      (async () => {
        const a = asset('ship-hull-backdrop');
        if (!a) return;
        const tex = ownedClone(await textures.get(hd2dUrl('ship-hull-backdrop'), { repeat: true }));
        tex.wrapT = THREE.ClampToEdgeWrapping;
        tex.repeat.set(W / 8, 0.62);
        tex.needsUpdate = true;
        const wall = (y0: number, h: number, z: number, color: number) => {
          const geo = new THREE.PlaneGeometry(W, h);
          const mat = new THREE.MeshBasicMaterial({ map: tex, color, alphaTest: 0.3 });
          const m = new THREE.Mesh(geo, mat);
          m.position.set(W / 2, y0 + h / 2, z);
          group.add(m);
          c.disposables.push(geo, mat);
        };
        wall(0, 1.5, 2, 0xd8d0d0);
        wall(-1.6, 1.6, H - 1.05, 0xc0a894);
        c.disposables.push(tex);
      })(),
    );
  }

  /** Cầu treo bắc ngang khe (ô `=`): ván xếp dọc theo lối đi, dây thừng và cọc hai bên. */
  function ropeBridge(): void {
    const cells: [number, number][] = [];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (at(x, y) === '=') cells.push([x, y]);
    if (!cells.length) return;
    const xa = Math.min(...cells.map((k) => k[0])) - 0.1;
    const xb = Math.max(...cells.map((k) => k[0])) + 1.1;
    const za = Math.min(...cells.map((k) => k[1])) + 0.1;
    const zb = Math.max(...cells.map((k) => k[1])) + 1;
    c.jobs.push(
      (async () => {
        const tex = await textures.get(hd2dUrl('beach-boardwalk'), { repeat: true });
        const geo = new THREE.PlaneGeometry(xb - xa, zb - za);
        const uv = geo.getAttribute('uv') as THREE.BufferAttribute;
        for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getY(i) * (zb - za)) / 4, (uv.getX(i) * (xb - xa)) / 4);
        const o = { map: tex, color: 0xd8c4ac };
        flat(geo, c.lit ? new THREE.MeshLambertMaterial(o) : new THREE.MeshBasicMaterial(o), (xa + xb) / 2, 0.03, (za + zb) / 2, 2);
        flat(new THREE.PlaneGeometry(xb - xa - 1.6, 0.34), new THREE.MeshBasicMaterial({ color: 0x1a1512 }), (xa + xb) / 2, 0.022, zb + 0.12, 2);
      })(),
    );
    // Dây: hai sợi võng mỗi bên, vẽ bằng ống mảnh để đọc được ở góc camera này.
    const mat = new THREE.MeshBasicMaterial({ color: 0x8a6a44 });
    c.disposables.push(mat);
    const posts = [xa + 0.25, (xa + xb) / 2, xb - 0.25];
    for (const z of [za + 0.05, zb - 0.05]) {
      for (const x of posts) c.place('pier-post', x - 0.5, z - 0.55, { decor: true });
      for (const y of [0.55, 0.95])
        for (let i = 0; i < 2; i++) {
          const a = new THREE.Vector3(posts[i]!, y, z);
          const b = new THREE.Vector3(posts[i + 1]!, y, z);
          const m = a.clone().lerp(b, 0.5).setY(y - 0.22);
          const geo = new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(a, m, b), 14, 0.028, 5);
          const t = new THREE.Mesh(geo, mat);
          group.add(t);
          c.disposables.push(geo);
        }
    }
  }

  /** Tuyết bay ngang theo gió; càng lên cao càng dày. */
  function windSnow(): (dt: number) => void {
    const amount = map.id.endsWith('summit') ? 190 : /range|path/.test(map.id) ? 120 : 45;
    const n = Math.max(12, Math.round(amount * c.decor));
    const cv = document.createElement('canvas');
    cv.width = cv.height = 8;
    const g = cv.getContext('2d')!;
    g.fillStyle = '#fff';
    g.fillRect(2, 2, 4, 4);
    const tex = new THREE.CanvasTexture(cv);
    tex.magFilter = tex.minFilter = THREE.NearestFilter;
    const pos = new Float32Array(n * 3);
    const sp = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      pos.set([hash(i, 1) * (W + 12) - 6, hash(i, 2) * 5, hash(i, 3) * (H + 2) - 1], i * 3);
      sp[i] = 0.7 + hash(i, 4) * 0.8;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const mat = new THREE.PointsMaterial({ map: tex, size: 0.13, transparent: true, alphaTest: 0.4, depthWrite: false, opacity: 0.85, color: 0xf4f9ff });
    const pts = new THREE.Points(geo, mat);
    pts.frustumCulled = false;
    pts.renderOrder = 44;
    group.add(pts);
    c.disposables.push(geo, mat, tex);
    let t = 0;
    return (dt) => {
      t += dt;
      const gust = 1 + 0.6 * Math.max(0, Math.sin(t * 0.5)) + 0.25 * Math.sin(t * 1.7);
      for (let i = 0; i < n; i++) {
        pos[i * 3]! -= dt * 2.6 * sp[i]! * gust;
        pos[i * 3 + 1]! -= dt * 0.75 * sp[i]!;
        if (pos[i * 3]! < -6 || pos[i * 3 + 1]! < 0) {
          pos[i * 3] = Math.random() * (W + 14) - 2;
          pos[i * 3 + 1] = 3 + Math.random() * 2.5;
        }
      }
      geo.getAttribute('position').needsUpdate = true;
    };
  }

  /** Cầu gỗ: mặt ván cao hơn mặt nước một chút, cọc hai bên. */
  function boardwalk(): void {
    const cells: [number, number][] = [];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (at(x, y) === '=') cells.push([x, y]);
    if (!cells.length) return;
    const x0 = Math.min(...cells.map((k) => k[0]));
    const x1 = Math.max(...cells.map((k) => k[0])) + 1;
    const z0 = Math.min(...cells.map((k) => k[1])) - 0.35;
    const z1 = Math.max(...cells.map((k) => k[1])) + 1.1;
    c.jobs.push(
      (async () => {
        const tex = await textures.get(hd2dUrl('beach-boardwalk'), { repeat: true });
        const geo = new THREE.PlaneGeometry(x1 - x0, z1 - z0);
        const uv = geo.getAttribute('uv') as THREE.BufferAttribute;
        for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) * (x1 - x0)) / 4 + 0.1, (uv.getY(i) * (z1 - z0)) / 4);
        const o = { map: tex, color: 0xf2e6d6 };
        flat(geo, c.lit ? new THREE.MeshLambertMaterial(o) : new THREE.MeshBasicMaterial(o), (x0 + x1) / 2, 0.028, (z0 + z1) / 2);
        // Mặt cắt ván ở đầu cầu phía bờ + bóng dưới cầu trên mặt nước.
        const sg = new THREE.PlaneGeometry(x1 - x0 + 0.5, z1 - z0 + 0.2);
        const sm = new THREE.MeshBasicMaterial({ color: 0x10202c, transparent: true, opacity: 0.35, depthWrite: false });
        flat(sg, sm, (x0 + x1) / 2 + 0.2, 0.02, (z0 + z1) / 2 + 0.05, 1);
      })(),
    );
    for (let z = z0 + 0.2; z < z1 - 0.4; z += 1.25) for (const x of [x0, x1]) c.place('pier-post', x - 0.5, z - 0.55, { decor: true });
  }
}

const SEA_FRAG = /* glsl */ `
#include <common>
#include <fog_pars_fragment>
uniform sampler2D uD; uniform vec4 uBox; uniform float uT; uniform float uDeep; uniform float uNight;
varying vec2 vP;
float h2(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y); }
vec3 s2l(vec3 c){ return pow(c,vec3(2.2)); }
void main(){
  vec2 p=(floor(vP*32.)+.5)/32.;
  float d=(texture2D(uD,(p-uBox.xy)/uBox.zw).r-.5)*16.;
  float dith=h2(floor(p*16.))-.5;
  d+=(vn(p*.8)-.5)*.7+(vn(p*2.6+7.)-.5)*.28;
  float surge=sin(uT*.7+vn(vec2(p.x*.22,3.))*6.)*.16;
  float w=d+surge;
  // Cát ướt: hai nấc, mép rắc hạt.
  if(w<0.){
    float a=d+.62+dith*.22;
    if(a<0.) discard;
    float k=a>.34?.40:.22;
    gl_FragColor=vec4(s2l(vec3(.36,.31,.27)),k);
    #include <colorspace_fragment>
    return;
  }
  float q=w+dith*.35+(vn(p*vec2(.35,.9)+uT*.05)-.5)*.9;
  vec3 c=q<.45?vec3(.62,.86,.80):q<1.1?vec3(.44,.78,.78):q<2.1?vec3(.28,.65,.74):q<3.6?vec3(.19,.51,.69):q<5.6?vec3(.15,.40,.62):vec3(.13,.33,.55);
  c=mix(c,vec3(.10,.27,.46),uDeep*smoothstep(1.,5.,q));
  // Gợn sóng ngang: vệt sáng mảnh trôi vào bờ.
  float r=vn(vec2(p.x*.9+sin(uT*.2)*.4,p.y*4.2-uT*.5))*.6+vn(vec2(p.x*2.3-uT*.12,p.y*7.-uT*.7))*.4;
  if(r>.66&&w>.35) c+=.10;
  if(r>.76&&w>.35) c+=.14;
  if(r<.24&&w>.8) c-=.045;
  float al=q<.45?.66:q<1.1?.84:1.;
  // Bọt: viền sát mép + một con sóng chạy vào, đứt quãng.
  float brk=vn(vec2(p.x*1.3,uT*.15));
  float ln=fract(uT*.11+vn(vec2(p.x*.16,9.))*.8); float at=(1.-ln)*2.6;
  float th=.05+.10*ln;
  bool foam=w<.075+.07*brk||(abs(w-at)<th*(brk>.32?1.:0.)&&ln>.12&&h2(floor(p*32.)+floor(uT*3.))>.18);
  if(foam){ c=vec3(.95,.98,.97); al=.94; }
  gl_FragColor=vec4(s2l(c),al);
  #include <colorspace_fragment>
  #include <fog_fragment>
}`;
const SEA_VERT = /* glsl */ `
#include <fog_pars_vertex>
varying vec2 vP;
void main(){ vec4 w=modelMatrix*vec4(position,1.); vP=w.xz; vec4 mvPosition=viewMatrix*w; gl_Position=projectionMatrix*mvPosition;
#include <fog_vertex>
}`;

/** Mặt biển: một mặt phẳng tính nông/sâu theo khoảng cách tới bờ (từ ô `~`), sóng và bọt chạy theo thời gian, cắt theo pixel. */
function makeSea(c: RegionCtx, front: number, ship = false): (dt: number) => void {
  const { W, H, layout } = c;
  const z0 = -26;
  const w = W + 2 * M;
  const h = H + 2 - z0;
  const water = (x: number, z: number) => (ship && (x < -1 || x > W || z < 1)) || z < 0 || layout[Math.min(H - 1, z)]?.[Math.min(W - 1, Math.max(0, x))] === '~' || layout[Math.min(H - 1, z)]?.[Math.min(W - 1, Math.max(0, x))] === '=';
  const sd = signedDistance(water, -M, z0, w, h, 4);
  const px = new Uint8Array(sd.data.length * 4);
  for (let i = 0; i < sd.data.length; i++) {
    const v = Math.round(Math.min(1, Math.max(0, sd.data[i]! / 16 + 0.5)) * 255);
    px.fill(v, i * 4, i * 4 + 4);
  }
  const tex = new THREE.DataTexture(px, sd.nx, sd.nz);
  tex.magFilter = tex.minFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  const mat = new THREE.ShaderMaterial({
    vertexShader: SEA_VERT,
    fragmentShader: SEA_FRAG,
    transparent: true,
    depthWrite: false,
    fog: true,
    uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { uD: { value: null }, uBox: { value: new THREE.Vector4(-M, z0, w, h) }, uT: { value: 0 }, uDeep: { value: c.map.id === 'treasure_beach_deep_sea' ? 1 : 0 }, uNight: { value: 0 } }]),
  });
  mat.uniforms.uD!.value = tex;
  const depth = front - z0;
  const geo = new THREE.PlaneGeometry(w, depth);
  const m = new THREE.Mesh(geo, mat);
  m.rotation.x = -Math.PI / 2;
  m.position.set(W / 2, 0.012, z0 + depth / 2);
  m.renderOrder = -1;
  c.group.add(m);
  c.disposables.push(geo, mat, tex);
  return (dt) => {
    mat.uniforms.uT!.value += dt;
  };
}
