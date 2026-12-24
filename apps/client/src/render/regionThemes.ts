/**
 * Bảng cấu hình cảnh cho các vùng từ Lv25 trở lên (2026-12-24): mỗi vùng một mục, phần dựng chung ở regions.ts / diorama.ts.
 * Ký tự lấy từ bố cục ở tools/p01/regions2.py; art cài bằng tools/p01/install_region_art2.py. Chỉ là phần nhìn, không đổi lưới đi.
 */
export type V3 = [number, number, number];
export type GenTheme = 'nightmare' | 'tomb' | 'crossroads' | 'ship' | 'ancient' | 'astral' | 'castle' | 'worldtree' | 'tower' | 'maze' | 'guild' | 'colosseum' | 'dungeon' | 'maya' | 'pasture';

export interface RegionSpec {
  /** Sàn: tiền tố bộ năm tấm `<kit>-ground|path|slab|cliff|bank`; tàu dùng sàn boong riêng. */
  kit: string;
  floor?: string;
  props: Record<string, string[]>;
  /** Dải nền xa: [id, z, độ cao thêm, px mỗi ô, nhân sáng]. */
  bands: [string, number, number, number, number][];
  /** Vật rải ngoài rìa map, dải thấp mép trước, và trên gờ vách sau. */
  side: string[];
  low: string[];
  ledge: string[];
  ledgeP?: number;
  decals: string[];
  portal: string;
  portalScale?: number;
  glow: string;
  /** Ô `~`: khe tối hay mặt nước đứng; màu ở ba nấc nông → sâu (nước) hoặc đáy (khe). */
  pool: { kind: 'void' | 'water'; colors: V3[]; mist: V3 };
  sky: number;
  fog: [number, number, number];
  ambient: number;
  sun: number;
  sunColor: number;
  shade: V3;
  sunTone: V3;
  /** Lớp vệt nắng: màu nền bóng, màu chỗ sáng. */
  mask: V3;
  warm: V3;
  hub: string;
  fg?: [string, string];
  motes?: string;
}

const seq = (p: string, ...n: number[]) => n.map((i) => `${p}-${String(i).padStart(2, '0')}`);

/** Nâng đều ánh sáng các vùng: hậu kỳ HD-2D kéo tối cảnh thêm một nấc so với bảng dưới. */
const lit = (s: Record<GenTheme, RegionSpec>): Record<GenTheme, RegionSpec> => {
  for (const v of Object.values(s)) {
    v.ambient *= 1.12;
    v.sun *= 1.12;
    v.mask = v.mask.map((c) => c + (1 - c) * 0.35) as V3;
  }
  return s;
};

export const REGION_SPECS: Record<GenTheme, RegionSpec> = lit({
  nightmare: {
    kit: 'nightmare',
    props: {
      T: seq('nightmare-prop', 4, 5, 6), t: seq('nightmare-prop', 7, 8, 9), b: seq('nightmare-prop', 1, 2, 3), r: seq('nightmare-prop', 1, 3), B: ['nightmare-prop-11'], z: ['nightmare-prop-12'],
      H: ['nightmare-camp-tent'], q: ['nightmare-campfire'], L: ['nightmare-wisp-lantern'], X: ['tomb-expedition-crate'], f: ['nightmare-tuft-01', 'nightmare-tuft-02', 'nightmare-tuft-03'],
    },
    bands: [['nightmare-backdrop-near', -0.3, -0.5, 118, 1.35], ['nightmare-backdrop-far-02', -11, -0.4, 46, 1.25]],
    side: ['nightmare-prop-04', 'nightmare-prop-01', 'nightmare-prop-08', 'nightmare-prop-06', 'nightmare-tuft-02', 'nightmare-prop-03'],
    low: ['nightmare-tuft-01', 'nightmare-prop-02', 'nightmare-tuft-03', 'nightmare-tuft-02'],
    ledge: ['nightmare-tuft-01', 'nightmare-prop-05', 'nightmare-tuft-02', 'nightmare-prop-03', 'nightmare-prop-07', 'nightmare-tuft-03'],
    decals: seq('nightmare-decal', 1, 2, 3, 4, 5, 7, 12),
    portal: 'nightmare-portal-active', glow: '196,140,255',
    pool: { kind: 'water', colors: [[150, 128, 158], [124, 104, 140], [98, 82, 122]], mist: [206, 176, 226] },
    sky: 0xc9a9c8, fog: [0xb79ab8, 22, 52], ambient: 1.45, sun: 1.8, sunColor: 0xffecd8, shade: [0.82, 0.78, 0.92], sunTone: [1.12, 1.03, 0.96], mask: [0.88, 0.84, 0.9], warm: [1, 0.97, 0.9],
    hub: 'Trại tàn sinh', fg: ['nightmare-prop-02', 'nightmare-prop-01'], motes: '214,150,255',
  },
  tomb: {
    kit: 'tomb',
    props: {
      T: ['tomb-map-dry-sapling'], t: ['tomb-cracked-pillar'], P: ['tomb-broken-column-short'], r: ['tomb-sandstone-boulder'], b: ['tomb-dead-thorn-bush'], G: ['tomb-gravestone-01'], S: ['tomb-gravestone-02'],
      D: ['tomb-rubble-barrier'], A: ['tomb-arch-gate'], z: ['tomb-collapsed-burial-arch'], C: ['tomb-sarcophagus-01'], c: ['tomb-open-sarcophagus-shell'], O: ['tomb-offering-altar'], H: ['tomb-root-reliquary'],
      L: ['tomb-lantern-post'], q: ['tomb-spirit-brazier'], X: ['tomb-expedition-crate'], o: ['tomb-cracked-clay-jar', 'tomb-rooted-urn', 'tomb-sealed-urn'], e: ['tomb-guardian-statue-head'],
      s: ['tomb-broken-stairs'], d: ['tomb-carved-seal-disc'], j: ['tomb-memorial-plinth'], k: ['tomb-sealed-coffer'], y: ['tomb-effigy-coffin-lid'], M: ['tomb-dead-tree-stump'], E: ['tomb-arch-gate'],
      f: ['tomb-map-orange-blooms', 'tomb-tuft-01', 'tomb-tuft-02', 'tomb-tuft-03'],
    },
    bands: [['tomb-necropolis-wall-mid', -0.3, -0.4, 118, 1.75], ['tomb-necropolis-wall-far', -8, -0.2, 66, 1.9]],
    side: ['tomb-sandstone-boulder', 'tomb-map-dry-sapling', 'tomb-gravestone-01', 'tomb-dead-thorn-bush', 'tomb-rubble-barrier', 'tomb-dead-tree-stump'],
    low: ['tomb-tuft-01', 'tomb-dead-thorn-bush', 'tomb-tuft-02', 'tomb-map-orange-blooms', 'tomb-tuft-03'],
    ledge: ['tomb-map-dry-sapling', 'tomb-sandstone-boulder', 'tomb-dead-thorn-bush', 'tomb-tuft-02', 'tomb-map-dry-sapling', 'tomb-gravestone-02'],
    decals: ['tomb-decal-bone-fragments', 'tomb-decal-cracked-earth', 'tomb-decal-gravel-trail', 'tomb-decal-moss-seam', 'tomb-decal-slate-chips', 'tomb-decal-thorn-litter'],
    portal: 'tomb-portal-active', portalScale: 1.5, glow: '150,240,170',
    pool: { kind: 'void', colors: [[18, 17, 14]], mist: [186, 206, 176] },
    sky: 0xcfd6c6, fog: [0xc3c4a6, 23, 56], ambient: 1.38, sun: 1.75, sunColor: 0xfff3da, shade: [0.8, 0.82, 0.86], sunTone: [1.1, 1.05, 0.93], mask: [0.82, 0.82, 0.86], warm: [1, 0.98, 0.88],
    hub: 'Trạm canh an toàn', fg: ['tomb-dead-thorn-bush', 'tomb-tuft-02'],
  },
  crossroads: {
    kit: 'crossroads',
    props: {
      T: ['crossroads-prop-01', 'crossroads-prop-03'], D: ['crossroads-prop-04', 'crossroads-prop-02'], P: ['crossroads-prop-15'], c: ['crossroads-prop-08'], e: ['crossroads-prop-09'], u: ['crossroads-prop-10'],
      j: ['crossroads-prop-11', 'crossroads-prop-12', 'crossroads-prop-13'], t: ['crossroads-prop-12'], b: ['crossroads-prop-02'], r: ['crossroads-rock-01', 'crossroads-rock-02'], E: ['crossroads-prop-17'],
      X: ['crossroads_unnamed_area_02-landmark-01'], f: ['crossroads-tuft-01', 'crossroads-tuft-02', 'crossroads-tuft-03'],
    },
    bands: [['crossroads-backdrop-far-02', -0.3, -1.2, 84, 1.5]],
    side: ['crossroads-prop-01', 'crossroads-prop-02', 'crossroads-prop-13', 'crossroads-prop-04', 'crossroads-prop-10', 'crossroads-prop-03'],
    low: ['crossroads-tuft-01', 'crossroads-rock-01', 'crossroads-tuft-02', 'crossroads-prop-11', 'crossroads-tuft-03'],
    ledge: ['crossroads-prop-01', 'crossroads-prop-13', 'crossroads-prop-04', 'crossroads-prop-08', 'crossroads-prop-02', 'crossroads-prop-11'],
    decals: seq('crossroads-decal', 1, 2, 3, 4, 5, 6, 7, 9, 11, 12),
    portal: 'crossroads-portal-active', glow: '130,220,255',
    pool: { kind: 'water', colors: [[104, 214, 214], [56, 152, 176], [30, 92, 130]], mist: [180, 244, 244] },
    sky: 0x2c5a78, fog: [0x2f6076, 21, 50], ambient: 1.3, sun: 1.45, sunColor: 0xdcf4ff, shade: [0.68, 0.8, 1.0], sunTone: [1.02, 1.06, 1.06], mask: [0.7, 0.8, 0.94], warm: [0.96, 1, 1],
    hub: 'Cổng địa đạo an toàn', fg: ['crossroads-prop-13', 'crossroads-prop-11'], motes: '130,236,255',
  },
  ship: {
    kit: 'ship', floor: 'ship-deck-tile',
    props: {
      H: ['helm-wheel'], T: ['mast-trunk'], n: ['pirate-flag'], X: ['rum-barrel'], D: ['cannon'], E: ['middle_corridor_main_hall-landmark-01'], o: ['rope-coil'], L: ['storm-lantern'],
    },
    bands: [['sea-islands-far', -9, -1.6, 64, 1]],
    side: [], low: [], ledge: [], decals: [],
    portal: 'beach-portal-active', glow: '130,236,240',
    pool: { kind: 'water', colors: [[104, 200, 206], [60, 148, 176], [34, 98, 140]], mist: [230, 246, 250] },
    sky: 0x9fd2f2, fog: [0xbfe0ee, 24, 60], ambient: 1.45, sun: 1.85, sunColor: 0xfff4e0, shade: [0.8, 0.84, 0.96], sunTone: [1.12, 1.05, 0.95], mask: [0.86, 0.86, 0.93], warm: [1, 0.98, 0.9],
    hub: 'Tàu neo an toàn',
  },
  ancient: {
    kit: 'ancient',
    props: {
      T: ['ancient-prop-15'], P: seq('ancient-prop', 2, 3, 4), S: seq('ancient-prop', 5, 6, 7), z: ['ancient-prop-01'], O: ['ancient-prop-08'], c: ['ancient-prop-09', 'ancient-prop-11'], q: ['ancient-prop-10'], L: ['ancient-prop-12'],
      A: ['ancient-prop-13'], D: ['ancient-prop-01'], M: ['ancient-prop-16'], v: ['ancient-rock-01', 'ancient-rock-02'], s: ['ancient-prop-18'], r: ['ancient-rock-01', 'ancient-rock-02', 'ancient-prop-09'], E: ['ancient_ruins_unnamed_area_01-landmark-01'],
      f: ['ancient-tuft-01', 'ancient-tuft-02', 'ancient-tuft-03'],
    },
    bands: [['ancient-backdrop-near', -0.3, -0.5, 104, 1.45]],
    side: ['ancient-prop-02', 'ancient-rock-01', 'ancient-prop-18', 'ancient-prop-04', 'ancient-tuft-02', 'ancient-prop-11'],
    low: ['ancient-tuft-01', 'ancient-rock-02', 'ancient-tuft-02', 'ancient-tuft-03'],
    ledge: ['ancient-tuft-02', 'ancient-prop-09', 'ancient-rock-01', 'ancient-prop-11', 'ancient-tuft-01'], ledgeP: 0.5,
    decals: seq('ancient-decal', 1, 2, 3, 4, 5, 6, 7, 8, 9, 11, 12),
    portal: 'ancient-portal-active', glow: '130,255,190',
    pool: { kind: 'water', colors: [[120, 220, 170], [62, 160, 128], [28, 96, 88]], mist: [196, 250, 220] },
    sky: 0x5d8f7c, fog: [0x6f9a82, 22, 52], ambient: 1.32, sun: 1.6, sunColor: 0xf4ffe6, shade: [0.74, 0.84, 0.86], sunTone: [1.06, 1.08, 0.96], mask: [0.76, 0.84, 0.84], warm: [0.98, 1, 0.9],
    hub: 'Tiền sảnh an toàn', fg: ['ancient-tuft-02', 'ancient-tuft-01'], motes: '150,255,190',
  },
  astral: {
    kit: 'astral',
    props: {
      T: seq('astral-prop', 1, 2, 3), E: ['astral-prop-04'], q: ['astral-prop-05'], M: ['astral-prop-06'], t: ['astral-prop-11'], b: ['astral-prop-07'], r: ['astral-rock-01', 'astral-rock-02'], w: ['astral-prop-10'], V: ['astral-prop-12'],
      D: ['astral-prop-10'], f: ['astral-tuft-01', 'astral-tuft-02', 'astral-tuft-03'],
    },
    bands: [['astral-backdrop-mid', -0.3, -1.7, 80, 1.12], ['astral-backdrop-far-02', -11, -0.6, 44, 1.1]],
    side: ['astral-prop-01', 'astral-tuft-02', 'astral-prop-03', 'astral-rock-01', 'astral-prop-07', 'astral-prop-02'],
    low: ['astral-tuft-01', 'astral-prop-11', 'astral-tuft-02', 'astral-rock-02', 'astral-tuft-03'],
    ledge: ['astral-tuft-02', 'astral-prop-07', 'astral-tuft-01', 'astral-prop-03', 'astral-prop-11', 'astral-tuft-03'],
    decals: seq('astral-decal', 2, 4, 5, 7, 8, 9, 12),
    portal: 'astral-portal-active', portalScale: 1.05, glow: '220,170,255',
    pool: { kind: 'water', colors: [[176, 190, 246], [122, 132, 220], [76, 80, 170]], mist: [236, 226, 255] },
    sky: 0xb8b0ec, fog: [0xb7a8dc, 23, 56], ambient: 1.36, sun: 1.65, sunColor: 0xfff0f6, shade: [0.8, 0.78, 1.0], sunTone: [1.08, 1.02, 1.04], mask: [0.82, 0.8, 0.95], warm: [1, 0.96, 0.98],
    hub: 'Rừng tím an toàn', fg: ['astral-prop-11', 'astral-tuft-02'], motes: '244,200,255',
  },
  castle: {
    kit: 'castle',
    props: {
      T: seq('ghost_castle-prop', 9, 10, 11), F: ['ghost_castle-prop-01'], W: ['ghost_castle-prop-02'], P: ['ghost_castle-prop-03'], n: ['ghost_castle-prop-04', 'ghost_castle-prop-05'], L: ['ghost_castle-prop-06'], M: ['ghost_castle-prop-07'],
      k: ['ghost_castle-prop-08'], q: ['ghost_castle_deep_woods-landmark-01'], E: ['ghost_castle_gate-landmark-01'], S: ['windrock-ancient-stele'], r: ['castle-rock-01', 'castle-rock-02'], b: ['castle-rock-02'], f: ['castle-tuft-01', 'castle-tuft-02', 'castle-tuft-03'],
    },
    bands: [['ghost_castle-backdrop-mid-01', -0.3, -0.6, 112, 1.7], ['ghost_castle-backdrop-far-01', -11, -0.4, 46, 1.9]],
    side: ['ghost_castle-prop-09', 'castle-rock-01', 'ghost_castle-prop-10', 'castle-tuft-02', 'ghost_castle-prop-03', 'castle-rock-02'],
    low: ['castle-tuft-01', 'castle-rock-01', 'castle-tuft-02', 'castle-tuft-03'],
    ledge: ['ghost_castle-prop-11', 'castle-tuft-01', 'castle-rock-02', 'ghost_castle-prop-09', 'castle-tuft-02'], ledgeP: 0.5,
    decals: seq('ghost_castle-decal', 1, 2, 3, 5, 6, 7, 9, 10, 12),
    portal: 'ghost_castle-portal-active', glow: '120,255,220',
    pool: { kind: 'void', colors: [[12, 14, 22]], mist: [150, 214, 206] },
    sky: 0x3f5a78, fog: [0x4c647c, 21, 50], ambient: 1.26, sun: 1.4, sunColor: 0xe2ecff, shade: [0.7, 0.78, 0.98], sunTone: [1.03, 1.04, 1.08], mask: [0.7, 0.75, 0.9], warm: [0.97, 0.99, 1],
    hub: 'Cổng lâu đài an toàn', fg: ['castle-tuft-02', 'castle-rock-01'], motes: '140,255,226',
  },
  worldtree: {
    kit: 'worldtree',
    props: {
      T: ['world_tree-prop-02'], P: ['world_tree_secret_chamber-landmark-01'], t: ['world_tree-prop-07'], D: ['world_tree-prop-01'], A: ['world_tree-prop-09'], b: ['world_tree-prop-04', 'world_tree-prop-05', 'world_tree-prop-06'], z: ['world_tree-prop-03'],
      c: ['world_tree_gate-landmark-02'], E: ['world_tree_gate-landmark-01'], o: ['world_tree-prop-08'], S: ['windrock-ancient-stele'], r: ['world_tree-prop-04', 'world_tree_gate-landmark-02'], f: ['worldtree-tuft-01', 'worldtree-tuft-02', 'worldtree-tuft-03'],
    },
    bands: [['world_tree-backdrop-mid', -0.3, -0.6, 104, 1.45], ['world_tree-backdrop-far-01', -10, -0.6, 48, 1.12]],
    side: ['world_tree-prop-02', 'world_tree-prop-04', 'world_tree-prop-07', 'world_tree_secret_chamber-landmark-01', 'world_tree-prop-05', 'world_tree-prop-01'],
    low: ['worldtree-tuft-01', 'world_tree-prop-04', 'worldtree-tuft-02', 'world_tree_gate-landmark-02', 'worldtree-tuft-03'],
    ledge: ['world_tree-prop-04', 'world_tree_secret_chamber-landmark-01', 'worldtree-tuft-02', 'world_tree-prop-05', 'world_tree-prop-07', 'world_tree-prop-06'], ledgeP: 0.72,
    decals: seq('world_tree-decal', 1, 3, 7, 8, 9, 10, 12),
    portal: 'world_tree-portal-active', glow: '255,232,140',
    pool: { kind: 'water', colors: [[130, 210, 172], [70, 156, 138], [36, 98, 96]], mist: [230, 250, 200] },
    sky: 0xf0e2a6, fog: [0xc9d29a, 22, 52], ambient: 1.36, sun: 1.8, sunColor: 0xfff2c8, shade: [0.76, 0.84, 0.82], sunTone: [1.14, 1.08, 0.9], mask: [0.76, 0.82, 0.78], warm: [1, 0.98, 0.8],
    hub: 'Cổng cây an toàn', fg: ['world_tree-prop-04', 'world_tree-prop-05'], motes: '255,240,150',
  },
  tower: {
    kit: 'tower',
    props: {
      T: ['tower_region_deep_woods-landmark-01', 'tower-prop-02'], E: ['tower_region_main_tower-landmark-01'], Z: ['tower_region_secret_floor-landmark-01'], b: ['tower-prop-04', 'tower-prop-03'], D: ['tower-prop-01'], n: ['tower-prop-07'], L: ['tower-prop-09'],
      z: ['tower-prop-10'], r: ['tower-prop-04', 'tower-prop-03'], S: ['windrock-ancient-stele'], f: ['tower-tuft-01', 'tower-tuft-02', 'tower-tuft-03'],
    },
    bands: [['tower-backdrop-mid', -0.3, -0.7, 100, 1.3], ['tower-backdrop-far', -10, -0.4, 48, 1.1]],
    side: ['tower_region_deep_woods-landmark-01', 'tower-prop-04', 'tower-prop-01', 'tower-prop-03', 'tower_region_main_tower-landmark-01', 'tower-tuft-02'],
    low: ['tower-prop-04', 'tower-tuft-01', 'tower-prop-03', 'tower-tuft-02', 'tower-tuft-03'],
    ledge: ['tower-prop-01', 'tower-prop-04', 'tower_region_deep_woods-landmark-01', 'tower-prop-03', 'tower-tuft-02'], ledgeP: 0.75,
    decals: seq('tower-decal', 1, 3, 4, 5, 7, 10, 12),
    portal: 'tower-portal-active', glow: '150,255,210',
    pool: { kind: 'void', colors: [[96, 176, 176]], mist: [226, 250, 246] },
    sky: 0xa8e2dc, fog: [0xa9d8c4, 23, 55], ambient: 1.38, sun: 1.85, sunColor: 0xfff8dc, shade: [0.78, 0.88, 0.9], sunTone: [1.12, 1.08, 0.92], mask: [0.78, 0.86, 0.84], warm: [1, 1, 0.84],
    hub: 'Chân tháp an toàn', fg: ['tower-prop-04', 'tower-prop-03'],
  },
  maze: {
    kit: 'maze',
    props: {
      T: ['maze-prop-02'], P: ['maze-prop-05'], M: ['maze-prop-06'], F: ['maze-prop-01'], L: ['maze-prop-07'], D: ['maze-prop-08'], z: ['maze-prop-09'], t: ['maze-prop-04'], k: ['maze-prop-10'], E: ['maze-prop-03'], q: ['immortal_maze_floor-landmark-01'],
      Z: ['immortal_maze_secret_floor-landmark-01'], S: ['windrock-ancient-stele'], b: ['maze-rock-01', 'maze-rock-02'], r: ['maze-rock-01', 'maze-rock-02', 'maze-prop-04'], f: ['maze-tuft-01', 'maze-tuft-02', 'maze-tuft-03'],
    },
    bands: [['maze-backdrop-mid', -0.3, -0.5, 106, 1.6]],
    side: ['maze-prop-08', 'maze-prop-02', 'maze-rock-01', 'maze-prop-05', 'maze-prop-10', 'maze-rock-02'],
    low: ['maze-rock-01', 'maze-tuft-01', 'maze-rock-02', 'maze-tuft-02'],
    ledge: ['maze-prop-02', 'maze-rock-01', 'maze-prop-08', 'maze-tuft-02', 'maze-prop-10'], ledgeP: 0.5,
    decals: seq('maze-decal', 1, 2, 5, 7, 9, 12),
    portal: 'maze-portal-active', glow: '120,230,255',
    pool: { kind: 'void', colors: [[22, 16, 28]], mist: [206, 186, 220] },
    sky: 0xc2a3b8, fog: [0xb79db0, 22, 52], ambient: 1.32, sun: 1.6, sunColor: 0xffeade, shade: [0.78, 0.76, 0.94], sunTone: [1.1, 1.02, 0.97], mask: [0.8, 0.78, 0.88], warm: [1, 0.95, 0.9],
    hub: 'Cửa mê thành an toàn', fg: ['maze-rock-01', 'maze-rock-02'],
  },
  guild: {
    kit: 'guild',
    props: {
      z: ['guild-prop-01'], P: ['guild-prop-03'], n: ['guild-prop-05'], C: ['guild-prop-06'], k: ['guild-prop-07'], X: ['guild-prop-08', 'guild-prop-10'], o: ['guild-prop-09'], u: ['guild-prop-11'], B: ['guild-prop-12'], w: ['guild-prop-13'], q: ['guild-prop-14'], H: ['guild-prop-15'], F: ['guild-prop-16'],
      r: ['guild-rock-01', 'guild-rock-02'], b: ['guild-rock-01'], f: ['guild-tuft-01', 'guild-tuft-02', 'guild-tuft-03'],
    },
    bands: [['guild-backdrop-mid', -0.3, -1.0, 96, 1.05]],
    side: ['guild-prop-03', 'guild-rock-01', 'guild-prop-10', 'guild-tuft-02', 'guild-prop-08'],
    low: ['guild-tuft-01', 'guild-rock-01', 'guild-tuft-02', 'guild-tuft-03'],
    ledge: ['guild-tuft-01', 'guild-tuft-02', 'guild-rock-02'], ledgeP: 0.4,
    decals: seq('guild-decal', 1, 3, 5, 9),
    portal: 'guild-portal-active', glow: '130,240,230',
    pool: { kind: 'water', colors: [[130, 206, 222], [78, 156, 190], [44, 104, 150]], mist: [236, 248, 252] },
    sky: 0x8fd0f2, fog: [0xc8dbe0, 26, 62], ambient: 1.4, sun: 1.8, sunColor: 0xfff2da, shade: [0.8, 0.82, 0.94], sunTone: [1.12, 1.05, 0.94], mask: [0.84, 0.84, 0.92], warm: [1, 0.98, 0.9],
    hub: 'Đất bang hội', fg: ['guild-tuft-01', 'guild-tuft-02'],
  },
  colosseum: {
    kit: 'colosseum',
    props: {
      G: ['battlefield-prop-01'], S: ['battlefield-prop-02', 'battlefield-prop-05'], V: ['battlefield-prop-04'], L: ['battlefield-prop-06'], n: ['battlefield-prop-08', 'battlefield-prop-09'], w: ['arena2-prop-04'], A: ['arena2-prop-03'], j: ['arena2-prop-05'],
      q: ['arena2-prop-01'], f: ['colosseum-tuft-01', 'colosseum-tuft-03'],
    },
    bands: [['arena2-backdrop-mid', -0.3, -0.9, 92, 1.1]],
    side: ['battlefield-prop-07', 'colosseum-rock-02', 'battlefield-prop-06', 'arena2-prop-01'], low: ['colosseum-rock-02', 'colosseum-tuft-01', 'colosseum-tuft-03'], ledge: ['battlefield-prop-07', 'battlefield-prop-08', 'arena2-prop-01', 'battlefield-prop-09'], ledgeP: 0.45,
    decals: ['battlefield-decal-01', 'battlefield-decal-07', 'battlefield-decal-10', 'battlefield-decal-11', 'arena2-decal-01'],
    portal: 'arena2-portal-active', glow: '170,200,255', pool: { kind: 'water', colors: [[140, 206, 226], [90, 156, 200], [56, 108, 164]], mist: [240, 246, 255] },
    sky: 0x6fb2f4, fog: [0xc4cfe4, 26, 62], ambient: 1.36, sun: 1.75, sunColor: 0xfff4e4, shade: [0.8, 0.82, 0.96], sunTone: [1.1, 1.05, 0.97], mask: [0.84, 0.84, 0.93], warm: [1, 0.98, 0.93], hub: 'Đấu trường',
  },
  dungeon: {
    kit: 'dungeon',
    props: {
      M: ['dungeon-prop-01'], d: ['dungeon-prop-03', 'dungeon-prop-04', 'dungeon-prop-08'], A: ['dungeon-prop-09'], s: ['dungeon-prop-09'], b: ['dungeon-rock-01', 'dungeon-rock-02'], r: ['dungeon-rock-01', 'dungeon-rock-02'], f: ['dungeon-tuft-01', 'dungeon-tuft-03'],
    },
    bands: [['dungeon-backdrop-mid', -0.3, -0.5, 108, 1.2]],
    side: ['dungeon-rock-01', 'dungeon-rock-02', 'dungeon-tuft-02'], low: ['dungeon-rock-02', 'dungeon-tuft-01', 'dungeon-tuft-03'], ledge: ['dungeon-rock-01', 'dungeon-tuft-02', 'dungeon-rock-02'], ledgeP: 0.4,
    decals: seq('dungeon-decal', 1, 2, 3, 6, 7, 8, 11),
    portal: 'dungeon-portal-active', glow: '214,232,130', pool: { kind: 'void', colors: [[20, 18, 12]], mist: [206, 200, 160] },
    sky: 0x8a7a58, fog: [0xa79a74, 22, 52], ambient: 1.3, sun: 1.55, sunColor: 0xffeccc, shade: [0.8, 0.8, 0.84], sunTone: [1.1, 1.04, 0.92], mask: [0.8, 0.79, 0.82], warm: [1, 0.96, 0.84], hub: 'Địa lao',
  },
  maya: {
    kit: 'maya',
    props: {
      T: ['maya-prop-09', 'maya-prop-11'], D: ['maya-prop-10'], O: ['maya-prop-01'], E: ['maya_floor_01-landmark-01'], P: ['maya-prop-02', 'maya-prop-03', 'maya-prop-04'], s: ['maya-prop-05'], t: ['maya-prop-06'], r: ['maya-rock-01', 'maya-rock-02'],
      f: ['maya-tuft-01', 'maya-tuft-02', 'maya-tuft-03'],
    },
    bands: [['maya-backdrop-near', -0.3, -0.5, 104, 1.6]],
    side: ['maya-prop-09', 'maya-rock-01', 'maya-prop-02', 'maya-tuft-02', 'maya-prop-11'], low: ['maya-tuft-01', 'maya-rock-02', 'maya-tuft-02', 'maya-tuft-03'], ledge: ['maya-prop-10', 'maya-tuft-02', 'maya-prop-09', 'maya-rock-01'],
    decals: seq('maya-decal', 1, 3, 4, 6, 7, 8, 10, 12),
    portal: 'maya-portal-active', glow: '110,255,196', pool: { kind: 'water', colors: [[116, 206, 168], [60, 150, 126], [30, 92, 84]], mist: [200, 246, 214] },
    sky: 0x4f8068, fog: [0x6c9076, 22, 52], ambient: 1.34, sun: 1.65, sunColor: 0xfdf6d8, shade: [0.74, 0.84, 0.84], sunTone: [1.08, 1.08, 0.94], mask: [0.76, 0.84, 0.82], warm: [1, 1, 0.86], hub: 'Cổ điện', fg: ['maya-tuft-02', 'maya-tuft-01'], motes: '180,255,170',
  },
  pasture: {
    kit: 'guild',
    props: {
      T: ['minigame-prop-02'], c: ['minigame-prop-07'], P: ['minigame-prop-06'], h: ['minigame-prop-03'], G: ['minigame-prop-04'], F: ['minigame-prop-01'], z: ['minigame-prop-08'], r: ['minigame-prop-12', 'guild-rock-01'], f: ['guild-tuft-01', 'guild-tuft-03'],
    },
    bands: [['minigame-backdrop-far', -0.3, -1.0, 96, 1.05]],
    side: ['minigame-prop-06', 'guild-rock-01', 'minigame-prop-02', 'guild-tuft-02', 'minigame-prop-12'], low: ['guild-tuft-01', 'guild-rock-01', 'guild-tuft-02', 'guild-tuft-03'], ledge: ['guild-tuft-01', 'minigame-prop-02', 'guild-tuft-02', 'guild-rock-02'], ledgeP: 0.45,
    decals: seq('minigame-decal', 2, 4, 5, 6, 9),
    portal: 'guild-portal-active', glow: '190,240,150', pool: { kind: 'water', colors: [[130, 206, 222], [78, 156, 190], [44, 104, 150]], mist: [236, 248, 252] },
    sky: 0x8fd0f2, fog: [0xc8dbe0, 26, 62], ambient: 1.4, sun: 1.85, sunColor: 0xfff2da, shade: [0.8, 0.82, 0.94], sunTone: [1.12, 1.05, 0.94], mask: [0.84, 0.84, 0.92], warm: [1, 0.98, 0.9], hub: 'Đồng cỏ Lang Dương', fg: ['guild-tuft-01', 'guild-tuft-02'],
  },
});
export const specOf = (theme: string): RegionSpec | undefined => REGION_SPECS[theme as GenTheme];

/** Mốc của từng map (`E`). */
export const LANDMARKS: Record<string, string> = {
  nightmare_island_survivor_camp: 'nightmare_island_survivor_camp-landmark-02',
  nightmare_island_east_magic_island: 'nightmare_island_east_magic_island-landmark-01',
  nightmare_island_ruins: 'nightmare_island_ruins-landmark-01',
  nightmare_island_disaster_gate: 'nightmare_island_disaster_gate-landmark-01',
  nightmare_island_resentment_path: 'nightmare_island_resentment_path-landmark-01',
  nightmare_island_despair_land: 'nightmare_island_despair_land-landmark-01',
  ...Object.fromEntries(['fortress', 'treasury', 'warehouse', 'barracks', 'shop', 'pet_stable', 'battlefield_main_field'].map((m) => [`guild_${m}`, `guild_${m}-landmark-01`])),
  crossroads_unnamed_area_02: 'crossroads-moss-stele',
  chaos_arena_main_field: 'chaos_arena_main_field-landmark-01',
  team_arena_main_field: 'team_arena_main_field-landmark-01',
  dungeon_floor_01: 'dungeon_floor_01-landmark-01',
  wolf_sheep_sheep_house: 'wolf_sheep_sheep_house-landmark-01',
  wolf_sheep_wolf_house: 'wolf_sheep_wolf_house-landmark-01',
};
