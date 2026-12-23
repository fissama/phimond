import { useState } from 'preact/hooks';
import type { Character, Egg, Pet } from '@phimond/protocol';
import type { GameWorld } from '../game/world.ts';
import { RACE_VI, viName } from '../game/content.ts';
import { eggArt, hatchBlock, partyWithout } from '../game/eggs.ts';
import { partyOf } from '../game/party.ts';
import { GradeMedal, PetTags, StarRow } from './Overlays.tsx';
import { PetAnimated, PetPortrait } from './PetArt.tsx';
import { DetailHead, Row } from './Screen.tsx';
import { iconFor } from './skin.ts';
import { sfx } from './sound.ts';
import { useBack } from './useBack.ts';

const speciesOf = (world: GameWorld, p: Pet) => world.content.cat.species[p.species_id] as unknown as { race?: string; star?: number; element?: string } | undefined;
const SOURCE_VI: Record<string, string> = { capture: 'Bắt ngoài đồng', chest: 'Rương Linh Thú' };
const GRADE_ROWS: [string, string][] = [['hp', 'HP'], ['atk', 'Tấn công'], ['mag', 'Phép'], ['def', 'Phòng thủ'], ['spd', 'Tốc độ'], ['status_resistance', 'Kháng']];

export const eggName = (g: Egg) => `Trứng ${viName(g.pet.name)}`;
export const eggIcon = (world: GameWorld, g: Egg) => iconFor(eggArt(speciesOf(world, g.pet)?.race));
const eggStar = (world: GameWorld, g: Egg) => speciesOf(world, g.pet)?.star ?? g.pet.star;

/** Hàng trứng trong túi và trong ổ ấp. */
export function EggRow({ world, g, on, onClick }: { world: GameWorld; g: Egg; on: boolean; onClick: () => void }) {
  const src = eggIcon(world, g);
  const race = speciesOf(world, g.pet)?.race ?? '';
  return (
    <Row
      on={on}
      testid={`egg-${g.id}`}
      icon={src ? <img src={src} alt="" /> : <span class="noicon">?</span>}
      name={eggName(g)}
      rarity={eggStar(world, g)}
      sub={`${RACE_VI[race] ?? race}${g.pet.appraised ? ', đã giám định' : ''}`}
      end={<small>{eggStar(world, g)}★</small>}
      onClick={onClick}
    />
  );
}

/** Phần chi tiết chung: hình, loài, tư chất (sau khi giám định). brief: chỉ đầu mục, nhường chỗ cho việc cần làm. */
export function EggFacts({ world, g, brief }: { world: GameWorld; g: Egg; brief?: boolean }) {
  const star = eggStar(world, g);
  return (
    <>
      <DetailHead src={eggIcon(world, g)} rarity={star} name={<b class={`rn r${star}`}>{eggName(g)}</b>} sub={<PetTags world={world} p={g.pet} text />} />
      {!brief && <EggLines star={star} g={g} />}
    </>
  );
}

function EggLines({ star, g }: { star: number; g: Egg }) {
  const grades = g.pet.appraised ? g.pet.grades : undefined;
  return (
    <>
      <dl class="d-facts">
        <div>
          <dt>Nở ra</dt>
          <dd>{star}★, Lv 1</dd>
        </div>
        <div>
          <dt>Nguồn</dt>
          <dd>{SOURCE_VI[g.source] ?? 'Khác'}</dd>
        </div>
        {!grades && (
          <div>
            <dt>Tư chất</dt>
            <dd data-testid="egg-hidden">Chưa giám định</dd>
          </div>
        )}
      </dl>
      {grades && (
        <dl class="egg-grades" data-testid="egg-grades">
          {GRADE_ROWS.map(([k, label]) => (
            <div key={k}>
              <dt>{label}</dt>
              <dd>
                <GradeMedal g={grades[k]} />
              </dd>
            </div>
          ))}
        </dl>
      )}
    </>
  );
}

/** Trứng đang chọn trong túi: xem, bỏ. Ấp thì tới Ấp Sư Nimu. */
export function EggInBag({ world, g }: { world: GameWorld; g: Egg }) {
  const [drop, setDrop] = useState(false);
  useBack(drop, () => setDrop(false));
  return (
    <>
      <div class="d-scroll">
        <EggFacts world={world} g={g} />
        <p class="d-desc">Ấp ở Ấp Sư Nimu, Phòng thú cưng.</p>
      </div>
      <div class="d-act">
        {drop ? (
          <>
            <p class="d-why">Bỏ trứng là mất hẳn linh thú bên trong.</p>
            <button class="btn danger" data-testid={`egg-discard-confirm-${g.id}`} onClick={() => void world.intent('egg.discard', { egg_id: g.id })}>
              Bỏ trứng
            </button>
            <button class="btn" onClick={() => setDrop(false)}>
              Giữ lại
            </button>
          </>
        ) : (
          <button class="btn quiet" data-testid={`egg-discard-${g.id}`} onClick={() => setDrop(true)}>
            Bỏ
          </button>
        )}
      </div>
    </>
  );
}

/** Ổ ấp của Ấp Sư Nimu: giám định, ấp; đội đủ 3 thì cất bớt ngay tại đây. */
export function Hatchery({ world, ch, cost }: { world: GameWorld; ch: Character; cost: number }) {
  const [sel, setSel] = useState<string | null>(null);
  const [born, setBorn] = useState<string | null>(null);
  const eggs = ch.eggs;
  const cur = eggs.find((g) => g.id === sel) ?? eggs[0];
  const baby = born ? ch.pets.find((p) => p.id === born) : undefined;
  const block = hatchBlock(ch);
  const team = partyOf(ch);
  const hatch = async (g: Egg) => {
    if (!(await world.intent('egg.hatch', { egg_id: g.id }))) return;
    sfx('sparkle');
    setSel(null);
    setBorn(g.pet.id);
  };
  return (
    <>
      <section class="s-list">
        <h3>
          Trứng trong túi ({eggs.length}), đội {team.length}/3
        </h3>
        <div class="s-rows two" data-testid="egg-list">
          {eggs.map((g) => (
            <EggRow key={g.id} world={world} g={g} on={!baby && cur === g} onClick={() => (setSel(g.id), setBorn(null))} />
          ))}
        </div>
        {eggs.length === 0 && <p class="s-none">Chưa có trứng. Bắt linh thú ngoài đồng sẽ được trứng.</p>}
      </section>
      <aside class="s-detail" data-testid="hatch-detail">
        {baby ? (
          <>
            <div class="d-scroll egg-born" data-testid="hatch-born">
              <div class={`egg-stage stage-${speciesOf(world, baby)?.element ?? 'neutral'}`}>
                <PetAnimated key={baby.id} species={baby.species_id} size={132} />
              </div>
              <b class="egg-born-name">{viName(baby.name)} đã nở!</b>
              <StarRow n={baby.star} size={16} />
              <p class="d-desc">Lv {baby.level}, đã vào đội.</p>
            </div>
            <div class="d-act">
              <button class="btn primary" data-primary data-testid="hatch-more" onClick={() => setBorn(null)}>
                {eggs.length ? 'Ấp trứng khác' : 'Xong'}
              </button>
            </div>
          </>
        ) : cur ? (
          <>
            <div class="d-scroll">
              <EggFacts world={world} g={cur} brief={block === 'team'} />
              {block === 'team' && (
                <div class="d-picks" data-testid="hatch-store">
                  <h3>Đội đã đủ 3, cất một con về kho</h3>
                  {team.slice(1).map((p) => (
                    <Row
                      key={p.id}
                      act
                      testid={`hatch-store-${p.id}`}
                      icon={<PetPortrait species={p.species_id} bust size={34} />}
                      name={viName(p.name)}
                      sub={`Lv ${p.level}`}
                      end={<small>Cất</small>}
                      onClick={() => void world.intent('pet.party_set', { pet_ids: partyWithout(ch, p) })}
                    />
                  ))}
                </div>
              )}
            </div>
            <div class="d-act">
              {block === 'storage' && (
                <p class="d-why" data-testid="hatch-why">
                  Kho linh thú đầy {ch.pet_storage.used}/{ch.pet_storage.max}. Thả bớt hoặc dùng Chuồng Mở Rộng.
                </p>
              )}
              <button class="btn primary" data-primary data-testid="hatch-go" disabled={block !== null} onClick={() => void hatch(cur)}>
                Ấp
              </button>
              {!cur.pet.appraised && (
                <button class="btn" data-testid="egg-appraise" disabled={ch.gold < cost} title={ch.gold < cost ? `Cần ${cost} vàng` : 'Xem tư chất trước khi ấp'} onClick={() => void world.intent('egg.appraise', { egg_id: cur.id })}>
                  Giám định, {cost} vàng
                </button>
              )}
            </div>
          </>
        ) : (
          <p />
        )}
      </aside>
    </>
  );
}
