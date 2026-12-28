import * as THREE from 'three';
import { disposeTree } from './assets.ts';
import { PetSprite } from './sprites.ts';

/** Khoảng cách thú giữ sau lưng chủ, tính theo đường chủ đã đi (ô). */
export const LEASH = 1.05;
/** Chủ đứng yên thì thú tiến thêm một chút cho gần, nhưng không giẫm lên chủ. */
const REST = 0.85;
const JUMP = 3;

export interface Point {
  x: number;
  z: number;
}

/**
 * Vết chân của chủ: thú đi lại đúng đường chủ đã đi, nên không cắt góc qua gốc cây hay mặt nước.
 * `at(d)` là điểm cách chủ `d` ô tính dọc theo vết.
 */
export class Trail {
  private pts: Point[] = [];

  reset(p: Point, behind: -1 | 1 = -1): void {
    this.pts = [{ x: p.x, z: p.z }, { x: p.x + behind * LEASH, z: p.z }];
  }

  push(p: Point): void {
    const head = this.pts[0];
    if (!head || Math.hypot(p.x - head.x, p.z - head.z) > JUMP) return this.reset(p);
    if (Math.hypot(p.x - head.x, p.z - head.z) < 0.001) return;
    // Giữ điểm đầu luôn là chỗ chủ đứng; chỉ thêm điểm mới khi đi đủ xa để vết không phình.
    const next = this.pts[1];
    if (next && Math.hypot(head.x - next.x, head.z - next.z) < 0.12) this.pts[0] = { x: p.x, z: p.z };
    else this.pts.unshift({ x: p.x, z: p.z });
    let len = 0;
    for (let i = 1; i < this.pts.length; i++) {
      len += Math.hypot(this.pts[i]!.x - this.pts[i - 1]!.x, this.pts[i]!.z - this.pts[i - 1]!.z);
      if (len > LEASH + 0.5) {
        this.pts.length = i + 1;
        break;
      }
    }
  }

  at(d: number): Point {
    for (let i = 1; i < this.pts.length; i++) {
      const a = this.pts[i - 1]!;
      const b = this.pts[i]!;
      const seg = Math.hypot(b.x - a.x, b.z - a.z);
      if (seg >= d && seg > 0) return { x: a.x + ((b.x - a.x) * d) / seg, z: a.z + ((b.z - a.z) * d) / seg };
      d -= seg;
    }
    return this.pts.at(-1) ?? { x: 0, z: 0 };
  }

  get size(): number {
    return this.pts.length;
  }
}

/** Linh thú đang dắt đi theo sau lưng chủ. Chỉ để nhìn: không chặn đường, không chạm quái. */
export class Follower {
  readonly root = new THREE.Group();
  private readonly trail = new Trail();
  private sprite: PetSprite | null = null;
  private species = '';
  private seq = 0;
  private right = true;
  private gap = LEASH;
  private owner: Point | null = null;

  constructor(private readonly scene: THREE.Scene) {
    this.root.visible = false;
    scene.add(this.root);
  }

  /** Đổi con đang dắt; rỗng = không dắt con nào. */
  set(species: string, real: boolean): void {
    if (species === this.species) return;
    this.species = species;
    this.drop();
    if (!species) return;
    const seq = this.seq;
    void PetSprite.create(species, { castShadow: real, projectShadow: !real, scale: 0.55 }).then((s) => {
      if (seq !== this.seq) return disposeTree(s.root);
      this.sprite = s;
      this.root.add(s.root);
    });
  }

  private drop(): void {
    this.seq++;
    if (!this.sprite) return;
    this.root.remove(this.sprite.root);
    disposeTree(this.sprite.root);
    this.sprite = null;
  }

  step(dt: number, owner: Point, show: boolean): void {
    const jumped = !this.owner || Math.hypot(owner.x - this.owner.x, owner.z - this.owner.z) > JUMP;
    if (jumped) this.trail.reset(owner);
    else this.trail.push(owner);
    this.owner = { x: owner.x, z: owner.z };
    const p = this.root.position;
    const want = this.trail.at(this.gap);
    const dx = want.x - p.x;
    const dz = want.z - p.z;
    const moved = jumped ? 0 : Math.hypot(dx, dz);
    const walking = moved > dt * 0.6;
    // Chủ dừng thì thú bước nốt lại gần; chủ đi tiếp thì dây giãn ra như cũ.
    this.gap += ((walking ? LEASH : REST) - this.gap) * Math.min(1, dt * 3);
    p.set(want.x, 0, want.z);
    this.root.visible = show && !!this.sprite;
    if (!this.sprite || !this.root.visible) return;
    if (Math.abs(dx) > dt * 0.4) this.right = dx > 0;
    else if (!walking && Math.abs(owner.x - p.x) > 0.2) this.right = owner.x > p.x;
    this.sprite.setRow(walking ? 'move' : 'idle');
    this.sprite.update(dt, this.right);
  }

  dispose(): void {
    this.drop();
    this.scene.remove(this.root);
  }
}
