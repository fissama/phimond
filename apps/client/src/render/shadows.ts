import * as THREE from 'three';
import { asset, hd2dUrl, textures } from './assets.ts';

/**
 * Bóng đổ vẽ tay (GPT S01–S27: shadow-round-small/large, shadow-rect, shadow-canopy) đặt phẳng dưới chân vật thể và
 * kéo dài theo hướng nắng của giờ trong ngày (mức Trung bình; mức Cao dùng shadow map thật). Mỗi bóng là một Group
 * có `userData.shadow`; `applySun` duyệt cả cảnh để cập nhật hướng/độ dài/độ đậm khi giờ đổi.
 */
export type ShadowKind = 'small' | 'large' | 'rect' | 'canopy';
const FILE: Record<ShadowKind, string> = { small: 'shadow-round-small', large: 'shadow-round-large', rect: 'shadow-rect', canopy: 'shadow-canopy' };

export interface Sun {
  /** Hướng bóng trên mặt đất (đơn vị). */
  dx: number;
  dz: number;
  /** Hệ số kéo dài (1 = bóng gần tròn dưới chân). */
  stretch: number;
  /** Độ đậm 0..1 (mờ dần về đêm). */
  alpha: number;
}

/** Mặt trời mọc hướng đông (+x), lặn hướng tây (−x), ở phía nam (phía camera) nên bóng đổ sang bên và lùi ra sau. */
export function sunFor(hour: number, night: number): Sun {
  const a = Math.min(Math.PI, Math.max(0, ((hour - 6) / 12) * Math.PI));
  // Trưa bóng gần tròn dưới chân (1), sáng sớm/chiều muộn kéo dài dần, trần 2.6.
  // HDP O1: bóng luôn đổ xiên dài kiểu Octopath (trưa cũng ≥ 1.7), không co tròn dưới chân.
  const stretch = Math.min(2.6, 1.7 + 0.9 * Math.pow(1 - Math.sin(a), 1.3));
  const dx = Math.abs(Math.cos(a)) < 0.35 ? 0.35 * (Math.cos(a) <= 0 ? 1 : -1) : -Math.cos(a);
  const dz = -0.42;
  const n = Math.hypot(dx, dz);
  return { dx: dx / n, dz: dz / n, stretch, alpha: 0.82 * (1 - 0.8 * night) };
}

/** Chiếu mặt phẳng sprite từ điểm chân xuống nền, dùng chung UV của khung đang phát. */
export class SpriteShadow extends THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial> {
  constructor(source: THREE.Mesh) {
    const material = new THREE.MeshBasicMaterial({
      map: (source.material as THREE.MeshBasicMaterial).map,
      color: 0x15121f, transparent: true, depthWrite: false, fog: false,
    });
    // Chỉ dùng alpha của atlas. Màu bóng không phụ thuộc màu áo hay màu lông.
    material.onBeforeCompile = (shader) => {
      shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>', 'diffuseColor.a *= texture2D(map, vMapUv).a;');
    };
    super(source.geometry, material);
    this.matrixAutoUpdate = false;
    // X giữ chiều rộng. Y của sprite trở thành độ dài bóng trên mặt XZ.
    this.matrix.set(
      1, 0, 0, 0,
      0, 0, 1, 0.018,
      0, 0, 0, 0,
      0, 0, 0, 1,
    );
    this.renderOrder = 1;
    this.raycast = () => {};
    this.setSun(sunFor(12, 0));
  }

  setSun(sun: Sun): void {
    const length = 0.68 * sun.stretch;
    this.matrix.elements[4] = sun.dx * length;
    this.matrix.elements[6] = sun.dz * length;
    this.matrixWorldNeedsUpdate = true;
    this.material.opacity = sun.alpha * 0.85;
  }

  sync(source: THREE.Mesh, bob = 0): void {
    this.material.map = (source.material as THREE.MeshBasicMaterial).map;
    this.matrix.elements[0] = source.scale.x;
    this.matrix.elements[13] = 0.018 - bob;
    this.matrixWorldNeedsUpdate = true;
  }
}

/** Tạo bóng rộng ~w ô. Thiếu asset → null (nơi gọi dùng bóng tròn mờ cũ). */
export async function paintedShadow(kind: ShadowKind, w: number): Promise<THREE.Group | null> {
  const id = FILE[kind];
  const a = asset(id);
  if (!a) return null;
  const tex = await textures.get(hd2dUrl(id));
  const bw = a.world?.[0] ?? a.px[0] / 128;
  const bh = a.world?.[1] ?? a.px[1] / 128;
  const k = w / bw;
  const geo = new THREE.PlaneGeometry(bw * k, bh * k);
  const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, opacity: 0.8, fog: false });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.rotation.x = -Math.PI / 2;
  mesh.renderOrder = 1;
  const g = new THREE.Group();
  g.position.y = 0.02;
  g.add(mesh);
  g.userData.shadow = { w: bw * k, kind };
  applyOne(g, sunFor(15, 0));
  return g;
}

function applyOne(g: THREE.Object3D, s: Sun): void {
  const info = g.userData.shadow as { w: number; kind: ShadowKind } | undefined;
  const mesh = g.children[0] as THREE.Mesh | undefined;
  if (!info || !mesh) return;
  g.rotation.y = Math.atan2(-s.dz, s.dx);
  // Bóng tròn/chữ nhật kéo dài ra phía xa chân; bóng tán giữ nguyên hình, chỉ dịch đi.
  const stretch = info.kind === 'canopy' ? 1 + (s.stretch - 1) * 0.35 : s.stretch;
  mesh.scale.set(stretch, info.kind === 'canopy' ? 1 : 1 / Math.sqrt(stretch), 1);
  mesh.position.x = info.w * (info.kind === 'canopy' ? 0.15 + 0.12 * s.stretch : 0.08 + 0.22 * (stretch - 1));
  (mesh.material as THREE.MeshBasicMaterial).opacity = s.alpha;
  (g as THREE.Object3D).visible = s.alpha > 0.02;
}

/** Cập nhật mọi bóng vẽ trong `root` theo giờ. */
export function applySun(root: THREE.Object3D, hour: number, night: number): void {
  const s = sunFor(hour, night);
  root.traverse((o) => {
    if (o instanceof SpriteShadow) o.setSun(s);
    else if (o.userData.shadow) applyOne(o, s);
  });
}
