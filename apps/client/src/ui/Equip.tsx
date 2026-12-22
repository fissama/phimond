import { useState } from 'preact/hooks';
import type { Character, GearItem, Pet } from '@phimond/protocol';
import type { GameWorld } from '../game/world.ts';
import { viName } from '../game/content.ts';
import { GEAR_SLOTS, GEAR_STAT_VI, SLOT_VI, bagGear, bestLoadout, equippedOf, gearLabel, gearLineText, mergedLineTexts, previewStats, roundedAway, statText } from '../game/gear.ts';
import { partyOf } from '../game/party.ts';
import { overlay } from '../state/ui.ts';
import { GearImg, petStarOf } from './GearParts.tsx';
import { PetAnimated, PetPortrait } from './PetArt.tsx';
import { Row, Screen } from './Screen.tsx';
import { iconFor } from './skin.ts';

const STAT_ICON: Record<string, string> = { hp: 'stat_hp', mp: 'stat_mp', atk: 'stat_attack', mag: 'stat_magic', def: 'stat_defense', spd: 'stat_speed', status_resistance: 'stat_resistance', crit: 'icon_attack' };

/**
 * Màn Trang bị: chọn linh thú → ô → món. Cột phải luôn cho thấy chỉ số trước và sau khi mặc món đang chọn,
 * nên không phải tự cộng trừ. Chỉ liệt kê đồ đúng sao của linh thú (đồ N★ chỉ linh thú N★ mặc được).
 */
export function Equip({ world, ch, petId, slot: slot0, from }: { world: GameWorld; ch: Character; petId?: string; slot?: string; from?: 'pets' }) {
  const party = partyOf(ch);
  const pets = [...party, ...ch.pets.filter((p) => !p.retired && !(p as { held_by_mail?: string }).held_by_mail && !party.includes(p))];
  const [pid, setPid] = useState(petId ?? party[0]?.id ?? '');
  const [slot, setSlot] = useState<string>(slot0 ?? 'weapon');
  const [sel, setSel] = useState<string | null>(null);
  // Cột đang điều khiển: chỉ cột này có dải vàng, cột kia giữ dấu vạch mảnh.
  const [zone, setZone] = useState<'slots' | 'picks'>('slots');
  const [busy, setBusy] = useState(false);
  const p = pets.find((x) => x.id === pid) ?? pets[0];
  const cat = world.content.cat.gear;
  const back = from === 'pets' ? { label: 'Linh thú', onClick: () => (overlay.value = { kind: 'menu', page: 'pets', pet: pid }) } : undefined;
  if (!p || !cat)
    return (
      <Screen title="Trang bị" ch={ch} back={back}>
        <p class="s-none">Chưa có linh thú để mặc đồ.</p>
      </Screen>
    );
  const star = petStarOf(world, p);
  const worn = equippedOf(ch, p.id);
  const cur = worn[slot];
  const bag = bagGear(ch).filter((g) => g.slot === slot);
  const fit = bag.filter((g) => g.star === star).sort((a, b) => b.plus - a.plus);
  const other = bag.length - fit.length;
  const list = [...(cur ? [cur] : []), ...fit];
  const pick = list.find((g) => g.id === sel) ?? list[0];
  const wornList = Object.values(worn);
  const nextList = pick && pick !== cur ? [...wornList.filter((g) => g.slot !== slot), pick] : wornList;
  const stats = previewStats(p, wornList, nextList);
  const tiny = pick && pick !== cur ? roundedAway(stats, wornList, nextList) : [];
  const best = bestLoadout(cat, ch, p.id, star);
  const wearBest = async () => {
    setBusy(true);
    for (const g of best) await world.intent('gear.equip', { gear_id: g.id, pet_id: p.id });
    setBusy(false);
  };
  const lines = (g: GearItem) => [...mergedLineTexts(g.main), ...g.subs.map(gearLineText)].map((t) => <span key={t}>{t}</span>);
  return (
    <Screen title="Trang bị" ch={ch} back={back} cls="s-equip" hints={[['← →', 'Đổi cột'], ['↑ ↓', 'Chọn'], ['Enter', 'Mặc'], ['Esc', 'Đóng']]}>
      <nav class="e-pets" aria-label="Linh thú">
        {pets.map((x: Pet) => (
          <button key={x.id} data-nav="row" class={`e-pet${x === p ? ' on' : ''}`} data-testid={`equip-pet-${x.id}`} title={viName(x.name)} onClick={() => (setPid(x.id), setSel(null), setZone('slots'))}>
            <PetPortrait species={x.species_id} bust size={48} />
            <span>
              <b>{viName(x.name)}</b>
              <small>
                Lv {x.level}, {petStarOf(world, x)}★{party.includes(x) ? '' : ', kho'}
              </small>
            </span>
          </button>
        ))}
      </nav>
      <section class="s-list e-slots">
        <h3>Đang mặc</h3>
        <div class="s-rows">
          {GEAR_SLOTS.map((s) => {
            const g = worn[s];
            const spare = bagGear(ch).filter((x) => x.slot === s && x.star === star).length;
            return (
              <Row
                key={s}
                on={s === slot && zone === 'slots'}
                held={s === slot}
                testid={`gear-slot-${s}`}
                cls={g ? '' : 'none'}
                icon={<GearImg slot={s} star={star} dim={!g} />}
                name={g ? gearLabel(g) : 'Trống'}
                rarity={g?.star ?? 1}
                sub={SLOT_VI[s]}
                end={spare > 0 ? <small title={`${spare} món trong túi mặc được`}>{spare} trong túi</small> : undefined}
                onClick={() => (setSlot(s), setSel(null), setZone('slots'))}
              />
            );
          })}
        </div>
        <button class="btn" data-testid="gear-best" disabled={best.length === 0 || busy} title={best.length === 0 ? 'Đang mặc bộ tốt nhất từ đồ trong túi' : `Đổi ${best.length} ô`} onClick={() => void wearBest()}>
          {best.length === 0 ? 'Đang mặc bộ tốt nhất' : `Mặc bộ tốt nhất (${best.length} ô)`}
        </button>
      </section>
      <section class="s-list e-picks" data-testid="gear-pick">
        <h3>{SLOT_VI[slot]}</h3>
        <div class="s-rows">
          {list.map((g) => (
            <Row key={g.id} on={g === pick && zone === 'picks'} held={g === pick} testid={`gear-pick-${g.id}`} icon={<GearImg slot={g.slot} star={g.star} />} name={gearLabel(g)} rarity={g.star} sub={lines(g)} end={g === cur ? <small>Đang mặc</small> : undefined} onClick={() => (setSel(g.id), setZone('picks'))} />
          ))}
        </div>
        {list.length === 0 && <p class="s-none">Chưa có {(SLOT_VI[slot] ?? '').toLowerCase()} {star}★. Rèn ở Thợ Rèn Gorun, Thương Phố.</p>}
        {other > 0 && <p class="s-more">Còn {other} món khác sao, {viName(p.name)} không mặc được.</p>}
      </section>
      <aside class="s-detail e-stats">
        <div class="d-scroll">
          <div class="e-hero">
            <PetAnimated species={p.species_id} size={136} />
            <span>
              <b>{viName(p.name)}</b>
              <small>
                Lv {p.level}, {star}★
              </small>
            </span>
          </div>
          <dl class="e-tab" data-testid="gear-preview">
            {stats.map(({ key, now, then }) => (
              <div key={key} class={then > now ? 'up' : then < now ? 'down' : ''}>
                <dt>
                  {iconFor(STAT_ICON[key]!) && <img src={iconFor(STAT_ICON[key]!)!} alt="" />}
                  {GEAR_STAT_VI[key]}
                </dt>
                <dd>{statText(key, now)}</dd>
                <dd class="then">{then !== now ? statText(key, then) : ''}</dd>
              </div>
            ))}
          </dl>
          {tiny.length > 0 && (
            <p class="e-tiny" data-testid="gear-tiny">
              {tiny.join(', ')}: chưa đủ để tròn thêm 1 điểm.
            </p>
          )}
        </div>
        <div class="d-act">
          {pick && pick !== cur && (
            <button class="btn primary" data-primary data-testid={`gear-equip-${pick.id}`} onClick={() => void world.intent('gear.equip', { gear_id: pick.id, pet_id: p.id })}>
              {cur ? 'Đổi sang món này' : 'Mặc'}
            </button>
          )}
          {pick && pick === cur && (
            <button class="btn" data-primary data-testid={`gear-unequip-${pick.id}`} onClick={() => (setSel(pick.id), void world.intent('gear.unequip', { gear_id: pick.id }))}>
              Tháo
            </button>
          )}
        </div>
      </aside>
    </Screen>
  );
}
