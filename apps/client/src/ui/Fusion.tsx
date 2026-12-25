import { useEffect, useRef, useState } from 'preact/hooks';
import type { Character, Egg, Pet } from '@phimond/protocol';
import type { GameWorld } from '../game/world.ts';
import { viName } from '../game/content.ts';
import { candidates, compareChild, costNeeds, firstFusion, unreadBlueprint, fusionBlock, fusionCost, gradeSummary, inheritPreview, inheritSkills, levelCap, pairFits, plusPreview, raceName, targets, usablePets, type FusionMode, type SpeciesMap } from '../game/fusion.ts';
import { partyOf } from '../game/party.ts';
import { closeOverlay, goOverlay, setErrand } from '../state/ui.ts';
import { EggFacts, eggIcon } from './Eggs.tsx';
import { PetPortrait } from './PetArt.tsx';
import { itemIcon } from './items.tsx';
import { Row } from './Screen.tsx';
import { iconFor } from './skin.ts';
import { sfx } from './sound.ts';
import { useBack } from './useBack.ts';

export const FUSION_MODES: [FusionMode, string][] = [['star', 'Dung hợp'], ['plus', 'Cường hoá'], ['myth', 'Thần thú']];
type Step = 'target' | 'a' | 'b';
/** Lần ghép vừa xong: trứng và loài hai bố mẹ (để diễn cảnh nhập vào nhau). */
type Done = { egg: string; from: [string, string] };
const plusText = (n: number) => (n > 0 ? ` +${n}` : '');

/**
 * P16 — bàn dung hợp của Lão Sư Haru. Bên trái: các ô (loài đích, hai linh thú) rồi danh sách cho ô đang chọn, chọn xong
 * tự sang ô kế. Bên phải: kết quả thấy trước đủ từng phần, chi phí, nút Ghép.
 */
export function Fusion({ world, ch, mode }: { world: GameWorld; ch: Character; mode: FusionMode }) {
  const cat = world.content.cat;
  const species = cat.species as unknown as SpeciesMap;
  const special = cat.special_recipes;
  const f = cat.rules?.fusion;
  const pets = usablePets(ch);
  const goals = mode === 'plus' ? [] : targets(mode, ch.blueprints, species);
  // Lần dung hợp đầu ("Rễ và cành"): Haru chọn sẵn loài ra, linh thú khởi đầu và con vừa tặng; người chơi vẫn đổi được.
  const [guide] = useState(() => (mode === 'star' ? firstFusion(ch, cat.rules) : null));
  const guided = guide && goals.includes(guide.goal) ? guide : null;
  const [goal, setGoal] = useState(guided?.goal ?? '');
  const [aId, setA] = useState(guided?.a ?? '');
  const [bId, setB] = useState(guided?.b ?? '');
  const [step, setStep] = useState<Step>(mode === 'plus' || (guided && !guided.a) ? 'a' : guided && !guided.b ? 'b' : 'target');
  const [leaf, setLeaf] = useState(false);
  const [sure, setSure] = useState(false);
  const [done, setDone] = useState<Done | null>(null);
  useBack(sure, () => setSure(false));
  // Chơi bằng phím: chọn xong thì danh sách đổi và mất tiêu điểm, nên đưa tới chỗ làm tiếp (hàng đầu, hoặc nút chính).
  const byKey = useRef(false);
  useEffect(() => {
    const down = () => (byKey.current = true);
    const point = () => (byKey.current = false);
    window.addEventListener('keydown', down, true);
    window.addEventListener('pointerdown', point, true);
    return () => (window.removeEventListener('keydown', down, true), window.removeEventListener('pointerdown', point, true));
  }, []);
  useEffect(() => {
    if (!byKey.current) return;
    const both = (aId && bId) || done;
    if (!both && document.activeElement?.closest('.scr .s-body')) return;
    (document.querySelector<HTMLElement>(both ? '.s-fuse [data-primary]:not(:disabled)' : '.s-fuse .s-rows [data-nav]') ?? document.querySelector<HTMLElement>('.s-fuse .fu-slot'))?.focus();
  }, [goal, aId, bId, step, sure, done]);
  if (!f) return null;
  const a = pets.find((p) => p.id === aId);
  const b = pets.find((p) => p.id === bId);
  const target = mode === 'plus' ? (a?.species_id ?? '') : goals.includes(goal) ? goal : '';
  const t = species[target];
  const name = (id: string) => viName(species[id]?.name ?? id);
  const egg = done ? ch.eggs.find((g) => g.id === done.egg) : undefined;
  const team = partyOf(ch);
  const ready = (id: string) => pets.some((x) => x.level >= f.min_level && pets.some((y) => y.level >= f.min_level && pairFits(mode, id, x, y, species, special)));
  const at: Step = mode !== 'plus' && !target ? 'target' : step === 'target' && mode === 'plus' ? 'a' : step;
  const list = (slot: 'a' | 'b') => candidates(mode, target, slot, slot === 'a' ? b : a, pets, species, special, ch.blueprints);

  const pickGoal = (id: string) => (setGoal(id), setA(''), setB(''), setSure(false), setDone(null), setStep('a'));
  const pick = (slot: 'a' | 'b', p: Pet) => {
    setSure(false);
    setDone(null);
    const off = (slot === 'a' ? aId : bId) === p.id;
    (slot === 'a' ? setA : setB)(off ? '' : p.id);
    if (off) return;
    // Đổi con chính khi cường hoá: con phụ cũ có thể khác sao.
    if (slot === 'a' && b && !pairFits(mode, mode === 'plus' ? p.species_id : target, p, b, species, special)) setB('');
    if (slot === 'a' && !bId) setStep('b');
    if (slot === 'b' && !aId) setStep('a');
  };

  // Có bản vẽ chưa học trong túi: cho nút đi thẳng tới đó.
  const inBag = mode === 'star' && unreadBlueprint(ch, cat.items);
  if (mode !== 'plus' && goals.length === 0)
    return (
      <section class="s-list fu-empty" data-testid="breed-panel">
        <p class="s-none">{mode === 'myth' ? 'Bạn chưa học bản vẽ thần thú nào. Bản vẽ thần thú có từ sự kiện.' : 'Bạn chưa học bản vẽ 2★ trở lên. Học bản vẽ trong Túi đồ rồi quay lại.'}</p>
        {inBag && (
          <button class="btn primary" data-testid="breed-bag" onClick={() => goOverlay({ kind: 'menu', page: 'bag' })}>
            Mở Túi đồ học bản vẽ
          </button>
        )}
        <button class="btn" data-testid="breed-recipes" onClick={() => goOverlay({ kind: 'menu', page: 'recipes' })}>
          Xem danh mục công thức
        </button>
      </section>
    );

  const slot = (id: Step, label: string, p?: Pet) => {
    const art = id === 'target' ? target : p?.species_id;
    return (
      <button class={`fu-slot${at === id && !egg ? ' on' : ''}${art ? ' full' : ''}`} data-testid={`fuse-slot-${id}`} aria-pressed={at === id} data-nav="cmd" onClick={() => (setStep(id), setDone(null))}>
        <span class="fu-art">{art ? <PetPortrait species={art} bust size={44} /> : <i />}</span>
        <span class="fu-txt">
          <small>{label}</small>
          <b>{id === 'target' ? (target ? name(target) : 'Chọn') : p ? `${viName(p.name)}${plusText(p.plus)}` : 'Chọn'}</b>
          {p && <small class={p.level < f.min_level ? 'bad' : ''}>Lv {p.level}</small>}
          {id === 'target' && t && <small>{t.star}★</small>}
        </span>
      </button>
    );
  };
  const petRow = (slot: 'a' | 'b', p: Pet) => {
    const s = species[p.species_id];
    const cap = levelCap(cat.rules?.level_caps, s?.star ?? p.star, 0);
    return (
      <Row
        act
        key={p.id}
        on={(slot === 'a' ? aId : bId) === p.id}
        testid={`breed-${slot}-${p.id}`}
        icon={<PetPortrait species={p.species_id} bust size={34} />}
        name={`${viName(p.name)}${plusText(p.plus)}`}
        rarity={s?.star ?? p.star}
        dim={p.level < f.min_level}
        sub={[team[0] === p ? 'Ra trận' : team.includes(p) ? 'Dự bị' : '', ch.gear.some((g) => g.pet_id === p.id) ? 'mặc đồ' : '', raceName(s?.race), p.level < f.min_level ? `cần Lv ${f.min_level}` : (gradeSummary(p) ?? 'chưa giám định')].filter(Boolean).join(', ')}
        end={<small class={p.level >= cap ? 'fu-max' : ''}>Lv {p.level}</small>}
        onClick={() => pick(slot, p)}
      />
    );
  };
  const empty = (slot: 'a' | 'b') => {
    if (mode === 'plus') return slot === 'a' ? 'Chưa có linh thú nào mà bạn đã học bản vẽ của loài đó.' : a ? `Chưa có linh thú ${a.star}★ nào khác.` : 'Chọn con chính trước.';
    if (mode === 'myth') return `Trong kho chưa có cặp nào dung hợp ra ${name(target)}. Xem các cặp ở mục Công thức.`;
    return `Cần hai linh thú ${(t?.star ?? 2) - 1}★, ít nhất một con tộc ${raceName(t?.race)}.`;
  };
  const cur = at === 'target' ? [] : list(at);

  return (
    <>
      <section class="s-list" data-testid="breed-panel">
        <div class={`fu-slots${mode === 'plus' ? ' duo' : ''}`}>
          {mode !== 'plus' && slot('target', mode === 'myth' ? 'Thần thú' : 'Loài ra')}
          {slot('a', mode === 'plus' ? 'Con chính, giữ loài' : 'Linh thú 1', a)}
          {slot('b', mode === 'plus' ? 'Con phụ' : 'Linh thú 2', b)}
        </div>
        {guided && !egg && <p class="fu-guide" data-testid="fuse-guide">Haru đã chọn sẵn cho lần đầu: {name(guided.goal)}{guided.a && guided.b ? ', cùng linh thú khởi đầu và con được tặng' : ''}. Xem kết quả rồi bấm Dung hợp.</p>}
        {!egg && <div class="s-rows two" key={at} data-testid={`fuse-list-${at}`}>
          {at === 'target'
            ? [...goals].sort((x, y) => Number(ready(y)) - Number(ready(x))).map((id) => {
                const s = species[id]!;
                const ok = ready(id);
                return <Row act key={id} on={target === id} testid={`breed-target-${id}`} icon={<PetPortrait species={id} bust size={34} />} name={name(id)} rarity={s.star} sub={`${s.star}★, tộc ${raceName(s.race)}`} end={ok ? <small class="r-known">Đủ bố mẹ</small> : undefined} onClick={() => pickGoal(id)} />;
              })
            : cur.map((p) => petRow(at, p))}
        </div>}
        {!egg && at !== 'target' && cur.length === 0 && <p class="s-none">{empty(at)}</p>}
      </section>
      <aside class="s-detail" data-testid="fuse-detail">
        {egg ? (
          <Result key={egg.id} world={world} g={egg} from={done!.from} again={() => (setDone(null), setStep(mode === 'plus' ? 'a' : 'target'))} />
        ) : (
          <Preview {...{ world, ch, mode, target, a, b, leaf, sure, setSure }} toggleLeaf={() => (setLeaf(!leaf), setSure(false))} onDone={(d) => (setA(''), setB(''), setSure(false), setLeaf(false), setStep(mode === 'plus' ? 'a' : 'target'), setDone(d))} />
        )}
      </aside>
    </>
  );
}

/** Hai bố mẹ nhập vào nhau, trứng hiện ra; phần chữ vào sau. Chạy bằng CSS, tắt khi máy đặt giảm chuyển động. */
function Result({ world, g, from, again }: { world: GameWorld; g: Egg; from: [string, string]; again: () => void }) {
  return (
    <>
      <div class="d-scroll fu-done" data-testid="fuse-result">
        <div class="fu-fx" aria-hidden="true">
          <PetPortrait species={from[0]} bust size={72} />
          <PetPortrait species={from[1]} bust size={72} />
          <i />
          <img src={eggIcon(world, g) ?? ''} alt="" />
        </div>
        <EggFacts world={world} g={g} />
        <p class="d-desc">Trứng đã vào túi, ấp ngay trong phòng này.</p>
      </div>
      <div class="d-act">
        <button class="btn primary" data-primary data-testid="fuse-again" onClick={again}>
          Dung hợp tiếp
        </button>
        <button class="btn" data-testid="fuse-to-nest" onClick={() => (closeOverlay(), setErrand('pet_hatch', 'hatch'), setTimeout(() => world.act({ kind: 'npc', id: 'pet_hatch' }), 30))}>
          Tới chỗ ấp
        </button>
      </div>
    </>
  );
}

type PreviewProps = { world: GameWorld; ch: Character; mode: FusionMode; target: string; a?: Pet; b?: Pet; leaf: boolean; toggleLeaf: () => void; sure: boolean; setSure: (v: boolean) => void; onDone: (d: Done | null) => void };
function Preview({ world, ch, mode, target, a, b, leaf, toggleLeaf, sure, setSure, onDone }: PreviewProps) {
  const [busy, setBusy] = useState(false);
  const cat = world.content.cat;
  const species = cat.species as unknown as SpeciesMap;
  const f = cat.rules!.fusion!;
  const t = species[target];
  if (!t) return <p class="s-none">{mode === 'plus' ? 'Cường hoá hai linh thú cùng sao để tăng độ cộng cho con chính. Độ cộng nâng trần cấp.' : 'Chọn loài muốn dung hợp ra.'}</p>;
  const star = t.star ?? 1;
  const myth = t.class === 'special';
  const itemName = (id: string) => world.content.itemName(id);
  const needs = costNeeds(f, star, myth, leaf, ch);
  const leafId = fusionCost(f, star, myth).leaf;
  const block = fusionBlock(f, a, b, needs, ch, itemName);
  const pv = a && b ? plusPreview(f, a, b) : null;
  const base = levelCap(cat.rules?.level_caps, a?.star ?? star, 0);
  const inherit = a && b ? inheritPreview(a, b, species, cat.rules?.level_caps) : null;
  const skills = a && b ? inheritSkills(a, b, t.race ?? '', cat.skills) : [];
  const geared = ch.gear.some((g) => g.pet_id === a?.id || g.pet_id === b?.id);
  const team = partyOf(ch);
  const cmp = a && b ? compareChild(a, b, target, species, cat.rules?.level_caps) : null;
  const lost = [a, b].filter((p): p is Pet => !!p);
  const fighting = lost.filter((p) => team.includes(p));
  const last = usablePets(ch).length <= 2;
  const lack = needs.find((n) => n.have < n.need);
  const crystal = lack && lack.id !== 'gold' && (cat.items[lack.id] as { kind?: string } | undefined)?.kind === 'special_material';
  const go = async () => {
    if (!a || !b || busy) return;
    setBusy(true);
    const had = new Set(ch.eggs.map((g) => g.id));
    const blessing = leaf ? 1 : 0;
    const ok = mode === 'plus' ? await world.intent('breeding.reinforce', { parent_a: a.id, parent_b: b.id, blessing }) : await world.intent('breeding.synthesize', { parent_a: a.id, parent_b: b.id, target_species: target, blessing });
    setBusy(false);
    if (!ok) return setSure(false);
    sfx('sparkle');
    const egg = world.session.character.value?.eggs.find((g) => !had.has(g.id))?.id;
    onDone(egg ? { egg, from: [a.species_id, b.species_id] } : null);
  };
  return (
    <>
      <div class="d-scroll" key={target}>
        <div class="d-head">
          <span class={`d-art r${star}`}>
            <PetPortrait species={target} bust size={84} />
          </span>
          <div>
            <b class={`rn r${star}`}>
              {viName(t.name ?? target)}
              {pv && plusText(pv.total)}
            </b>
            <div class="d-sub">
              Trứng {star}★, tộc {raceName(t.race)}
            </div>
          </div>
        </div>
        {pv && a && b && (
          <dl class="d-facts" data-testid="fuse-preview">
            <div>
              <dt>Độ cộng</dt>
              <dd data-testid="fuse-plus">
                +{pv.a} +{pv.b} +{pv.bonus} = +{pv.total}
              </dd>
            </div>
            {pv.lost > 0 && <p class="d-why" data-testid="fuse-lost">Vượt trần +{f.plus_max}: dư {pv.lost}, sẽ mất.</p>}
            {pv.bonus < pv.best && (
              <p class="d-note" data-testid="fuse-best">
                Thưởng luyện cấp đang là +{pv.bonus}. Luyện cả hai tới Lv {base} thì được +{pv.best}.
              </p>
            )}
            <div>
              <dt>Trần cấp</dt>
              <dd data-testid="fuse-cap">Lv {levelCap(cat.rules?.level_caps, star, pv.total)}</dd>
            </div>
            <div class="fu-inh">
              <dt>Chỉ số kế thừa</dt>
              <dd data-testid="fuse-inherit">{inherit === null ? 'Giám định cả hai để xem' : inherit.length ? inherit.map((x) => `${x.label} +${x.add}`).join(', ') : 'Không có'}</dd>
            </div>
            {Math.min(a.level, b.level) <= 20 && <p class="d-note">Có con mới Lv 20 nên lần này không thêm chỉ số kế thừa.</p>}
            {cmp && (
              <div data-testid="fuse-compare">
                <dt>Luyện lại tới Lv {cmp.level}</dt>
                <dd class="fu-cmp">
                  {cmp.rows.map((r) => (
                    <span key={r.label}>
                      {r.label} {r.then} <em class={r.then > r.now ? 'good' : r.then < r.now ? 'bad' : ''}>({r.then >= r.now ? '+' : ''}{r.then - r.now})</em>
                    </span>
                  ))}
                  <small>so với {viName(cmp.than)}, tư chất B</small>
                </dd>
              </div>
            )}
            <div>
              <dt>Kỹ năng học được</dt>
              <dd>{skills.length ? skills.map((id) => (cat.skills[id] as { name?: string } | undefined)?.name ?? id).join(', ') : 'Không có'}</dd>
            </div>
          </dl>
        )}
        <h3>Chi phí</h3>
        <div class="fu-cost" data-testid="breed-checks">
          {needs.slice(0, 2).map((n) => (
            <span key={n.id} class={n.have < n.need ? 'bad' : ''} title={n.id === 'gold' ? 'Vàng' : itemName(n.id)}>
              <img src={(n.id === 'gold' ? iconFor('currency-gold') : itemIcon(world, n.id)) ?? ''} alt="" />
              {n.id === 'gold' ? `${n.need.toLocaleString('vi-VN')} vàng` : `${itemName(n.id)} (có ${n.have})`}
            </span>
          ))}
          <button class={`fu-leaf${leaf ? ' on' : ''}`} role="checkbox" aria-checked={leaf} data-testid="fuse-leaf" data-nav="cmd" onClick={toggleLeaf}>
            <i class={`qcheck${leaf ? ' on' : ''}`} aria-hidden="true" />
            <img src={itemIcon(world, leafId) ?? ''} alt="" />
            <span>
              {itemName(leafId)} (có {ch.inventory[leafId] ?? 0})<small>Mọi tư chất từ bậc {f.leaf_min_grade} trở lên</small>
            </span>
          </button>
        </div>
      </div>
      <div class="d-act">
        {sure && !block && a && b ? (
          <>
            <p class="d-why" data-testid="breed-confirm">
              {viName(a.name)} và {viName(b.name)} sẽ mất, đổi lấy một trứng nở ra Lv 1.
              {fighting.length > 0 ? ` ${fighting.map((p) => viName(p.name)).join(' và ')} đang trong đội.` : ''}
              {last ? ' Bạn sẽ không còn linh thú nào cho tới khi ấp trứng.' : ''}
              {geared ? ' Trang bị của chúng về túi.' : ''}
            </p>
            <button class="btn danger" data-primary data-testid="breed-ok" disabled={busy} onClick={() => void go()}>
              Dung hợp
            </button>
            <button class="btn" onClick={() => setSure(false)}>
              Thôi
            </button>
          </>
        ) : (
          <>
            {block && a && b && (
              <p class="d-why" data-testid="fuse-block">
                {block}
                {lack && lack.id !== 'gold' && (crystal ? ' Bán ở Tiệm Tinh Thạch.' : ' Bán ở quầy ngay trong phòng này.')}
              </p>
            )}
            {crystal && a && b && (
              <button class="btn" data-testid="fuse-buy" onClick={() => goOverlay({ kind: 'menu', page: 'crystal' })}>
                Tới tiệm
              </button>
            )}
            <button class="btn primary" data-primary data-testid="breed-go" disabled={!!block} onClick={() => setSure(true)}>
              {!a || !b ? 'Chọn đủ hai linh thú' : mode === 'plus' ? 'Cường hoá' : 'Dung hợp'}
            </button>
          </>
        )}
      </div>
    </>
  );
}
