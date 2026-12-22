import { useEffect, useState } from 'preact/hooks';
import type { Character } from '@phimond/protocol';
import type { GameWorld } from '../game/world.ts';
import type { MailItem } from '../net/session.ts';
import { session } from '../state/app.ts';
import { mailUnclaimed } from '../state/ui.ts';
import { itemDef, itemIcon, num } from './items.tsx';
import { Row, Screen } from './Screen.tsx';
import { iconFor } from './skin.ts';

/** Hòm thư: danh sách thư bên trái, quà của thư đang chọn ở bên phải, nút Nhận luôn nằm trong màn. */
export function Mailbox({ world, ch }: { world: GameWorld; ch: Character }) {
  const [list, setList] = useState<MailItem[] | null>(null);
  const [err, setErr] = useState('');
  const [sel, setSel] = useState('');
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
  const all = list ?? [];
  const open = all.filter((m) => !m.claimed);
  const done = all.filter((m) => m.claimed);
  const cur = all.find((m) => m.id === sel) ?? open[0] ?? done[0];
  const icon = iconFor('gift_box');
  const bag = ch.bag ?? { used: 0, max: 48 };
  const row = (m: MailItem) => (
    <Row key={m.id} on={m === cur} testid={`mail-${m.id}`} icon={icon ? <img src={icon} alt="" /> : null} name={m.title} sub={m.claimed ? 'Đã nhận' : giftCount(m)} dim={!!m.claimed} onClick={() => setSel(m.id)} />
  );
  return (
    <Screen
      title="Hòm thư"
      ch={ch}
      crystals
      cls="s-mail"
      hints={[['↑ ↓', 'Chọn'], ['Enter', 'Nhận'], ['Esc', 'Lùi lại']]}
    >
      <section class="s-list" data-testid="mail-list">
        <p class="s-more m-cap">
          Túi {bag.used}/{bag.max} ô. Thư không hết hạn, túi đủ chỗ mới nhận được.
        </p>
        <div class="s-rows">
          {open.map(row)}
          {done.length > 0 && <h3>Đã nhận gần đây</h3>}
          {done.map(row)}
        </div>
        {err && <p class="s-none">{err}</p>}
        {list === null && !err && <p class="s-none">Đang tải…</p>}
        {list !== null && all.length === 0 && <p class="s-none">Chưa có thư nào. Quà sự kiện, mốc thành tích và đồ rơi khi túi đầy sẽ gửi về đây.</p>}
        {open.length > 1 && (
          <button class="btn" data-testid="mail-claim-all" onClick={() => void world.intent('mail.claim_all', {}).then(load)}>
            Nhận tất cả ({open.length} thư)
          </button>
        )}
      </section>
      <aside class="s-detail">
        {cur && (
          <>
            <div class="d-scroll">
              <h2 class="m-title">{cur.title}</h2>
              {cur.body && <p class="d-desc">{cur.body}</p>}
              <h3>Quà kèm theo</h3>
              <Gifts world={world} m={cur} />
            </div>
            <div class="d-act">
              {cur.claimed ? (
                <p class="d-note">Thư này đã nhận.</p>
              ) : (
                <button class="btn primary" data-primary data-testid={`mail-claim-${cur.id}`} onClick={() => void world.intent('mail.claim', { mail_id: cur.id }).then((ok) => (ok && setSel(''), load()))}>
                  Nhận
                </button>
              )}
            </div>
          </>
        )}
      </aside>
    </Screen>
  );
}

function giftCount(m: MailItem): string {
  const a = m.attachments;
  const n = Object.keys(a.items ?? {}).length + (a.gold ? 1 : 0) + (a.crystals ? 1 : 0) + (a.pet_ids?.length ?? 0) + (a.equipment_ids?.length ?? 0) + (a.grant_pets?.length ?? 0);
  return n > 0 ? `${n} phần quà` : 'Không có quà';
}

function Gifts({ world, m }: { world: GameWorld; m: MailItem }) {
  const a = m.attachments;
  const rows: { key: string; img: string | null; name: string; rarity?: number; n: string }[] = [];
  if (a.gold) rows.push({ key: 'gold', img: iconFor('currency-gold'), name: 'Vàng', n: num(a.gold) });
  if (a.crystals) rows.push({ key: 'crystal', img: iconFor('currency-crystal'), name: 'Tinh Thạch', n: num(a.crystals) });
  for (const g of a.grant_pets ?? []) rows.push({ key: `p${g.species_id}`, img: iconFor('menu-pet'), name: world.content.speciesName(g.species_id), n: `Lv ${g.level}` });
  if (a.pet_ids?.length) rows.push({ key: 'pets', img: iconFor('menu-pet'), name: 'Linh thú chờ về kho', n: num(a.pet_ids.length) });
  if (a.equipment_ids?.length) rows.push({ key: 'gear', img: iconFor('gear_weapon_1'), name: 'Trang bị chờ về túi', n: num(a.equipment_ids.length) });
  for (const [id, n] of Object.entries(a.items ?? {})) rows.push({ key: id, img: itemIcon(world, id), name: world.content.itemName(id), rarity: itemDef(world, id)?.rarity ?? 1, n: num(n) });
  if (rows.length === 0) return <p class="d-note">Không có quà.</p>;
  return (
    <dl class="f-need m-gifts">
      {rows.map((r) => (
        <div key={r.key}>
          <dt class={`rn r${r.rarity ?? 1}`}>
            {r.img && <img src={r.img} alt="" />}
            {r.name}
          </dt>
          <dd>{r.n}</dd>
        </div>
      ))}
    </dl>
  );
}
