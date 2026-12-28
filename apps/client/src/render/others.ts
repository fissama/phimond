import * as THREE from 'three';
import type { Actor } from '@phimond/protocol';
import { follow } from '../world/smooth.ts';
import { disposeTree } from './assets.ts';
import { Follower } from './follower.ts';
import { CharacterSprite } from './sprites.ts';

/** Tốc độ đi của người chơi (ô/giây). Tin đến theo từng ô, nên người ở xa đích được đi nhanh hơn một chút để không tụt lại. */
const WALK = 4;
/** Xa hơn chừng này (đổi chỗ bằng trụ, mạng nghẽn) thì đặt thẳng tới nơi. */
const SNAP = 5;

interface Other {
  actor: Actor;
  root: THREE.Group;
  sprite: CharacterSprite | null;
  label: HTMLDivElement;
  face: 'left' | 'right' | 'up' | 'down';
  alpha: number;
  pet: Follower;
}

/** Tốc độ bám theo một người cách đích `gap` ô: gần thì chậm lại cho khỏi khựng giữa hai tin, xa thì đuổi kịp. */
export const chaseSpeed = (gap: number): number => WALK * Math.max(0.8, Math.min(2.2, gap));

/** Người chơi khác đang ở cùng map (P06-S01) cùng linh thú họ đang dắt. Không chặn đường; chạm vào người thì mở bảng của họ. */
export class Others {
  private readonly all = new Map<string, Other>();
  private seq = 0;
  private real = false;

  constructor(private readonly scene: THREE.Scene, private readonly labels: HTMLElement, private readonly spriteOf: (a: Actor) => string) {}

  /** Khớp với danh sách mới nhất; ai không còn trong đó thì rời đi. */
  sync(list: ReadonlyMap<string, Actor>, real: boolean): void {
    this.real = real;
    for (const [id, o] of this.all) if (!list.has(id)) this.drop(id, o);
    for (const a of list.values()) {
      const had = this.all.get(a.id);
      if (had) {
        had.actor = a;
        this.paint(had);
      } else this.add(a, real);
    }
  }

  clear(): void {
    this.seq++;
    for (const [id, o] of this.all) this.drop(id, o);
  }

  private add(a: Actor, real: boolean): void {
    const label = document.createElement('div');
    label.className = 'label label-other';
    label.dataset.testid = `other-${a.id}`;
    label.append(document.createElement('span'));
    label.style.cssText = 'position:absolute;transform:translate(-50%,-100%);display:none';
    this.labels.appendChild(label);
    const o: Other = { actor: a, root: new THREE.Group(), sprite: null, label, face: 'down', alpha: 1, pet: new Follower(this.scene) };
    o.root.position.set(a.x + 0.5, 0, a.y + 0.5);
    this.scene.add(o.root);
    this.all.set(a.id, o);
    this.paint(o);
    const seq = this.seq;
    void CharacterSprite.create(this.spriteOf(a), { castShadow: real, projectShadow: !real }).then((s) => {
      if (seq !== this.seq || this.all.get(a.id) !== o) return disposeTree(s.root);
      o.sprite = s;
      o.root.add(s.root);
      o.root.traverse((x) => (x.userData = { ...x.userData, kind: 'player', id: a.id }));
    });
  }

  private paint(o: Other): void {
    (o.label.firstChild as HTMLElement).textContent = o.actor.name;
    o.label.dataset.busy = o.actor.busy ? '1' : '';
    o.pet.set(o.actor.pet ?? '', this.real);
  }

  private drop(id: string, o: Other): void {
    this.scene.remove(o.root);
    disposeTree(o.root);
    o.pet.dispose();
    o.label.remove();
    this.all.delete(id);
  }

  /** `me` là chỗ người chơi; chỉ vẽ `max` người gần nhất, một nửa số đó kèm linh thú. `place` chiếu nhãn ra màn hình, trả false nếu không đặt được. */
  step(dt: number, me: THREE.Vector3, max: number, place: (label: HTMLDivElement, at: THREE.Vector3) => boolean): void {
    const near = [...this.all.values()].map((o) => ({ o, d: Math.hypot(o.root.position.x - me.x, o.root.position.z - me.z) })).sort((a, b) => a.d - b.d);
    near.forEach(({ o, d }, i) => {
      const p = o.root.position;
      const dx = o.actor.x + 0.5 - p.x;
      const dz = o.actor.y + 0.5 - p.z;
      const gap = Math.hypot(dx, dz);
      let moved = 0;
      if (gap > SNAP) p.set(o.actor.x + 0.5, 0, o.actor.y + 0.5);
      else if (gap > 0.001) {
        moved = Math.min(gap, chaseSpeed(gap) * dt);
        p.x += (dx / gap) * moved;
        p.z += (dz / gap) * moved;
        if (gap > 0.05) o.face = Math.abs(dx) >= Math.abs(dz) ? (dx < 0 ? 'left' : 'right') : dz < 0 ? 'up' : 'down';
      }
      o.root.visible = i < max;
      const s = o.sprite;
      if (s) {
        s.travel(moved);
        s.setMotion(gap > 0.05, o.face === 'left' ? true : o.face === 'right' ? false : undefined, o.face === 'up' || o.face === 'down' ? o.face : null);
        if (o.root.visible) s.update(dt);
      }
      o.pet.step(dt, p, o.root.visible && i < max / 2);
      // Đứng chồng lên mình thì mờ đi, để không che mất nhân vật của người chơi.
      const want = d < 0.7 ? 0.45 : 1;
      if (Math.abs(o.alpha - want) > 0.01) s?.setOpacity((o.alpha = follow(o.alpha, want, dt, 10)));
      const shown = o.root.visible && !!s && d < 9 && place(o.label, p);
      o.label.style.display = shown ? '' : 'none';
    });
  }

  /** Hình đang hiện, để chọn bằng chạm. */
  targets(): THREE.Object3D[] {
    return [...this.all.values()].filter((o) => o.root.visible && o.sprite).map((o) => o.root);
  }

  get size(): number {
    return this.all.size;
  }
}
