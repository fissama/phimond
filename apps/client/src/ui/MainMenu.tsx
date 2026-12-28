import type { Character } from '@phimond/protocol';
import type { GameWorld } from '../game/world.ts';
import { viName } from '../game/content.ts';
import { partyOf } from '../game/party.ts';
import { petXPNeed } from '../game/xp.ts';
import { session } from '../state/app.ts';
import { closeOverlay, goOverlay, mailUnclaimed, type Overlay } from '../state/ui.ts';
import { PetPortrait } from './PetArt.tsx';
import { Screen } from './Screen.tsx';
import { UkBar } from './UkBar.tsx';
import { iconFor } from './skin.ts';

type Page = Extract<Overlay, { kind: 'menu' }>['page'];

/** Menu chính: lệnh bên trái, đội hình bên phải (nhìn một lần biết máu, cấp, còn bao nhiêu EXP). */
export function MainMenu({ world, ch }: { world: GameWorld; ch: Character }) {
  const go = (page: Page) => goOverlay({ kind: 'menu', page });
  const img = (id: string) => (iconFor(id) ? <img src={iconFor(id)!} alt="" /> : undefined);
  const cmds: [Page, string, string, string, string?][] = [
    ['pets', 'Linh thú', 'menu-pet', 'root-pets', 'P'],
    ['gear', 'Trang bị', 'gear_weapon_3', 'root-gear', 'U'],
    ['bag', 'Túi đồ', 'menu-inventory', 'root-bag', 'I'],
    ['recipes', 'Công thức', 'bp_race_dragon', 'root-recipes'],
    ['quests', 'Nhiệm vụ', 'menu-quest', 'root-quests', 'J'],
    ['mail', 'Hòm thư', 'gift_box', 'menu-mail'],
    ['crystal', 'Tiệm Tinh Thạch', 'menu-shop', 'menu-crystal'],
    ...(session.social.value ? ([['friends', 'Bạn bè', 'button-chat', 'menu-friends']] as [Page, string, string, string][]) : []),
    ['settings', 'Cài đặt', 'menu-settings', 'menu-settings-root'],
  ];
  const mail = mailUnclaimed.value;
  const asks = session.social.value?.incoming.length ?? 0;
  return (
    <Screen title={ch.name} sub={`Cấp ${ch.level}, ${world.content.mapName(ch.map_id)}`} ch={ch} crystals cls="s-root" hints={[['↑ ↓', 'Chọn'], ['Enter', 'Mở'], ['Esc', 'Đóng']]}>
      <section class="s-list">
        <div class="s-rows">
          {cmds.map(([page, label, icon, testid, key]) => (
            <button key={page} class="s-row cmd" data-nav="cmd" data-testid={testid} onClick={() => go(page)}>
              <span class="s-ico">{img(icon)}</span>
              <span class="s-txt">
                <b>{label}</b>
              </span>
              <span class="s-end">{page === 'mail' && mail > 0 ? <em class="s-new">{mail} thư mới</em> : page === 'friends' && asks > 0 ? <em class="s-new">{asks} lời mời</em> : key ? <kbd class="s-key">{key}</kbd> : null}</span>
            </button>
          ))}
        </div>
        <div class="m-session">
          <button class="s-link" data-nav="cmd" data-testid="switch-char" onClick={() => (closeOverlay(), void session.leave())}>
            Đổi nhân vật
          </button>
          <button class="s-link" data-nav="cmd" data-testid="logout" onClick={() => void session.logout().then(() => location.reload())}>
            Đăng xuất
          </button>
        </div>
      </section>
      <aside class="s-detail">
        <div class="d-scroll m-party">
          {partyOf(ch).map((p, i) => {
            const need = petXPNeed(world.content.cat, p.species_id, p.level);
            const bar = (kind: 'hp' | 'mp' | 'xp', k: string, v: number, max: number) => (
              <span class="nbar">
                <em>{k}</em>
                <UkBar kind={kind} v={v} max={max} label={k} />
                <b>
                  {Math.floor(v)}/{max}
                </b>
              </span>
            );
            return (
              <button key={p.id} class="m-pet" data-nav="cmd" onClick={() => goOverlay({ kind: 'menu', page: 'pets', pet: p.id })}>
                <PetPortrait species={p.species_id} bust size={84} />
                <span>
                  <b>{viName(p.name)}</b>
                  <small>
                    Lv {p.level}, {i === 0 ? 'ra trận' : 'dự bị'}
                  </small>
                  {bar('hp', 'HP', p.hp, p.max_hp)}
                  {bar('mp', 'MP', p.mp, p.max_mp)}
                  {bar('xp', 'EXP', p.xp ?? 0, need)}
                </span>
              </button>
            );
          })}
          {partyOf(ch).length === 0 && <p class="s-none">Chưa có linh thú. Chọn một bệ đá ở Triệu Linh Điện.</p>}
        </div>
      </aside>
    </Screen>
  );
}
