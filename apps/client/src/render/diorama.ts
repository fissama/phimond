import * as THREE from 'three';
import { hd2dUrl, textures } from './assets.ts';
import { specOf } from './regionThemes.ts';

/**
 * HDP C1–C2 (R6) — khối diorama **chỉ để nhìn** (owner chốt Q9): không đổi lưới đi, không đổi server.
 *
 * - Rừng: dải ô chặn ở mép trên thành **bậc đất cao** (mặt trên cỏ + vách đất rễ cây phía trước + diềm cỏ rủ), cây và
 *   lớp viền phía sau đứng trên bậc → cảnh có tầng như hộp diorama thay vì một mặt phẳng.
 * - Rừng và phố: mép dưới (phía camera) là **bờ hạ** — map như một khối nổi, nhìn thấy mặt cắt đất/bệ đá ở rìa gần.
 *
 * Texture: `art/src/hd2d/hdp-diorama` (Claude duyệt 2026-12-16), lặp theo trục x; lật xen kẽ từng đoạn 4 ô để giấu lặp.
 */
export interface Diorama {
  group: THREE.Group;
  /** Độ cao mặt đất trang trí tại (x, z) thế giới — để đặt cây/viền đứng trên bậc. */
  elevAt(x: number, z: number): number;
  /** Mặt sàn ngoài map phía trước dừng ở z này (null = không có bờ hạ). */
  frontZ: number | null;
  frontDrop: number;
  ready: Promise<void>;
  dispose(): void;
}

interface Spec {
  theme: string;
  W: number;
  H: number;
  layout: string[];
  portals: [number, number, number, number][];
  lit: boolean;
  tint: number;
}

const BACK_H = 1.25; // chiều cao bậc đất phía sau (đơn vị thế giới = 1 ô)
const FRONT_DROP = 1.0;
const MARGIN = 24;

/** Số hàng chặn liền nhau từ mép trên (hàng toàn ô `#`). */
export function blockedRows(layout: string[], fromBottom = false, solid = /^#+$/): number {
  let k = 0;
  const n = layout.length;
  while (k < n && solid.test(layout[fromBottom ? n - 1 - k : k] ?? '')) k++;
  return k;
}

export function buildDiorama(s: Spec): Diorama {
  const group = new THREE.Group();
  group.name = 'diorama';
  const disposables: { dispose(): void }[] = [];
  const jobs: Promise<void>[] = [];
  const forest = s.theme === 'forest' || s.theme === 'deep_forest';
  const city = s.theme === 'city';
  const desert = s.theme === 'desert'; // thềm đá sa thạch phía sau + bờ cát phía trước
  const beach = s.theme === 'beach'; // phía sau là biển nên chỉ có bờ trước

  // Bậc sau: chỉ rừng, cần ít nhất 1 hàng chặn ở mép trên và không có cổng ở mép trên.
  const wind = s.theme === 'windrock'; // vách đá phía sau + bờ đá phía trước; `~` ở mép trái là biển mây nên vách dừng ở đó
  const spec = specOf(s.theme);
  const ship = s.theme === 'ship'; // boong tàu: không vách, không bờ (thành tàu dựng ở regions.ts)
  const gap = wind ? (/^~*/.exec(s.layout[0] ?? '')?.[0].length ?? 0) : 0;
  const kTop = forest || desert || (spec && !ship) ? blockedRows(s.layout) : wind ? blockedRows(s.layout, false, /^~*#+$/) : 0;
  const topPortal = s.portals.some((r) => r[1] < kTop + 1);
  const backZ = kTop >= 1 && !topPortal ? kTop : null;
  // Bờ hạ trước: rừng/phố, không có cổng ở mép dưới.
  const kBot = blockedRows(s.layout, true, wind ? /^~*#+$/ : undefined);
  const botPortal = s.portals.some((r) => r[1] + r[3] >= s.H - Math.max(1, kBot));
  const frontZ = (forest || city || desert || beach || wind || (spec && !ship)) && !botPortal ? s.H + (city ? 0.3 : 0.95) : null;

  const mat = (map: THREE.Texture | null, color: number, alpha = false): THREE.Material => {
    const o = { map, color, transparent: alpha, alphaTest: alpha ? 0.5 : 0, side: THREE.FrontSide } as const;
    const m = s.lit ? new THREE.MeshLambertMaterial(o) : new THREE.MeshBasicMaterial(o);
    disposables.push(m);
    return m;
  };
  /**
   * Mặt đứng hướng về camera (+z) từ x0..x1, đáy y0, cao h. UV: lặp theo x mỗi `tw` ô, lật xen kẽ từng đoạn
   * (mỗi đoạn một quad) để vân không lặp đều; theo y phủ đúng `th` ô của texture (đáy texture ở đáy mặt).
   */
  const face = (id: string, tw: number, th: number, x0: number, x1: number, y0: number, h: number, z: number, color: number, alpha = false) => {
    jobs.push(
      (async () => {
        const tex = await textures.get(hd2dUrl(id), { repeat: true }).catch(() => null);
        if (!tex) return;
        const pos: number[] = [];
        const uv: number[] = [];
        const v1 = Math.min(1, h / th);
        let i = 0;
        for (let x = x0; x < x1 - 1e-4; x += tw, i++) {
          const xe = Math.min(x1, x + tw);
          const flip = (i * 7 + 3) % 5 < 2;
          const ua = flip ? 1 : 0;
          const ub = flip ? 1 - (xe - x) / tw : (xe - x) / tw;
          // hai tam giác: (x,y0) (xe,y0) (xe,y0+h) / (x,y0) (xe,y0+h) (x,y0+h)
          pos.push(x, y0, z, xe, y0, z, xe, y0 + h, z, x, y0, z, xe, y0 + h, z, x, y0 + h, z);
          uv.push(ua, 0, ub, 0, ub, v1, ua, 0, ub, v1, ua, v1);
        }
        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
        geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
        geo.computeVertexNormals();
        disposables.push(geo);
        const m = new THREE.Mesh(geo, mat(tex, color, alpha));
        m.receiveShadow = s.lit;
        group.add(m);
      })(),
    );
  };
  /** Mặt nằm (mặt trên của bậc) x0..x1 × z0..z1 ở độ cao y, lặp xy mỗi `tw` ô. */
  const top = (id: string, tw: number, x0: number, x1: number, z0: number, z1: number, y: number, color: number) => {
    jobs.push(
      (async () => {
        const tex = await textures.get(hd2dUrl(id), { repeat: true }).catch(() => null);
        if (!tex) return;
        const geo = new THREE.PlaneGeometry(x1 - x0, z1 - z0);
        const uv = geo.getAttribute('uv') as THREE.BufferAttribute;
        for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) * (x1 - x0)) / tw, (uv.getY(i) * (z1 - z0)) / tw);
        disposables.push(geo);
        const m = new THREE.Mesh(geo, mat(tex, color));
        m.rotation.x = -Math.PI / 2;
        m.position.set((x0 + x1) / 2, y, (z0 + z1) / 2);
        m.receiveShadow = s.lit;
        m.userData.ground = true;
        group.add(m);
      })(),
    );
  };

  const x0 = -MARGIN;
  const x1 = s.W + MARGIN;
  if (backZ !== null && spec) {
    top(`${spec.kit}-ground`, 4, x0, x1, -MARGIN, backZ, BACK_H, 0xe6e6e6);
    face(`${spec.kit}-cliff`, 4, 2, x0, x1, 0, BACK_H, backZ, 0xe0e0e0);
  } else if (backZ !== null && wind) {
    const xl = gap ? gap + 0.35 : x0;
    top('windrock-ground-snow', 4, xl, x1, -MARGIN, backZ, BACK_H, 0xf4f4f4);
    face('windrock-cliff-face', 4, 2, xl, x1, 0, BACK_H, backZ, 0xdcdcdc);
  } else if (backZ !== null && desert) {
    top('desert-sand-soft', 4, x0, x1, -MARGIN, backZ, BACK_H, 0xf6ead8);
    face('desert-cliff-face', 4, 2, x0, x1, 0, BACK_H, backZ, 0xf0e2d6);
  } else if (backZ !== null) {
    const shade = s.theme === 'deep_forest' ? 0xa9bba4 : 0xe4ebdc;
    top('grass-floor-01', 4, x0, x1, -MARGIN, backZ, BACK_H, shade);
    // Vách: đoạn giữa (sau vùng chơi) dùng vách cao nhiều rễ, hai bên xa dùng vách thường — tối hơn ở rừng sâu.
    const wall = s.theme === 'deep_forest' ? 'cliff-forest-face-deep' : 'cliff-forest-face';
    const wc = s.theme === 'deep_forest' ? 0xc9d4c6 : 0xffffff;
    face(wall, 4, 2, x0, x1, 0, BACK_H, backZ, wc);
    // Diềm cỏ rủ trên mép bậc (che đường nối mặt trên/mặt đứng).
    face('cliff-forest-ledge', 4, 0.5, x0, x1, BACK_H - 0.42, 0.5, backZ + 0.015, s.theme === 'deep_forest' ? 0xb4c6ae : 0xffffff, true);
  }
  if (frontZ !== null) {
    // Bờ rừng tối hơn mặt đất (mặt cắt quay về camera, khuất nắng) và lùi sau dải bụi để chỉ lộ mép.
    if (forest) face('earth-bank-face', 4, 1, x0, x1, -FRONT_DROP, FRONT_DROP, frontZ, s.theme === 'deep_forest' ? 0x6f7a6a : 0x9a8f80);
    else if (spec) face(`${spec.kit}-bank`, 4, 1, x0, x1, -FRONT_DROP, FRONT_DROP, frontZ, 0xa8a6a4);
    else if (wind) face('windrock-bank-face', 4, 1, x0, x1, -FRONT_DROP, FRONT_DROP, frontZ, 0xa8a6a2);
    else if (desert || beach) face(desert ? 'desert-bank-face' : 'beach-bank-face', 4, 1, x0, x1, -FRONT_DROP, FRONT_DROP, frontZ, 0xb8a898);
    else face('city-plinth-face', 4, 1, x0, x1, -FRONT_DROP, FRONT_DROP, frontZ, 0xece6dc);
  }

  return {
    group,
    frontZ,
    frontDrop: FRONT_DROP,
    elevAt: (x: number, z: number) => (backZ !== null && z < backZ && !(gap && x < gap && z > -1) ? BACK_H : 0),
    ready: Promise.all(jobs).then(() => undefined),
    dispose: () => disposables.forEach((d) => d.dispose()),
  };
}
