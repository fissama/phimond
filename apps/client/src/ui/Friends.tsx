import { useState } from 'preact/hooks';
import type { Character, Person, SocialOps } from '@phimond/protocol';
import { session } from '../state/app.ts';
import { bondOf, talkTo, told, type Bond } from '../state/social.ts';
import { backOverlay } from '../state/ui.ts';
import type { GameWorld } from '../game/world.ts';
import { PetPortrait } from './PetArt.tsx';
import { Row, Screen } from './Screen.tsx';

const MAX_FRIENDS = 50;
type Tab = 'friends' | 'asks' | 'blocked';

/** Các việc làm được với một người, theo quan hệ hiện tại. Dùng chung cho bảng chạm ngoài map và màn Bạn bè. */
function Acts({ p, bond, away, onDone }: { p: { id: string; name: string }; bond: Bond; away?: boolean; onDone?: () => void }) {
  const [busy, setBusy] = useState(false);
  const [ask, setAsk] = useState<'block' | 'remove' | null>(null);
  const run = (op: Exclude<keyof SocialOps, 'chat.send'>, done?: string) => async () => {
    setBusy(true);
    const ok = told(await session.ask(op, { id: p.id }), done);
    setBusy(false);
    setAsk(null);
    if (ok) onDone?.();
  };
  if (ask)
    return (
      <div class="pl-ask" data-testid="player-confirm">
        <p>{ask === 'block' ? `Chặn ${p.name}? Hai bạn sẽ không thấy tin nhắn của nhau và không còn là bạn bè.` : `Huỷ kết bạn với ${p.name}?`}</p>
        <div class="pl-acts">
          <button class="btn danger" data-testid="player-confirm-yes" disabled={busy} onClick={ask === 'block' ? run('social.block', `Đã chặn ${p.name}`) : run('social.remove', 'Đã huỷ kết bạn')}>
            {ask === 'block' ? 'Chặn' : 'Huỷ kết bạn'}
          </button>
          <button class="btn" disabled={busy} onClick={() => setAsk(null)}>Thôi</button>
        </div>
      </div>
    );
  if (bond === 'blocked')
    return (
      <div class="pl-acts">
        <button class="btn primary" data-primary data-testid="player-unblock" disabled={busy} onClick={run('social.unblock', `Đã bỏ chặn ${p.name}`)}>Bỏ chặn</button>
      </div>
    );
  return (
    <div class="pl-acts">
      {bond === 'in' && (
        <>
          <button class="btn primary" data-primary data-testid="player-accept" disabled={busy} onClick={run('social.accept', `Bạn và ${p.name} đã là bạn bè`)}>Đồng ý</button>
          <button class="btn" data-testid="player-decline" disabled={busy} onClick={run('social.remove')}>Từ chối</button>
        </>
      )}
      {!away && <button class={`btn${bond === 'friend' ? ' primary' : ''}`} data-primary={bond === 'friend' || undefined} data-testid="player-chat" onClick={() => talkTo(p, session.social.peek())}>Trò chuyện</button>}
      {bond === 'none' && <button class="btn primary" data-primary data-testid="player-add" disabled={busy} onClick={run('social.request', `Đã gửi lời mời tới ${p.name}`)}>Kết bạn</button>}
      {bond === 'out' && <button class="btn" data-testid="player-cancel" disabled={busy} onClick={run('social.remove')}>Rút lời mời</button>}
      {bond === 'friend' && <button class="btn" data-testid="player-remove" disabled={busy} onClick={() => setAsk('remove')}>Huỷ kết bạn</button>}
      <span class="pl-soft">
        <button class="linkbtn" data-testid="player-block" disabled={busy} onClick={() => setAsk('block')}>Chặn</button>
        <button class="linkbtn" data-testid="player-report" disabled={busy} onClick={run('social.report', 'Đã báo xấu. Cảm ơn bạn.')}>Báo xấu</button>
      </span>
    </div>
  );
}

const BOND_TEXT: Record<Bond, string> = { none: 'Người chơi khác', friend: 'Bạn bè', in: 'Muốn kết bạn với bạn', out: 'Đang chờ trả lời lời mời', blocked: 'Đã chặn' };

/** Bảng nhỏ khi chạm vào một người chơi ngoài map hoặc bấm tên trong khung chat. */
export function PlayerCard({ id, name, world }: { id: string; name: string; world: GameWorld }) {
  const social = session.social.value;
  const here = session.others.value.actors.get(id);
  const known = [...(social?.friends ?? []), ...(social?.incoming ?? []), ...(social?.outgoing ?? []), ...(social?.blocked ?? [])].find((p) => p.id === id);
  const bond = bondOf(social, id);
  const level = here?.level ?? known?.level;
  return (
    <div class="pl-card" data-testid="player-card">
      <h2>{name}</h2>
      <div class="pl-who">
        {here?.pet && <PetPortrait species={here.pet} bust size={76} />}
        <div>
          {level !== undefined && <b>Cấp {level}</b>}
          <small>{BOND_TEXT[bond]}</small>
          {here?.pet && <small>Đang dắt {world.content.speciesName(here.pet)}</small>}
        </div>
      </div>
      {social ? <Acts p={{ id, name }} bond={bond} onDone={backOverlay} /> : <p class="muted">Trò chuyện và bạn bè chưa mở.</p>}
    </div>
  );
}

/** Màn Bạn bè: bạn, lời mời hai chiều và người đã chặn. */
export function Friends({ ch }: { ch: Character }) {
  const s = session.social.value;
  const [tab, setTab] = useState<Tab>(() => (session.social.peek()?.incoming.length ? 'asks' : 'friends'));
  const [sel, setSel] = useState('');
  const friends = [...(s?.friends ?? [])].sort((a, b) => Number(!!b.online) - Number(!!a.online) || a.name.localeCompare(b.name, 'vi'));
  const asks = [...(s?.incoming ?? []), ...(s?.outgoing ?? [])];
  const list = tab === 'friends' ? friends : tab === 'asks' ? asks : (s?.blocked ?? []);
  const cur = list.find((p) => p.id === sel) ?? list[0];
  const sub = (p: Person) => (tab === 'friends' ? (p.online ? 'Đang chơi' : 'Không trực tuyến') : BOND_TEXT[bondOf(s, p.id)]);
  const go = (t: Tab) => () => (setTab(t), setSel(''));
  return (
    <Screen
      title="Bạn bè"
      ch={ch}
      cls="s-friends"
      tabs={[
        { id: 'friends', label: 'Bạn bè', testid: 'fr-tab-friends', on: tab === 'friends', onClick: go('friends') },
        { id: 'asks', label: s?.incoming.length ? `Lời mời (${s.incoming.length})` : 'Lời mời', testid: 'fr-tab-asks', on: tab === 'asks', onClick: go('asks') },
        { id: 'blocked', label: 'Đã chặn', testid: 'fr-tab-blocked', on: tab === 'blocked', onClick: go('blocked') },
      ]}
      tail={tab === 'friends' ? <span data-testid="fr-count">{friends.length}/{MAX_FRIENDS}</span> : undefined}
    >
      <section class="s-list">
        <div class="s-rows">
          {list.map((p) => (
            <Row key={p.id} on={p === cur} testid={`fr-${p.name}`} name={p.name} sub={sub(p)} end={`Lv ${p.level}`} dim={tab === 'friends' && !p.online} onClick={() => setSel(p.id)} />
          ))}
        </div>
        {!s && <p class="s-none">Trò chuyện và bạn bè chưa mở trên máy chủ này.</p>}
        {s && list.length === 0 && <p class="s-none">{tab === 'friends' ? 'Chưa có bạn nào. Chạm vào một người chơi ngoài map rồi chọn Kết bạn.' : tab === 'asks' ? 'Không có lời mời nào.' : 'Bạn chưa chặn ai.'}</p>}
      </section>
      <aside class="s-detail">
        {cur && (
          <>
            <div class="d-scroll">
              <h2 class="m-title">{cur.name}</h2>
              <p class="d-desc">
                Cấp {cur.level}. {sub(cur)}.
              </p>
            </div>
            <div class="d-act">
              <Acts key={cur.id} p={cur} bond={bondOf(s, cur.id)} away={tab !== 'friends' || !cur.online} />
            </div>
          </>
        )}
      </aside>
    </Screen>
  );
}
