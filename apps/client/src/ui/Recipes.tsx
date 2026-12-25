import { useState } from 'preact/hooks';
import type { Character } from '@phimond/protocol';
import type { GameWorld } from '../game/world.ts';
import { ELEMENT_VI, RACE_VI } from '../game/content.ts';
import { RECIPE_TABS, recipeEntries, recipeSources, type RecipeState } from '../game/recipes.ts';
import { fusionCost, parentsReady, type SpeciesInfo } from '../game/fusion.ts';
import { PetPortrait } from './PetArt.tsx';
import { Row, Screen } from './Screen.tsx';
import { iconFor } from './skin.ts';

const STATE_VI: Record<RecipeState, string> = { known: 'Đã học', have: 'Có bản vẽ', none: '' };

/** P20-S04: danh mục công thức — mọi loài có bản vẽ, đã học hay chưa, công thức nâng sao và nơi lấy bản vẽ. */
export function Recipes({ world, ch }: { world: GameWorld; ch: Character }) {
  const cat = world.content.cat;
  const species = cat.species as unknown as Record<string, SpeciesInfo & { element?: string }>;
  const list = (t: string) => recipeEntries(t, cat.items, species, ch);
  // Mở ở nhóm đang có bản vẽ chờ học, không thì nhóm 1★.
  const [tab, setTab] = useState(() => RECIPE_TABS.find((t) => list(t).some((e) => e.state === 'have')) ?? '1');
  const [sel, setSel] = useState<string | null>(null);
  const [todo, setTodo] = useState(false);
  const all = list(tab);
  const rows = todo ? all.filter((e) => e.state !== 'known') : all;
  const cur = rows.find((e) => e.species === sel) ?? rows[0];
  const rule = cat.rules?.fusion;
  const cost = cur && rule ? fusionCost(rule, cur.star, cur.special) : { gold: 0, soul: '', leaf: '' };
  const able = new Set(rows.filter((e) => parentsReady(e.species, ch, species, cat.special_recipes, rule)).map((e) => e.species));
  const src = cur && recipeSources(cur, cat, ch);
  const race = cur ? (RACE_VI[cur.race] ?? cur.race) : '';
  return (
    <Screen
      title="Công thức"
      ch={ch}
      cls="s-recipes"
      tabs={RECIPE_TABS.map((t) => ({ id: t, label: t === 'special' ? 'Thần thú' : `${t}★`, testid: `recipe-tab-${t}`, on: tab === t, onClick: () => (setTab(t), setSel(null)) }))}
      hints={[['↑ ↓', 'Chọn'], ['Q E', 'Đổi nhóm'], ['Enter', 'Học'], ['Esc', 'Lùi lại']]}
      tail={
        <>
          <button class="s-link" data-testid="recipe-filter" aria-pressed={todo} onClick={() => (setTodo(!todo), setSel(null))}>
            {todo ? 'Hiện tất cả' : 'Chỉ chưa học'}
          </button>
          <span data-testid="recipe-count">
            Đã học {all.filter((e) => e.state === 'known').length}/{all.length}
          </span>
        </>
      }
    >
      <section class="s-list">
        <div class="s-rows two" data-testid="recipe-list">
          {rows.map((e) => (
            <Row
              key={e.species}
              on={cur?.species === e.species}
              testid={`recipe-${e.species}`}
              icon={<img class={e.state === 'none' ? 'ghost' : ''} src={iconFor(`bp_race_${e.race}`) ?? ''} alt="" />}
              name={e.name}
              rarity={e.star}
              sub={`Tộc ${RACE_VI[e.race] ?? e.race}${able.has(e.species) ? ', đủ bố mẹ' : ''}`}
              end={e.state === 'none' ? undefined : <small class={`r-${e.state}`}>{STATE_VI[e.state]}</small>}
              onClick={() => setSel(e.species)}
            />
          ))}
        </div>
        {rows.length === 0 && <p class="s-none">Đã học hết công thức nhóm này.</p>}
      </section>
      <aside class="s-detail" data-testid="recipe-detail">
        {cur && src && (
          <>
            <div class="d-scroll" key={cur.species}>
              <div class="d-head">
                <span class={`d-art r${cur.star}`}>
                  <PetPortrait species={cur.species} bust size={84} />
                </span>
                <div>
                  <b class={`rn r${cur.star}`}>{cur.name}</b>
                  <div class="d-sub">
                    {cur.star}★, tộc {race}, hệ {ELEMENT_VI[species[cur.species]?.element ?? ''] ?? '?'}
                  </div>
                </div>
              </div>
              <h3>Cách dung hợp</h3>
              {rule && (
                <dl class="d-facts" data-testid="recipe-formula">
                  {cur.special ? (
                    <div>
                      <dt>Một trong các cặp</dt>
                      <dd class="r-pairs">
                        {cat.special_recipes
                          .filter((r) => r.target === cur.species)
                          .map((r) => (
                            <span key={r.parents.join()}>{r.parents.map((id) => species[id]?.name ?? id).join(' + ')}</span>
                          ))}
                      </dd>
                    </div>
                  ) : (
                    <div>
                      <dt>Linh thú</dt>
                      <dd>{cur.star < 2 ? `${cur.name} và một con 1★ bất kỳ` : `Hai con ${cur.star - 1}★, một con tộc ${race}`}</dd>
                    </div>
                  )}
                  <div>
                    <dt>Cấp</dt>
                    <dd>Cả hai Lv {rule.min_level}+</dd>
                  </div>
                  <div>
                    <dt>Chi phí</dt>
                    <dd>
                      {cost.gold.toLocaleString('vi-VN')} vàng, 1 {world.content.itemName(cost.soul)}
                    </dd>
                  </div>
                  <div>
                    <dt>Nơi làm</dt>
                    <dd>Lão Sư Haru, Phòng thú cưng</dd>
                  </div>
                </dl>
              )}
              <p class="d-note">{cur.star < 2 ? `Bản vẽ 1★ dùng để cường hoá: tăng độ cộng cho ${cur.name}.` : `Bản vẽ này còn dùng để cường hoá ${cur.name} với một con ${cur.star}★ bất kỳ.`}</p>
              {cur.state !== 'known' && (
                <>
                  <h3>Nơi có bản vẽ</h3>
                  <div data-testid="recipe-sources">
                    {src.quests.map((q) => (
                      <p key={q} class="d-desc">Nhiệm vụ: {q}</p>
                    ))}
                    {src.maps.length > 0 && (
                      <>
                        <p class="d-desc">Quái ở các nơi này rơi ngẫu nhiên một bản vẽ {cur.star}★:</p>
                        <ul class="r-maps">
                          {src.maps.map((m) => (
                            <li key={m}>{world.content.mapName(m)}</li>
                          ))}
                        </ul>
                      </>
                    )}
                    {src.event && <p class="d-desc">Chỉ có từ sự kiện, quái không rơi.</p>}
                    {!src.event && src.maps.length === 0 && <p class="d-desc">{src.quests.length ? 'Quái' : 'Chưa có nơi nào. Quái'} rơi bản vẽ {cur.star}★ ở những vùng chưa mở.</p>}
                  </div>
                </>
              )}
            </div>
            <div class="d-act">
              {cur.state === 'have' ? (
                <button class="btn primary" data-primary data-testid="recipe-learn" onClick={() => (setSel(cur.species), void world.intent('item.use', { item_id: cur.item }))}>
                  Học
                </button>
              ) : (
                <p class="d-note">{cur.state === 'known' ? (able.has(cur.species) ? 'Đã học và đã đủ bố mẹ. Tới Lão Sư Haru để dung hợp.' : 'Bạn đã biết công thức này.') : 'Bạn chưa có bản vẽ này.'}</p>
              )}
            </div>
          </>
        )}
      </aside>
    </Screen>
  );
}
