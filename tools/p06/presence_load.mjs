// Đo P06-S01: N người thật (giao thức công khai) cùng đi lại trên một map, ghi độ trễ và lượng tin mỗi người nhận.
// Chỉ chạy với devserver (dữ liệu trong bộ nhớ): đăng ký nhiều tài khoản. Server cần
//   GAME_PRESENCE=1 GAME_TRUSTED_PROXIES=127.0.0.1/32   (để mỗi tài khoản có một IP riêng, không đụng giới hạn đăng ký)
// Dùng: node tools/p06/presence_load.mjs [url=http://127.0.0.1:8097] [người=50] [giây=60]
const [url = 'http://127.0.0.1:8097', users = '50', seconds = '60'] = process.argv.slice(2);
const N = Number(users);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const pct = (a, p) => (a.length ? a.sort((x, y) => x - y)[Math.min(a.length - 1, Math.floor(a.length * p))] : NaN);
const ack = [];
const age = [];
const moved = new Map(); // tên → các lần đổi ô [x, y, lúc gửi]
let rejected = 0;
let bytes = 0;
let frames = 0;
let heard = 0;
let chats = 0;
let measuring = false;

async function api(path, body, token, ip) {
  const r = await fetch(url + path, { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Forwarded-For': ip, ...(token ? { Authorization: `Bearer ${token}` } : {}) }, body: JSON.stringify(body) });
  if (!r.ok) throw new Error(`${path} ${r.status} ${await r.text()}`);
  return r.json();
}

async function bot(i) {
  const ip = `10.6.${i >> 8}.${(i & 255) + 1}`;
  const auth = await api('/api/register', { username: `lv30p${i}x${Date.now().toString(36)}`, password: 'matkhau-tai-12345', email: '', terms: true }, '', ip);
  const ws = new WebSocket(url.replace('http', 'ws') + '/ws');
  const wait = new Map();
  const b = { name: `Tải ${i}`, seen: new Map(), state: null };
  let n = 0;
  const send = (op, data) => new Promise((ok, no) => { const id = `${i}-${++n}`; wait.set(id, { ok, no }); ws.send(JSON.stringify({ op, request_id: id, data })); });
  ws.onmessage = (e) => {
    const m = JSON.parse(e.data);
    if (m.op === 'presence') {
      if (measuring) (bytes += e.data.length), frames++;
      if (m.data.reset) b.seen.clear();
      for (const a of m.data.actors ?? []) {
        b.seen.set(a.id, a);
        const t = moved.get(a.name);
        if (measuring && t && t.x === a.x && t.y === a.y) age.push(performance.now() - t.at);
      }
      for (const id of m.data.gone ?? []) b.seen.delete(id);
      return;
    }
    if (m.op === 'chat') {
      if (measuring) heard++;
      return;
    }
    if (m.op === 'social') return;
    const w = wait.get(m.request_id);
    if (!w) return;
    wait.delete(m.request_id);
    if (m.op === 'ack') return w.ok(m);
    if (m.op === 'error') return w.no(new Error(m.data.message));
    b.state = m.data.character;
    w.ok(m);
  };
  await new Promise((ok, no) => ((ws.onopen = ok), (ws.onerror = no)));
  await send('auth.session', { token: auth.token });
  if (b.state.draft) await send('character.create', { name: b.name, gender: i % 2 ? 'male' : 'female' });
  b.name = b.state.name;
  if (!b.state.pets?.length) {
    // Sảnh Triệu Linh Điện: đứng ở (9,5), đi lên hai ô là tới bệ giữa (9,2).
    for (let k = 0; k < 2; k++) await send('world.move', { direction: 'up' }), await sleep(250);
    await send('starter.choose', { pedestal: 1 });
  }
  b.walk = async (until) => {
    let dir = 'right';
    for (; performance.now() < until; ) {
      const t = performance.now();
      const { x, y } = b.state;
      if (measuring && Math.random() < 0.02) send('chat.send', { channel: 'map', text: `chào từ ${b.name}` }).then(() => chats++, () => rejected++); // mỗi người khoảng 5 câu/phút
      try {
        await send('world.move', { direction: dir });
        if (measuring) ack.push(performance.now() - t);
        if (b.state.x !== x || b.state.y !== y) moved.set(b.name, { x: b.state.x, y: b.state.y, at: performance.now() });
        else dir = dir === 'right' ? 'left' : 'right';
        if (b.state.x > 17) dir = 'left'; // không ra bãi quái
      } catch {
        rejected++;
        dir = dir === 'right' ? 'left' : 'right';
      }
      await sleep(Math.max(0, 250 - (performance.now() - t)));
    }
  };
  b.close = () => ws.close();
  return b;
}

const bots = [];
for (let i = 0; i < N; i++) bots.push(await bot(i));
const maps = new Set(bots.map((b) => b.state.map_id));
const end = performance.now() + 5000 + Number(seconds) * 1000;
const runs = bots.map((b, i) => sleep(i * 37).then(() => b.walk(end)));
await sleep(5000);
measuring = true;
const cpu0 = await fetch(url + '/healthz').then((r) => r.status);
await Promise.all(runs);
measuring = false;
await sleep(500);
const seen = bots.map((b) => b.seen.size);
console.log(JSON.stringify({ nguoi: N, map: [...maps], healthz: cpu0, moi_nguoi_thay: [Math.min(...seen), Math.max(...seen)], buoc_di: ack.length, tu_choi: rejected, chat_gui: chats, chat_nghe: heard, ack_ms: { p50: +pct(ack, 0.5).toFixed(1), p95: +pct(ack, 0.95).toFixed(1), p99: +pct(ack, 0.99).toFixed(1) }, thay_nguoi_khac_ms: { p50: +pct(age, 0.5).toFixed(1), p95: +pct(age, 0.95).toFixed(1), p99: +pct(age, 0.99).toFixed(1) }, kB_moi_giay_moi_nguoi: +(bytes / 1024 / N / Number(seconds)).toFixed(1), tin_moi_giay_moi_nguoi: +(frames / N / Number(seconds)).toFixed(1) }, null, 1));
bots.forEach((b) => b.close());
process.exit(0);
