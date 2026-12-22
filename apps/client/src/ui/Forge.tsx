import { useState } from 'preact/hooks';
import { enhanceResult } from '../state/ui.ts';
import type { Character } from '@phimond/protocol';
import type { GameWorld } from '../game/world.ts';
import { viName } from '../game/content.ts';
import { GEAR_SLOTS, SLOT_VI, bagGear, enhanceInfo, gearIconId, gearLabel, mergedLineTexts, previewMain, salvageReturn } from '../game/gear.ts';
import { GearFacts, GearImg } from './GearParts.tsx';
import { itemIcon, num } from './items.tsx';
import { DetailHead, Row } from './Screen.tsx';
import { iconFor } from './skin.ts';
import { useBack } from './useBack.ts';

/** P14 — bàn làm việc của Thợ Rèn Gorun: rèn, cường hoá, phân giải. Nằm trong khung `Screen` của NPC. */
export type ForgeMode = 'forge' | 'enhance' | 'salvage';
export const FORGE_MODES: [ForgeMode, string][] = [
  ['forge', 'Rèn'],
  ['enhance', 'Cường hoá'],
  ['salvage', 'Phân giải'],
];

export function Forge({ world, ch, mode }: { world: GameWorld; ch: Character; mode: ForgeMode }) {
  if (!world.content.cat.gear) return <p class="s-none">Lò rèn chưa đỏ lửa ở bản này.</p>;
  if (mode === 'enhance') return <Enhance world={world} ch={ch} />;
  if (mode === 'salvage') return <Salvage world={world} ch={ch} />;
  return <ForgeNew world={world} ch={ch} />;
}

/** Nguyên liệu cần: icon, tên, đang có / cần; thiếu thì đỏ. */
function Need({ world, ch, need }: { world: GameWorld; ch: Character; need: Record<string, number> }) {
  return (
    <dl class="f-need">
      {Object.entries(need).map(([id, n]) => {
        const have = ch.inventory[id] ?? 0;
        const src = itemIcon(world, id);
        return (
          <div key={id} class={have >= n ? '' : 'miss'} data-testid={`need-${id}`}>
            <dt>
              {src && <img src={src} alt="" />}
              {world.content.itemName(id)}
            </dt>
            <dd>
              <small>có {num(have)}</small>
              {n}
            </dd>
          </div>
        );
      })}
    </dl>
  );
}

/** Giá vàng ghi ngay trên nút, luôn thấy trước khi bấm. */
const Cost = ({ n }: { n: number }) => (
  <span class="price">
    <img src={iconFor('currency-gold') ?? ''} alt="vàng" />
    {num(n)}
  </span>
);
const Short = ({ ch, gold }: { ch: Character; gold: number }) => (ch.gold < gold ? <p class="d-why">Thiếu {num(gold - ch.gold)} vàng.</p> : null);

function ForgeNew({ world, ch }: { world: GameWorld; ch: Character }) {
  const cat = world.content.cat.gear!;
  // Mở ở bậc sao của linh thú đang ra trận: thường là món người chơi cần.
  const mainStar = (world.content.cat.species[ch.pets.find((p) => p.id === ch.active_pet_id)?.species_id ?? ''] as unknown as { star?: number } | undefined)?.star ?? 1;
  const [slot, setSlot] = useState<string>('weapon');
  const [star, setStar] = useState(Math.max(1, Math.min(cat.stars.length, mainStar)));
  const [base, setBase] = useState<string>('');
  const st = cat.stars[star - 1]!;
  const bases = bagGear(ch).filter((g) => g.slot === slot && g.star === star - 1);
  const baseG = bases.find((g) => g.id === base);
  const carry = baseG ? Math.floor((baseG.plus * cat.carry_plus_pct) / 100) : 0;
  const lacking = Object.entries(st.forge.materials).some(([id, n]) => (ch.inventory[id] ?? 0) < n) || ch.gold < st.forge.gold;
  const nameOf = (s: string) => cat.names[s]?.[star - 1] ?? s;
  return (
    <>
      <section class="s-list">
        <div class="f-stars" role="group" aria-label="Bậc sao">
          {cat.stars.map((x) => (
            <button key={x.star} data-nav="row" class={star === x.star ? 'on' : ''} aria-pressed={star === x.star} data-testid={`forge-star-${x.star}`} onClick={() => (setStar(x.star), setBase(''))}>
              {x.star}★
            </button>
          ))}
        </div>
        <div class="s-rows duo">
          {GEAR_SLOTS.map((s) => {
            const own = (ch.gear ?? []).filter((g) => g.slot === s && g.star === star).length;
            return <Row key={s} on={slot === s} testid={`forge-slot-${s}`} icon={<GearImg slot={s} star={star} />} name={nameOf(s)} rarity={star} sub={SLOT_VI[s]} end={own > 0 ? <small>có {own}</small> : undefined} onClick={() => (setSlot(s), setBase(''))} />;
          })}
        </div>
      </section>
      <aside class="s-detail">
        <div class="d-scroll">
          <DetailHead
            src={iconFor(gearIconId(slot, star))}
            rarity={star}
            name={
              <b class={`rn r${star}`} data-testid="forge-name">
                {nameOf(slot)}
                {carry > 0 ? ` +${carry}` : ''}
              </b>
            }
            sub={`${SLOT_VI[slot]} cho linh thú ${star}★`}
          />
          <ul class="d-lines">
            {mergedLineTexts(previewMain(cat, slot, star, carry)).map((t) => (
              <li key={t}>{t}</li>
            ))}
            {st.subs > 0 && <li class="sub">Thêm {st.subs} dòng phụ ngẫu nhiên</li>}
          </ul>
          {bases.length > 0 && (
            <div class="d-picks" data-testid="forge-base">
              <h3>Dùng phôi {star - 1}★</h3>
              <p class="d-note">Giữ {cat.carry_plus_pct}% cấp cường hoá của phôi, phôi sẽ mất.</p>
              <Row on={!base} name="Không dùng phôi" onClick={() => setBase('')} />
              {bases.map((g) => (
                <Row key={g.id} on={g.id === base} icon={<GearImg slot={g.slot} star={g.star} />} name={gearLabel(g)} rarity={g.star} onClick={() => setBase(g.id)} />
              ))}
            </div>
          )}
          <h3>Cần có</h3>
          <Need world={world} ch={ch} need={st.forge.materials} />
          {lacking && <p class="d-note">{star <= 3 ? 'Nguyên liệu bán ở cửa hàng của Gorun và rơi từ quái.' : 'Nguyên liệu bậc này đổi ở Tiệm Tinh Thạch hoặc rơi ở mật thất.'}</p>}
        </div>
        <div class="d-act">
          <Short ch={ch} gold={st.forge.gold} />
          <button class="btn primary" data-primary data-testid="forge-do" disabled={lacking} onClick={() => void world.intent('gear.forge', base ? { gear_slot: slot, star, gear_id: base } : { gear_slot: slot, star }).then(() => setBase(''))}>
            Rèn <Cost n={st.forge.gold} />
          </button>
        </div>
      </aside>
    </>
  );
}

function Enhance({ world, ch }: { world: GameWorld; ch: Character }) {
  const cat = world.content.cat.gear!;
  const all = (ch.gear ?? []).filter((g) => !g.held_by_mail);
  const [sel, setSel] = useState<string>('');
  const [guard, setGuard] = useState(false);
  // Kết quả chỉ hiện cho món vừa đập, từ lúc mở màn này.
  const [since] = useState(enhanceResult.value?.seq ?? 0);
  const [tried, setTried] = useState('');
  const g = all.find((x) => x.id === sel) ?? all[0];
  if (!g) return <p class="s-none">Chưa có trang bị nào. Rèn một món trước.</p>;
  const last = enhanceResult.value;
  const res = last && last.seq > since && tried === g.id ? last : null;
  const info = enhanceInfo(cat, g);
  const guardId = cat.enhance.guard_item;
  const need: Record<string, number> = info ? { [info.stone]: info.stones } : {};
  const useGuard = !!info?.risky && guard && !!guardId;
  if (useGuard) need[guardId] = 1;
  const lacking = !info || Object.entries(need).some(([id, n]) => (ch.inventory[id] ?? 0) < n) || ch.gold < (info?.gold ?? 0);
  const now = mergedLineTexts(g.main);
  const then = mergedLineTexts(previewMain(cat, g.slot, g.star, g.plus + 1));
  const rate = info ? Math.round(info.rateBP / 100) : 0;
  return (
    <>
      <section class="s-list">
        <div class="s-rows">
          {all.map((x) => (
            <Row key={x.id} on={x.id === g.id} testid={`enh-pick-${x.id}`} icon={<GearImg slot={x.slot} star={x.star} />} name={gearLabel(x)} rarity={x.star} sub={x.pet_id ? `${viName(ch.pets.find((p) => p.id === x.pet_id)?.name ?? '')} đang mặc` : `Trong túi, ${mergedLineTexts(x.main)[0] ?? ''}`} end={<small>{x.star}★</small>} onClick={() => setSel(x.id)} />
          ))}
        </div>
      </section>
      <aside class="s-detail">
        <div class="d-scroll">
          {res && <i key={res.seq} class={`f-fx ${res.detail}`} aria-hidden="true" />}
          {!info ? (
            <>
              <GearFacts ch={ch} g={g} />
              <p class="d-note">Đã đạt cấp tối đa +{cat.max_plus}.</p>
            </>
          ) : (
            <div data-testid={`gear-card-${g.id}`}>
              <DetailHead src={iconFor(gearIconId(g.slot, g.star))} rarity={g.star} name={<b class={`rn r${g.star}`}>{gearLabel(g)}</b>} sub={<span data-testid="enh-next">{`+${g.plus} → +${g.plus + 1}`}</span>} />
              <ul class="d-lines cmp">
                {then.map((t, i) => (
                  <li key={t}>
                    <span>{now[i]}</span>
                    <b>{t.replace(/^[^+]*/, '')}</b>
                  </li>
                ))}
              </ul>
              <div class={`f-rate${rate < 50 ? ' low' : ''}`}>
                <div>
                  <span>Thành công</span>
                  <b>{rate}%</b>
                </div>
                <i>
                  <b style={{ width: `${rate}%` }} />
                </i>
                <p>
                  {useGuard ? `Trượt: giữ nguyên +${g.plus} nhờ bảo hộ.` : info.risky ? `Trượt: tụt về +${info.dropTo}, đồ không vỡ.` : `Trượt: giữ nguyên +${g.plus}, mất đá và vàng.`}
                  {(g.fail_streak ?? 0) > 0 && ` Đã cộng tỉ lệ sau ${g.fail_streak} lần trượt.`}
                </p>
              </div>
              <h3>Cần có</h3>
              <Need world={world} ch={ch} need={need} />
              {info.risky && guardId && (
                <label class="f-guard" data-testid="enh-guard">
                  <input type="checkbox" class="sr-only" checked={guard} disabled={(ch.inventory[guardId] ?? 0) < 1} onChange={(e) => setGuard((e.target as HTMLInputElement).checked)} />
                  <i class={`qcheck ${guard ? 'on' : ''}`} aria-hidden="true" />
                  <span>
                    Dùng {world.content.itemName(guardId)} để không tụt cấp <small>(có {ch.inventory[guardId] ?? 0})</small>
                  </span>
                </label>
              )}
            </div>
          )}
        </div>
        {!info && res && (
          <div class="d-act">
            <EnhanceNote key={res.seq} detail={res.detail} plus={res.plus} />
          </div>
        )}
        {info && (
          <div class="d-act">
            {res && <EnhanceNote key={res.seq} detail={res.detail} plus={res.plus} />}
            <Short ch={ch} gold={info.gold} />
            <button class="btn primary" data-primary data-testid="enh-do" disabled={lacking} onClick={() => (setTried(g.id), void world.intent('gear.enhance', useGuard ? { gear_id: g.id, guard: true } : { gear_id: g.id }))}>
              Cường hoá <Cost n={info.gold} />
            </button>
          </div>
        )}
      </aside>
    </>
  );
}

/** Câu kết quả đứng ngay trên nút, giữ tới lần bấm sau. */
function EnhanceNote({ detail, plus }: { detail: string; plus: number }) {
  const text =
    detail === 'success' ? `Thành công: +${plus - 1} lên +${plus}` : detail === 'drop' ? `Trượt: tụt từ +${plus + 1} về +${plus}` : detail === 'guarded' ? `Trượt: bùa bảo hộ giữ +${plus}` : `Trượt: vẫn giữ +${plus}`;
  return (
    <p class={`f-note ${detail}`} data-testid="enh-result" role="status">
      {text}
    </p>
  );
}

function Salvage({ world, ch }: { world: GameWorld; ch: Character }) {
  const cat = world.content.cat.gear!;
  const list = bagGear(ch);
  const [sel, setSel] = useState<string>('');
  const [confirm, setConfirm] = useState(false);
  useBack(confirm, () => setConfirm(false));
  const g = list.find((x) => x.id === sel) ?? list[0];
  if (!g) return <p class="s-none">Túi không có trang bị để phân giải. Đồ đang mặc phải tháo trước.</p>;
  const back = Object.entries(salvageReturn(cat, g));
  return (
    <>
      <section class="s-list">
        <div class="s-rows">
          {list.map((x) => (
            <Row key={x.id} on={x.id === g.id} testid={`salvage-pick-${x.id}`} icon={<GearImg slot={x.slot} star={x.star} />} name={gearLabel(x)} rarity={x.star} sub={`${SLOT_VI[x.slot]}, ${mergedLineTexts(x.main)[0] ?? ''}`} end={<small>{x.star}★</small>} onClick={() => (setSel(x.id), setConfirm(false))} />
          ))}
        </div>
      </section>
      <aside class="s-detail">
        <div class="d-scroll">
          <GearFacts ch={ch} g={g} />
          <h3>Nhận lại</h3>
          <dl class="f-need">
            {back.map(([id, n]) => (
              <div key={id}>
                <dt>
                  {itemIcon(world, id) && <img src={itemIcon(world, id)!} alt="" />}
                  {world.content.itemName(id)}
                </dt>
                <dd>{n}</dd>
              </div>
            ))}
          </dl>
          <p class="d-note">Trả {cat.salvage_pct}% nguyên liệu rèn. Đá cường hoá đã dùng không trả lại.</p>
        </div>
        <div class="d-act">
          {confirm ? (
            <>
              <p class="d-why">{gearLabel(g)} sẽ mất hẳn.</p>
              <button class="btn danger" data-primary data-testid={`salvage-confirm-${g.id}`} onClick={() => (setConfirm(false), void world.intent('gear.salvage', { gear_id: g.id }))}>
                Phân giải
              </button>
              <button class="btn" onClick={() => setConfirm(false)}>
                Giữ lại
              </button>
            </>
          ) : (
            <button class="btn primary" data-primary data-testid={`salvage-${g.id}`} onClick={() => setConfirm(true)}>
              Phân giải
            </button>
          )}
        </div>
      </aside>
    </>
  );
}
