import { useState } from 'preact/hooks';
import type { Character, GearItem, Pet } from '@phimond/protocol';
import type { GameWorld } from '../game/world.ts';
import { viName } from '../game/content.ts';
import { GEAR_SLOTS, SLOT_VI, bagGear, compareLines, enhanceInfo, equippedOf, gearIconId, gearLabel, gearLineText, mergedLineTexts, petStar, previewMain, salvageReturn } from '../game/gear.ts';
import { iconFor } from './skin.ts';

/** P14 — giao diện trang bị: ô đồ ở chi tiết linh thú, thẻ món, bàn rèn của Thợ Rèn Gorun. */

const speciesStar = (world: GameWorld, p: Pet) => (world.content.cat.species[p.species_id] as unknown as { star?: number } | undefined)?.star;
const starOf = (world: GameWorld, p: Pet) => petStar(p, speciesStar(world, p));
const stars = (n: number) => '★'.repeat(Math.max(1, n));

export function GearIcon({ slot, star, big }: { slot: string; star: number; big?: boolean }) {
  const src = iconFor(gearIconId(slot, star));
  return <span class={`bslot r${star}${big ? ' big' : ''}`}>{src ? <img class="icon" src={src} alt="" /> : <span class="noicon">?</span>}</span>;
}

/** Thẻ một món: tên theo màu sao, dòng chính, dòng phụ, nơi đang nằm. */
export function GearCard({ ch, g, world }: { ch: Character; g: GearItem; world: GameWorld }) {
  const owner = g.pet_id ? ch.pets.find((p) => p.id === g.pet_id) : undefined;
  return (
    <div class="gear-card" data-testid={`gear-card-${g.id}`}>
      <div class="bd-head">
        <GearIcon slot={g.slot} star={g.star} big />
        <div>
          <b class={`rn r${g.star}`}>{gearLabel(g)}</b>
          <div class={`rn r${g.star} bd-sub`}>
            {SLOT_VI[g.slot] ?? g.slot} · {g.star}★
          </div>
          <div class="muted gear-only">Chỉ linh thú {g.star}★ mặc được</div>
        </div>
      </div>
      <ul class="gear-lines">
        {mergedLineTexts(g.main).map((t) => (
          <li key={`m${t}`} class="main">
            {t}
          </li>
        ))}
        {g.subs.map((l, i) => (
          <li key={`s${i}`} class="sub">
            {gearLineText(l)}
          </li>
        ))}
      </ul>
      {owner && <div class="muted">Đang mặc: {viName(owner.name)}</div>}
      {g.held_by_mail && <div class="muted">Đang chờ trong hòm thư</div>}
      {!owner && !g.held_by_mail && world.content.cat.gear && <div class="muted">Trong túi · chiếm 1 ô</div>}
    </div>
  );
}

/** Ô trang bị ở màn chi tiết linh thú: 6 ô, bấm ô để xem/tháo/mặc món đúng sao. */
export function PetGear({ world, ch, p }: { world: GameWorld; ch: Character; p: Pet }) {
  const cat = world.content.cat.gear;
  const [slot, setSlot] = useState<string | null>(null);
  if (!cat) return null;
  const worn = equippedOf(ch, p.id);
  const star = starOf(world, p);
  const cur = slot ? worn[slot] : undefined;
  const choices = slot ? bagGear(ch).filter((g) => g.slot === slot).sort((a, b) => Number(b.star === star) - Number(a.star === star) || b.plus - a.plus) : [];
  return (
    <>
      <h3 class="pd-h">Trang bị</h3>
      <div class="gear-slots" data-testid="pet-gear">
        {GEAR_SLOTS.map((s) => {
          const g = worn[s];
          return (
            <button key={s} class={`gear-slot${slot === s ? ' on' : ''}`} data-testid={`gear-slot-${s}`} onClick={() => setSlot(slot === s ? null : s)}>
              {g ? <GearIcon slot={s} star={g.star} /> : <span class="bslot empty" />}
              <span class="gs-name">{g ? `${g.plus > 0 ? `+${g.plus}` : ''}` : ''}</span>
              <span class="gs-slot">{SLOT_VI[s]}</span>
            </button>
          );
        })}
      </div>
      {slot && (
        <div class="gear-pick" data-testid="gear-pick">
          {cur && (
            <>
              <GearCard ch={ch} g={cur} world={world} />
              <div class="bd-actions">
                <button class="btn" data-testid={`gear-unequip-${cur.id}`} onClick={() => void world.intent('gear.unequip', { gear_id: cur.id })}>
                  Tháo
                </button>
              </div>
            </>
          )}
          <div class="muted">{cur ? 'Đổi sang món khác trong túi:' : `Món ${SLOT_VI[slot]} trong túi:`}</div>
          {choices.length === 0 && <p class="muted">Chưa có món nào cho ô này. Rèn ở Thợ Rèn Gorun (Thương Phố).</p>}
          <div class="list">
            {choices.map((g) => (
              <div class="item" key={g.id}>
                <GearIcon slot={g.slot} star={g.star} />
                <div class="grow">
                  <b class={`rn r${g.star}`}>{gearLabel(g)}</b>
                  <div class="muted">{[...mergedLineTexts(g.main), ...g.subs.map(gearLineText)].join(' · ')}</div>
                  {g.star === star && (
                    <div class="gear-cmp" data-testid={`gear-cmp-${g.id}`}>
                      {compareLines(cur, g).join(' · ') || 'Không đổi chỉ số'}
                    </div>
                  )}
                </div>
                <button
                  class="btn small"
                  data-testid={`gear-equip-${g.id}`}
                  disabled={g.star !== star}
                  title={g.star !== star ? `Chỉ linh thú ${g.star}★ mặc được` : undefined}
                  onClick={() => void world.intent('gear.equip', { gear_id: g.id, pet_id: p.id })}
                >
                  {g.star !== star ? `Cần ${g.star}★` : 'Mặc'}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </>
  );
}

/** Thao tác cho món đang chọn trong túi: mặc cho linh thú đúng sao, bỏ. */
export function BagGearActions({ world, ch, g }: { world: GameWorld; ch: Character; g: GearItem }) {
  const [confirm, setConfirm] = useState(false);
  const [pick, setPick] = useState(false);
  const pets = ch.pets.filter((p) => !p.retired && !(p as { held_by_mail?: string }).held_by_mail && starOf(world, p) === g.star);
  return (
    <>
      <div class="bd-actions">
        <button class="btn primary" data-testid={`gear-wear-${g.id}`} disabled={pets.length === 0} title={pets.length === 0 ? `Chưa có linh thú ${g.star}★` : undefined} onClick={() => setPick(!pick)}>
          {pets.length === 0 ? `Cần linh thú ${g.star}★` : 'Mặc cho…'}
        </button>
        {confirm ? (
          <>
            <button class="btn danger" data-testid={`gear-discard-confirm-${g.id}`} onClick={() => (setConfirm(false), void world.intent('gear.discard', { gear_id: g.id }))}>
              Bỏ thật?
            </button>
            <button class="btn" onClick={() => setConfirm(false)}>
              Hủy
            </button>
          </>
        ) : (
          <button class="btn" data-testid={`gear-discard-${g.id}`} onClick={() => setConfirm(true)}>
            Bỏ
          </button>
        )}
      </div>
      {pick && (
        <div class="row wrap" data-testid="gear-wear-pets">
          {pets.map((p) => (
            <button key={p.id} class="btn small" data-testid={`gear-wear-${g.id}-${p.id}`} onClick={() => (setPick(false), void world.intent('gear.equip', { gear_id: g.id, pet_id: p.id }))}>
              {viName(p.name)} Lv {p.level}
            </button>
          ))}
        </div>
      )}
      <p class="muted bd-note">Phân giải đồ ở Thợ Rèn Gorun (Thương Phố) để nhận lại một phần nguyên liệu.</p>
    </>
  );
}

// ------------------------------------------------------------------ Thợ Rèn

function Need({ world, ch, need }: { world: GameWorld; ch: Character; need: Record<string, number> }) {
  return (
    <div class="gear-need">
      {Object.entries(need).map(([id, n]) => {
        const have = ch.inventory[id] ?? 0;
        const icon = iconFor((world.content.cat.items[id] as { icon?: string } | undefined)?.icon ?? id);
        return (
          <span key={id} class={`gn ${have >= n ? 'ok' : 'miss'}`} data-testid={`need-${id}`}>
            {icon && <img class="icon" src={icon} alt="" />}
            {world.content.itemName(id)} {have}/{n}
          </span>
        );
      })}
    </div>
  );
}

export function Forge({ world, ch }: { world: GameWorld; ch: Character }) {
  const cat = world.content.cat.gear;
  const [mode, setMode] = useState<'forge' | 'enhance' | 'salvage'>('forge');
  if (!cat) return <p class="muted">Lò rèn chưa đỏ lửa ở bản này.</p>;
  return (
    <div class="forge" data-testid="forge-panel">
      <div class="seg">
        {(
          [
            ['forge', 'Rèn'],
            ['enhance', 'Cường hoá'],
            ['salvage', 'Phân giải'],
          ] as const
        ).map(([m, label]) => (
          <button key={m} class={`tab ${mode === m ? 'on' : ''}`} data-testid={`forge-mode-${m}`} onClick={() => setMode(m)}>
            {label}
          </button>
        ))}
        <span class="muted">
          Ô túi {ch.bag?.used ?? 0}/{ch.bag?.max ?? 48} · {ch.gold.toLocaleString('vi-VN')} vàng
        </span>
      </div>
      {mode === 'forge' && <ForgeNew world={world} ch={ch} />}
      {mode === 'enhance' && <Enhance world={world} ch={ch} />}
      {mode === 'salvage' && <Salvage world={world} ch={ch} />}
    </div>
  );
}

function ForgeNew({ world, ch }: { world: GameWorld; ch: Character }) {
  const cat = world.content.cat.gear!;
  const [slot, setSlot] = useState<string>('weapon');
  const [star, setStar] = useState(1);
  const [base, setBase] = useState<string>('');
  const st = cat.stars[star - 1]!;
  const bases = bagGear(ch).filter((g) => g.slot === slot && g.star === star - 1);
  const baseG = bases.find((g) => g.id === base);
  const carry = baseG ? Math.floor((baseG.plus * cat.carry_plus_pct) / 100) : 0;
  const lacking = Object.entries(st.forge.materials).some(([id, n]) => (ch.inventory[id] ?? 0) < n) || ch.gold < st.forge.gold;
  const name = cat.names[slot]?.[star - 1] ?? slot;
  return (
    <div class="forge-new">
      <div class="row wrap" role="tablist">
        {cat.slots.map((s) => (
          <button key={s.id} class={`bag-tab${slot === s.id ? ' on' : ''}`} data-testid={`forge-slot-${s.id}`} onClick={() => (setSlot(s.id), setBase(''))}>
            {s.name}
          </button>
        ))}
      </div>
      <div class="row wrap">
        {cat.stars.map((x) => (
          <button key={x.star} class={`bag-tab${star === x.star ? ' on' : ''}`} data-testid={`forge-star-${x.star}`} onClick={() => (setStar(x.star), setBase(''))}>
            {stars(x.star)}
          </button>
        ))}
      </div>
      <div class="forge-out">
        <GearIcon slot={slot} star={star} big />
        <div>
          <b class={`rn r${star}`} data-testid="forge-name">
            {name}
            {carry > 0 ? ` +${carry}` : ''}
          </b>
          <div class="muted">
            {SLOT_VI[slot]} · cho linh thú đúng {star}★ · {mergedLineTexts(previewMain(cat, slot, star, carry)).join(' · ')}
          </div>
          <div class="muted">{st.subs > 0 ? `Thêm ${st.subs} dòng phụ ngẫu nhiên khi rèn.` : 'Không có dòng phụ.'}</div>
        </div>
      </div>
      <Need world={world} ch={ch} need={st.forge.materials} />
      {bases.length > 0 && (
        <div class="forge-base">
          <span class="muted">Phôi (tuỳ chọn, giữ {cat.carry_plus_pct}% cấp cường hoá, phôi mất):</span>
          <select value={base} data-testid="forge-base" onChange={(e) => setBase((e.target as HTMLSelectElement).value)}>
            <option value="">Không dùng phôi</option>
            {bases.map((g) => (
              <option key={g.id} value={g.id}>
                {gearLabel(g)}
              </option>
            ))}
          </select>
        </div>
      )}
      <div class="bd-actions">
        <button
          class="btn primary"
          data-testid="forge-do"
          disabled={lacking}
          onClick={() => void world.intent('gear.forge', base ? { gear_slot: slot, star, gear_id: base } : { gear_slot: slot, star }).then(() => setBase(''))}
        >
          Rèn ({st.forge.gold.toLocaleString('vi-VN')} vàng)
        </button>
      </div>
      <p class="muted">Rèn luôn thành công. Nguyên liệu bậc 1–3 bán ở quầy của Gorun; bậc 4–5 đổi ở Tiệm Tinh Thạch hoặc rơi ở mật thất.</p>
    </div>
  );
}

function Enhance({ world, ch }: { world: GameWorld; ch: Character }) {
  const cat = world.content.cat.gear!;
  const all = (ch.gear ?? []).filter((g) => !g.held_by_mail);
  const [sel, setSel] = useState<string>('');
  const [guard, setGuard] = useState(false);
  const g = all.find((x) => x.id === sel) ?? all[0];
  if (!g) return <p class="muted">Chưa có trang bị nào. Hãy rèn một món trước.</p>;
  const info = enhanceInfo(cat, g);
  const guardId = cat.enhance.guard_item;
  const need: Record<string, number> = info ? { [info.stone]: info.stones } : {};
  const useGuard = !!info?.risky && guard && !!guardId;
  if (useGuard) need[guardId] = 1;
  const lacking = !info || Object.entries(need).some(([id, n]) => (ch.inventory[id] ?? 0) < n) || ch.gold < (info?.gold ?? 0);
  return (
    <div class="forge-enh">
      <div class="gear-list">
        {all.map((x) => (
          <button key={x.id} class={`gear-row${x.id === g.id ? ' on' : ''}`} data-testid={`enh-pick-${x.id}`} onClick={() => setSel(x.id)}>
            <GearIcon slot={x.slot} star={x.star} />
            <span class={`rn r${x.star}`}>{gearLabel(x)}</span>
            {x.pet_id && <span class="muted"> · {viName(ch.pets.find((p) => p.id === x.pet_id)?.name ?? '')}</span>}
          </button>
        ))}
      </div>
      <div class="forge-side">
        <GearCard ch={ch} g={g} world={world} />
        {!info ? (
          <p class="muted">Đã đạt cấp tối đa +{cat.max_plus}.</p>
        ) : (
          <>
            <div class="enh-next" data-testid="enh-next">
              +{g.plus} → +{g.plus + 1} · tỉ lệ <b>{Math.round(info.rateBP / 100)}%</b>
              {(g.fail_streak ?? 0) > 0 && <span class="muted"> (đã cộng {g.fail_streak} lần trượt)</span>}
            </div>
            <div class="muted">Sau khi lên: {mergedLineTexts(previewMain(cat, g.slot, g.star, g.plus + 1)).join(' · ')}</div>
            <div class={`muted ${info.risky ? 'warn' : ''}`}>
              {info.risky ? `Trượt: tụt về +${info.dropTo} (đồ không bao giờ vỡ).` : `Trượt: giữ nguyên +${g.plus}, chỉ mất đá và vàng.`}
            </div>
            <Need world={world} ch={ch} need={need} />
            {info.risky && guardId && (
              <label class="row" data-testid="enh-guard">
                <input type="checkbox" checked={guard} onChange={(e) => setGuard((e.target as HTMLInputElement).checked)} /> Dùng {world.content.itemName(guardId)} (có {ch.inventory[guardId] ?? 0}): trượt không tụt cấp
              </label>
            )}
            <div class="bd-actions">
              <button class="btn primary" data-testid="enh-do" disabled={lacking} onClick={() => void world.intent('gear.enhance', useGuard ? { gear_id: g.id, guard: true } : { gear_id: g.id })}>
                Cường hoá ({info.gold.toLocaleString('vi-VN')} vàng)
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

function Salvage({ world, ch }: { world: GameWorld; ch: Character }) {
  const cat = world.content.cat.gear!;
  const list = bagGear(ch);
  const [confirm, setConfirm] = useState<string | null>(null);
  if (list.length === 0) return <p class="muted">Túi không có trang bị nào để phân giải (đồ đang mặc phải tháo trước).</p>;
  return (
    <div class="list">
      <p class="muted">Phân giải trả lại {cat.salvage_pct}% nguyên liệu rèn (làm tròn xuống). Đá cường hoá đã dùng không được trả lại.</p>
      {list.map((g) => {
        const back = salvageReturn(cat, g);
        return (
          <div class="item" key={g.id}>
            <GearIcon slot={g.slot} star={g.star} />
            <div class="grow">
              <b class={`rn r${g.star}`}>{gearLabel(g)}</b>
              <div class="muted">Nhận lại: {Object.entries(back).map(([id, n]) => `${world.content.itemName(id)} ×${n}`).join(', ') || 'không có'}</div>
            </div>
            {confirm === g.id ? (
              <>
                <button class="btn small danger" data-testid={`salvage-confirm-${g.id}`} onClick={() => (setConfirm(null), void world.intent('gear.salvage', { gear_id: g.id }))}>
                  Phân giải thật?
                </button>
                <button class="btn small" onClick={() => setConfirm(null)}>
                  Hủy
                </button>
              </>
            ) : (
              <button class="btn small" data-testid={`salvage-${g.id}`} onClick={() => setConfirm(g.id)}>
                Phân giải
              </button>
            )}
          </div>
        );
      })}
    </div>
  );
}
