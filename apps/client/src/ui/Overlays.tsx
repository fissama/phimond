import { useEffect, useRef, useState } from 'preact/hooks';
import type { Character, Pet } from '@phimond/protocol';
import type { GameWorld } from '../game/world.ts';
import { currentMap } from '../game/world.ts';
import { ELEMENT_VI, RACE_VI, ROLE_LABEL, ROLE_NOT_OPEN, STARTERS, viName } from '../game/content.ts';
import { asset, hd2dUrl } from '../render/assets.ts';
import { PRESETS, settings, settingsVolatile, updateSettings, type Quality } from '../state/settings.ts';
import { closeOverlay, mailUnclaimed, overlay, type Overlay } from '../state/ui.ts';
import { session } from '../state/app.ts';
import type { MailItem } from '../net/session.ts';
import { PetAnimated, PetPortrait } from './PetArt.tsx';
import { UkBar } from './UkBar.tsx';
import { petXPNeed } from '../game/xp.ts';
import { iconFor } from './skin.ts';
import { sfx, typeTick } from './sound.ts';
import { MAX_PARTY, partyOf } from '../game/party.ts';
import { npcLabel, questHint, questViews, type QuestDef, type QuestView } from '../game/quests.ts';
import { useSignal } from '@preact/signals';
import { PetGear } from './GearParts.tsx';
import { Equip } from './Equip.tsx';
import { FORGE_MODES, Forge, type ForgeMode } from './Forge.tsx';
import { CrystalShop, ShopTrade, type ShopMode } from './Shop.tsx';
import { Bag } from './Bag.tsx';
import { MainMenu } from './MainMenu.tsx';
import { Screen, type ScreenTab } from './Screen.tsx';
import { itemDef, itemIcon } from './items.tsx';
import { childGeneration, lineage, synthChecks, usablePets, type RecipeDef, type SpeciesInfo } from '../game/breeding.ts';

type Rules = { heal_cost?: number; learn_cost?: number; appraisal_cost?: number };

export function Overlays({ world, ch }: { world: GameWorld; ch: Character }) {
  const o = overlay.value;
  const npcTab = useSignal<string | null>(null);
  // HDP E2: mở bảng một tiếng, đóng bảng một tiếng khác (trước đây đóng im lặng).
  const was = useRef(o.kind);
  useEffect(() => {
    if (o.kind !== 'none') sfx('open');
    else if (was.current !== 'none') sfx('close');
    was.current = o.kind;
  }, [o.kind]);
  if (o.kind === 'none') return null;
  // P03 UXR-0: mỗi loại bảng dùng đúng khung đã duyệt (túi da, quầy gỗ, bảng pet, sổ nhiệm vụ…); thay quyết định
  // "một khung cho mọi bảng" của P1. Hội thoại NPC ở đáy vẫn dùng khung hội thoại.
  const skin = skinFor(o, npcTab.value);
  // Hội thoại NPC mở bằng khung thấp ở đáy (cảnh vẫn nhìn thấy); chọn một dịch vụ thì mở bảng giữa như mọi bảng khác.
  const bottom = o.kind === 'npc' && npcTab.value === null;
  // Màn quản lý phủ hết khung hình (Screen.tsx): túi, trang bị, menu, tiệm Tinh Thạch, cửa hàng và lò rèn của NPC.
  const full = (o.kind === 'menu' && FULL_PAGES.has(o.page)) || (o.kind === 'npc' && FULL_ROLES.has(npcTab.value ?? ''));
  const body = (
    <>
      {o.kind === 'menu' && <Menu o={o} world={world} ch={ch} />}
      {o.kind === 'npc' && <NpcDialog key={o.npcId} npcId={o.npcId} line={o.line} world={world} ch={ch} onTab={(t) => (npcTab.value = t)} />}
      {o.kind === 'pedestal' && <PedestalConfirm index={o.index} world={world} />}
      {o.kind === 'pillar' && <PillarMenu world={world} ch={ch} />}
    </>
  );
  return (
    <div class={`scrim ${bottom ? 'bottom' : full ? 'full' : ''}`} data-testid="overlay" onPointerDown={(e) => !bottom && e.target === e.currentTarget && closeOverlay()}>
      {/* Cùng một nút bọc cho cả hai kiểu để trạng thái của bảng NPC không mất khi đổi từ hội thoại sang cửa hàng. */}
      <div class={full ? 'scr-host' : `dialog skin-${skin} ${bottom ? 'bottom' : ''}`} role={full ? undefined : 'dialog'}>
        {!bottom && !full && <button class="btn-close" aria-label="Đóng" data-testid="overlay-close" style={{ position: 'absolute', top: 2, right: 2, zIndex: 2 }} onClick={closeOverlay} />}
        {body}
      </div>
    </div>
  );
}

const FULL_PAGES = new Set(['root', 'bag', 'gear', 'crystal']);
const FULL_ROLES = new Set(['shop', 'forge']);

/** Khung (skin) theo loại bảng — xem PANELS trong skin.ts. */
function skinFor(o: ReturnType<() => typeof overlay.value>, npcTab: string | null): string {
  if (o.kind === 'menu') return ({ pets: 'pets', quests: 'quest', settings: 'settings' } as Record<string, string>)[o.page] ?? 'large';
  if (o.kind === 'npc') return npcTab === 'learn' ? 'learn' : npcTab ? 'large' : 'dialogue';
  return 'confirm';
}

// ------------------------------------------------------------------ Menu
function Menu({ o, world, ch }: { o: Extract<Overlay, { kind: 'menu' }>; world: GameWorld; ch: Character }) {
  if (o.page === 'pets') return <Pets world={world} ch={ch} />;
  if (o.page === 'gear') return <Equip key={`${o.pet ?? ''}${o.slot ?? ''}`} world={world} ch={ch} petId={o.pet} slot={o.slot} from={o.from} />;
  if (o.page === 'bag') return <Bag world={world} ch={ch} />;
  if (o.page === 'quests') return <Quests world={world} ch={ch} />;
  if (o.page === 'mail') return <Mailbox world={world} ch={ch} />;
  if (o.page === 'crystal') return <CrystalShop world={world} ch={ch} />;
  if (o.page === 'settings') return <Settings />;
  return <MainMenu world={world} ch={ch} />;
}

/** Nút quay về trang trước trong menu (nút X luôn đóng hẳn). */
function Back({ to, label }: { to: 'bag' | 'root'; label: string }) {
  return (
    <div class="row">
      <button class="btn" data-testid="overlay-back" onClick={() => (overlay.value = { kind: 'menu', page: to })}>
        ← {label}
      </button>
    </div>
  );
}

const GENDER_VI: Record<string, string> = { male: '♂ Đực', female: '♀ Cái' };
const speciesOf = (world: GameWorld, p: Pet) => world.content.cat.species[p.species_id] as unknown as { element?: string; race?: string; star?: number } | undefined;

/** P03 S01b: icon hệ + tộc + giới tính, gọn trên một dòng (chữ đầy đủ ở tooltip). */
function PetTags({ world, p, text = false }: { world: GameWorld; p: Pet; text?: boolean }) {
  const sp = speciesOf(world, p);
  const el = sp?.element;
  const race = sp?.race;
  const elIcon = el ? iconFor(`element_${el}`) : null;
  const raceIcon = race ? iconFor(`race_${race}`) : null;
  return (
    <span class="ptags">
      {el && (
        <span title={`Hệ ${ELEMENT_VI[el] ?? el}`}>
          {elIcon ? <img src={elIcon} alt="" /> : null}
          {(text || !elIcon) && `Hệ ${ELEMENT_VI[el] ?? el}`}
        </span>
      )}
      {race && (
        <span title={`Tộc ${RACE_VI[race] ?? race}`}>
          {raceIcon ? <img src={raceIcon} alt="" /> : null}
          {(text || !raceIcon) && (RACE_VI[race] ?? race)}
        </span>
      )}
      {p.gender && (
        <span class={`g-${p.gender}`} title={GENDER_VI[p.gender] ?? p.gender}>
          {text ? GENDER_VI[p.gender] ?? p.gender : p.gender === 'male' ? '♂' : p.gender === 'female' ? '♀' : ''}
        </span>
      )}
    </span>
  );
}

/** Thanh có nhãn và số (người chơi đọc được ngay, không cần rê chuột). */
function NumBar({ kind, k, v, max, text, testId }: { kind: 'hp' | 'mp' | 'xp'; k: string; v: number; max: number; text?: string; testId?: string }) {
  return (
    <span class="nbar">
      <em>{k}</em>
      <UkBar kind={kind} v={v} max={max} label={k} testId={testId} />
      <b>{text ?? `${Math.floor(v)}/${max}`}</b>
    </span>
  );
}

/** Thẻ đội hình (vị trí 1 lớn hơn, có huy hiệu Ra trận). Bấm thẻ mở chi tiết. */
function PartyCard({ world, p, i, n, onOpen, onMove, onRemove }: { world: GameWorld; p: Pet; i: number; n: number; onOpen: () => void; onMove: (d: -1 | 1) => void; onRemove: () => void }) {
  const cap = p.level >= levelCapOf(world, p);
  return (
    <div class={`pcard ${i === 0 ? 'main' : ''}`} data-testid={`party-card-${p.id}`}>
      <span class={`party-role ${i === 0 ? 'main' : ''}`} title={i === 0 ? 'Linh thú ra trận khi gặp quái' : 'Dự bị: mang theo, không ra trận'}>
        {i === 0 ? 'Ra trận' : 'Dự bị'}
      </span>
      <button class="pcard-open" data-testid={`pet-detail-${p.id}`} aria-label={`Chi tiết ${viName(p.name)}`} onClick={onOpen}>
        <span class={`pcard-art stage-${speciesOf(world, p)?.element ?? 'neutral'}`}>
          <PetPortrait species={p.species_id} bust size={i === 0 ? 64 : 52} />
          <em class="pcard-lv">Lv {p.level}</em>
        </span>
        <span class="pcard-info">
          <b class="pname">{viName(p.name)}</b>
          <span class="pcard-sub">
            <StarRow n={p.star ?? 1} size={12} />
            <PetTags world={world} p={p} />
          </span>
          <NumBar kind="hp" k="HP" v={p.hp} max={p.max_hp} testId={`prow-hp-${p.id}`} />
          <NumBar kind="xp" k="EXP" v={cap ? 1 : p.xp ?? 0} max={cap ? 1 : petXPNeed(world.content.cat, p.species_id, p.level)} text={cap ? 'Tối đa' : undefined} />
        </span>
      </button>
      <div class="pcard-act">
        <button class="btn small ico" data-testid={`party-up-${p.id}`} disabled={i === 0} aria-label="Đưa lên trước" title="Đưa lên trước" onClick={() => onMove(-1)}>
          ▲
        </button>
        <button class="btn small ico" data-testid={`party-down-${p.id}`} disabled={i === n - 1} aria-label="Đưa xuống sau" title="Đưa xuống sau" onClick={() => onMove(1)}>
          ▼
        </button>
        <button class="btn small" data-testid={`party-remove-${p.id}`} disabled={n <= 1} title="Cất về kho" onClick={onRemove}>
          Cất
        </button>
      </div>
    </div>
  );
}

function Pets({ world, ch }: { world: GameWorld; ch: Character }) {
  const pets = ch.pets.filter((p) => !p.retired && !(p as { held_by_mail?: string }).held_by_mail);
  const party = partyOf(ch);
  const reserve = pets.filter((p) => !party.includes(p));
  const o = overlay.value;
  const [sel, setSel] = useState<string | null>(o.kind === 'menu' && o.pet ? o.pet : null);
  const p = pets.find((x) => x.id === sel);
  if (p) return <PetDetail world={world} ch={ch} p={p} onBack={() => setSel(null)} />;
  const setParty = (list: Pet[]) => void world.intent('pet.party_set', { pet_ids: list.map((x) => x.id) });
  const move = (i: number, d: -1 | 1) => {
    const next = party.slice();
    [next[i], next[i + d]] = [next[i + d]!, next[i]!];
    setParty(next);
  };
  const store = ch.pet_storage;
  const full = store.max > 0 && store.used >= store.max;
  return (
    <>
      <h2>Linh thú</h2>
      <div class="pets-top">
        {store.max > 0 && (
          <span class={`chip ${full ? 'warn' : ''}`} data-testid="pet-storage" title={full ? 'Kho đầy: không nhận thêm linh thú. Thả bớt hoặc dùng Chuồng Mở Rộng (Tiệm Tinh Thạch).' : 'Số linh thú đang giữ / sức chứa kho'}>
            Kho {store.used}/{store.max}
          </span>
        )}
      </div>
      {pets.length === 0 && <p class="muted">Bạn chưa có linh thú. Hãy chọn một bệ đá ở Triệu Linh Điện.</p>}
      {party.length > 0 && (
        <>
          <h3 class="pd-h" title="Chỉ con ở vị trí đầu ra trận; con dự bị đi theo nhưng không chiến đấu.">
            Đội hình {party.length}/{MAX_PARTY}
          </h3>
          <div class="pcards" data-testid="party-list">
            {party.map((x, i) => (
              <PartyCard key={x.id} world={world} p={x} i={i} n={party.length} onOpen={() => setSel(x.id)} onMove={(d) => move(i, d)} onRemove={() => setParty(party.filter((y) => y !== x))} />
            ))}
            {Array.from({ length: MAX_PARTY - party.length }, (_, k) => (
              <div key={`e${k}`} class="pcard empty">
                <span>Vị trí trống</span>
                <small class="muted">{reserve.length ? 'Chọn "Vào đội" ở kho bên dưới' : 'Bắt thêm linh thú ngoài đồng'}</small>
              </div>
            ))}
          </div>
        </>
      )}
      {reserve.length > 0 && (
        <>
          <h3 class="pd-h">Trong kho ({reserve.length})</h3>
          <div class="pstore" data-testid="pet-store">
            {reserve.map((x) => (
              <div key={x.id} class="psrow">
                <button class="psrow-open" data-testid={`pet-detail-${x.id}`} onClick={() => setSel(x.id)}>
                  <span class={`psrow-art stage-${speciesOf(world, x)?.element ?? 'neutral'}`}>
                    <PetPortrait species={x.species_id} bust size={40} />
                  </span>
                  <span class="psrow-info">
                    <b class="pname">{viName(x.name)}</b>
                    <span class="pcard-sub">
                      <em>Lv {x.level}</em>
                      <StarRow n={x.star ?? 1} size={11} />
                      <PetTags world={world} p={x} />
                    </span>
                  </span>
                </button>
                <button class="btn small" data-testid={`party-add-${x.id}`} disabled={party.length >= MAX_PARTY} title={party.length >= MAX_PARTY ? 'Đội đã đủ 3. Cất bớt một con trước.' : 'Đưa vào đội hình'} onClick={() => setParty([...party, x])}>
                  Vào đội
                </button>
              </div>
            ))}
          </div>
        </>
      )}
    </>
  );
}

/** P03 UXR-4: dòng chỉ số có icon pixel. */
function StatLine({ ic, k, v, g }: { ic: string; k: string; v: preact.ComponentChildren; g?: preact.ComponentChildren }) {
  const src = iconFor(ic);
  return (
    <div class="pd-stat">
      {src ? <img src={src} alt="" /> : <i />}
      <em>{k}</em>
      <b>{v}</b>
      {g}
    </div>
  );
}

/** Hàng sao bằng sprite (stars_N), rơi về ký tự ★ nếu thiếu ảnh. */
export function StarRow({ n, size = 22 }: { n: number; size?: number }) {
  const k = Math.min(5, Math.max(1, n));
  const src = iconFor(`stars_${k}`);
  if (!src) return <span class="stars-txt">{'★'.repeat(k)}</span>;
  return <img class="star-row" src={src} alt={`${k} sao`} style={{ width: size * 4, height: size * 4, margin: `-${size * 1.1}px 0` }} />;
}

const MEDAL_TIER: Record<string, string> = { D: 'low', C: 'low', B: 'mid', A: 'mid', S: 'high', SS: 'high', Perfect: 'perfect' };

/** Màn chi tiết linh thú: sân khấu theo hệ, chỉ số + bậc, kỹ năng, trang bị, thao tác. */
function PetDetail({ world, ch, p, onBack }: { world: GameWorld; ch: Character; p: Pet; onBack: () => void }) {
  const sp = speciesOf(world, p);
  const x = p as unknown as Record<string, number | Record<string, number> | undefined>;
  const stat = (k: string) => (typeof x[k] === 'number' ? Math.round(x[k] as number) : '—');
  // P14: phần cộng trang bị (chỉ số vĩnh viễn + phần đồ), giống "186 +12" của P03.
  const gs = p.gear?.stats ?? {};
  const plus = (k: string, key: string) => {
    const base = typeof x[k] === 'number' ? Math.round(x[k] as number) : 0;
    const d = (gs[key] ?? base) - base;
    return d > 0 ? <small class="gear-plus"> +{d}</small> : null;
  };
  const grades = p.grades as Record<string, string> | undefined;
  const grade = (k: string) => {
    const g = p.appraised ? grades?.[k] : undefined;
    return g ? (
      <span class={`medal ${MEDAL_TIER[g] ?? 'low'} grade g-${g}`} title={`Bậc tăng trưởng ${g}`}>
        {g === 'Perfect' ? 'P' : g}
      </span>
    ) : null;
  };
  const party = partyOf(ch);
  const inParty = party.includes(p);
  const isMain = party[0] === p;
  const setParty = (list: Pet[]) => void world.intent('pet.party_set', { pet_ids: list.map((y) => y.id) });
  const [mode, setMode] = useState<'none' | 'rename' | 'release'>('none');
  const [name, setName] = useState(viName(p.name));
  const cards = ch.inventory['rename_pet'] ?? 0;
  const cap = p.level >= levelCapOf(world, p);
  const small = typeof window !== 'undefined' && window.innerWidth <= 520;
  const rules = (world.content.cat as unknown as { rules?: Rules }).rules;
  const elem = sp?.element ?? 'neutral';
  return (
    <>
      <h2>{viName(p.name)}</h2>
      <div class="pet-detail">
        <div class="pd-art">
          <div class="pd-card" data-testid="pet-card">
            <div class={`pd-win stage-${elem}`}>
              <PetAnimated species={p.species_id} size={small ? 112 : 150} />
            </div>
            <div class="pd-plate">
              <b>Lv {p.level}</b>
              {(p.strengthening ?? 0) > 0 && <em>+{p.strengthening}</em>}
            </div>
            <span class={`pd-main ${inParty ? '' : 'home'}`} data-testid="pet-role">
              {isMain ? 'Ra trận' : inParty ? 'Dự bị' : 'Trong kho'}
            </span>
          </div>
          <StarRow n={p.star ?? 1} />
        </div>
        <div class="pd-right">
          <div class="pd-id" data-testid="pet-identity">
            <PetTags world={world} p={p} text />
            {p.appraised ? (
              <span class="ok">✓ Đã giám định</span>
            ) : (
              <span class="muted" title={`Giám định ở Lão Sư Thuần Linh Haru (Phòng thú cưng) · ${rules?.appraisal_cost ?? 5} vàng`}>
                Chưa giám định
              </span>
            )}
          </div>
          <div class={`pd-stats ${p.appraised ? 'graded' : ''}`}>
            <StatLine ic="stat_hp" k="HP" v={<>{p.hp}/{p.max_hp}</>} g={grade('hp')} />
            <StatLine ic="stat_mp" k="MP" v={<>{p.mp}/{p.max_mp}</>} />
            <StatLine ic="stat_attack" k="Tấn công" v={<>{stat('attack')}{plus('attack', 'atk')}</>} g={grade('atk')} />
            <StatLine ic="stat_magic" k="Phép" v={<>{stat('magic')}{plus('magic', 'mag')}</>} g={grade('mag')} />
            <StatLine ic="stat_defense" k="Phòng thủ" v={<>{stat('defense')}{plus('defense', 'def')}</>} g={grade('def')} />
            <StatLine ic="stat_speed" k="Tốc độ" v={<>{stat('speed')}{plus('speed', 'spd')}</>} g={grade('spd')} />
            <StatLine ic="stat_resistance" k="Kháng trạng thái" v={<>{stat('status_resistance')}{plus('status_resistance', 'status_resistance')}</>} g={grade('status_resistance')} />
          </div>
          <div class="pd-exp" data-testid="pet-exp">
            <NumBar kind="xp" k="EXP" v={cap ? 1 : p.xp ?? 0} max={cap ? 1 : petXPNeed(world.content.cat, p.species_id, p.level)} text={cap ? `Tối đa (Lv ${levelCapOf(world, p)})` : undefined} />
          </div>
          {!p.appraised && <p class="muted pd-hint">Bậc tăng trưởng (D → Perfect) còn ẩn. Giám định ở Lão Sư Haru, Phòng thú cưng.</p>}
        </div>
      </div>
      <PetGear world={world} ch={ch} p={p} />
      <Lineage world={world} ch={ch} p={p} />
      <h3 class="pd-h">Kỹ năng ({p.skills.length}/6)</h3>
      <div class="pd-skills">
        {p.skills.length === 0 && <p class="muted">Chưa học kỹ năng nào; đòn thường luôn dùng được. Học ở Thầy Dạy Kỹ Năng.</p>}
        {p.skills.map((id) => {
          const sk = world.content.cat.skills[id] as unknown as SkillDef | undefined;
          const rank = p.skill_ranks?.[id] ?? 1;
          const ico = iconFor(`skill_${id}`) ?? (sk?.element ? iconFor(`element_${sk.element}`) : null);
          return (
            <div key={id} class="pd-skill" title={sk?.description ?? ''}>
              {ico ? <img class="sk-ico" src={ico} alt="" /> : <i class="sk-ico" />}
              <b>
                {sk?.name ?? id}
                {rank > 1 && <small class="sk-rank"> bậc {rank}</small>}
              </b>
              <span class="muted">{skillTag(sk)}</span>
            </div>
          );
        })}
      </div>
      {mode === 'rename' && (
        <form
          class="pd-confirm"
          onSubmit={(e) => {
            e.preventDefault();
            void world.intent('pet.rename', { pet_id: p.id, name }).then(() => setMode('none'));
          }}
        >
          <label>
            Tên mới (2–16 ký tự) · dùng 1 Thẻ Đặt Tên (còn {cards})
            <input data-testid="pet-rename-input" maxLength={16} value={name} onInput={(e) => setName((e.target as HTMLInputElement).value)} />
          </label>
          <div class="row">
            <button class="btn" type="button" onClick={() => setMode('none')}>
              Thôi
            </button>
            <button class="btn primary" type="submit" data-testid="pet-rename-ok" disabled={name.trim().length < 2}>
              Đổi tên
            </button>
          </div>
        </form>
      )}
      {mode === 'release' && (
        <div class="pd-confirm danger" data-testid="pet-release-confirm">
          <p>
            Thả <b>{viName(p.name)}</b> (Lv {p.level}) về tự nhiên? Không lấy lại được.
            {ch.gear.some((g) => g.pet_id === p.id) ? ' Trang bị đang mặc sẽ về túi.' : ''}
          </p>
          <div class="row">
            <button class="btn" onClick={() => setMode('none')}>
              Giữ lại
            </button>
            <button class="btn danger" data-testid="pet-release-ok" onClick={() => void world.intent('pet.release', { pet_id: p.id }).then(onBack)}>
              Thả
            </button>
          </div>
        </div>
      )}
      <div class="row pd-actions">
        <button class="btn" data-testid="pet-detail-back" onClick={onBack}>
          ← Danh sách
        </button>
        {!isMain && (
          <button class="btn" data-testid="pet-set-main" onClick={() => setParty([p, ...party.filter((y) => y !== p)].slice(0, MAX_PARTY))} disabled={!inParty && party.length >= MAX_PARTY} title={!inParty && party.length >= MAX_PARTY ? 'Đội đã đủ 3. Cất bớt một con trước.' : 'Đưa lên vị trí ra trận'}>
            Cho ra trận
          </button>
        )}
        {inParty ? (
          <button class="btn" data-testid="pet-party-toggle" disabled={party.length <= 1} onClick={() => setParty(party.filter((y) => y !== p))}>
            Cất về kho
          </button>
        ) : (
          <button class="btn" data-testid="pet-party-toggle" disabled={party.length >= MAX_PARTY} onClick={() => setParty([...party, p])}>
            Vào đội
          </button>
        )}
        <button class="btn" data-testid="pet-rename" disabled={cards < 1} title={cards < 1 ? 'Cần Thẻ Đặt Tên (Chủ Tiệm Linh Thú Pomi, Phòng thú cưng)' : 'Đổi tên linh thú'} onClick={() => setMode(mode === 'rename' ? 'none' : 'rename')}>
          Đổi tên
        </button>
        <button class="btn danger" data-testid="pet-release" disabled={inParty} title={inParty ? 'Cất về kho trước khi thả' : 'Thả linh thú'} onClick={() => setMode(mode === 'release' ? 'none' : 'release')}>
          Thả
        </button>
      </div>
    </>
  );
}

/** P19: hòm thư hệ thống — đồ chờ do túi đầy, thưởng nhiệm vụ dư, quà event/admin, mốc. Nhận trọn thư hoặc không. */
function Mailbox({ world, ch }: { world: GameWorld; ch: Character }) {
  const [list, setList] = useState<MailItem[] | null>(null);
  const [err, setErr] = useState('');
  const load = () =>
    void session
      .mailbox()
      .then((r) => {
        setList(r.mail);
        mailUnclaimed.value = r.unclaimed;
        setErr('');
      })
      .catch((e: Error) => setErr(e.message));
  useEffect(load, [ch.revision]);
  // P03 UXR-3: đính kèm hiện bằng ô vật phẩm + biểu tượng tiền, không phải chuỗi chữ.
  const gold = iconFor('currency-gold');
  const cry = iconFor('currency-crystal');
  const attachView = (m: MailItem) => {
    const a = m.attachments;
    return (
      <div class="mail-att">
        {Object.entries(a.items ?? {}).map(([id, n]) => (
          <span key={id} class={`bslot sm r${itemDef(world, id)?.rarity ?? 1}`} title={world.content.itemName(id)}>
            {itemIcon(world, id) ? <img class="icon" src={itemIcon(world, id)!} alt="" /> : <span class="noicon">?</span>}
            {n > 1 && <span class="qty">{n}</span>}
          </span>
        ))}
        {a.gold ? (
          <span class="coin">
            {gold && <img src={gold} alt="" />}
            {a.gold}
          </span>
        ) : null}
        {a.crystals ? (
          <span class="coin">
            {cry && <img src={cry} alt="" />}
            {a.crystals}
          </span>
        ) : null}
      </div>
    );
  };
  const attach = (m: MailItem) => {
    const a = m.attachments;
    const parts = Object.entries(a.items ?? {}).map(([id, n]) => `${world.content.itemName(id)} ×${n}`);
    if (a.gold) parts.push(`${a.gold} vàng`);
    if (a.crystals) parts.push(`${a.crystals} Tinh Thạch`);
    if (a.pet_ids?.length) parts.push(`${a.pet_ids.length} linh thú chờ về kho`);
    if (a.equipment_ids?.length) parts.push(`${a.equipment_ids.length} trang bị chờ về túi`);
    for (const g of a.grant_pets ?? []) parts.push(`${world.content.speciesName(g.species_id)} Lv ${g.level}`);
    return parts.join(' · ') || 'Không có đính kèm';
  };
  const open = (list ?? []).filter((m) => !m.claimed);
  const done = (list ?? []).filter((m) => m.claimed);
  return (
    <>
      <h2>Hòm thư</h2>
      <p class="muted">Ô túi {ch.bag?.used ?? 0}/{ch.bag?.max ?? 48}. Thư không hết hạn; nhận được khi túi đủ chỗ.</p>
      {err && <p class="muted">{err}</p>}
      <div class="list" data-testid="mail-list">
        {list === null && !err && <p class="muted">Đang tải…</p>}
        {list !== null && open.length === 0 && <p class="muted">Không có thư chưa nhận.</p>}
        {open.map((m) => (
          <div class="item" key={m.id} data-testid={`mail-${m.id}`}>
            <div class="grow">
              <b>{m.title}</b>
              {m.body && <div class="muted">{m.body}</div>}
              {attachView(m)}
              <div class="muted mail-sum">{attach(m)}</div>
            </div>
            <button class="btn small" data-testid={`mail-claim-${m.id}`} onClick={() => void world.intent('mail.claim', { mail_id: m.id }).then(load)}>
              Nhận
            </button>
          </div>
        ))}
        {open.length > 1 && (
          <button class="btn" data-testid="mail-claim-all" onClick={() => void world.intent('mail.claim_all', {}).then(load)}>
            Nhận tất cả
          </button>
        )}
        {done.length > 0 && <div class="muted">Đã nhận gần đây: {done.map((m) => m.title).join(' · ')}</div>}
      </div>
      <Back to="root" label="Menu" />
    </>
  );
}

function Quests({ world, ch }: { world: GameWorld; ch: Character }) {
  const views = questViews(ch, world.content);
  const mine = views.filter((v) => v.s && !v.s.claimed);
  const done = views.filter((v) => v.s?.claimed);
  const next = views.find((v) => v.available);
  const open = next ? [...mine, next] : mine;
  // P03-UK: tab theo trạng thái. Dữ liệu hiện chỉ có một chuỗi nhiệm vụ chính nên không tách Chính/Phụ/Hằng ngày.
  const [tab, setTab] = useState<'open' | 'done'>('open');
  const list = tab === 'open' ? open : [...done].reverse();
  const [sel, setSel] = useState<string | null>(null);
  const cur = list.find((v) => v.q.id === sel) ?? list[0];
  const map = currentMap.value;
  // NPC cần gặp: chưa nhận → người giao; đã xong → người giao (báo cáo); talk_npc → mục tiêu.
  const claimed = !!cur?.s?.claimed;
  const npcId = cur && !claimed ? (!cur.s || cur.ready ? cur.q.giver : cur.q.kind === 'talk_npc' ? cur.q.target : undefined) : undefined;
  const npc = npcId ? (world.content.cat.npcs[npcId] as { map_id?: string } | undefined) : undefined;
  const here = !!npc && !!map && npc.map_id === map.id;
  const go = () => {
    if (!npcId) return;
    closeOverlay();
    setTimeout(() => world.act({ kind: 'npc', id: npcId }), 30);
  };
  const n = cur?.q.count ?? 1;
  const prog = claimed ? n : Math.min(cur?.s?.progress ?? 0, n);
  const state = (v: QuestView) => (v.s?.claimed ? 'claimed' : !v.s ? 'new' : v.ready ? 'done' : 'active');
  const giver = cur?.q.giver;
  const giverImg = giver ? iconFor(`bust-${giver}`) : null;
  return (
    <>
      <h2>Nhiệm vụ</h2>
      <div class="bag-tabs" role="tablist">
        <button role="tab" class={`bag-tab${tab === 'open' ? ' on' : ''}`} data-testid="quest-tab-open" onClick={() => (setTab('open'), setSel(null))}>
          Đang làm ({open.length})
        </button>
        <button role="tab" class={`bag-tab${tab === 'done' ? ' on' : ''}`} data-testid="quest-tab-done" onClick={() => (setTab('done'), setSel(null))}>
          Đã xong ({done.length})
        </button>
      </div>
      {list.length === 0 && <p class="muted">{tab === 'open' ? 'Đã xong mọi nhiệm vụ hiện có.' : 'Chưa hoàn thành nhiệm vụ nào.'}</p>}
      {cur && (
        <div class="qbook">
          <div class="qlist" data-testid="quest-list">
            {list.map((v) => {
              const st = state(v);
              return (
                <button key={v.q.id} class={`qrow ${v === cur ? 'on' : ''}`} data-testid={`quest-row-${v.q.id}`} title={v.q.name} onClick={() => setSel(v.q.id)}>
                  {st === 'claimed' ? <i class="qcheck on" /> : <i class={`qbadge ${st}`} aria-label={st === 'new' ? 'Có thể nhận' : st === 'done' ? 'Xong, chờ báo cáo' : 'Đang làm'} />}
                  <span class="qname">{v.q.name}</span>
                  {st === 'active' && (v.q.count ?? 1) > 1 && (
                    <em class="qprog">
                      {Math.min(v.s?.progress ?? 0, v.q.count ?? 1)}/{v.q.count}
                    </em>
                  )}
                </button>
              );
            })}
          </div>
          <div class="qdetail" data-testid="quest-detail">
            <div class="qhead">
              {giverImg && <img class="qgiver" src={giverImg} alt="" />}
              <div>
                <b class="qtitle">{cur.q.name}</b>
                {giver && <div class="qfrom">Người giao: {npcLabel(world.content, giver) || giver}</div>}
              </div>
            </div>
            {cur.q.description && <p class="qdesc">{cur.q.description}</p>}
            <div class="qsec">Mục tiêu</div>
            <div class="qobj">
              <i class={`qcheck${claimed || cur.ready ? ' on' : ''}`} />
              <span class="qhint">{claimed ? 'Đã hoàn thành' : !cur.s ? `Gặp ${npcLabel(world.content, cur.q.giver) || 'NPC nhiệm vụ'} để nhận` : cur.ready ? 'Xong — báo cáo ở NPC nhiệm vụ để nhận thưởng' : questHint(cur, world.content)}</span>
              <em class="qprog">
                {prog}/{n}
              </em>
            </div>
            {n > 1 && !claimed && (
              <div class="ukbar xp qbar2">
                <i style={{ width: `${(prog / n) * 100}%` }} />
              </div>
            )}
            <div class="qsec">Phần thưởng</div>
            <QuestReward world={world} q={cur.q} />
            {npcId && (
              <div class="row">
                <button class="btn primary" data-testid="quest-goto" disabled={!here} onClick={go}>
                  {here ? `Đi tới ${npcLabel(world.content, npcId).replace(/ \(.*\)$/, '')}` : `Ở ${world.content.mapName(npc?.map_id ?? '')}`}
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}

function QuestReward({ world, q }: { world: GameWorld; q: QuestDef }) {
  const items = Object.entries(q.items ?? {});
  const slot = (key: string, icon: string | null, qty: number, label: string, r = 1) => (
    <span key={key} class={`bslot sm r${r}`} title={label}>
      {icon ? <img class="icon" src={icon} alt="" /> : <span class="noicon">?</span>}
      <span class="qty">{qty}</span>
    </span>
  );
  return (
    <div class="qrw slots" data-testid="quest-rewards">
      {q.gold ? slot('gold', iconFor('currency-gold'), q.gold, `${q.gold} vàng`) : null}
      {q.xp ? slot('xp', iconFor('stat_experience'), q.xp, `${q.xp} EXP`) : null}
      {items.map(([id, n]) => slot(id, itemIcon(world, id), n, `${world.content.itemName(id)} ×${n}`, itemDef(world, id)?.rarity ?? 1))}
      <span class="qrw-text">
        {[q.gold ? `${q.gold} vàng` : '', q.xp ? `${q.xp} EXP` : '', ...items.map(([id, n]) => `${world.content.itemName(id)} ×${n}`)].filter(Boolean).join(' · ')}
      </span>
    </div>
  );
}

/** Tài khoản: email khôi phục (tuỳ chọn) và xoá tài khoản vĩnh viễn. */
function AccountSection() {
  const [acc, setAcc] = useState<{ username: string; has_email: boolean; email: string } | null>(null);
  const [email, setEmail] = useState('');
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const [del, setDel] = useState(false);
  const [pw, setPw] = useState('');
  const [busy, setBusy] = useState(false);
  const load = () => session.accountInfo().then(setAcc).catch(() => setAcc(null));
  useEffect(() => {
    void load();
  }, []);
  if (!acc) return null;
  const run = async (fn: () => Promise<void>) => {
    setBusy(true);
    setErr('');
    setMsg('');
    try {
      await fn();
    } catch (e) {
      setErr(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };
  return (
    <>
      <h3 class="set-h">Tài khoản</h3>
      <p class="muted set-note" data-testid="account-name">Tài khoản: <b>{acc.username}</b> · Email khôi phục: {acc.has_email ? acc.email : 'chưa có'}</p>
      <div class="set-row">
        <input class="input" data-testid="account-email" type="email" placeholder={acc.has_email ? 'Đổi email (để trống để gỡ)' : 'Thêm email để lấy lại mật khẩu'} value={email} onInput={(e) => setEmail(e.currentTarget.value)} />
        <button
          class="btn small"
          data-testid="account-email-save"
          disabled={busy || (!email.trim() && !acc.has_email)}
          onClick={() =>
            void run(async () => {
              await session.setEmail(email.trim());
              setEmail('');
              setMsg(email.trim() ? 'Đã lưu email.' : 'Đã gỡ email.');
              await load();
            })
          }
        >
          Lưu
        </button>
      </div>
      {!del ? (
        <button class="btn danger" data-testid="account-delete-open" onClick={() => setDel(true)}>Xoá tài khoản…</button>
      ) : (
        <div class="set-row" style={{ flexDirection: 'column', alignItems: 'stretch', gap: 6 }}>
          <p class="muted set-note">Xoá vĩnh viễn tài khoản, cả 3 nhân vật, linh thú và vật phẩm. Không khôi phục được. Nhập mật khẩu để xác nhận.</p>
          <input class="input" data-testid="account-delete-password" type="password" autoComplete="current-password" placeholder="Mật khẩu" value={pw} onInput={(e) => setPw(e.currentTarget.value)} />
          <div style={{ display: 'flex', gap: 8 }}>
            <button class="btn danger" data-testid="account-delete-confirm" disabled={busy || !pw} onClick={() => void run(async () => { await session.deleteAccount(pw); location.reload(); })}>Xoá vĩnh viễn</button>
            <button class="btn" disabled={busy} onClick={() => { setDel(false); setPw(''); }}>Huỷ</button>
          </div>
        </div>
      )}
      {msg && <p class="muted set-note" data-testid="account-msg" style={{ color: '#a8e6a1' }}>{msg}</p>}
      {err && <p class="muted set-note" data-testid="account-error" style={{ color: '#ff8a80' }}>{err}</p>}
      <p class="muted set-note"><a href="/terms.html" target="_blank" rel="noopener">Điều khoản</a> · <a href="/privacy.html" target="_blank" rel="noopener">Quyền riêng tư</a></p>
    </>
  );
}

function Settings() {
  const s = settings.value;
  const row = (label: string, testid: string | undefined, opts: [string, string, boolean, () => void, string?][]) => (
    <div class="set-row">
      <span class="set-l">{label}</span>
      <div class="seg" data-testid={testid}>
        {opts.map(([k, text, on, fn, tid]) => (
          <button key={k} class={`btn ${on ? 'on' : ''}`} data-testid={tid} onClick={fn}>
            {text}
          </button>
        ))}
      </div>
    </div>
  );
  return (
    <>
      <h2>Cài đặt</h2>
      <div class="set-grid">
        <h3 class="set-h">Đồ họa</h3>
        {row('Đồ họa', 'quality', (['low', 'medium', 'high'] as Quality[]).map((q) => [q, PRESETS[q].label, s.quality === q, () => updateSettings({ quality: q }), `quality-${q}`]))}
        <p class="muted set-note">{s.quality === 'low' ? 'Nhẹ nhất: tắt bóng, hậu kỳ và hiệu ứng phụ.' : s.quality === 'medium' ? 'Chỉnh màu theo giờ, làm mờ HD-2D, đèn và tia nắng.' : 'Thêm bloom và bóng đổ thật; tốn pin hơn.'}</p>
        {row('Khung hình', undefined, ([30, 60] as const).map((f) => [String(f), `${f} FPS`, s.fps === f, () => updateSettings({ fps: f }), `fps-${f}`]))}
        {row('Thời gian', 'time-mode', ([['auto', 'Theo máy'], ['day', 'Ngày'], ['dusk', 'Hoàng hôn'], ['night', 'Đêm']] as const).map(([k, t]) => [k, t, s.time === k, () => updateSettings({ time: k }), `time-${k}`]))}
        <h3 class="set-h">Âm thanh</h3>
        <div class="set-row">
          <span class="set-l">Hiệu ứng</span>
          <label class="slider" data-testid="sound">
            <input type="range" min="0" max="100" step="5" value={Math.round(s.sound * 100)} data-testid="sound-slider" onInput={(e) => updateSettings({ sound: Number((e.currentTarget as HTMLInputElement).value) / 100 })} />
            <b>{s.sound === 0 ? 'Tắt' : `${Math.round(s.sound * 100)}%`}</b>
          </label>
        </div>
        <div class="set-row">
          <span class="set-l">Nhạc nền</span>
          <label class="slider" data-testid="music">
            <input type="range" min="0" max="100" step="5" value={Math.round(s.music * 100)} data-testid="music-slider" onInput={(e) => updateSettings({ music: Number((e.currentTarget as HTMLInputElement).value) / 100 })} />
            <b>{s.music === 0 ? 'Tắt' : `${Math.round(s.music * 100)}%`}</b>
          </label>
        </div>
        <h3 class="set-h">Giao diện</h3>
        {row('Phím điều hướng', undefined, [['on', 'Hiện', s.dpad, () => updateSettings({ dpad: true })], ['off', 'Ẩn', !s.dpad, () => updateSettings({ dpad: false })]])}
        {row('Giao diện', 'hud-density', [['full', 'Đầy đủ', s.hud === 'full', () => updateSettings({ hud: 'full' }), 'hud-full'], ['compact', 'Gọn', s.hud === 'compact', () => updateSettings({ hud: 'compact' }), 'hud-compact']])}
        {settingsVolatile.value && <p class="muted">Trình duyệt không cho lưu cài đặt; lựa chọn chỉ giữ tới khi tải lại trang.</p>}
        <AccountSection />
      </div>
    </>
  );
}

// ------------------------------------------------------------------ NPC
const ROLE_ICON: Record<string, string> = { appraise: 'npc_breeding', breed: 'npc_breeding', forge: 'gear_weapon_3', heal: 'npc_healer', shop: 'npc_shop', learn: 'npc_skill', quest: 'npc_quest', teleport: 'npc_teleport', guild: 'npc_guild', arena_info: 'npc_arena' };

function NpcDialog({ npcId, line, world, ch, onTab }: { npcId: string; line: string; world: GameWorld; ch: Character; onTab: (t: string | null) => void }) {
  const n = world.content.cat.npcs[npcId];
  const [tab, setTabState] = useState<string | null>(null);
  const [forge, setForge] = useState<ForgeMode>('forge');
  const [shop, setShop] = useState<ShopMode>('buy');
  const setTab = (t: string | null) => {
    setTabState(t);
    onTab(t);
  };
  useEffect(() => onTab(null), []);
  if (!n) return null;
  const rules = (world.content.cat as unknown as { rules?: Rules }).rules ?? {};
  const roles = n.roles.filter((r) => r !== 'free' && r !== 'guide');
  const img = asset(`npc-${npcId}`) ? hd2dUrl(`npc-${npcId}`) : asset('city-mailbox') && npcId === 'sq_mailbox' ? hd2dUrl('city-mailbox') : null;
  if (tab === null) {
    return (
      <div class="npc-bottom" data-testid="npc-bottom">
        <div class="nb-portrait">
          <div class="nb-sock" data-testid="npc-portrait">
            {iconFor(`bust-${npcId}`) ? <img src={iconFor(`bust-${npcId}`)!} alt="" data-bust="1" /> : img ? <SpriteBust src={img} /> : <div class="nb-ph" />}
          </div>
        </div>
        <div class="nb-main">
          <div class="nb-name" data-testid="npc-name">{n.name}</div>
          <Typed text={line} />
        </div>
        <div class="nb-choices">
          {roles.map((r) => (
            <button key={r} class="nb-choice" data-testid={`npc-role-${r}`} onClick={() => (r === 'teleport' ? (overlay.value = { kind: 'pillar' }) : setTab(r))}>
              {ROLE_ICON[r] && iconFor(ROLE_ICON[r]) && <img class="icon" src={iconFor(ROLE_ICON[r])!} alt="" />}
              {ROLE_LABEL[r] ?? r}
            </button>
          ))}
          <button class="nb-choice bye" data-testid="npc-close" onClick={closeOverlay}>
            Tạm biệt
          </button>
        </div>
      </div>
    );
  }
  if (FULL_ROLES.has(tab)) {
    // Một hàng nhóm cho cả NPC: mọi việc làm được ở đây nằm cạnh nhau (trước là 2–4 tầng tab chồng lên nhau).
    const tabs = roles.flatMap((r): ScreenTab[] =>
      r === 'forge'
        ? FORGE_MODES.map(([m, label]) => ({ id: m, label, testid: `forge-mode-${m}`, on: tab === 'forge' && forge === m, onClick: () => (setForge(m), setTab('forge')) }))
        : r === 'shop'
          ? [
              { id: 'buy', label: 'Mua', testid: 'shop-mode-buy', on: tab === 'shop' && shop === 'buy', onClick: () => (setShop('buy'), setTab('shop')) },
              { id: 'sell', label: 'Bán', testid: 'shop-mode-sell', on: tab === 'shop' && shop === 'sell', onClick: () => (setShop('sell'), setTab('shop')) },
            ]
          : r === 'teleport' || ROLE_NOT_OPEN.has(r)
            ? []
            : [{ id: r, label: ROLE_LABEL[r] ?? r, testid: `npc-role-${r}`, on: false, onClick: () => setTab(r) }],
    );
    return (
      <Screen title={n.name} sub={line} portrait={img} ch={ch} cls={tab === 'forge' ? 's-work' : ''} tabs={tabs} tail={<span class="s-cap-t">Túi {ch.bag?.used ?? 0}/{ch.bag?.max ?? 48} ô</span>} hints={[['↑ ↓', 'Chọn'], ['Q E', 'Đổi việc'], ['Enter', 'Xác nhận'], ['Esc', 'Tạm biệt']]}>
        {tab === 'shop' ? (
          <div class="s-pass" data-testid="shop-panel">
            <ShopTrade world={world} ch={ch} npcId={npcId} mode={shop} />
          </div>
        ) : (
          <div class="s-pass" data-testid="forge-panel">
            <Forge world={world} ch={ch} mode={forge} />
          </div>
        )}
      </Screen>
    );
  }
  return (
    <>
      <div class={`npc-head${tab ? " compact" : ""}`}>
        {img && <img src={img} alt="" />}
        <div>
          <h2 data-testid="npc-name">{n.name}</h2>
          <p data-testid="npc-line">{line}</p>
        </div>
      </div>
      {roles.length > 0 && (
        <div class="seg" style={{ marginBottom: 10 }}>
          {roles.map((r) => (
            <button key={r} class={`tab ${tab === r ? 'on' : ''}`} data-testid={`npc-role-${r}`} onClick={() => (r === 'teleport' ? (overlay.value = { kind: 'pillar' }) : setTab(r))}>
              {ROLE_ICON[r] && iconFor(ROLE_ICON[r]) && <img class="icon" style={{ width: 22, height: 22, verticalAlign: -5, marginRight: 4 }} src={iconFor(ROLE_ICON[r])!} alt="" />}
              {ROLE_LABEL[r] ?? r}
            </button>
          ))}
        </div>
      )}
      {tab && ROLE_NOT_OPEN.has(tab) && <p class="muted">Chức năng {ROLE_LABEL[tab]} chưa mở ở bản này.</p>}
      {tab === 'heal' && (
        <div class="list">
          <button class="btn primary" data-testid="do-heal" onClick={() => void world.intent('pet.heal', {})}>
            Hồi phục toàn đội ({rules.heal_cost ?? 0} vàng)
          </button>
        </div>
      )}
      {tab === 'appraise' && <Appraise world={world} ch={ch} cost={rules.appraisal_cost ?? 5} />}
      {tab === 'breed' && <Breed world={world} ch={ch} />}
      {tab === 'learn' && <Learn world={world} ch={ch} />}
      {tab === 'quest' && <QuestDesk world={world} ch={ch} npcId={npcId} />}
      <div class="row">
        <button class="btn" data-testid="npc-close" onClick={closeOverlay}>
          Tạm biệt
        </button>
      </div>
    </>
  );
}

/** P03-R05: phả hệ — thế hệ, bố mẹ, ông bà (đọc từ chính dữ liệu linh thú, kể cả con đã dung hợp/thả). */
function Lineage({ world, ch, p }: { world: GameWorld; ch: Character; p: Pet }) {
  const { parents, grand } = lineage(ch, p);
  const gen = p.generation ?? 1;
  const Node = ({ x, role }: { x: Pet | null; role: string }) => (
    <span class="lin-node">
      {x ? <PetPortrait species={x.species_id} bust size={32} /> : <i class="lin-empty" />}
      <span>
        <small class="muted">{role}</small>
        <b>{x ? `${viName(x.name)} · Lv ${x.level}` : 'Không rõ'}</b>
      </span>
    </span>
  );
  void world;
  return (
    <>
      <h3 class="pd-h">Phả hệ · thế hệ {gen}</h3>
      {parents.length === 0 ? (
        <p class="muted pd-hint" data-testid="pet-lineage">Thế hệ đầu: bắt ngoài đồng hoặc được tặng, không có bố mẹ.</p>
      ) : (
        <div class="lin" data-testid="pet-lineage">
          <div class="lin-row">
            <Node x={parents[0] ?? null} role="Con chính" />
            <Node x={parents[1] ?? null} role="Con phụ" />
          </div>
          {grand.some(Boolean) && (
            <div class="lin-row small">
              {grand.map((g, i) => (
                <Node key={i} x={g} role="Ông bà" />
              ))}
            </div>
          )}
        </div>
      )}
    </>
  );
}

/** P03-R04: dung hợp ở Lão Sư Haru — bàn thờ hai ô bố mẹ hai bên vòng kết quả; chọn con từ dải ứng viên, điều kiện và chi phí đọc một lượt. */
function Breed({ world, ch }: { world: GameWorld; ch: Character }) {
  const recipes = world.content.cat.recipes as unknown as Record<string, RecipeDef>;
  const species = world.content.cat.species as unknown as Record<string, SpeciesInfo & { element?: string }>;
  const known = (ch.recipes ?? []).map((id) => recipes[id]).filter((r): r is RecipeDef => !!r);
  const [rid, setRid] = useState(known[0]?.id ?? '');
  const r = known.find((x) => x.id === rid);
  const pets = usablePets(ch);
  const [aId, setA] = useState('');
  const [bId, setB] = useState('');
  const [bless, setBless] = useState(0);
  const [confirm, setConfirm] = useState(false);
  const sp = (id: string) => viName(species[id]?.name ?? id);
  if (!r)
    return (
      <div class="altar-empty" data-testid="breed-panel">
        <p>Bạn chưa mở bản vẽ dung hợp nào.</p>
        <p class="muted">Mở bản vẽ bằng vật phẩm bản vẽ. Sau đó mang hai linh thú đúng loài, đủ cấp tới đây.</p>
      </div>
    );
  const candA = pets.filter((p) => p.species_id === r.parent_a && p.id !== bId);
  const candB = pets.filter((p) => p.species_id === r.parent_b && p.id !== aId);
  const a = candA.find((p) => p.id === aId);
  const b = candB.find((p) => p.id === bId);
  const checks = synthChecks(r, a, b, ch, species, bless);
  const missing = checks.filter((c) => !c.ok);
  const ready = missing.length === 0;
  const reset = () => (setA(''), setB(''), setConfirm(false));
  // Ô bố/mẹ: linh thú đã chọn đứng trên nền theo hệ; trống thì là hình bóng loài cần có.
  const Seat = ({ p, need, role }: { p: Pet | undefined; need: string; role: string }) => (
    <div class={`altar-seat ${p ? 'filled' : ''}`}>
      <span class="altar-role">{role}</span>
      <div class={`altar-slot stage-${species[need]?.element ?? 'neutral'}`}>
        {p ? <PetAnimated species={p.species_id} size={96} /> : <span class="altar-ghost"><PetPortrait species={need} bust size={64} /></span>}
      </div>
      <b class="altar-name">{p ? viName(p.name) : sp(need)}</b>
      <small class={`altar-meta ${p && p.level < r.min_level ? 'short' : ''}`}>{p ? `Lv ${p.level} / ${r.min_level}` : `Cần Lv ${r.min_level}+`}</small>
    </div>
  );
  // Dải ứng viên: mọi con đúng loài; con chưa đủ cấp vẫn hiện (mờ) để người chơi biết mình còn thiếu gì.
  const Strip = ({ list, cur, set, side }: { list: Pet[]; cur: string; set: (v: string) => void; side: 'a' | 'b' }) => (
    <div class="altar-strip" role="listbox" aria-label={side === 'a' ? 'Chọn con chính' : 'Chọn con phụ'}>
      {list.length === 0 && <span class="muted">Chưa có {sp(side === 'a' ? r.parent_a : r.parent_b)}</span>}
      {list.map((p) => {
        const low = p.level < r.min_level;
        return (
          <button
            key={p.id}
            role="option"
            aria-selected={cur === p.id}
            class={`bslot altar-cand ${cur === p.id ? 'on' : ''} ${low ? 'low' : ''}`}
            data-testid={`breed-${side}-${p.id}`}
            title={`${viName(p.name)} · Lv ${p.level}${low ? ` (cần Lv ${r.min_level})` : ''}`}
            onClick={() => (set(cur === p.id ? '' : p.id), setConfirm(false))}
          >
            <PetPortrait species={p.species_id} bust size={40} />
            <em>{p.level}</em>
          </button>
        );
      })}
    </div>
  );
  const leaf = ch.inventory['blessing_leaf'] ?? 0;
  return (
    <div class="altar" data-testid="breed-panel">
      {known.length > 1 && (
        <div class="altar-recipes" role="tablist" aria-label="Bản vẽ đã mở">
          {known.map((x) => (
            <button key={x.id} role="tab" aria-selected={x.id === rid} class={`tab ${x.id === rid ? 'on' : ''}`} data-testid={`breed-recipe-${x.id}`} onClick={() => (setRid(x.id), reset())}>
              <img src={iconFor(`bp_race_${species[x.result]?.race ?? 'beast'}`) ?? ''} alt="" class="tab-ico" />
              {sp(x.result)}
            </button>
          ))}
        </div>
      )}
      <div class={`altar-stage ${ready ? 'ready' : ''}`}>
        <Seat p={a} need={r.parent_a} role="Con chính" />
        <div class="altar-core">
          <div class="altar-ring">
            <PetPortrait species={r.result} bust size={72} />
          </div>
          <b class="altar-name">{sp(r.result)}</b>
          <small class="altar-meta">Lv 1{a && b ? ` · thế hệ ${childGeneration(a, b)}` : ''}</small>
        </div>
        <Seat p={b} need={r.parent_b} role="Con phụ" />
      </div>
      <div class="altar-picks">
        <Strip list={candA} cur={aId} set={setA} side="a" />
        <Strip list={candB} cur={bId} set={setB} side="b" />
      </div>
      <div class="altar-req" data-testid="breed-checks" aria-label="Yêu cầu">
        <span class="req ok" title="Bản vẽ đã mở">
          <img src={iconFor(`bp_race_${species[r.result]?.race ?? 'beast'}`) ?? ''} alt="" />
          Bản Vẽ · {sp(r.result)}
          <i class="qcheck on" aria-hidden="true" />
        </span>
        {checks
          .filter((c) => c.kind === 'level' || c.kind === 'rule')
          .map((c) => (
            <span key={c.text} class={`req ${c.ok ? 'ok' : 'miss'}`}>
              <i class={c.ok ? 'qcheck on' : 'altar-x'} aria-hidden="true">{c.ok ? '' : '✕'}</i>
              <span class="sr-only">{c.ok ? 'Đủ: ' : 'Thiếu: '}</span>
              {c.text}
            </span>
          ))}
        {checks
          .filter((c) => c.kind === 'cost')
          .map((c) => (
            <span key={c.text} class={`req ${c.ok ? 'ok' : 'miss'}`} title={`${c.text}: cần ${c.need}, đang có ${c.have}`}>
              {c.icon === 'gold' ? <i class="coin" /> : <img src={iconFor(c.icon ?? '') ?? ''} alt="" />}
              <span class="sr-only">{c.text}</span>
              <b>{c.need}</b>
              <small>/ {c.have}</small>
            </span>
          ))}
        <label class={`req toggle ${bless ? 'on' : ''}`} title="Thêm 1 Lá Chúc Phúc: con lai kế thừa chỉ số bố mẹ tốt hơn">
          <input type="checkbox" class="sr-only" checked={bless > 0} onChange={(e) => (setBless((e.target as HTMLInputElement).checked ? 1 : 0), setConfirm(false))} />
          <i class={`qcheck ${bless ? 'on' : ''}`} aria-hidden="true" />
          <img src={iconFor('blessing_leaf') ?? ''} alt="" />
          {bless ? '' : <>Lá Chúc Phúc <small>/ {leaf}</small></>}
        </label>
      </div>
      {confirm && a && b ? (
        <div class="pd-confirm danger" data-testid="breed-confirm">
          <p>
            {r.consume_parents ? (
              <>
                <b>{viName(a.name)}</b> và <b>{viName(b.name)}</b> sẽ rời đội và không dùng lại được. Cả hai vẫn ghi trong phả hệ của {sp(r.result)} mới.
                {ch.gear.some((g) => g.pet_id === a.id || g.pet_id === b.id) ? ' Trang bị của chúng về túi.' : ''}
              </>
            ) : (
              'Bố mẹ được giữ lại.'
            )}
          </p>
          <div class="row">
            <button class="btn" onClick={() => setConfirm(false)}>
              Thôi
            </button>
            <button class="btn danger" data-testid="breed-ok" onClick={() => void world.intent('breeding.synthesize', { recipe_id: r.id, parent_a: a.id, parent_b: b.id, blessing: bless ? 1 : 0 }).then(reset)}>
              Dung hợp
            </button>
          </div>
        </div>
      ) : (
        <div class="altar-go">
          <span class="muted" aria-live="polite">{ready ? `Hai con sẽ hợp thành ${sp(r.result)}.` : !a ? 'Chọn con chính từ dải bên trái.' : !b ? 'Chọn con phụ từ dải bên phải.' : missing[0]!.kind === 'cost' ? `Thiếu ${missing[0]!.text}: cần ${missing[0]!.need}, đang có ${missing[0]!.have}.` : `${missing[0]!.text}.`}</span>
          <button class="btn primary" data-testid="breed-go" disabled={!ready} onClick={() => setConfirm(true)}>
            Dung hợp
          </button>
        </div>
      )}
    </div>
  );
}

/** P03 S02: giám định ở Lão Sư Haru — lộ bậc tăng trưởng từng chỉ số. */
function Appraise({ world, ch, cost }: { world: GameWorld; ch: Character; cost: number }) {
  const todo = ch.pets.filter((p) => !p.retired && !p.appraised && !(p as { held_by_mail?: string }).held_by_mail);
  return (
    <div data-testid="appraise-panel">
      <p class="muted pd-hint">Giám định cho biết bậc tăng trưởng (D → Perfect) của HP, Tấn công, Phép, Phòng thủ, Tốc độ và Kháng trạng thái. Mỗi con {cost} vàng.</p>
      {todo.length === 0 && <p class="muted">Mọi linh thú của bạn đã được giám định.</p>}
      <div class="pstore">
        {todo.map((p) => (
          <div key={p.id} class="psrow">
            <span class="psrow-open">
              <span class={`psrow-art stage-${speciesOf(world, p)?.element ?? 'neutral'}`}>
                <PetPortrait species={p.species_id} bust size={40} />
              </span>
              <span class="psrow-info">
                <b class="pname">{viName(p.name)}</b>
                <span class="pcard-sub">
                  <em>Lv {p.level}</em>
                  <StarRow n={p.star ?? 1} size={11} />
                  <PetTags world={world} p={p} />
                </span>
              </span>
            </span>
            <button class="btn small primary" data-testid={`appraise-${p.id}`} disabled={ch.gold < cost} title={ch.gold < cost ? `Cần ${cost} vàng` : ''} onClick={() => void world.intent('pet.appraise', { pet_id: p.id })}>
              Giám định · {cost} vàng
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

/** Chữ hiện dần; toàn bộ câu luôn nằm trong DOM (phần chưa hiện bị ẩn) để đọc/kiểm thử không phụ thuộc nhịp gõ. Bấm để hiện hết. */
/** Chưa có chân dung bán thân: cắt nửa trên sprite NPC, phóng ×2 (nearest), canh đầu sát mép trên. */
function SpriteBust({ src }: { src: string }) {
  const [top, setTop] = useState<number | null>(null);
  useEffect(() => {
    const im = new Image();
    im.onload = () => {
      try {
        const c = document.createElement('canvas');
        c.width = im.naturalWidth;
        c.height = im.naturalHeight;
        const g = c.getContext('2d')!;
        g.drawImage(im, 0, 0);
        const d = g.getImageData(0, 0, c.width, c.height).data;
        let y = 0;
        outer: for (; y < c.height; y++) for (let x = 0; x < c.width; x++) if (d[(y * c.width + x) * 4 + 3]! > 16) break outer;
        setTop(y);
      } catch {
        setTop(0);
      }
    };
    im.src = src;
  }, [src]);
  // Sprite 192×192 phóng ×2 (điện thoại ×1.5); CSS canh giữa ngang, đầu cách mép trên vài px theo --ty.
  return <div class="crop" style={{ backgroundImage: `url(${src})`, ['--ty' as string]: top ?? 20 }} />;
}

function Typed({ text }: { text: string }) {
  const [n, setN] = useState(0);
  useEffect(() => {
    setN(0);
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduce) {
      setN(text.length);
      return;
    }
    // HDP G1: tiếng gõ chữ rất nhỏ mỗi 3 ký tự (bỏ qua khoảng trắng).
    const t = window.setInterval(
      () =>
        setN((v) => {
          if (v >= text.length) return v;
          if (v % 3 === 0 && text[v] !== ' ') typeTick();
          return v + 1;
        }),
      22,
    );
    return () => window.clearInterval(t);
  }, [text]);
  return (
    <p class="nb-line" data-testid="npc-line" onClick={() => setN(text.length)}>
      <span>{text.slice(0, n)}</span>
      <span class="rest">{text.slice(n)}</span>
      {n >= text.length && <span class="more" aria-hidden="true" />}
    </p>
  );
}

/** Cấp tối đa theo Sao (P11: 60/70/80/90/100). */
const levelCapOf = (world: GameWorld, p: Pet) => [60, 70, 80, 90, 100][Math.max(1, Math.min(5, (world.content.cat.species[p.species_id] as unknown as { star?: number } | undefined)?.star ?? p.star ?? 1)) - 1]!;
type SkillDef = { name: string; kind?: string; element?: string; mp?: number; cooldown?: number; learn_level?: number; power_pm?: number; description?: string; rank_policy?: string };
/** Kỹ năng dùng chung mọi loài học được (đồng bộ server: skills_learn.go). */
const COMMON_SKILLS = ['strike', 'heal', 'guard'];
const KIND_VI: Record<string, string> = { physical: 'Vật lý', magic: 'Phép', heal: 'Hồi máu', shield: 'Khiên', buff: 'Cường hóa', control: 'Khống chế', debuff: 'Suy yếu', cleanse: 'Giải trừ', dispel: 'Xua tan', resource: 'Hồi MP', revive: 'Hồi sinh' };
/** Giá học bậc 1 = 20 + 10 × cấp học; học lại kỹ năng cũ của chính pet còn 20% (làm tròn lên). */
const learnPrice = (s: SkillDef | undefined, relearn: boolean) => {
  const base = 20 + 10 * (s?.learn_level ?? 1);
  return relearn ? Math.ceil((base * 20) / 100) : base;
};
/** Nâng bậc: bậc 2 cần Lv ≥ max(20, cấp học+15), giá 3×; bậc 3 cần Lv ≥ max(40, cấp học+30), giá 6×. */
const upgradeInfo = (s: SkillDef | undefined, rank: number) => {
  const lv = s?.learn_level ?? 1;
  const base = 20 + 10 * lv;
  return rank === 1 ? { gate: Math.max(20, lv + 15), price: base * 3 } : { gate: Math.max(40, lv + 30), price: base * 6 };
};
/** P03: nhãn kỹ năng cho người chơi (không số uy lực nội bộ). */
const skillTag = (s: SkillDef | undefined) =>
  `${KIND_VI[s?.kind ?? ''] ?? 'Hiệu ứng'}${s?.element && s.element !== 'neutral' ? ` · ${ELEMENT_VI[s.element] ?? s.element}` : ''} · ${s?.mp ?? 0} MP${s?.cooldown ? ` · hồi ${s.cooldown} lượt` : ''}`;
const skillLine = (s: SkillDef | undefined) =>
  `${KIND_VI[s?.kind ?? ''] ?? 'Hiệu ứng'}${s?.element && s.element !== 'neutral' ? ` · ${ELEMENT_VI[s.element] ?? s.element}` : ''}${s?.power_pm ? ` · Uy lực ${(s.power_pm / 1000).toFixed(2)}` : ''} · ${s?.mp ?? 0} MP${s?.cooldown ? ` · hồi ${s.cooldown} lượt` : ''}`;

function Learn({ world, ch }: { world: GameWorld; ch: Character }) {
  const [replacing, setReplacing] = useState<string | null>(null);
  const pet = ch.pets.find((p) => p.id === ch.active_pet_id);
  if (!pet) return <p class="muted">Bạn chưa có linh thú.</p>;
  const sp = world.content.cat.species[pet.species_id] as unknown as { skills?: string[] };
  const defs = world.content.cat.skills as unknown as Record<string, SkillDef>;
  const slots = 6;
  const full = pet.skills.length >= slots;
  const pool = [...new Set([...(sp?.skills ?? []), ...(pet.inherited_pool ?? []), ...COMMON_SKILLS])].filter((id) => defs[id] && !pet.skills.includes(id));
  const learn = (id: string, replace?: string) => {
    setReplacing(null);
    void world.intent('pet.learn', replace ? { pet_id: pet.id, skill_id: id, replace_id: replace } : { pet_id: pet.id, skill_id: id });
  };
  return (
    <div class="list" data-testid="learn-panel">
      <div class="muted">
        Dạy cho {viName(pet.name)} (Lv {pet.level}) · đã học {pet.skills.length}/{slots} kỹ năng · đòn thường không chiếm ô
      </div>
      {pet.skills.length > 0 && <h3 class="pd-h">Đã học</h3>}
      {pet.skills.map((id) => {
        const s = defs[id];
        const rank = pet.skill_ranks?.[id] ?? 1;
        const up = s?.rank_policy === 'damage_heal_3_ranks' && rank < 3 ? upgradeInfo(s, rank) : null;
        return (
          <div class="item" key={id} data-testid={`learned-${id}`}>
            {iconFor(`skill_${id}`) && <img class="icon" src={iconFor(`skill_${id}`)!} alt="" />}
            <div class="grow">
              {s?.name ?? id} {rank > 1 ? '★'.repeat(rank - 1) : ''}
              <div class="muted">{skillLine(s)}</div>
            </div>
            {up && (
              <button class="btn small" data-testid={`upgrade-${id}`} disabled={pet.level < up.gate || ch.gold < up.price} title={pet.level < up.gate ? `Cần Lv ${up.gate}` : ''} onClick={() => void world.intent('pet.skill_upgrade', { pet_id: pet.id, skill_id: id })}>
                Nâng bậc {rank + 1} · {up.price} vàng{pet.level < up.gate ? ` (Lv ${up.gate})` : ''}
              </button>
            )}
          </div>
        );
      })}
      <h3 class="pd-h">Có thể học</h3>
      {pool.length === 0 && <p class="muted">Linh thú đã học hết kỹ năng được phép.</p>}
      {pool.map((id) => {
        const s = defs[id];
        const lv = s?.learn_level ?? 1;
        const relearn = (pet.learned ?? []).includes(id);
        const price = learnPrice(s, relearn);
        return (
          <div class="item" key={id}>
            {iconFor(`skill_${id}`) && <img class="icon" src={iconFor(`skill_${id}`)!} alt="" />}
            <div class="grow">
              {s?.name ?? id}
              <div class="muted">
                Cần Lv {lv} · {skillLine(s)}
              </div>
              {s?.description && <div class="muted">{s.description}</div>}
            </div>
            <button class="btn small" data-testid={`learn-${id}`} disabled={pet.level < lv || ch.gold < price} onClick={() => (full ? setReplacing(id) : learn(id))}>
              {full ? 'Thay thế…' : 'Học'} · {price} vàng{relearn ? ' (học lại)' : ''}
            </button>
          </div>
        );
      })}
      {replacing && (
        <div class="item" data-testid="learn-replace">
          <div class="grow">
            <b>Đã đủ {slots} kỹ năng.</b> Chọn kỹ năng bị quên để học {defs[replacing]?.name ?? replacing} (kỹ năng quên đi mất cả bậc nâng):
            <div class="row">
              {pet.skills.map((id) => (
                <button key={id} class="btn small" onClick={() => learn(replacing, id)}>
                  {defs[id]?.name ?? id}
                </button>
              ))}
              <button class="btn small" onClick={() => setReplacing(null)}>
                Hủy
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function QuestDesk({ world, ch, npcId }: { world: GameWorld; ch: Character; npcId: string }) {
  // Người giao: chỉ nhiệm vụ của NPC này (đủ điều kiện). Báo cáo: nhiệm vụ đã xong nhận thưởng ở bất kỳ NPC nhiệm vụ nào.
  const views = questViews(ch, world.content).filter((v) => v.ready || (v.s && !v.s.claimed && v.q.giver === npcId) || (v.available && (v.q.giver ?? npcId) === npcId));
  if (views.length === 0) {
    const next = questViews(ch, world.content).find((v) => v.available);
    return <p class="muted">{next ? `Hiện ta không có việc cho bạn. ${next.q.name}: gặp ${npcLabel(world.content, next.q.giver)}.` : 'Hiện ta không có việc cho bạn.'}</p>;
  }
  return (
    <div class="list">
      {views.map(({ q, s, ready }) => (
        <div class="item quest" key={q.id}>
          <div class="grow">
            <b>{q.name}</b>
            <div class="muted">{q.description}</div>
            <QuestReward world={world} q={q} />
          </div>
          {!s && (
            <button class="btn small" data-testid={`quest-accept-${q.id}`} onClick={() => void world.intent('quest.accept', { quest_id: q.id })}>
              Nhận
            </button>
          )}
          {s && ready && (
            <button class="btn small primary" data-testid={`quest-claim-${q.id}`} onClick={() => void world.intent('quest.claim', { quest_id: q.id })}>
              Nhận thưởng
            </button>
          )}
          {s && !ready && <span class="muted">{s.claimed ? 'Đã xong' : `${s.progress}/${q.count ?? 1}`}</span>}
        </div>
      ))}
    </div>
  );
}

// ------------------------------------------------------------------ Bệ đá, trụ
function PedestalConfirm({ index, world }: { index: number; world: GameWorld }) {
  const map = currentMap.value;
  const ped = map?.pedestals.find((p) => p.index === index);
  if (!ped) return null;
  const st = STARTERS[ped.starter] ?? { name: ped.starter, blurb: '' };
  const sp = world.content.cat.species[ped.starter] as unknown as { element?: string; race?: string; base?: Record<string, number>; skills?: string[] } | undefined;
  const b = sp?.base ?? {};
  // Thang thanh: HP/10 cho cùng thang với các chỉ số khác; tối đa ~50.
  const bar = (label: string, v = 0) => (
    <div class="st-bar">
      <em>{label}</em>
      <i style={{ width: `${Math.min(100, v * 2)}%` }} />
    </div>
  );
  return (
    <>
      <h2>Bệ triệu hồi: {st.name}</h2>
      <div class="item starter-card" style={{ marginBottom: 12 }}>
        <PetPortrait species={ped.species} size={88} />
        <div class="grow">
          <div class="pd-tags">
            {sp?.element && <span>Hệ {ELEMENT_VI[sp.element] ?? sp.element}</span>}
            {sp?.race && <span>{RACE_VI[sp.race] ?? sp.race}</span>}
          </div>
          <p style={{ margin: '6px 0' }}>{st.blurb}</p>
          <div class="st-bars">
            {bar('Máu', (b.hp ?? 0) / 10)}
            {bar('Tấn công', b.atk)}
            {bar('Phép', b.mag)}
            {bar('Phòng thủ', b.def)}
            {bar('Tốc độ', b.spd)}
          </div>
          <div class="muted">Linh thú biết ngay một đòn đầu tiên của loài khi theo bạn. Sau khi chọn, bạn được đưa thẳng tới Bìa Rừng Lục Bảo; gặp Kiểm Lâm Lio để nhận nhiệm vụ đầu.</div>
        </div>
      </div>
      <div class="row">
        <button class="btn primary" data-testid="starter-confirm" onClick={() => void world.chooseStarter(index)}>
          Chọn {st.name}
        </button>
        <button class="btn" onClick={closeOverlay}>
          Xem bệ khác
        </button>
      </div>
    </>
  );
}

function PillarMenu({ world, ch }: { world: GameWorld; ch: Character }) {
  const pillar = currentMap.value?.pillar;
  if (!pillar) return <p>Không có trụ dịch chuyển ở đây.</p>;
  return (
    <>
      <h2>Trụ Thạch dịch chuyển</h2>
      <p class="muted">Chọn nơi muốn tới.</p>
      <div class="list">
        {pillar.dest.map((d) => {
          const low = (d.min_level ?? 0) > ch.level;
          return (
            <div class="item" key={d.map}>
              <div class="grow">
                {world.content.mapName(d.map)}
                {d.locked && <div class="muted">Chưa mở</div>}
                {low && <div class="muted">Cần cấp {d.min_level}</div>}
              </div>
              <button class="btn small" disabled={d.locked || low} data-testid={`travel-${d.map}`} onClick={() => void world.travel(d.map)}>
                Đi
              </button>
            </div>
          );
        })}
      </div>
    </>
  );
}
