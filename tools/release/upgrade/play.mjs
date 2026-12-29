// Đưa nhân vật bản cũ vào bản mới như người chơi thật: đăng nhập, đi ngay, chờ lưu nền, mua, đánh, thoát, vào lại.
// Chạy qua run.sh. In số lỗi theo loại; "loi" phải rỗng.
import fs from 'node:fs';
const [, , , savePath, dataDir] = process.argv;
globalThis.spawns = {};
const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(`${d}/${e.name}`) : e.name.endsWith('.json') ? [`${d}/${e.name}`] : []));
for (const f of walk(`${dataDir}/maps`)) { const m = JSON.parse(fs.readFileSync(f, 'utf8')); if (m.wild_spawns?.length) globalThis.spawns[m.id] = m.wild_spawns; }
const url = process.argv[2]; const people = JSON.parse(fs.readFileSync(savePath)); const sleep = (t) => new Promise((r) => setTimeout(r, t));
const bad = {}; const note = {}; const fail = (k, u) => ((bad[k] ??= []).push(u)); const say = (k) => (note[k] = (note[k] ?? 0) + 1);
async function enter(p, i) {
  const r = await fetch(url + '/api/login', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Forwarded-For': `10.9.${i >> 8}.${i & 255}` }, body: JSON.stringify({ username: p.user, password: 'matkhau-cu-12345' }) });
  if (!r.ok) throw new Error('login ' + r.status);
  const { token } = await r.json(); const ws = new WebSocket(url.replace('http', 'ws') + '/ws'); const w = new Map(); let n = 0; const c = { st: null };
  ws.onmessage = (e) => { const m = JSON.parse(e.data); const f = w.get(m.request_id); if (f) { w.delete(m.request_id); if (m.op === 'state') c.st = m.data.character; f(m.op === 'error' ? m.data.message : ''); } };
  await new Promise((a, b) => ((ws.onopen = a), (ws.onerror = b)));
  c.do = (op, data) => new Promise((ok) => { const id = `u${Date.now()}-${++n}`; w.set(id, ok); setTimeout(() => { if (w.delete(id)) ok('TIMEOUT'); }, 8000); ws.send(JSON.stringify({ op, request_id: id, data })); });
  c.close = () => ws.close(); const e = await c.do('auth.session', { token }); if (e) throw new Error('auth ' + e); return c;
}
const broken = (m) => m === 'could not apply action' || m === 'TIMEOUT';
await Promise.all(people.map(async (p, i) => {
  try {
    await sleep(i * 40); const old = p.state; let c = await enter(p, i); const s = c.st;
    if (old.draft) { if (!s.draft) fail('nhap bi doi', p.user); c.close(); return; }
    const pets = new Map(s.pets.map((x) => [x.id, x]));
    for (const q of old.pets) { const x = pets.get(q.id); if (!x) fail('mat linh thu', p.user); else if (x.level !== q.level || (q.xp > 0 && x.xp < 1)) fail('linh thu doi cap', p.user); }
    if (s.gold !== old.gold || s.crystals !== old.crystals) fail('sai vang', p.user);
    for (const [k, v] of Object.entries(old.inventory)) if ((s.inventory[k] ?? 0) !== v) fail('sai tui ' + k, p.user);
    if (s.level !== old.level) fail('sai cap', p.user);
    if (s.map_id !== old.map_id) say(`doi cho ${old.map_id} -> ${s.map_id}`);
    if (Object.keys(s.quests).some((q) => q.startsWith('p17'))) say('nhan truyen moi');
    if (!!s.battle !== !!old.battle) fail('tran dang do bi mat', p.user);
    if (s.battle) { const e = await c.do('battle.action', { battle_id: s.battle.id, turn: s.battle.turn, choice: 'attack' }); if (e) fail('danh tiep: ' + e, p.user); else say('danh tiep tran do'); let g = 0; while (c.st.battle && g++ < 60) { if (await c.do('battle.action', { battle_id: c.st.battle.id, turn: c.st.battle.turn, choice: 'attack' })) await c.do('battle.action', { battle_id: c.st.battle.id, turn: c.st.battle.turn, choice: 'defend' }); } if (!c.st.battle) say('danh xong tran do'); }
    // Đi ngay, chờ lưu nền, đi tiếp, rồi mới làm lệnh bền.
    let steps = 0; const go = async () => { for (const d of ['left', 'right', 'up', 'down', 'left', 'right']) { const e = await c.do('world.move', { direction: d }); if (broken(e) || /checkpoint/.test(e)) fail('di: ' + e, p.user); else if (!e) steps++; await sleep(160); } };
    await go(); await sleep(2600); await go(); if (!steps) fail('khong di duoc', p.user);
    if (c.st.pets.length) { const e = await c.do('pet.party_set', { pet_ids: [c.st.active_pet_id] }); if (e) fail('doi doi hinh: ' + e, p.user); }
    if (p.kind === 'canh cua hang') { for (let k = 0; k < 6 && (c.st.x !== old.x || c.st.y !== old.y); k++) { const d = c.st.y > old.y ? 'up' : c.st.y < old.y ? 'down' : c.st.x > old.x ? 'left' : 'right'; await c.do('world.move', { direction: d }); await sleep(160); } const g = c.st.gold; const e = await c.do('shop.buy', { item_id: 'potion', quantity: 1 }); if (e) fail('mua: ' + e, p.user); else if (c.st.gold >= g) fail('mua khong tru vang', p.user); else say('mua duoc'); }
    if (p.kind === '20 tran' && !c.st.battle) { let e = 'x'; for (let k = 0; k < 8 && e; k++) { const sp = `emerald_forest_deep_woods`; const list = globalThis.spawns[c.st.map_id] ?? []; const near = list.filter((q) => Math.abs(q.x - c.st.x) + Math.abs(q.y - c.st.y) <= 2)[k]; if (!near) break; e = await c.do('world.encounter', { spawn_id: near.id }); if (broken(e)) fail('gap quai: ' + e, p.user); } if (!e) say('vao tran moi'); }
    const last = c.st; c.close(); await sleep(3000); c = await enter(p, i + 5000);
    if (c.st.x !== last.x || c.st.y !== last.y || c.st.map_id !== last.map_id) fail('vao lai sai cho', p.user); if (c.st.gold !== last.gold || c.st.pets.length !== last.pets.length) fail('vao lai sai do', p.user); c.close(); say('tron vong');
  } catch (e) { fail(String(e.message ?? e), p.user); }
}));
console.log(JSON.stringify({ tong: people.length, loi: Object.fromEntries(Object.entries(bad).map(([k, v]) => [k, v.length])), ghi_chu: note }, null, 1)); process.exit(0);
