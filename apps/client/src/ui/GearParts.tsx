import type { Character, GearItem, Pet } from '@phimond/protocol';
import type { GameWorld } from '../game/world.ts';
import { viName } from '../game/content.ts';
import { GEAR_SLOTS, SLOT_VI, equippedOf, gearIconId, gearLabel, gearLineText, mergedLineTexts, petStar } from '../game/gear.ts';
import { goOverlay } from '../state/ui.ts';
import { DetailHead } from './Screen.tsx';
import { iconFor } from './skin.ts';

/** P14 — mảnh giao diện trang bị dùng chung: túi, màn Trang bị, Lò rèn, chi tiết linh thú. */

export const petStarOf = (world: GameWorld, p: Pet) => petStar(p, (world.content.cat.species[p.species_id] as unknown as { star?: number } | undefined)?.star);

export function GearImg({ slot, star, dim }: { slot: string; star: number; dim?: boolean }) {
  const src = iconFor(gearIconId(slot, star));
  return src ? <img class={dim ? 'ghost' : ''} src={src} alt="" /> : <span class="noicon">?</span>;
}

/** Hình, tên, dòng chính, dòng phụ, ai đang mặc. */
export function GearFacts({ ch, g }: { ch: Character; g: GearItem }) {
  const owner = g.pet_id ? ch.pets.find((p) => p.id === g.pet_id) : undefined;
  return (
    <div data-testid={`gear-card-${g.id}`}>
      <DetailHead src={iconFor(gearIconId(g.slot, g.star))} rarity={g.star} name={<b class={`rn r${g.star}`}>{gearLabel(g)}</b>} sub={`${SLOT_VI[g.slot] ?? g.slot} cho linh thú ${g.star}★`} />
      <ul class="d-lines">
        {mergedLineTexts(g.main).map((t) => (
          <li key={t}>{t}</li>
        ))}
        {g.subs.map((l, i) => (
          <li key={i} class="sub">
            {gearLineText(l)}
          </li>
        ))}
      </ul>
      {owner && <p class="d-note">{viName(owner.name)} đang mặc</p>}
      {g.held_by_mail && <p class="d-note">Đang chờ trong hòm thư</p>}
    </div>
  );
}

/** Chi tiết linh thú: 6 ô đồ đang mặc; bấm một ô mở màn Trang bị đúng ô đó. */
export function PetGear({ world, ch, p }: { world: GameWorld; ch: Character; p: Pet }) {
  if (!world.content.cat.gear) return null;
  const worn = equippedOf(ch, p.id);
  const star = petStarOf(world, p);
  return (
    <>
      <h3 class="pd-h">Trang bị</h3>
      <div class="gear-slots" data-testid="pet-gear">
        {GEAR_SLOTS.map((s) => {
          const g = worn[s];
          return (
            <button key={s} class={`gear-slot${g ? '' : ' none'}`} data-testid={`gear-slot-${s}`} title={g ? gearLabel(g) : `${SLOT_VI[s]}: trống`} onClick={() => goOverlay({ kind: 'menu', page: 'gear', pet: p.id, slot: s }, { kind: 'menu', page: 'pets', pet: p.id })}>
              <GearImg slot={s} star={star} dim={!g} />
              {g && g.plus > 0 && <span class="gs-name">+{g.plus}</span>}
              <span class="gs-slot">{SLOT_VI[s]}</span>
            </button>
          );
        })}
      </div>
    </>
  );
}
