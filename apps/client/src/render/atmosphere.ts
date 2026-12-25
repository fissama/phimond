import * as THREE from 'three';
import type { Light } from './daylight.ts';

export interface Lamp {
  x: number;
  y: number;
  z: number;
  /** Cỡ quầng sáng (đơn vị world). */
  size?: number;
  color?: number;
}

export interface Atmosphere {
  update(dt: number): void;
  setLight(l: Light): void;
  dispose(): void;
}

let glowTex: THREE.Texture | null = null;
export function glowTexture(): THREE.Texture {
  if (glowTex) return glowTex;
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d')!;
  const r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, 'rgba(255,255,255,1)');
  r.addColorStop(0.25, 'rgba(255,255,255,0.55)');
  r.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = r;
  g.fillRect(0, 0, 64, 64);
  glowTex = new THREE.CanvasTexture(c);
  return glowTex;
}

let leafTex: THREE.Texture | null = null;
/** HDP A3: lá rơi pixel 8×8 (hai tông xanh vàng, NearestFilter để giữ chất pixel). */
function leafTexture(): THREE.Texture {
  if (leafTex) return leafTex;
  const c = document.createElement('canvas');
  c.width = c.height = 8;
  const g = c.getContext('2d')!;
  const px = (x: number, y: number, col: string) => {
    g.fillStyle = col;
    g.fillRect(x, y, 1, 1);
  };
  const leaf = ['....##..', '...###..', '..####..', '.#####..', '.####...', '.###....', '..#.....', '.#......'];
  leaf.forEach((row, y) => [...row].forEach((ch, x) => ch === '#' && px(x, y, y < 3 ? '#e8d27a' : '#b9c45a')));
  px(3, 3, '#7f8e3a');
  px(2, 4, '#7f8e3a');
  leafTex = new THREE.CanvasTexture(c);
  leafTex.magFilter = THREE.NearestFilter;
  leafTex.minFilter = THREE.NearestFilter;
  return leafTex;
}

let shaftTex: THREE.Texture | null = null;
function shaftTexture(): THREE.Texture {
  if (shaftTex) return shaftTex;
  const c = document.createElement('canvas');
  c.width = 32;
  c.height = 128;
  const g = c.getContext('2d')!;
  const h = g.createLinearGradient(0, 0, 32, 0);
  h.addColorStop(0, 'rgba(255,255,255,0)');
  h.addColorStop(0.5, 'rgba(255,255,255,1)');
  h.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = h;
  g.fillRect(0, 0, 32, 128);
  // mờ dần xuống dưới
  g.globalCompositeOperation = 'destination-in';
  const v = g.createLinearGradient(0, 0, 0, 128);
  v.addColorStop(0, 'rgba(0,0,0,1)');
  v.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = v;
  g.fillRect(0, 0, 32, 128);
  shaftTex = new THREE.CanvasTexture(c);
  return shaftTex;
}

/**
 * Không khí của map: quầng sáng đèn/đuốc (đêm và trong nhà), tia nắng xuyên tán lá (ban ngày) và hạt bụi/phấn hoa trôi.
 * Mọi thứ là sprite cộng sáng (additive), chỉ bật khi mức đồ họa cho phép hiệu ứng (`fx`).
 */
export function makeAtmosphere(
  group: THREE.Group,
  o: {
    theme: string;
    W: number;
    H: number;
    lamps: Lamp[];
    shafts: boolean;
    motes: number;
    /** HDP A3: số lá rơi (rừng). */
    leaves?: number;
    /** HDP A3: số đom đóm ban đêm. */
    fireflies?: number;
    /** HDP A5: tâm các mặt nước (đài phun) để lấp lánh. */
    water?: { x: number; y: number; z: number; r: number }[];
  },
): Atmosphere {
  const glows: { s: THREE.Sprite; base: number; seed: number }[] = [];
  const disposables: { dispose(): void }[] = [];
  const add = (obj: THREE.Object3D) => group.add(obj);
  const indoor = o.theme === 'hall' || o.theme === 'room';

  for (const [i, l] of o.lamps.entries()) {
    const mat = new THREE.SpriteMaterial({ map: glowTexture(), color: l.color ?? 0xffb060, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, opacity: 0 });
    const s = new THREE.Sprite(mat);
    s.position.set(l.x, l.y, l.z);
    const sz = l.size ?? 2.2;
    s.scale.set(sz, sz, 1);
    s.renderOrder = 50;
    add(s);
    disposables.push(mat);
    glows.push({ s, base: sz, seed: i * 1.7 });
  }

  const shaftMeshes: { m: THREE.Mesh; phase: number }[] = [];
  if (o.shafts) {
    const n = Math.max(3, Math.round(o.W / 9));
    for (let i = 0; i < n; i++) {
      const mat = new THREE.MeshBasicMaterial({ map: shaftTexture(), color: 0xfff0c0, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0, side: THREE.DoubleSide });
      const geo = new THREE.PlaneGeometry(2.4 + (i % 3) * 0.6, 9);
      const m = new THREE.Mesh(geo, mat);
      m.position.set(((i + 0.5) / n) * o.W + ((i % 2) - 0.5) * 2, 4.2, Math.min(o.H - 2, 3 + (i % 3) * 2));
      m.rotation.set(-0.42, 0, 0.45);
      m.renderOrder = 40;
      add(m);
      disposables.push(mat, geo);
      shaftMeshes.push({ m, phase: i * 2.1 });
    }
  }

  let motes: THREE.Points | null = null;
  let moteMat: THREE.PointsMaterial | null = null;
  const base: Float32Array = new Float32Array(o.motes * 3);
  if (o.motes > 0) {
    const pos = new Float32Array(o.motes * 3);
    for (let i = 0; i < o.motes; i++) {
      base[i * 3] = Math.random() * o.W;
      base[i * 3 + 1] = 0.4 + Math.random() * 3;
      base[i * 3 + 2] = Math.random() * o.H;
    }
    pos.set(base);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    moteMat = new THREE.PointsMaterial({ map: glowTexture(), color: indoor ? 0xffd9a0 : 0xfff4c8, size: 0.28, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.0 });
    motes = new THREE.Points(geo, moteMat);
    motes.frustumCulled = false;
    motes.renderOrder = 45;
    add(motes);
    disposables.push(geo, moteMat);
  }

  // HDP A3: lá rơi chéo theo gió, lắc qua lại; tái sinh trên cao khi chạm đất.
  const nLeaf = o.leaves ?? 0;
  let leaves: THREE.Points | null = null;
  let leafMat: THREE.PointsMaterial | null = null;
  const leafState = new Float32Array(nLeaf * 4);
  if (nLeaf > 0) {
    const pos = new Float32Array(nLeaf * 3);
    for (let i = 0; i < nLeaf; i++) {
      leafState[i * 4] = Math.random() * o.W;
      leafState[i * 4 + 1] = Math.random() * 6;
      leafState[i * 4 + 2] = Math.random() * o.H;
      leafState[i * 4 + 3] = 0.35 + Math.random() * 0.4;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    leafMat = new THREE.PointsMaterial({ map: leafTexture(), size: 0.22, transparent: true, alphaTest: 0.5, depthWrite: false, color: 0xffffff });
    leaves = new THREE.Points(geo, leafMat);
    leaves.frustumCulled = false;
    leaves.renderOrder = 44;
    add(leaves);
    disposables.push(geo, leafMat);
  }

  // HDP A3: đom đóm ban đêm — chấm vàng xanh nhấp nháy, bay lượn thấp.
  const nFly = o.fireflies ?? 0;
  let flies: THREE.Points | null = null;
  let flyMat: THREE.PointsMaterial | null = null;
  const flyBase = new Float32Array(nFly * 3);
  if (nFly > 0) {
    for (let i = 0; i < nFly; i++) {
      flyBase[i * 3] = 1 + Math.random() * (o.W - 2);
      flyBase[i * 3 + 1] = 0.3 + Math.random() * 1.4;
      flyBase[i * 3 + 2] = 1 + Math.random() * (o.H - 2);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(nFly * 3), 3));
    geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(nFly * 3), 3));
    flyMat = new THREE.PointsMaterial({ map: glowTexture(), size: 0.32, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 });
    flies = new THREE.Points(geo, flyMat);
    flies.frustumCulled = false;
    flies.renderOrder = 46;
    add(flies);
    disposables.push(geo, flyMat);
  }

  // HDP A5: lấp lánh trên mặt nước (nắng ban ngày, ánh đèn ban đêm): vài đốm sáng nhỏ bật tắt ngẫu nhiên.
  const sparks: { s: THREE.Sprite; seed: number; x: number; z: number; w: { x: number; y: number; z: number; r: number } }[] = [];
  for (const [wi, w] of (o.water ?? []).entries()) {
    for (let k = 0; k < 7; k++) {
      const mat = new THREE.SpriteMaterial({ map: glowTexture(), color: 0xf4fbff, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 });
      const s = new THREE.Sprite(mat);
      s.renderOrder = 47;
      add(s);
      disposables.push(mat);
      sparks.push({ s, seed: wi * 13 + k * 2.3, x: 0, z: 0, w });
    }
  }

  let t = 0;
  let L: Light = { tint: [1, 1, 1], sat: 1, bright: 1, contrast: 1, shade: [0, 0, 0], hi: [0, 0, 0], night: 0, day: 1, hour: 12 };
  return {
    update(dt) {
      t += dt;
      // Đèn: sáng theo đêm (trong nhà luôn sáng), nhấp nháy nhẹ.
      const lit = indoor ? 0.85 : L.night;
      for (const g of glows) {
        const f = 0.88 + 0.12 * Math.sin(t * 7 + g.seed) * Math.sin(t * 3.1 + g.seed * 2);
        (g.s.material as THREE.SpriteMaterial).opacity = Math.min(1, lit * 0.85 * f);
        const k = g.base * (0.96 + 0.06 * f);
        g.s.scale.set(k, k, 1);
      }
      for (const s of shaftMeshes) (s.m.material as THREE.MeshBasicMaterial).opacity = Math.max(0, L.day * (0.3 + 0.1 * Math.sin(t * 0.5 + s.phase)));
      if (motes && moteMat) {
        moteMat.opacity = indoor ? 0.55 : 0.2 + L.day * 0.25 + L.night * 0.15;
        const p = motes.geometry.getAttribute('position') as THREE.BufferAttribute;
        for (let i = 0; i < o.motes; i++) {
          p.setXYZ(
            i,
            base[i * 3]! + Math.sin(t * 0.3 + i) * 0.6,
            base[i * 3 + 1]! + Math.sin(t * 0.45 + i * 1.3) * 0.35 + ((t * 0.05 * ((i % 5) + 1)) % 1) * 0.5,
            base[i * 3 + 2]! + Math.cos(t * 0.25 + i * 0.7) * 0.6,
          );
        }
        p.needsUpdate = true;
      }
      if (leaves && leafMat) {
        // Ban ngày rõ, đêm gần như tắt (lá vẫn rơi nhưng không thấy).
        leafMat.opacity = 0.25 + L.day * 0.75;
        const p = leaves.geometry.getAttribute('position') as THREE.BufferAttribute;
        for (let i = 0; i < nLeaf; i++) {
          const v = leafState[i * 4 + 3]!;
          leafState[i * 4 + 1]! -= dt * v;
          leafState[i * 4]! += dt * v * 0.55;
          if (leafState[i * 4 + 1]! < 0.02) {
            leafState[i * 4] = Math.random() * o.W - 2;
            leafState[i * 4 + 1] = 4.5 + Math.random() * 2;
            leafState[i * 4 + 2] = Math.random() * o.H;
          }
          p.setXYZ(i, leafState[i * 4]! + Math.sin(t * 1.7 + i) * 0.35, leafState[i * 4 + 1]!, leafState[i * 4 + 2]! + Math.cos(t * 1.3 + i) * 0.15);
        }
        p.needsUpdate = true;
      }
      if (flies && flyMat) {
        flyMat.opacity = Math.min(1, L.night * 1.2);
        if (flyMat.opacity > 0.01) {
          const p = flies.geometry.getAttribute('position') as THREE.BufferAttribute;
          const c = flies.geometry.getAttribute('color') as THREE.BufferAttribute;
          for (let i = 0; i < nFly; i++) {
            const blink = Math.max(0, Math.sin(t * (0.9 + (i % 4) * 0.35) + i * 2.1));
            p.setXYZ(i, flyBase[i * 3]! + Math.sin(t * 0.4 + i) * 1.1, flyBase[i * 3 + 1]! + Math.sin(t * 0.9 + i * 1.7) * 0.3, flyBase[i * 3 + 2]! + Math.cos(t * 0.35 + i * 0.6) * 0.9);
            c.setXYZ(i, 0.85 * blink, 1.0 * blink, 0.45 * blink);
          }
          p.needsUpdate = true;
          c.needsUpdate = true;
        }
      }
      for (const sp of sparks) {
        const ph = (t * 1.6 + sp.seed) % 3;
        if (ph < dt * 1.6 + 0.001 || sp.x === 0) {
          const a = Math.random() * Math.PI * 2;
          const r = Math.sqrt(Math.random()) * sp.w.r;
          sp.x = sp.w.x + Math.cos(a) * r;
          sp.z = sp.w.z + Math.sin(a) * r * 0.6;
          sp.s.position.set(sp.x, sp.w.y, sp.z);
        }
        const life = ph < 0.6 ? Math.sin((ph / 0.6) * Math.PI) : 0;
        (sp.s.material as THREE.SpriteMaterial).opacity = life * (0.35 + L.day * 0.45 + L.night * 0.25);
        const k = 0.16 + life * 0.14;
        sp.s.scale.set(k, k, 1);
      }
    },
    setLight(l) {
      L = l;
    },
    dispose() {
      disposables.forEach((d) => d.dispose());
    },
  };
}
