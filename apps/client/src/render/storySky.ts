import * as THREE from 'three';
import { glowTexture } from './atmosphere.ts';
import { lightAt, mixLight, type Light } from './daylight.ts';

/** Trời của đoạn truyện đang diễn (P17 chương 3): đêm để thấy đèn, bão để rồng lạc. */
export type StorySkyMode = 'night' | 'storm';

const NIGHT = lightAt('night');
const STORM: Light = { ...NIGHT, tint: [0.5, 0.6, 0.86], sat: 0.62, bright: 0.66, contrast: 1.03, shade: [0.012, 0.022, 0.045], hi: [0.02, 0.03, 0.04], night: 0, hour: 12 }; // night 0: bớt loá, kẻo cát trắng xoá
const FLASH: Light = { ...STORM, tint: [1.05, 1.1, 1.25], bright: 1.15, contrast: 1.05 };

/** Một chu kỳ đèn: hai sáng ngắn, một sáng dài, rồi nghỉ. Đúng nhịp tiếng huýt (P17-04, F05). */
export const BEAT_S = 4.4;
export const BEATS: readonly (readonly [from: number, to: number])[] = [
  [0, 0.3],
  [0.6, 0.9],
  [1.2, 2.7],
];
/** Độ sáng 0..1 của đèn tại giây `t`. */
export function beacon(t: number): number {
  const s = ((t % BEAT_S) + BEAT_S) % BEAT_S;
  let v = 0;
  for (const [a, b] of BEATS) v = Math.max(v, Math.min(1, Math.max(0, (s - a) / 0.07 + 0.5)) * Math.min(1, Math.max(0, (b - s) / 0.14 + 0.5)));
  return v;
}

/** Đèn hải đăng không người thắp: quầng sáng và hai vệt quét, nháy theo nhịp. */
export class Beacon {
  readonly root = new THREE.Group();
  private readonly halo: THREE.SpriteMaterial;
  private readonly core: THREE.SpriteMaterial;
  private readonly rays: THREE.MeshBasicMaterial;
  private t = 0;
  /** Đã che: nháy nốt rồi tắt hẳn. */
  out = false;
  private left = 1;

  constructor(y: number) {
    const add = { map: glowTexture(), transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, opacity: 0, fog: false } as const;
    this.halo = new THREE.SpriteMaterial({ ...add, color: 0x8fdcff });
    this.core = new THREE.SpriteMaterial({ ...add, color: 0xe8fbff });
    this.rays = new THREE.MeshBasicMaterial({ ...add, color: 0xa8e6ff, side: THREE.DoubleSide });
    for (const [m, w, h] of [[this.halo, 4.4, 4.4], [this.core, 1.25, 1.25]] as const) {
      const s = new THREE.Sprite(m);
      s.scale.set(w, h, 1);
      this.root.add(s);
    }
    const ray = new THREE.Mesh(new THREE.PlaneGeometry(17, 0.95), this.rays);
    this.root.add(ray);
    this.root.position.y = y;
    this.root.renderOrder = 60;
    this.root.traverse((o) => (o.renderOrder = 60));
  }

  update(dt: number, night: number): void {
    this.t += dt;
    if (this.out) this.left = Math.max(0, this.left - dt / 1.6);
    const v = beacon(this.t);
    const k = (0.6 + 0.4 * night) * this.left; // ban ngày vẫn thấy nhịp, chỉ nhạt hơn
    this.halo.opacity = 0.6 * v * k;
    this.core.opacity = (0.08 + 0.92 * v) * k;
    this.rays.opacity = 0.6 * v * k;
  }
}

/** Mạch được khơi: ánh xanh dâng lên từ mặt đất rồi thở nhẹ. */
export class Spring {
  readonly root = new THREE.Group();
  private readonly mats: THREE.SpriteMaterial[] = [];
  private t = 0;
  constructor(size = 1) {
    for (const [w, h, y] of [[7.5, 2.6, 0.3], [3.2, 5.2, 1.7]] as const) {
      const m = new THREE.SpriteMaterial({ map: glowTexture(), color: 0x4fc8ff, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
      const s = new THREE.Sprite(m);
      s.scale.set(w * size, h * size, 1);
      s.position.y = y * size;
      s.renderOrder = 58;
      this.root.add(s);
      this.mats.push(m);
    }
  }
  /** `k` 0..1: đã dâng tới đâu. */
  update(dt: number, k: number): void {
    this.t += dt;
    const breath = 0.8 + 0.2 * Math.sin(this.t * 1.7);
    this.mats[0]!.opacity = 0.95 * k * breath;
    this.mats[1]!.opacity = 0.8 * k * breath;
  }
}

const DROPS = 300;
/** Mưa chéo quanh khung nhìn: vài trăm vệt mảnh, nhẹ cho mọi mức đồ hoạ (vệt có bề dày để hậu kỳ không làm mất). */
class Rain {
  readonly mesh: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>;
  private readonly p = new Float32Array(DROPS * 12);
  private readonly drops = Array.from({ length: DROPS }, () => ({ x: Math.random() * 26 - 13, y: Math.random() * 9, z: Math.random() * 13 - 6, v: 13 + Math.random() * 6 }));
  constructor() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(this.p, 3));
    g.setIndex(this.drops.flatMap((_, i) => [0, 1, 2, 2, 1, 3].map((k) => i * 4 + k)));
    this.mesh = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: 0xcfe2fa, transparent: true, opacity: 0, depthWrite: false, fog: false, side: THREE.DoubleSide }));
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 70;
  }
  step(dt: number, at: THREE.Vector3, k: number, flat: boolean): void {
    this.drops.forEach((d, i) => {
      d.y -= d.v * dt;
      d.x -= d.v * dt * 0.18;
      if (d.y < 0) (d.y = 8 + Math.random()), (d.x = Math.random() * 26 - 13);
      this.p.set([d.x, d.y, d.z, d.x + 0.026, d.y, d.z, d.x + 0.1, d.y + 0.55, d.z, d.x + 0.126, d.y + 0.55, d.z], i * 12);
    });
    this.mesh.geometry.attributes.position!.needsUpdate = true;
    this.mesh.position.set(at.x, 0, at.z);
    this.mesh.material.opacity = (flat ? 0.36 : 0.85) * k;
  }
}

/** Trộn ánh sáng thường với trời của truyện, có chuyển dần; bão thì thêm mưa và chớp thưa. */
export class StorySky {
  private want: StorySkyMode | null = null;
  private shown: StorySkyMode = 'night';
  private k = 0;
  private rainK = 0;
  private flash = 0;
  private next = 4;
  private rain: Rain | null = null;
  private readonly calm = !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  constructor(private readonly scene: THREE.Scene) {}

  set(mode: StorySkyMode | null, now = false): void {
    this.want = mode;
    if (mode) this.shown = mode;
    if (now) (this.k = mode ? 1 : 0), (this.rainK = mode === 'storm' ? 1 : 0);
  }
  get raining(): boolean {
    return this.want === 'storm';
  }
  /** Trả true khi ánh sáng đang đổi, phải cập nhật mỗi khung hình. */
  step(dt: number, at: THREE.Vector3, camera: THREE.Camera, flat: boolean): boolean {
    this.dim(camera, flat);
    const go = (v: number, to: number, s: number) => (to > v ? Math.min(to, v + dt / s) : Math.max(to, v - dt / s));
    const before = this.k + this.flash;
    this.k = go(this.k, this.want ? 1 : 0, 1.6);
    this.rainK = go(this.rainK, this.raining ? 1 : 0, 1.6);
    if (this.rainK > 0) {
      if (!this.rain) this.scene.add((this.rain = new Rain()).mesh);
      this.rain.step(this.calm ? 0 : dt, at, this.rainK, flat);
      this.next -= dt;
      if (this.next <= 0 && !this.calm) (this.flash = 1), (this.next = 7 + Math.random() * 6);
    } else if (this.rain) this.drop();
    this.flash = Math.max(0, this.flash - dt / 0.45);
    return this.k + this.flash !== before || this.flash > 0;
  }
  light(base: Light): Light {
    if (this.k <= 0) return base;
    const sky = this.shown === 'storm' ? (this.flash > 0 ? mixLight(STORM, FLASH, this.flash * 0.55) : STORM) : NIGHT;
    return mixLight(base, sky, this.k);
  }
  private veil: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial> | null = null;
  /** Mức Thấp không có hậu kỳ phối màu: phủ một tấm nhân màu trước ống kính để đêm vẫn ra đêm. */
  private dim(camera: THREE.Camera, flat: boolean): void {
    if (!this.veil) {
      if (!flat || this.k <= 0) return;
      this.veil = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.MeshBasicMaterial({ blending: THREE.MultiplyBlending, premultipliedAlpha: true, transparent: true, depthTest: false, depthWrite: false, fog: false, toneMapped: false }));
      this.veil.renderOrder = 55; // dưới đèn (60) và mưa (70)
      this.veil.frustumCulled = false;
      this.scene.add(this.veil);
    }
    this.veil.visible = flat && this.k > 0;
    if (!this.veil.visible) return;
    this.veil.position.copy(camera.position).add(camera.getWorldDirection(new THREE.Vector3()).multiplyScalar(2));
    this.veil.quaternion.copy(camera.quaternion);
    const [r, g, b] = this.shown === 'storm' ? [0.3, 0.36, 0.5] : [0.24, 0.3, 0.6];
    const m = (v: number) => 1 + (Math.min(1, v + this.flash * 0.5) - 1) * this.k;
    this.veil.material.color.setRGB(m(r), m(g), m(b));
  }
  drop(): void {
    if (!this.rain) return;
    this.scene.remove(this.rain.mesh);
    this.rain.mesh.geometry.dispose();
    this.rain.mesh.material.dispose();
    this.rain = null;
  }
}
