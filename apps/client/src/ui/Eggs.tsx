import { useState } from 'preact/hooks';
import type { Character, Egg, Pet } from '@phimond/protocol';
import type { GameWorld } from '../game/world.ts';
import { RACE_VI, viName } from '../game/content.ts';
import { eggArt, hatchBlock, partyWithout } from '../game/eggs.ts';
import { canSplit, eggOrder, gradeDelta, gradeSummary, levelCap, usablePets } from '../game/fusion.ts';
import { partyOf } from '../game/party.ts';
import { GradeMedal, PetTags, StarRow } from './Overlays.tsx';
import { PetAnimated, PetPortrait } from './PetArt.tsx';
import { itemIcon } from './items.tsx';
import { goOverlay } from '../state/ui.ts';
import { DetailHead, Row } from './Screen.tsx';
import { iconFor } from './skin.ts';
import { sfx } from './sound.ts';
import { useBack } from './useBack.ts';

const speciesOf = (world: GameWorld, p: Pet) => world.content.cat.species[p.species_id] as unknown as { race?: string; star?: number; element?: string } | undefined;
const SOURCE_VI: Record<string, string> = { capture: 'Bắt ngoài đồng', chest: 'Rương Linh Thú', fusion: 'Dung hợp', revert: 'Phù Hoàn Noãn' };
const GRADE_ROWS: [string, string][] = [['hp', 'HP'], ['atk', 'Tấn công'], ['mag', 'Phép'], ['def', 'Phòng thủ'], ['spd', 'Tốc độ'], ['status_resistance', 'Kháng']];

export const eggName = (g: Egg) => `Trứng ${viName(g.pet.name)}${g.pet.plus ? ` +${g.pet.plus}` : ''}`;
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
      sub={`${RACE_VI[race] ?? race}, ${gradeSummary(g.pet) ?? 'chưa giám định'}`}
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
      {!brief && <EggLines star={star} g={g} cap={levelCap(world.content.cat.rules?.level_caps, star, g.pet.plus)} />}
    </>
  );
}

function EggLines({ star, g, cap }: { star: number; g: Egg; cap: number }) {
  const grades = g.pet.appraised ? g.pet.grades : undefined;
  return (
    <>
      <dl class="d-facts">
        <div>
          <dt>Nở ra</dt>
          <dd>{star}★, Lv 1</dd>
        </div>
        <div>
          <dt>Trần cấp</dt>
          <dd>Lv {cap}</dd>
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
  const [tool, setTool] = useState<Tool | null>(null);
  const eggs = [...ch.eggs].sort(eggOrder((p) => speciesOf(world, p)?.star ?? p.star));
  const cur = eggs.find((g) => g.id === sel) ?? eggs[0];
  const baby = born ? ch.pets.find((p) => p.id === born) : undefined;
  const block = hatchBlock(ch);
  const team = partyOf(ch);
  const [busy, setBusy] = useState(false);
  const blind = eggs.filter((g) => !g.pet.appraised);
  const appraiseAll = async () => {
    setBusy(true);
    if (cur) setSel(cur.id); // danh sách xếp lại theo tư chất: vẫn giữ quả đang xem
    for (const g of blind) if (!(await world.intent('egg.appraise', { egg_id: g.id }))) break;
    setBusy(false);
  };
  const hatch = async (g: Egg) => {
    if (busy) return;
    setBusy(true);
    const ok = await world.intent('egg.hatch', { egg_id: g.id });
    setBusy(false);
    if (!ok) return;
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
            <EggRow key={g.id} world={world} g={g} on={!baby && cur === g} onClick={() => (setSel(g.id), setBorn(null), setTool(null))} />
          ))}
        </div>
        {blind.length > 1 && (
          <button class="btn egg-all" data-testid="egg-appraise-all" disabled={busy || ch.gold < cost * blind.length} title={ch.gold < cost * blind.length ? `Cần ${cost * blind.length} vàng` : ''} onClick={() => void appraiseAll()}>
            Giám định cả {blind.length} trứng, {cost * blind.length} vàng
          </button>
        )}
        {eggs.length === 0 && <p class="s-none">Chưa có trứng. Bắt linh thú ngoài đồng sẽ được trứng.</p>}
      </section>
      <aside class="s-detail" data-testid="hatch-detail">
        {baby ? (
          <>
            <div class="d-scroll egg-born" data-testid="hatch-born">
              <div class={`egg-stage stage-${speciesOf(world, baby)?.element ?? 'neutral'}`}>
                <i class="egg-burst" style={{ backgroundImage: `url(${iconFor('hatch-burst') ?? ''})` }} aria-hidden="true" />
                <PetAnimated key={baby.id} species={baby.species_id} size={window.innerHeight < 560 ? 104 : 132} />
              </div>
              <b class="egg-born-name">
                {viName(baby.name)}
                {baby.plus ? ` +${baby.plus}` : ''} đã nở!
              </b>
              <StarRow n={baby.star} size={16} />
              <p class="d-desc">
                Lv {baby.level}, luyện được tới Lv {levelCap(world.content.cat.rules?.level_caps, speciesOf(world, baby)?.star ?? baby.star, baby.plus)}. {team.includes(baby) ? 'Đã vào đội.' : 'Đang trong kho.'}
              </p>
            </div>
            <div class="d-act">
              <button class="btn primary" data-primary data-testid="hatch-more" onClick={() => setBorn(null)}>
                {eggs.length ? 'Ấp trứng khác' : 'Xong'}
              </button>
              {team.length > 1 && team.includes(baby) && (
                <button class="btn" data-testid="hatch-store-born" onClick={() => void world.intent('pet.party_set', { pet_ids: partyWithout(ch, baby) })}>
                  Cất về kho
                </button>
              )}
            </div>
          </>
        ) : cur && (tool || cur.roll?.pending) ? (
          <UseTool key={cur.id + (tool ?? 'all')} world={world} ch={ch} g={cur} tool={cur.roll?.pending ? 'all' : tool!} close={() => setTool(null)} />
        ) : cur ? (
          <>
            <div class="d-scroll">
              <EggFacts world={world} g={cur} brief />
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
              <EggLines star={eggStar(world, cur)} g={cur} cap={levelCap(world.content.cat.rules?.level_caps, eggStar(world, cur), cur.pet.plus)} />
              <EggTools world={world} ch={ch} g={cur} pick={(t) => (setSel(cur.id), setTool(t))} />
            </div>
            <div class="d-act">
              {block === 'storage' && (
                <p class="d-why" data-testid="hatch-why">
                  Kho linh thú đầy {ch.pet_storage.used}/{ch.pet_storage.max}. Thả bớt hoặc dùng Chuồng Mở Rộng.
                </p>
              )}
              <button class="btn primary" data-primary data-testid="hatch-go" disabled={block !== null || busy} onClick={() => void hatch(cur)}>
                Ấp
              </button>
              {!cur.pet.appraised && (
                <button class="btn" data-testid="egg-appraise" disabled={ch.gold < cost} title={ch.gold < cost ? `Cần ${cost} vàng` : 'Xem tư chất trước khi ấp'} onClick={() => (setSel(cur.id), void world.intent('egg.appraise', { egg_id: cur.id }))}>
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

export type NestMode = 'hatch' | 'return';
export const NEST_MODES: [NestMode, string][] = [['hatch', 'Ấp trứng'], ['return', 'Hoàn noãn']];

type Tool = 'all' | 'one' | 'split';
const TOOL_ITEM: Record<Tool, string> = { all: 'grade_reroll', one: 'grade_reroll_one', split: 'egg_split' };
const TOOL_SUB: Record<Tool, string> = { all: 'Rút lại cả sáu tư chất', one: 'Rút lại một tư chất', split: 'Lấy lại hai linh thú bố mẹ' };

/** Vật phẩm dùng được lên trứng đang chọn. Bấm một món thì phần chi tiết chuyển sang UseTool. */
function EggTools({ world, ch, g, pick }: { world: GameWorld; ch: Character; g: Egg; pick: (t: Tool) => void }) {
  const list: Tool[] = [...(g.pet.appraised ? (['all', 'one'] as const) : []), ...(canSplit(ch, g.pet) ? (['split'] as const) : [])];
  if (list.length === 0) return <p class="d-note">Giám định rồi mới tẩy được tư chất.</p>;
  return (
    <div class="d-picks" data-testid="egg-tools">
      <h3>Vật phẩm</h3>
      {list.map((t) => {
        const n = ch.inventory[TOOL_ITEM[t]] ?? 0;
        return (
          <Row
            key={t}
            act
            testid={`egg-tool-${t}`}
            dim={n === 0}
            icon={<img src={itemIcon(world, TOOL_ITEM[t]) ?? ''} alt="" />}
            name={world.content.itemName(TOOL_ITEM[t])}
            sub={n ? TOOL_SUB[t] : 'Bán ở Tiệm Tinh Thạch'}
            end={<small>có {n}</small>}
            onClick={() => n > 0 && pick(t)}
          />
        );
      })}
    </div>
  );
}

/** Đang dùng một vật phẩm lên trứng: chọn chỉ số (Đá Tẩy Đơn) hoặc xem hai bố mẹ sẽ về, rồi xác nhận. */
function UseTool({ world, ch, g, tool, close }: { world: GameWorld; ch: Character; g: Egg; tool: Tool; close: () => void }) {
  const [stat, setStat] = useState('');
  const [busy, setBusy] = useState(false);
  // Kết quả lần tẩy vừa rồi: tẩy nhiều lần liền nhau phải thấy lên hay xuống ngay tại chỗ. Đang chờ chọn thì hiện cả khi mở lại màn.
  const [rolled, setRolled] = useState(false);
  const wait = !!g.roll?.pending;
  const roll = wait || rolled ? g.roll : null;
  const left = ch.inventory[TOOL_ITEM[tool]] ?? 0;
  useBack(!wait, close); // đang chờ chọn: Trở về đóng cả màn, lựa chọn vẫn còn đó
  const label = GRADE_ROWS.find(([k]) => k === stat)?.[1];
  const better = !!roll && GRADE_ROWS.some(([k]) => gradeDelta(roll.old[k], roll.new[k]) > 0);
  const short = (x: string | undefined) => (x === 'Perfect' ? 'P' : x);
  const run = async () => {
    if (busy) return;
    setBusy(true);
    const ok = tool === 'split' ? await world.intent('egg.split', { egg_id: g.id }) : await world.intent('egg.reroll', tool === 'one' ? { egg_id: g.id, stat } : { egg_id: g.id });
    setBusy(false);
    if (ok) sfx('sparkle');
    if (tool === 'split' || !ok) close();
    else setRolled(true);
  };
  const choose = async (fresh: boolean) => {
    if (busy) return;
    setBusy(true);
    await world.intent('egg.reroll_pick', { egg_id: g.id, fresh });
    setBusy(false);
    setRolled(true);
  };
  return (
    <>
      <div class="d-scroll" data-testid="egg-ask">
        <EggFacts world={world} g={g} brief />
        <h3>
          {world.content.itemName(TOOL_ITEM[tool])}, còn {left}
        </h3>
        {tool === 'split' ? (
          g.pet.parents.map((id) => {
            const p = ch.ancestors[id];
            return p && <Row key={id} icon={<PetPortrait species={p.species_id} bust size={34} />} name={`${viName(p.name)}${p.plus ? ` +${p.plus}` : ''}`} rarity={p.star} sub="Về kho như lúc trước khi dung hợp" end={<small>Lv {p.level}</small>} onClick={() => undefined} />;
          })
        ) : (
          <div class="egg-stats" data-testid="egg-stats">
            {GRADE_ROWS.map(([k, name]) => (
              <button key={k} class={`btn${stat === k ? ' on' : ''}`} disabled={tool === 'all' || wait} aria-pressed={stat === k} data-testid={`egg-stat-${k}`} onClick={() => setStat(k)}>
                {name}
                <span class="egg-g">
                  {roll && (wait || better) && gradeDelta(roll.old[k], roll.new[k]) !== 0 && (
                    <small class={gradeDelta(roll.old[k], roll.new[k]) > 0 ? 'good' : 'bad'}>
                      {short(roll.old[k])} {gradeDelta(roll.old[k], roll.new[k]) > 0 ? '▲' : '▼'}
                    </small>
                  )}
                  <GradeMedal g={wait ? roll?.new[k] : g.pet.grades?.[k]} />
                </span>
              </button>
            ))}
          </div>
        )}
      </div>
      {wait ? (
        // Không đặt nút chính: bấm Tẩy hai lần liền tay không được tự chọn hộ. "Giữ bộ cũ" đứng ở chỗ nút Tẩy.
        <div class="d-act pick2" key="pick">
          <p class="d-note" data-testid="egg-ask-why">
            Ra bộ mới như trên, có chỗ lên có chỗ xuống.
          </p>
          <button class="btn" data-testid="egg-keep-old" disabled={busy} onClick={() => void choose(false)}>
            Giữ bộ cũ
          </button>
          <button class="btn" data-testid="egg-take-new" disabled={busy} onClick={() => void choose(true)}>
            Lấy bộ mới
          </button>
        </div>
      ) : (
      <div class="d-act" key="ask">
        <p class={rolled ? 'd-note' : 'd-why'} data-testid="egg-ask-why">
          {roll && !better && (roll.stat ? `Ra ${short(roll.new[roll.stat])}, giữ ${short(roll.old[roll.stat])}. ` : 'Bộ mới không hơn chỗ nào, giữ bộ cũ. ')}
          {tool === 'split' ? 'Mất trứng này. Không hoàn vàng và nguyên liệu.' : left === 0 ? `Hết ${world.content.itemName(TOOL_ITEM[tool])}. Mua ở Tiệm Tinh Thạch.` : tool === 'one' && !stat ? 'Chọn tư chất muốn rút lại.' : tool === 'one' ? `Rút lại ${label}. Ra không hơn thì giữ bậc cũ, vẫn mất đá.` : 'Rút lại cả sáu, rồi chọn lấy bộ mới hoặc giữ bộ cũ.'}
        </p>
        {(left > 0 || !rolled) && <button class="btn danger" data-primary data-testid="egg-ask-ok" disabled={busy || left === 0 || (tool === 'one' && !stat)} onClick={() => void run()}>
          {tool === 'split' ? 'Tách' : rolled ? 'Tẩy tiếp' : 'Tẩy'}
        </button>}
        {left === 0 && (
          <button class="btn" data-testid="egg-buy" onClick={() => goOverlay({ kind: 'menu', page: 'crystal' })}>
            Tới tiệm
          </button>
        )}
        <button class="btn" data-testid="egg-ask-close" onClick={close}>
          {rolled ? 'Xong' : 'Thôi'}
        </button>
      </div>
      )}
    </>
  );
}

/** Phù Hoàn Noãn: đưa linh thú về trứng (để tẩy tư chất, tách, hoặc luyện lại từ đầu). */
export function Return({ world, ch }: { world: GameWorld; ch: Character }) {
  const [sel, setSel] = useState<string | null>(null);
  const [sure, setSure] = useState(false);
  useBack(sure, () => setSure(false));
  const pets = usablePets(ch);
  const cur = pets.find((p) => p.id === sel) ?? pets[0];
  const have = ch.inventory['egg_return'] ?? 0;
  const team = partyOf(ch);
  if (!cur) return <p class="s-none">Chưa có linh thú nào.</p>;
  const why = team.length === 1 && team[0]!.id === cur.id ? 'Đây là linh thú duy nhất trong đội.' : have < 1 ? 'Cần 1 Phù Hoàn Noãn, bán ở Tiệm Tinh Thạch.' : ch.bag.used >= ch.bag.max && have > 1 ? 'Túi đầy, cần 1 ô trống cho trứng.' : null;
  const star = speciesOf(world, cur)?.star ?? cur.star;
  return (
    <>
      <section class="s-list">
        <h3>Phù Hoàn Noãn đang có: {have}</h3>
        <div class="s-rows two" data-testid="return-list">
          {pets.map((p) => (
            <Row key={p.id} on={p === cur} testid={`return-${p.id}`} icon={<PetPortrait species={p.species_id} bust size={34} />} name={`${viName(p.name)}${p.plus ? ` +${p.plus}` : ''}`} rarity={speciesOf(world, p)?.star ?? p.star} sub={team.includes(p) ? 'Trong đội' : 'Trong kho'} end={<small>Lv {p.level}</small>} onClick={() => (setSel(p.id), setSure(false))} />
          ))}
        </div>
      </section>
      <aside class="s-detail" data-testid="return-detail">
        <div class="d-scroll">
          <DetailHead src={eggIcon(world, { id: '', source: '', pet: cur, roll: null })} rarity={star} name={<b class={`rn r${star}`}>Trứng {viName(cur.name)}{cur.plus ? ` +${cur.plus}` : ''}</b>} sub={<PetTags world={world} p={cur} text />} />
          <dl class="d-facts">
            <div>
              <dt>Mất</dt>
              <dd>{cur.level > 1 ? `Lv ${cur.level} về Lv 1` : 'Không mất cấp nào'}</dd>
            </div>
            <div>
              <dt>Giữ</dt>
              <dd>Độ cộng, tư chất, kế thừa, kỹ năng</dd>
            </div>
          </dl>
          <p class="d-desc">Trứng rồi thì tẩy được tư chất{cur.parents.length === 2 ? ', hoặc tách lại thành hai linh thú bố mẹ' : ''}.</p>
        </div>
        <div class="d-act">
          {why && <p class="d-why" data-testid="return-why">{why}</p>}
          {sure && !why ? (
            <>
              <p class="d-why">
                {viName(cur.name)} {cur.level > 1 ? `mất ${cur.level - 1} cấp đã luyện.` : 'sẽ rời đội và kho, nằm trong túi.'}{ch.gear.some((x) => x.pet_id === cur.id) ? ' Trang bị về túi.' : ''}
              </p>
              <button class="btn danger" data-primary data-testid="return-ok" onClick={() => void world.intent('pet.to_egg', { pet_id: cur.id }).then(() => setSure(false))}>
                Trở về trứng
              </button>
              <button class="btn" onClick={() => setSure(false)}>
                Thôi
              </button>
            </>
          ) : (
            <button class="btn primary" data-primary data-testid="return-go" disabled={!!why} onClick={() => setSure(true)}>
              Trở về trứng
            </button>
          )}
        </div>
      </aside>
    </>
  );
}
