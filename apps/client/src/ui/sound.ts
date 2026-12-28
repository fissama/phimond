import { settings } from '../state/settings.ts';
import { assetUrl } from '../assetUrl.ts';

/**
 * Hiệu ứng âm thanh tổng hợp bằng WebAudio (chưa có file âm thanh vẽ riêng): đòn đánh, phép, trượt, thắng/thua,
 * nhặt tiền, bấm nút, mở bảng. AudioContext chỉ tạo sau thao tác đầu tiên của người chơi (chính sách autoplay).
 * Âm lượng theo Cài đặt (0 = tắt). Nợ: thay bằng bộ âm thanh thật + nhạc nền theo map.
 */
export type Sfx = 'hit' | 'magic' | 'miss' | 'win' | 'lose' | 'flee' | 'coin' | 'click' | 'open' | 'level' | 'close' | 'confirm' | 'error' | 'select' | 'tick' | 'sparkle' | 'back' | 'portal' | 'heal' | 'buff' | 'guard' | 'down';

/**
 * HDP E1–E2: âm thanh ghi thật (Kenney Interface Sounds, CC0 — xem `public/audio/sfx/AUDIO.md`). Mỗi sự kiện có 2–3 bản,
 * chọn ngẫu nhiên, lệch cao độ nhẹ, giới hạn số tiếng cùng lúc. Sự kiện chưa có file ghi thật (đòn đánh, phép, thắng/thua…)
 * vẫn dùng tiếng tổng hợp bên dưới cho tới khi có gói Impact/RPG Audio.
 */
const SAMPLES: Partial<Record<Sfx, { files: string[]; gain: number; pitch?: number }>> = {
  click: { files: ['click_001', 'click_002', 'click_003'], gain: 0.55 },
  open: { files: ['open_001', 'open_002', 'open_003'], gain: 0.6 },
  close: { files: ['close_001', 'close_002', 'close_003'], gain: 0.55 },
  back: { files: ['back_001', 'back_002'], gain: 0.55 },
  confirm: { files: ['confirmation_001', 'confirmation_002'], gain: 0.6 },
  error: { files: ['error_004', 'error_006'], gain: 0.6 },
  select: { files: ['select_001', 'select_002', 'select_003'], gain: 0.45 },
  tick: { files: ['tick_001', 'tick_002'], gain: 0.25, pitch: 0.08 },
  coin: { files: ['drop_002', 'drop_003'], gain: 0.65 },
  sparkle: { files: ['glass_002', 'glass_004'], gain: 0.5 },
  level: { files: ['maximize_006', 'maximize_008'], gain: 0.7 },
};
const MAX_VOICES = 10;
const buffers = new Map<string, AudioBuffer | null>();
const loading = new Map<string, Promise<AudioBuffer | null>>();
let voices = 0;

function loadSample(a: AudioContext, name: string): Promise<AudioBuffer | null> {
  const hit = buffers.get(name);
  if (hit !== undefined) return Promise.resolve(hit);
  let p = loading.get(name);
  if (!p) {
    p = fetch(assetUrl(`audio/sfx/${name}.mp3`))
      .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(String(r.status)))))
      .then((ab) => a.decodeAudioData(ab))
      .then((b) => (buffers.set(name, b), b))
      .catch(() => (buffers.set(name, null), null));
    loading.set(name, p);
  }
  return p;
}

/** Tải trước toàn bộ mẫu ngay sau thao tác đầu tiên (nhỏ: ~200 KB), để lần bấm đầu đã có tiếng thật. */
function preload(a: AudioContext): void {
  for (const s of Object.values(SAMPLES)) for (const f of s!.files) void loadSample(a, f);
}

/** Phát mẫu ghi thật; trả false nếu chưa có (để rơi về tiếng tổng hợp). */
function playSample(a: AudioContext, kind: Sfx, vol: number): boolean {
  const spec = SAMPLES[kind];
  if (!spec) return false;
  const name = spec.files[Math.floor(Math.random() * spec.files.length)]!;
  const buf = buffers.get(name);
  if (!buf) {
    if (buf === undefined) void loadSample(a, name);
    return false;
  }
  if (voices >= MAX_VOICES) return true;
  const src = a.createBufferSource();
  src.buffer = buf;
  src.playbackRate.value = 1 + (Math.random() * 2 - 1) * (spec.pitch ?? 0.04);
  const g = a.createGain();
  g.gain.value = vol * spec.gain;
  src.connect(g).connect(a.destination);
  voices++;
  src.onended = () => voices--;
  src.start();
  return true;
}

let ctx: AudioContext | null = null;
let unlocked = false;

function audio(): AudioContext | null {
  if (!unlocked) return null;
  if (!ctx) {
    try {
      const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      ctx = AC ? new AC() : null;
    } catch {
      ctx = null;
    }
  }
  if (ctx?.state === 'suspended') void ctx.resume();
  if (ctx && buffers.size === 0) preload(ctx);
  return ctx;
}

if (typeof window !== 'undefined') {
  const unlock = () => {
    unlocked = true;
    audio();
  };
  window.addEventListener('pointerdown', unlock, { once: true, capture: true });
  window.addEventListener('keydown', unlock, { once: true, capture: true });
  // Tiếng bấm nhẹ cho mọi nút giao diện (không gồm canvas cảnh).
  window.addEventListener(
    'click',
    (e) => {
      const t = e.target as HTMLElement | null;
      if (t?.closest?.('button:not(:disabled)')) sfx('click');
    },
    { capture: true },
  );
}

function tone(a: AudioContext, out: GainNode, type: OscillatorType, f0: number, f1: number, t0: number, dur: number, vol: number) {
  const o = a.createOscillator();
  const g = a.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f0, t0);
  o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t0 + dur);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(vol, t0 + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g).connect(out);
  o.start(t0);
  o.stop(t0 + dur + 0.02);
}

/** Tiếng ồn lọc quét từ tần số f0 sang f1: lửa bùng, gió rít, nước tạt, đá vỡ tuỳ dải lọc. */
function sweep(a: AudioContext, out: AudioNode, t0: number, dur: number, vol: number, type: BiquadFilterType, f0: number, f1: number, q = 0.8, attack = 0.01) {
  const len = Math.floor(a.sampleRate * dur);
  const buf = a.createBuffer(1, len, a.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
  const src = a.createBufferSource();
  src.buffer = buf;
  const f = a.createBiquadFilter();
  f.type = type;
  f.Q.value = q;
  f.frequency.setValueAtTime(f0, t0);
  f.frequency.exponentialRampToValueAtTime(Math.max(40, f1), t0 + dur);
  const g = a.createGain();
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(vol, t0 + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(f).connect(g).connect(out);
  src.start(t0);
}

function noise(a: AudioContext, out: GainNode, t0: number, dur: number, vol: number, hp = 800) {
  const len = Math.floor(a.sampleRate * dur);
  const buf = a.createBuffer(1, len, a.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = a.createBufferSource();
  src.buffer = buf;
  const f = a.createBiquadFilter();
  f.type = 'highpass';
  f.frequency.value = hp;
  const g = a.createGain();
  g.gain.value = vol;
  src.connect(f).connect(g).connect(out);
  src.start(t0);
}

/**
 * HDP E3: bước chân theo bề mặt — đá (thành, điện) giòn và ngắn; đất/cỏ (rừng) trầm và mềm. Tiếng tổng hợp lọc thấp,
 * rất nhỏ, lệch cao độ trái/phải để không lặp máy móc; tối đa một bước mỗi 150 ms.
 */
let stepAlt = false;
let lastStep = 0;
export function footstep(surface: 'stone' | 'soil'): void {
  const vol = settings.value.sound;
  if (vol <= 0) return;
  const a = audio();
  if (!a) return;
  const now = a.currentTime;
  if (now - lastStep < 0.15) return;
  lastStep = now;
  stepAlt = !stepAlt;
  const len = Math.floor(a.sampleRate * 0.09);
  const buf = a.createBuffer(1, len, a.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, surface === 'stone' ? 4 : 2.2);
  const src = a.createBufferSource();
  src.buffer = buf;
  src.playbackRate.value = (stepAlt ? 1 : 0.9) + Math.random() * 0.08;
  const f = a.createBiquadFilter();
  f.type = surface === 'stone' ? 'bandpass' : 'lowpass';
  f.frequency.value = surface === 'stone' ? 1700 : 520;
  f.Q.value = surface === 'stone' ? 1.4 : 0.7;
  const g = a.createGain();
  g.gain.value = vol * (surface === 'stone' ? 0.16 : 0.22);
  src.connect(f).connect(g).connect(a.destination);
  src.start(now + 0.005);
}

/** HDP G1: tiếng gõ chữ hội thoại — mỗi vài ký tự một tick rất nhỏ (không phát khi tắt âm thanh). */
let lastType = 0;
export function typeTick(): void {
  const vol = settings.value.sound;
  if (vol <= 0) return;
  const a = audio();
  if (!a || a.currentTime - lastType < 0.05) return;
  lastType = a.currentTime;
  const out = a.createGain();
  out.gain.value = vol * 0.35;
  out.connect(a.destination);
  tone(a, out, 'triangle', 1500 + Math.random() * 200, 1300, a.currentTime + 0.002, 0.025, 0.08);
}

/** Trải các tiếng đòn dày (chiêu diện rộng trúng 3 con trong ~0,2 giây) để không chồng thành tiếng nổ chói. */
let lastStrike = 0;
/**
 * Tiếng trúng đòn theo hệ và độ nặng: phép mỗi hệ một chất tiếng, vật lý là cú đập có thân trầm; chí mạng và hạ gục
 * thêm lớp trầm; bị kháng thì nhỏ và đục. Lệch cao độ nhẹ để đánh nhiều lần không nghe như máy.
 */
export function strikeSfx(kind: string, element: string, tier: 'weak' | 'normal' | 'super' | 'crit' | 'ko'): void {
  const vol = settings.value.sound;
  if (vol <= 0) return;
  const a = audio();
  if (!a) return;
  const now = a.currentTime;
  const near = now - lastStrike < 0.2;
  lastStrike = now;
  const out = a.createGain();
  out.gain.value = vol * 0.68 * (tier === 'weak' ? 0.55 : near ? 0.65 : 1);
  out.connect(a.destination);
  const t = now + 0.004;
  const p = 0.94 + Math.random() * 0.12;
  if (kind === 'dot') {
    if (element === 'fire') sweep(a, out, t, 0.2, 0.3, 'bandpass', 900 * p, 400);
    else [0, 0.07].forEach((d) => tone(a, out, 'sine', 300 * p, 520 * p, t + d, 0.06, 0.2));
    return;
  }
  // Thân cú đập: mọi đòn đều có để cảm được va chạm.
  tone(a, out, 'sine', 170 * p, 52, t, 0.16, kind === 'magic' ? 0.35 : 0.6);
  switch (element) {
    case 'fire':
      sweep(a, out, t, 0.42, 0.75, 'lowpass', 2600 * p, 260, 0.7, 0.025);
      sweep(a, out, t + 0.05, 0.3, 0.16, 'bandpass', 3800, 1800, 3);
      break;
    case 'water':
      sweep(a, out, t, 0.34, 0.5, 'bandpass', 2400 * p, 620, 1);
      [0, 0.06, 0.12].forEach((d, i) => tone(a, out, 'sine', (420 + i * 150) * p, (760 + i * 210) * p, t + 0.05 + d, 0.07, 0.16));
      break;
    case 'wind':
      sweep(a, out, t, 0.36, 0.7, 'bandpass', 900 * p, 3600, 2.2, 0.06);
      break;
    case 'earth':
      tone(a, out, 'triangle', 95 * p, 38, t, 0.32, 0.8);
      [0, 0.06, 0.13].forEach((d) => sweep(a, out, t + d, 0.1, 0.5, 'lowpass', 900, 220));
      break;
    case 'light':
      [1175, 1760, 2349].forEach((f, i) => tone(a, out, 'sine', f * p, f * p, t + i * 0.035, 0.4 - i * 0.06, 0.2 - i * 0.04));
      break;
    case 'dark':
      tone(a, out, 'sawtooth', 210 * p, 62, t, 0.4, 0.2);
      tone(a, out, 'sawtooth', 217 * p, 58, t, 0.4, 0.18);
      sweep(a, out, t, 0.36, 0.3, 'lowpass', 300, 1100, 2, 0.12);
      break;
    default:
      if (kind === 'magic') {
        tone(a, out, 'sine', 560 * p, 1320 * p, t, 0.22, 0.26);
        sweep(a, out, t, 0.2, 0.22, 'highpass', 2600, 5200);
      } else sweep(a, out, t, 0.1, 0.85, 'bandpass', 1900 * p, 700, 0.9, 0.004);
  }
  if (tier === 'crit' || tier === 'ko' || tier === 'super') {
    tone(a, out, 'sine', 90, 34, t, tier === 'super' ? 0.22 : 0.34, tier === 'super' ? 0.5 : 0.85);
    if (tier !== 'super') sweep(a, out, t, 0.14, 0.5, 'highpass', 3200, 1500);
  }
}

export function sfx(kind: Sfx): void {
  const vol = settings.value.sound;
  if (vol <= 0) return;
  const a = audio();
  if (!a) return;
  if (playSample(a, kind, vol)) return;
  const out = a.createGain();
  out.gain.value = vol * 0.5;
  out.connect(a.destination);
  const t = a.currentTime + 0.005;
  switch (kind) {
    case 'hit':
      noise(a, out, t, 0.12, 0.9, 1200);
      tone(a, out, 'square', 180, 60, t, 0.12, 0.35);
      break;
    case 'magic':
      tone(a, out, 'sine', 520, 1400, t, 0.25, 0.35);
      tone(a, out, 'triangle', 780, 2100, t + 0.04, 0.22, 0.2);
      break;
    case 'miss':
      noise(a, out, t, 0.16, 0.35, 3000);
      break;
    case 'win':
      [523, 659, 784, 1047].forEach((f, i) => tone(a, out, 'triangle', f, f, t + i * 0.09, 0.22, 0.35));
      break;
    case 'level':
      [659, 784, 988, 1319].forEach((f, i) => tone(a, out, 'square', f, f, t + i * 0.07, 0.18, 0.18));
      break;
    case 'lose':
      [392, 330, 262].forEach((f, i) => tone(a, out, 'triangle', f, f * 0.97, t + i * 0.16, 0.3, 0.3));
      break;
    case 'flee':
      tone(a, out, 'sine', 700, 250, t, 0.25, 0.25);
      break;
    case 'coin':
      tone(a, out, 'square', 988, 988, t, 0.06, 0.18);
      tone(a, out, 'square', 1319, 1319, t + 0.06, 0.16, 0.18);
      break;
    case 'click':
      tone(a, out, 'triangle', 900, 600, t, 0.05, 0.18);
      break;
    case 'open':
      tone(a, out, 'sine', 400, 800, t, 0.12, 0.2);
      break;
    case 'close':
    case 'back':
      tone(a, out, 'sine', 700, 380, t, 0.1, 0.18);
      break;
    case 'confirm':
      tone(a, out, 'triangle', 660, 990, t, 0.14, 0.22);
      break;
    case 'error':
      tone(a, out, 'square', 220, 180, t, 0.16, 0.16);
      break;
    case 'select':
    case 'tick':
      tone(a, out, 'triangle', 1200, 1100, t, 0.03, 0.1);
      break;
    case 'sparkle':
      tone(a, out, 'sine', 1800, 2600, t, 0.18, 0.12);
      break;
    case 'heal':
      [784, 988, 1319].forEach((f, i) => tone(a, out, 'sine', f, f, t + i * 0.07, 0.28, 0.2));
      break;
    case 'buff':
      [440, 587, 880].forEach((f, i) => tone(a, out, 'triangle', f, f * 1.02, t + i * 0.055, 0.18, 0.18));
      break;
    case 'guard':
      [1050, 1590, 2310].forEach((f, i) => tone(a, out, 'triangle', f, f * 0.985, t, 0.26 - i * 0.05, 0.16 - i * 0.03));
      tone(a, out, 'sine', 210, 120, t, 0.12, 0.3);
      break;
    case 'down':
      tone(a, out, 'triangle', 420, 90, t, 0.42, 0.28);
      sweep(a, out, t + 0.12, 0.35, 0.25, 'lowpass', 900, 160);
      break;
    case 'portal':
      // E3: cổng dịch chuyển — tiếng gió quét lên + chuông nhẹ.
      noise(a, out, t, 0.5, 0.35, 600);
      tone(a, out, 'sine', 300, 1200, t, 0.45, 0.18);
      tone(a, out, 'triangle', 1320, 1320, t + 0.3, 0.35, 0.12);
      break;
  }
}

/** P17: huýt sáo hai ngắn một dài — hơi rung, lẫn chút tiếng gió ở môi. */
export function whistleSfx(): void {
  const vol = settings.value.sound;
  if (vol <= 0) return;
  const a = audio();
  if (!a) return;
  const out = a.createGain();
  out.gain.value = vol * 0.4;
  out.connect(a.destination);
  const note = (t0: number, dur: number, f0: number, f1: number) => {
    const o = a.createOscillator();
    const g = a.createGain();
    const lfo = a.createOscillator();
    const depth = a.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(f0, t0);
    o.frequency.exponentialRampToValueAtTime(f1, t0 + dur * 0.35);
    lfo.frequency.value = 5.5;
    depth.gain.setValueAtTime(0, t0);
    depth.gain.linearRampToValueAtTime(dur > 0.4 ? 14 : 4, t0 + dur);
    lfo.connect(depth).connect(o.frequency);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(0.5, t0 + 0.04);
    g.gain.setValueAtTime(0.5, t0 + dur * 0.7);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g).connect(out);
    for (const x of [o, lfo]) x.start(t0), x.stop(t0 + dur + 0.02);
    sweep(a, out, t0, dur, 0.06, 'bandpass', f1, f1, 6, 0.03);
  };
  const t = a.currentTime + 0.02;
  note(t, 0.17, 1500, 1760);
  note(t + 0.32, 0.17, 1500, 1760);
  note(t + 0.7, 1.05, 1560, 2090);
}

let rain: { src: AudioBufferSourceNode; gain: GainNode } | null = null;
/** P17 chương 3: tiếng mưa bão nền, theo âm lượng hiệu ứng. */
export function rainSfx(on: boolean): void {
  const a = on === !!rain ? null : audio();
  if (!a) return;
  if (!on) {
    const r = rain!;
    rain = null;
    r.gain.gain.setTargetAtTime(0, a.currentTime, 0.5);
    r.src.stop(a.currentTime + 2.5);
    return;
  }
  const vol = settings.value.sound;
  if (vol <= 0) return;
  const buf = a.createBuffer(1, a.sampleRate * 3, a.sampleRate);
  const d = buf.getChannelData(0);
  let low = 0;
  for (let i = 0; i < d.length; i++) {
    const w = Math.random() * 2 - 1;
    low = low * 0.96 + w * 0.04;
    d[i] = w * 0.25 + low * 2.2;
  }
  // Nối đuôi vào đầu cho khỏi có tiếng "tách" mỗi vòng.
  for (let i = 0, n = a.sampleRate >> 2; i < n; i++) d[i] = d[i]! * (i / n) + d[d.length - n + i]! * (1 - i / n);
  const src = a.createBufferSource();
  src.buffer = buf;
  src.loop = true;
  src.loopEnd = 2.75;
  const f = a.createBiquadFilter();
  f.type = 'lowpass';
  f.frequency.value = 2600;
  const gain = a.createGain();
  gain.gain.value = 0;
  gain.gain.setTargetAtTime(vol * 0.12, a.currentTime, 0.8);
  src.connect(f).connect(gain).connect(a.destination);
  src.start();
  rain = { src, gain };
}

/** P17 chương 4: đá nặng nghiến lên đá trong `s` giây. */
export function stoneSfx(s: number): void {
  const vol = settings.value.sound;
  const a = vol > 0 ? audio() : null;
  if (!a) return;
  const out = a.createGain();
  out.gain.value = vol * 0.7;
  out.connect(a.destination);
  const t = a.currentTime + 0.02;
  sweep(a, out, t, s, 0.5, 'lowpass', 220, 130);
  sweep(a, out, t, s, 0.12, 'bandpass', 700, 480);
  tone(a, out, 'triangle', 58, 44, t, s, 0.3);
}

/** P17 chương 4 (F06): trẻ con thổi quả bầu khô — vẫn điệu ấy nhưng trầm, chậm và rung rè. */
export function gourdSfx(): void {
  const vol = settings.value.sound;
  const a = vol > 0 ? audio() : null;
  if (!a) return;
  const out = a.createGain();
  out.gain.value = vol * 0.5;
  out.connect(a.destination);
  const t = a.currentTime + 0.05;
  for (const [at, len, from, to] of [[0, 0.24, 392, 440], [0.48, 0.24, 392, 440], [1.02, 1.5, 415, 523]] as const) {
    tone(a, out, 'triangle', from, to, t + at, len, 0.4);
    tone(a, out, 'sine', from * 2.01, to * 1.99, t + at, len, 0.12);
    sweep(a, out, t + at, len, 0.05, 'bandpass', to, to);
  }
}
