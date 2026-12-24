import { specOf } from '../render/regionThemes.ts';
import { useEffect, useRef, useState } from 'preact/hooks';
import type { Battle as BattleT, BattleEvent, Character } from '@phimond/protocol';
import { skillPower, skillText } from '../game/skillText.ts';
import { eggRoom } from '../game/eggs.ts';
import type { GameWorld } from '../game/world.ts';
import { eventText, viName } from '../game/content.ts';
import { session } from '../state/app.ts';
import { PetAnimated, PetPortrait } from './PetArt.tsx';
import { petArt, petAtlas } from '../render/assets.ts';
import { MiniBar } from './Hud.tsx';
import { battleResultOpen, pushLog } from '../state/ui.ts';
import { damageGlyphs, iconFor, uiUrl } from './skin.ts';
import { sfx } from './sound.ts';
import { playJingle } from './music.ts';
import { assetUrl } from '../assetUrl.ts';
import { settings } from '../state/settings.ts';
import { measureBattleArt, recordStrikeEvent } from '../render/bench.ts';
import { hitTier, type HitTier } from './battlePlayback.ts';
import { FX_MS, clipMs, floatLabel, fxFor, planPlayback } from './battlePlayback.ts';

/** Tên hiển thị của đơn vị; quái cùng tên (encounter 2–3 quái giống nhau) có hậu tố A/B/C theo thứ tự đội hình. */
function labelOf(units: BattleT['units'], id?: string): string {
  const u = units.find((x) => x.id === id);
  if (!u) return '';
  const base = viName(u.name);
  const same = units.filter((x) => x.side === u.side && viName(x.name) === base);
  return same.length > 1 ? `${base} ${String.fromCharCode(65 + same.indexOf(u))}` : base;
}

/** Ngưỡng máu pet ra trận để Tự động tự dừng (P02-D04, S03). */
export const AUTO_STOP_HP = 0.25;
const AUTO_KEY = 'phimond.battle.auto';
function readAuto(): boolean {
  try {
    return localStorage.getItem(AUTO_KEY) === '1';
  } catch {
    return false;
  }
}
function writeAuto(on: boolean): void {
  try {
    localStorage.setItem(AUTO_KEY, on ? '1' : '0');
  } catch {
    /* trình duyệt chặn lưu: chỉ nhớ trong phiên */
  }
}

type Choice = 'attack' | 'skill' | 'capture' | 'item' | 'auto' | 'flee' | 'defend';
/** Trạng thái → icon trong ui.json (tên icon khác id trạng thái). Trạng thái chưa có icon hiện chữ. */
const STATUS_ICON: Record<string, string> = { confuse: 'status_confusion' };
const STAT_VI: Record<string, string> = { atk: 'ATK', mag: 'MAG', def: 'DEF', spd: 'SPD', status_resistance: 'KTT' };
const BANNER: Record<string, string> = { win: 'battle_win_banner', loss: 'battle_loss_banner', capture: 'battle_capture_banner' };
const RESULT: Record<string, string> = { win: 'Chiến thắng!', loss: 'Thất bại', capture: 'Bắt thành công!', flee: 'Đã chạy thoát', draw: 'Hòa — quái đã bỏ đi' };

/**
 * Màn trận đấu: hiển thị theo trạng thái server (client không tính toán kết quả). Sự kiện mỗi lượt được phát lần lượt;
 * khi trận xong, giữ bản kết thúc (presentation.completed_battle) để xem kết quả rồi quay lại world.
 */
const SHAKE_OF: Record<HitTier, 's' | 'm' | 'l'> = { weak: 's', normal: 's', super: 'm', crit: 'l', ko: 'l' };
const RANK: Record<'s' | 'm' | 'l', number> = { s: 1, m: 2, l: 3 };
const HITSTOP_MS: Record<HitTier, number> = { weak: 0, normal: 60, super: 90, crit: 120, ko: 140 };
const TIER_LABEL: Partial<Record<HitTier, string>> = { crit: 'Chí mạng!', super: 'Khắc hệ', weak: 'Kháng', ko: 'Hạ gục!' };

/** Khựng hình: dừng mọi hoạt ảnh trong cảnh trận trong chốc lát rồi chạy tiếp (tắt khi giảm chuyển động). */
function hitStop(root: HTMLElement | null, ms: number): void {
  if (!root || ms <= 0 || typeof root.getAnimations !== 'function') return;
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
  const anims = root.getAnimations({ subtree: true }).filter((a) => a.playState === 'running');
  for (const a of anims) a.pause();
  window.setTimeout(() => {
    for (const a of anims) if (a.playState === 'paused') a.play();
  }, ms);
}

export function Battle({ world, ch }: { world: GameWorld; ch: Character }) {
  const [finished, setFinished] = useState<{ battle: BattleT; lines: string[] } | null>(null);
  const [lines, setLines] = useState<string[]>([]);
  const [hit, setHit] = useState<string | null>(null);
  // Đơn vị đang ra đòn và động tác (đánh thường/kỹ năng vật lý = attack, phép = cast), giữ trọn một clip.
  const [acting, setActing] = useState<{ id: string; row: 'attack' | 'cast'; n: number; fast: boolean } | null>(null);
  const actN = useRef(0);
  // Chữ nổi không phải số máu: Hụt, trạng thái, buff, khiên, Phòng thủ, MP (P02-S02).
  const [labels, setLabels] = useState<{ id: number; unit: string; text: string; tone: string }[]>([]);
  const [floats, setFloats] = useState<{ id: number; unit: string; text: string; heal: boolean; tier?: HitTier }[]>([]);
  const [menu, setMenu] = useState<'skill' | 'item' | 'seal' | null>(null);
  // Chế độ chọn mục tiêu (khi còn ≥2 quái sống): hành động chờ xác nhận bằng cách chạm vào quái.
  const [pending, setPending] = useState<{ choice: Choice; extra: { skill_id?: string; item_id?: string } } | null>(null);
  const [aim, setAim] = useState<string | null>(null);
  // Tự động (PvE): bật thì mỗi lượt tự gửi 'auto' tới khi tắt hoặc hết trận; chạm lại để dừng và về lệnh tay.
  // P02-D04: nhớ lựa chọn sang trận sau (theo trình duyệt); vẫn phải tự chạm quái, không có auto farm.
  const [autoOn, setAutoOn] = useState(readAuto);
  const lowStop = useRef('');
  // Tốc độ ×2 (nhớ theo trình duyệt): phát sự kiện và tự động nhanh gấp đôi.
  const [fast, setFast] = useState(() => {
    try {
      return localStorage.getItem('phimond.battle.fast') === '1';
    } catch {
      return false;
    }
  });
  const fastRef = useRef(fast);
  fastRef.current = fast;
  const actRef = useRef<(c: Choice) => Promise<void>>(async () => undefined);
  // Hiệu ứng đòn đánh trên mục tiêu (vệt chém / quả cầu phép), theo loại kỹ năng vừa dùng.
  const [fx, setFx] = useState<{ id: number; unit: string; kind: string; sheet?: string }[]>([]);
  const lastKind = useRef('physical');
  const lastElement = useRef('');
  const [sending, setSending] = useState(false);
  const [playing, setPlaying] = useState(false);
  const last = useRef<BattleT | null>(null);
  const logRef = useRef<HTMLDivElement>(null);
  const closeTimer = useRef(0);
  const startLv = useRef<{ pet: number; me: number; id: string } | null>(null);
  const chRef = useRef(ch);
  chRef.current = ch;
  const [more, setMore] = useState(false);
  // HDP D2–D4: độ rung theo độ nặng đòn (nhẹ/vừa/mạnh), không cộng dồn — đòn mạnh hơn thắng.
  const [shake, setShake] = useState<'' | 's' | 'm' | 'l'>('');
  const shakeT = useRef(0);
  const [flash, setFlash] = useState('');
  const close = () => {
    window.clearTimeout(closeTimer.current);
    setFinished(null);
    setLines([]);
  };

  const rootRef = useRef<HTMLDivElement>(null);
  const [viewport, setViewport] = useState({ width: window.innerWidth, height: window.innerHeight });
  useEffect(() => {
    const resize = () => setViewport({ width: window.innerWidth, height: window.innerHeight });
    window.addEventListener('resize', resize);
    return () => window.removeEventListener('resize', resize);
  }, []);
  const live = ch.battle;
  useEffect(() => {
    if (live && rootRef.current && new URLSearchParams(location.search).has('bench')) {
      return measureBattleArt(rootRef.current, live.id);
    }
  }, [live?.id]);
  if (live) last.current = live;
  const view = live ?? finished?.battle ?? null;
  // HDP: thanh thứ tự kiểu Octopath. Server gửi thứ tự của vòng SẮP TỚI; khi đang phát một vòng thì giữ thứ tự của
  // chính vòng đó (bản đang hiện trước khi gói tới), đánh dấu con đang ra tay và các con đã hành động.
  const shownOrder = useRef<string[]>([]);
  const [roundOrder, setRoundOrder] = useState<string[] | null>(null);
  // Các con đã ra tay trong vòng đang phát, theo thứ tự; con cuối là con đang ra tay.
  const [turnLog, setTurnLog] = useState<string[]>([]);
  const turnActor = turnLog[turnLog.length - 1] ?? null;
  if (!playing && view?.order?.length) shownOrder.current = view.order;

  useEffect(
    () =>
      session.onBatch((b) => {
        const battle = b.character.battle ?? (b.presentation?.completed_battle as BattleT | undefined) ?? null;
        if (!battle || b.events.length === 0) return;
        const unitName = (id?: string) => labelOf(battle.units, id);
        const evs = b.events as BattleEvent[];
        // Thứ tự của chính vòng đang phát lấy từ các sự kiện ra tay trong gói (một gói = một vòng); con chưa ra tay
        // (bị khống chế, gục giữa vòng) xếp sau theo thứ tự đang hiện.
        const ACT = new Set(['skill_cast', 'miss', 'action_blocked', 'defend']);
        const ro: string[] = [];
        for (const e of evs) if (e.actor_id && ACT.has(e.type) && !ro.includes(e.actor_id)) ro.push(e.actor_id);
        for (const id of shownOrder.current) if (!ro.includes(id)) ro.push(id);
        setRoundOrder(ro.length > 1 ? ro : null);
        setTurnLog([]);
        setPlaying(true);
        const batchFast = fastRef.current;
        const catalog = world.content.cat.skills;
        const skills = evs.map((event) => {
          if (event.type !== 'skill_cast') return;
          // Server gửi ID trong detail. Bản cũ chỉ gửi tên kỹ năng trong message.
          return catalog[event.detail ?? ''] ?? Object.values(catalog).find((sk) => event.message?.endsWith(' used ' + sk.name));
        });
        const strikes = skills.map((sk) => sk?.kind === 'magic' ? 'cast' as const : 'attack' as const);
        const plan = planPlayback(evs, batchFast, strikes);
        // Gói cuối: server đã xoá `battle` nhưng cảnh phải ở yên tới hết lượt phát; đặt `finished` ngay để không tắt rồi bật lại.
        if (!b.character.battle && b.presentation?.completed_battle) setFinished({ battle: b.presentation.completed_battle as BattleT, lines: [] });
        evs.forEach((e, i) =>
          setTimeout(() => {
            recordStrikeEvent(battle.id, e.type);
            setLines((l) => {
              const t = e.type === 'damage' && e.actor_id && e.actor_id !== e.target_id ? `${unitName(e.actor_id)} → ${unitName(e.target_id)}: −${e.amount ?? 0} HP` : eventText(e, unitName);
              return l[l.length - 1] === t ? l : [...l.slice(-40), t];
            });
            if (e.actor_id && (e.type === 'skill_cast' || e.type === 'miss' || e.type === 'action_blocked' || e.type === 'defend')) {
              const who = e.actor_id;
              setTurnLog((l) => (l[l.length - 1] === who ? l : [...l, who]));
            }
            if (e.type === 'skill_cast') {
              const sk = skills[i] as { kind?: string; element?: string } | undefined;
              lastKind.current = sk?.kind ?? 'physical';
              lastElement.current = sk?.element ?? '';
            }
            // Hiệu ứng theo sự kiện (bảng 6 khung đã duyệt cho mọi hệ, hồi, buff/khiên, Phòng thủ, bắt, gục, chạy).
            const actor = battle.units.find((u) => u.id === e.actor_id);
            const actorRace = actor ? (world.content.cat.species[actor.species_id] as unknown as { race?: string } | undefined)?.race : undefined;
            const fxPick = fxFor(e, { kind: lastKind.current, element: lastElement.current, actorRace, playerId: battle.units.find((u) => u.side === 'player')?.id });
            if (fxPick) {
              const fid = Math.random();
              setFx((f) => [...f, { id: fid, unit: fxPick.unit, kind: 'sheet', sheet: fxPick.sheet }]);
              setTimeout(() => setFx((f) => f.filter((x) => x.id !== fid)), FX_MS);
            }
            if (e.type === 'damage' && e.target_id) sfx(lastKind.current === 'magic' ? 'magic' : 'hit');
            if (e.type === 'miss') sfx('miss');
            if (e.type === 'skill_cast' && e.actor_id) {
              const id = e.actor_id;
              const n = ++actN.current;
              const row = strikes[i]!;
              setActing({ id, row, n, fast: batchFast });
              setTimeout(() => setActing((a) => (a?.n === n ? null : a)), clipMs(row, batchFast));
            }
            const lbl = floatLabel(e, (sid) => viName(world.content.cat.statuses[sid]?.name ?? sid));
            if (lbl) {
              const lid = Math.random();
              setLabels((f) => [...f, { id: lid, ...lbl }]);
              setTimeout(() => setLabels((f) => f.filter((x) => x.id !== lid)), 1000);
            }
            if ((e.type === 'damage' || e.type === 'heal') && e.target_id) {
              setHit(e.type === 'damage' ? e.target_id : null);
              let tier: HitTier | undefined;
              if (e.type === 'damage') {
                const tgt = battle.units.find((u) => u.id === e.target_id);
                // Hạ gục chỉ tính ở đòn cuối cùng vào mục tiêu đó trong gói và mục tiêu thật sự gục sau gói.
                const lastHit = evs.findLastIndex((x) => x.type === 'damage' && x.target_id === e.target_id) === i;
                tier = hitTier(e.detail ?? '', e.amount ?? 0, tgt?.max_hp ?? 0, lastHit && (tgt?.hp ?? 1) <= 0);
                const lvl = SHAKE_OF[tier];
                // Đòn nặng hơn mới thay rung đang chạy (không cộng dồn).
                setShake((cur) => (RANK[lvl] >= RANK[cur || 's'] || !cur ? lvl : cur));
                window.clearTimeout(shakeT.current);
                shakeT.current = window.setTimeout(() => setShake(''), lvl === 'l' ? 320 : 220);
                hitStop(rootRef.current, HITSTOP_MS[tier] / (batchFast ? 2 : 1));
                const tag = TIER_LABEL[tier];
                if (tag) {
                  const lid = Math.random();
                  setLabels((f) => [...f, { id: lid, unit: e.target_id!, text: tag, tone: `tier-${tier}` }]);
                  setTimeout(() => setLabels((f) => f.filter((x) => x.id !== lid)), 1000);
                }
                if (lastKind.current === 'magic') {
                  setFlash(lastElement.current || 'neutral');
                  setTimeout(() => setFlash(''), 180);
                }
              }
              const id = Math.random();
              setFloats((f) => [...f, { id, unit: e.target_id!, text: `${e.type === 'heal' ? '+' : '-'}${e.amount ?? 0}`, heal: e.type === 'heal', tier }]);
              setTimeout(() => setFloats((f) => f.filter((x) => x.id !== id)), 1000);
            }
          }, plan.at[i]),
        );
        // Gói phát xong (sau đuôi chờ hiệu ứng cuối) mới mở khóa lệnh và hiện kết quả.
        setTimeout(() => {
          setPlaying(false);
          setRoundOrder(null);
          setTurnLog([]);
          setTimeout(() => setHit(null), 250);
          if (!b.character.battle && b.presentation?.completed_battle) {
            const done = b.presentation.completed_battle as BattleT;
            const rewards = evs.filter((x) => /currency|pet_capture|respawn|item_gain|level_up|pet_learn/.test(x.type)).map((x) => eventText(x, unitName));
            // Kết quả, vàng, EXP, vật phẩm do world ghi vào khung chat (không popup chặn); cảnh trận tự đóng sau một nhịp.
            // Server không gửi sự kiện lên cấp: so cấp trước/sau trận để báo (cả khung thưởng lẫn chat).
            const s0 = startLv.current;
            const after = b.character;
            const petAfter = after.pets.find((p) => p.id === after.active_pet_id);
            if (s0 && petAfter && petAfter.level > s0.pet) {
              const t = `${viName(petAfter.name)} lên cấp ${petAfter.level}!`;
              rewards.push(t);
              pushLog(t, 'system');
              setTimeout(() => sfx('level'), 500);
            }
            if (s0 && after.level > s0.me) {
              const t = `Bạn lên cấp ${after.level}!`;
              rewards.push(t);
              pushLog(t, 'system');
            }
            startLv.current = null;
            // Thua: giữ bảng tới khi chạm, kèm gợi ý; thắng/bắt/lên cấp: tự đóng sau một nhịp.
            if (done.result === 'loss') pushLog('Gợi ý: hồi phục ở Kiểm Lâm Lio (Bìa Rừng) hoặc Y Sư Selka (Quảng Trường), dùng Thuốc Rễ Dại trong trận, hoặc luyện cấp ở Bìa Rừng trước khi vào Rừng Sâu.', 'system');
            setFinished({ battle: done, lines: [] });
            sfx(done.result === 'loss' ? 'lose' : done.result === 'flee' ? 'flee' : 'win');
            if (done.result === 'win' || done.result === 'capture') playJingle('victory');
            if (done.result !== 'loss') closeTimer.current = window.setTimeout(close, done.result === 'win' || done.result === 'capture' ? 1800 : 1200);
          }
        }, plan.end);
      }),
    [],
  );
  useEffect(() => {
    battleResultOpen.value = finished !== null;
  }, [finished]);
  useEffect(() => {
    if (logRef.current) logRef.current.scrollTop = logRef.current.scrollHeight;
  }, [lines]);
  useEffect(() => {
    if (live && !startLv.current) startLv.current = { pet: chRef.current.pets.find((p) => p.id === chRef.current.active_pet_id)?.level ?? 0, me: chRef.current.level, id: live.id };
    if (live && lines.length === 0) {
      const n = live.units.filter((u) => u.side === 'enemy').length;
      setLines([n > 1 ? `${n} linh thú hoang xuất hiện!` : `Một linh thú hoang xuất hiện!`]);
    }
    setPending(null);
    setAim(null);
    setAutoOn(readAuto());
    if (!live && !finished) setLines([]);
  }, [live?.id]);

  // Tự động: đợi lượt rảnh rồi gửi 'auto' (đặt trước mọi return để giữ thứ tự hook).
  const idle = !!live && !sending && !playing && !pending;
  // Tự dừng một lần mỗi trận khi pet ra trận dưới ngưỡng máu (giữ lựa chọn đã nhớ cho trận sau); bật lại tay thì không dừng nữa.
  const lead = live?.units.find((u) => u.side === 'player');
  useEffect(() => {
    if (!autoOn || !idle || !live || !lead || lowStop.current === live.id) return;
    if (lead.hp > 0 && lead.hp < lead.max_hp * AUTO_STOP_HP) {
      lowStop.current = live.id;
      setAutoOn(false);
      setLines((l) => [...l, `Tự động dừng: máu ${viName(lead.name)} dưới ${Math.round(AUTO_STOP_HP * 100)}%`]);
    }
  }, [autoOn, idle, live?.turn, lead?.hp]);
  useEffect(() => {
    if (!autoOn || !idle) return;
    // Gói trước đã có đuôi chờ hiệu ứng (TAIL_MS) nên chỉ nghỉ ngắn trước lượt auto kế (P02-S02: giữ trận auto ~≤ 35 s ở ×1).
    const t = window.setTimeout(() => void actRef.current('auto'), fast ? 100 : 200);
    return () => window.clearTimeout(t);
  }, [autoOn, idle, live?.turn, fast]);

  if (!view) return null;
  const me = view.units.find((u) => u.side === 'player');
  const foes = view.units.filter((u) => u.side === 'enemy');
  const allies = view.units.filter((u) => u.side === 'player');
  const aliveFoes = foes.filter((u) => u.hp > 0);
  const foe = foes[0];
  const pet = ch.pets.find((p) => p.id === me?.id);
  const busy = sending || playing || !live;

  const act = async (choice: Choice, extra: { skill_id?: string; item_id?: string; target_id?: string } = {}) => {
    if (!live) return;
    setMenu(null);
    setPending(null);
    setSending(true);
    await session.send('battle.action', { battle_id: live.id, turn: live.turn, choice, ...extra }).then((r) => {
      if (r.ok) return;
      // Lượt cũ (bấm chồng, auto + tay, mạng chập chờn): tải lại trạng thái, không báo lỗi đỏ.
      if (r.reason === 'rejected' && r.code === 'turn_stale') return void session.send('character.get', {});
      setLines((l) => [...l, r.message]);
    });
    setSending(false);
  };

  actRef.current = act;
  // Hành động nhắm 1 mục tiêu: một quái sống → gửi thẳng; nhiều quái → vào chế độ chọn (mặc định mục tiêu lần trước).
  const aimed = aim && aliveFoes.some((u) => u.id === aim) ? aim : aliveFoes[0]?.id;
  const begin = (choice: Choice, extra: { skill_id?: string; item_id?: string } = {}) => {
    if (aliveFoes.length <= 1) return void act(choice, { ...extra, target_id: aliveFoes[0]?.id });
    setMenu(null);
    setMore(false);
    setPending({ choice, extra });
  };
  const pick = (id: string) => {
    if (!pending) return;
    setAim(id);
    void act(pending.choice, { ...pending.extra, target_id: id });
  };
  const themed = world.content.map(ch.map_id)?.theme ?? '';
  const bgKey = specOf(themed) ? themed : ch.map_id.startsWith('treasure_beach') ? 'beach' : ch.map_id.startsWith('desert_') ? 'desert' : ch.map_id.startsWith('windrock_') ? 'windrock' : ch.map_id.includes('deep') ? 'deep_forest' : ch.map_id.includes('gate') ? 'gate' : ch.map_id.startsWith('city') ? 'city' : ch.map_id.includes('hall') ? 'hall' : 'forest';
  const lvOf = (u: typeof foe) => (u as unknown as { level?: number } | undefined)?.level;
  const cat = world.content.cat;
  // P19e: mọi loại phù bắt đang có (Phù Phong Ấn, Nhất/Nhị Tinh, Linh Ấn, Phù Tộc).
  const sealList = Object.entries(ch.inventory).filter(([id, n]) => n > 0 && cat.items[id]?.kind === 'capture');
  const seals = sealList.reduce((a, [, n]) => a + n, 0);
  const skills = (pet?.skills ?? []).filter((s) => s !== 'attack');
  const consumables = Object.entries(ch.inventory).filter(([id, n]) => n > 0 && (cat.items[id]?.use?.contexts ?? []).includes('battle'));
  // P02-R04: lý do không dùng được hiện ngay trên nút, khớp kiểm tra của server (MP, hồi chiêu, trói/câm lặng, cần đồng đội).
  const myStatus = new Set((me?.statuses ?? []).map((x) => x.id));
  const skillBlock = (sk: { target?: string; channel?: string } | undefined, mp: number, cd: number): string => {
    if (cd > 0) return `chờ ${cd} lượt`;
    if ((me?.mp ?? 0) < mp) return 'thiếu MP';
    if (sk?.channel === 'physical' && myStatus.has('bind')) return 'đang bị trói';
    if (sk?.channel === 'magic' && myStatus.has('silence')) return 'đang bị câm lặng';
    if (sk?.target === 'ally_other' || sk?.target === 'ally_fainted') return 'cần đồng đội';
    return '';
  };
  // Vật phẩm trong trận: thuốc giải chỉ bấm được khi pet đang có trạng thái thuộc nhóm nó gỡ.
  const itemWhy = (id: string): string => {
    const fx = cat.items[id]?.use?.effect as { type?: string; cure?: string[] } | undefined;
    if (fx?.type !== 'cure') return '';
    const kinds = new Set(fx.cure ?? []);
    return [...myStatus].some((s) => kinds.has(String((cat.statuses[s] as unknown as { kind?: string } | undefined)?.kind))) ? '' : 'không có trạng thái cần giải';
  };
  // Phù dùng được cho ít nhất một quái còn sống (sao/tộc), khớp kiểm tra của server.
  const sealWhy = (id: string): string => {
    const cs = cat.items[id]?.capture as { max_star?: number; only_star?: number; race?: string } | null | undefined;
    if (!cs) return '';
    const ok = aliveFoes.some((u) => {
      const sp = cat.species[u.species_id] as unknown as { star?: number; race?: string } | undefined;
      const star = sp?.star ?? 0;
      return (!cs.max_star || star <= cs.max_star) && (!cs.only_star || star === cs.only_star) && (!cs.race || sp?.race === cs.race);
    });
    if (ok) return '';
    return cs.only_star ? `chỉ quái ${cs.only_star}★` : cs.race ? 'sai tộc' : `chỉ quái ≤ ${cs.max_star}★`;
  };
  // Bắt: hết Phù, hoặc loài không bắt được (đấu trường, loài cấm bắt).
  const bagRoom = eggRoom(ch); // P16: bắt được sẽ là trứng, cần 1 ô túi
  const catchable = aliveFoes.some((u) => (world.content.cat.species[u.species_id] as unknown as { catchable?: boolean } | undefined)?.catchable !== false);

  // P03 UXR-1: dưới chân luôn có tên + cấp (+ icon hệ và sao với quái) để người chơi đọc trận không cần rê chuột.
  const unitPlate = (u: typeof foe, side: 'player' | 'enemy', showName: boolean) => {
    if (!u) return null;
    const cur = side === 'player' ? ch.pets.find((p) => p.id === u.id) : undefined;
    const lv = side === 'player' ? cur?.level : lvOf(u);
    const sp = cat.species[u.species_id] as unknown as { element?: string; star?: number } | undefined;
    const elIcon = side === 'enemy' && sp?.element ? iconFor(`element_${sp.element}`) : null;
    return (
      <div class={`unit-bars ${side === 'player' ? 'mine' : ''}`} data-testid={side === 'player' ? 'battle-player' : 'battle-enemy'}>
        {showName && (
          <div class="nm">
            {elIcon && <img class="el" src={elIcon} alt="" />}
            <b>{labelOf(view.units, u.id)}</b>
            {lv ? <em>Lv {lv}</em> : null}
            {side === 'enemy' && sp?.star ? <i class="stars">{'★'.repeat(sp.star)}</i> : null}
          </div>
        )}
        <MiniBar kind="hp" v={u.hp} max={u.max_hp} label="HP" />
        <MiniBar kind="mp" v={u.mp} max={u.max_mp} label="MP" />
        {(u.statuses.length > 0 || u.buffs.length > 0 || (u.shield?.amount ?? 0) > 0 || Boolean((u as unknown as { regen?: unknown }).regen)) && (
          <div class="st">
            {/* Trạng thái có icon đã vẽ thì hiện icon (tên ở tooltip), chưa có icon thì hiện chữ (P02, 2026-11-26). */}
            {u.statuses.map((s) => {
              const name = world.content.cat.statuses[s.id]?.name ?? s.id;
              const icon = iconFor(STATUS_ICON[s.id] ?? `status_${s.id}`);
              return icon ? <img key={s.id} class="st-ico" src={icon} alt={name} title={`${name} · còn ${s.remaining} lượt`} /> : <span key={s.id} class="st-txt" title={`còn ${s.remaining} lượt`}>{name}</span>;
            })}
            {(u.shield?.amount ?? 0) > 0 &&
              (iconFor('status_shield') ? (
                <span class="st-ico-n" title={`Khiên hấp thụ ${u.shield!.amount}`}>
                  <img class="st-ico" src={iconFor('status_shield')!} alt="Khiên" />
                  {u.shield!.amount}
                </span>
              ) : (
                <span class="st-txt">Khiên {u.shield!.amount}</span>
              ))}
            {(u as unknown as { regen?: { heal: number } | null }).regen && iconFor('status_regen') && (
              <img class="st-ico" src={iconFor('status_regen')!} alt="Hồi sinh lực" title={`Hồi ${(u as unknown as { regen: { heal: number } }).regen.heal} HP mỗi vòng`} />
            )}
            {[
              ...u.buffs.map((b) => `${STAT_VI[b.stat] ?? b.stat} ${b.amount_bp > 0 ? '+' : ''}${Math.round(b.amount_bp / 100)}%`),
            ].map((t) => (
              <span key={t} class="st-txt">{t}</span>
            ))}
          </div>
        )}
      </div>
    );
  };

  // Đội hình trên mặt đất phối cảnh (kiểu Octopath): mỗi đơn vị đặt theo điểm chân (x%, y%) trong cảnh;
  // càng thấp càng gần camera nên to hơn và đè lên con phía sau. Quái bên trái, phe mình bên phải.
  const shortLandscape = viewport.height <= 500 && viewport.width > viewport.height;
  const portrait = viewport.width < 700 && !shortLandscape;
  const slotOf = (side: 'player' | 'enemy', i: number, n: number): { x: number; y: number } => {
    if (portrait) {
      if (side === 'enemy') return n === 1 ? { x: 50, y: 44 } : n === 2 ? [{ x: 30, y: 38 }, { x: 70, y: 46 }][i]! : [{ x: 22, y: 38 }, { x: 50, y: 47 }, { x: 78, y: 38 }][i]!;
      // Bốn hàng lệnh chiếm đáy màn: chân + hai thanh máu phải nằm trên chúng.
      return n === 1 ? { x: 50, y: 72 } : [{ x: 25, y: 69 }, { x: 50, y: 73 }, { x: 75, y: 69 }][i]!;
    }
    // Trên màn ngang thấp, hai quái đứng so le để thanh máu không che nhau.
    if (shortLandscape) {
      const slots = n === 1 ? [{ x: 24, y: 64 }]
        : n === 2 ? [{ x: 13, y: 54 }, { x: 34, y: 66 }]
        : [{ x: 11, y: 44 }, { x: 31, y: 60 }, { x: 13, y: 82 }];
      const slot = slots[i] ?? slots[0]!;
      return side === 'enemy' ? slot : { x: 71 - slot.x * 0.75, y: slot.y }; // dừng trước hai cột lệnh ở góc phải
    }
    // Đội hình chữ V đối xứng hai phe ("> <"): A và C cùng cột phía ngoài, B ở giữa nhô vào trong về phía đối thủ.
    // Phe mình lật gương (x → 100 − x). 1 đơn vị đứng ở tâm, 2 đơn vị là A và C.
    // HDP P2: quân to hơn → 2 đơn vị đứng so le chéo (không chồng thanh máu lên đầu nhau).
    const V = n === 1 ? [{ x: 26, y: 67 }] : n === 2 ? [{ x: 14, y: 52 }, { x: 28, y: 80 }] : [{ x: 14, y: 50 }, { x: 30, y: 66 }, { x: 14, y: 84 }];
    const slot = V[i] ?? { x: 26, y: 67 };
    // HDP O5: cột lệnh dọc nằm mép phải → phe mình lùi vào trong một đoạn để không bị cột lệnh che.
    return side === 'enemy' ? slot : { x: 100 - slot.x - (n === 1 ? 17 : 10), y: slot.y };
  };
  // HDP P2: nhật ký nằm đè lên cảnh (không còn dải riêng ở đáy) nên cảnh cao gần trọn màn.
  const sceneH = Math.max(240, viewport.height - (portrait ? 110 : shortLandscape ? 30 : 50));
  const fighter = (u: typeof me, side: 'player' | 'enemy', i: number, n: number) => {
    if (!u) return null;
    const row = u.hp <= 0 ? 'down' : acting?.id === u.id ? acting.row : 'idle';
    const targetable = side === 'enemy' && pending !== null && u.hp > 0;
    const at = slotOf(side, i, n);
    const art = petArt(u.species_id) as (ReturnType<typeof petArt> & { footPad?: number; bodyH?: number; bodyW?: number }) | null;
    const cell = petAtlas()?.cell ?? 281;
    // Kích thước theo chiều cao cảnh × độ sâu (gần to, xa nhỏ); đông quân thì nhỏ bớt để không chen nhau.
    const depth = portrait ? Math.min(1.05, 0.85 + (at.y - 44) / 90) : 0.84 + (at.y - 51) / 100;
    const crowd = portrait ? (n === 1 ? 1 : n === 2 ? 0.86 : 0.76) : shortLandscape ? (n === 1 ? 0.95 : n === 2 ? 0.72 : 0.56) : n === 1 ? 1 : n === 2 ? 0.78 : 0.64;
    // HDP O6 (owner 2026-12-22): trận nhìn xa kiểu Octopath — quân nhỏ lại, thấy nhiều cảnh hơn (P2 từng tăng lên 0.4/0.64/0.52).
    const size = Math.round(sceneH * (portrait ? 0.34 : shortLandscape ? 0.48 : 0.38) * depth * crowd);
    const k = size / cell;
    const foot = (art?.footPad ?? cell * 0.2) * k; // khoảng trống trong khung dưới chân
    const bodyH = (art?.bodyH ?? cell * 0.6) * k;
    const bodyW = (art?.bodyW ?? cell * 0.55) * k;
    return (
      <div
        key={u.id}
        class={`fighter ${side} ${hit === u.id ? 'hit' : ''} ${row} ${targetable ? 'targetable' : ''} ${targetable && aimed === u.id ? 'aimed' : ''}`}
        data-testid={targetable ? 'foe-target' : undefined}
        data-unit={u.id}
        title={`${labelOf(view.units, u.id)} · HP ${Math.max(0, u.hp)}/${u.max_hp} · MP ${u.mp}/${u.max_mp}`}
        style={{ left: `${at.x}%`, top: `${at.y}%`, zIndex: Math.round(at.y), ['--bw' as string]: `${bodyW}px` }}
        onClick={targetable ? () => pick(u.id) : undefined}
        onMouseEnter={targetable ? () => setAim(u.id) : undefined}
      >
        {targetable && <div class="tmark" aria-hidden="true" />}
        <div class="shadow" style={{ width: bodyW * 0.95, height: Math.max(10, bodyW * 0.22) }} />
        <div class="sprite-wrap" style={{ marginBottom: -foot, animationDuration: row === 'attack' ? `${clipMs(row, acting?.fast)}ms` : undefined }}>
          {/* key theo lần ra đòn: hai đòn liền nhau cùng động tác vẫn chạy lại clip từ khung đầu. */}
          <PetAnimated key={acting?.id === u.id ? `act-${acting.n}` : row} species={u.species_id} size={size} row={row} once={row !== 'idle'} fast={row === 'attack' || row === 'cast' ? acting?.fast : row === 'down' && fast} />
          {fx
            .filter((f) => f.unit === u.id)
            .map((f) => (
              <span
                key={f.id}
                class={`fx ${f.kind}`}
                style={{
                  bottom: foot + bodyH * 0.25,
                  width: f.sheet ? bodyH * 0.9 : bodyW * 1.1,
                  height: f.sheet ? bodyH * 0.9 : bodyH * 0.8,
                  ...(f.sheet ? { backgroundImage: `url(${assetUrl(`battle/${f.sheet}.png`)})` } : {}),
                }}
                aria-hidden="true"
              />
            ))}
          {labels
            .filter((f) => f.unit === u.id)
            .map((f) => (
              <span key={f.id} class={`float lbl ${f.tone}`} data-testid="battle-float-label" style={{ bottom: foot + bodyH * 1.02 }}>
                {f.text}
              </span>
            ))}
          {floats
            .filter((f) => f.unit === u.id)
            .map((f) => (
              <span key={f.id} class={`float dmg ${f.heal ? 'heal' : 'hurt'} ${f.tier ? `tier-${f.tier}` : ''}`} style={{ bottom: foot + bodyH * 0.8 }}>
                {damageGlyphs(f.text).map((src, j) => (
                  <img key={j} src={src} alt={j === 0 ? f.text : ''} />
                ))}
              </span>
            ))}
        </div>
        <div class="plate-anchor under" style={{ top: '100%', marginTop: 2, width: Math.max(60, Math.round(bodyW * 0.95)) }}>
          {unitPlate(u, side, side === 'enemy' || targetable)}
        </div>
      </div>
    );
  };

  const round = (id: string, label: string, icon: string, disabled: boolean, why: string, onClick: () => void) => (
    <button class="bbtn" disabled={disabled} data-testid={`act-${id}`} aria-label={label} title={disabled ? why : label} onClick={onClick}>
      {iconFor(icon) ? <img src={iconFor(icon)!} alt="" /> : label}
      <span>{disabled && why ? why : label}</span>
    </button>
  );
  const sub = menu !== null || more;

  // P03 UXR-2: phím tắt trận trên máy tính — 1–6 lệnh chính (hoặc mục trong bảng con), Esc hủy chọn/đóng bảng con.
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.tagName === 'INPUT' || e.repeat) return;
      const root = rootRef.current;
      if (!root) return;
      if (e.code === 'Escape') {
        if (pending || menu) {
          e.preventDefault();
          e.stopImmediatePropagation();
          setPending(null);
          setMenu(null);
        }
        return;
      }
      const m = /^(?:Digit|Numpad)([1-9])$/.exec(e.code);
      if (!m) return;
      const n = Number(m[1]) - 1;
      const list = menu ? root.querySelectorAll<HTMLButtonElement>('.cmdsub .btn') : root.querySelectorAll<HTMLButtonElement>('.cmds .bbtn:not(.auto)');
      const b = list[n];
      if (b && !b.disabled) {
        e.preventDefault();
        b.click();
      }
    };
    window.addEventListener('keydown', key, true);
    return () => window.removeEventListener('keydown', key, true);
  }, [menu, pending]);
  return (
    <div ref={rootRef} class={`battle ${shake ? `shake shake-${shake}` : ''} ${flash ? `flash flash-${flash}` : ''} ${settings.value.dpad ? '' : 'kb'}`} data-testid="battle">
      <div class="scene">
        <img class="bg" src={assetUrl(`battle/battle-bg-${bgKey}.png`)} alt="" onError={(e) => ((e.currentTarget as HTMLImageElement).style.display = 'none')} />
        <div class="vignette" />
        <div class="ground" />
        <div class="motes" aria-hidden="true" />
        {live && (
          <button
            class={`speed ${fast ? 'on' : ''}`}
            data-testid="battle-speed"
            aria-pressed={fast}
            onClick={() => {
              setFast(!fast);
              try {
                localStorage.setItem('phimond.battle.fast', fast ? '0' : '1');
              } catch {
                /* trình duyệt chặn lưu: chỉ đổi trong phiên */
              }
            }}
          >
            {fast ? '×2' : '×1'}
          </button>
        )}
        <div class="turn">
          <b>{finished ? 'Kết thúc' : `Lượt ${view.turn}`}</b>
        </div>
        {/* HDP: thanh thứ tự kiểu Octopath — dải tối mờ dần ở góc trên-trái, chân dung theo thứ tự ra tay của vòng,
            con đang ra tay nổi lên viền vàng, con đã hành động/gục mờ đi. Hiện cả lúc đang phát đòn. */}
        {!finished && (() => {
          const order = (playing ? roundOrder : view.order) ?? view.order ?? [];
          const list = order.map((id) => view.units.find((x) => x.id === id)).filter((u): u is NonNullable<typeof u> => !!u);
          if (list.length < 2) return null;
          return (
            <div class="torder" data-testid="turn-order" aria-label="Thứ tự ra tay vòng này">
              <span class="to-cap">{playing ? 'Lượt này' : 'Lượt tới'}</span>
              {list.map((u, k) => {
                const cur = playing && turnActor === u.id;
                const done = u.hp <= 0 || (playing && turnLog.includes(u.id) && !cur);
                return (
                  <div
                    key={u.id}
                    class={`to-unit ${u.side} ${cur ? 'cur' : ''} ${done ? 'done' : ''}`}
                    title={`${k + 1}. ${labelOf(view.units, u.id)}`}
                    data-testid={`turn-order-${k}`}
                  >
                    <PetPortrait species={u.species_id} size={cur ? 40 : 30} bust />
                  </div>
                );
              })}
            </div>
          );
        })()}
        <div class={`stage ${foes.length > 1 ? 'multi' : ''}`}>
          {foes.map((u, i) => fighter(u, 'enemy', i, foes.length))}
          {allies.map((u, i) => fighter(u, 'player', i, allies.length))}
        </div>
        {finished && !live && !playing && (
          <div class="result" onClick={close}>
            <div class="rwd" data-testid="battle-result">
              {BANNER[finished.battle.result] ? (
                <div class={`banner ${finished.battle.result}`} style={{ backgroundImage: `url(${uiUrl(BANNER[finished.battle.result]!)})`, backgroundSize: '100% 100%' }}>
                  <b>{RESULT[finished.battle.result]}</b>
                </div>
              ) : (
                <div class="banner plain">
                  <b>{RESULT[finished.battle.result] ?? 'Trận đấu kết thúc'}</b>
                </div>
              )}
              <small>Chạm để tiếp tục</small>
            </div>
          </div>
        )}
        {live && pending && (
          <div class="cmdwrap">
            <div class="aimbar" data-testid="aim-bar">
              <span>Chọn mục tiêu</span>
              <button class="btn" data-testid="aim-cancel" onClick={() => setPending(null)}>
                Hủy
              </button>
            </div>
          </div>
        )}
        {live && !pending && (
          <div class="cmdwrap">
            {sub && (
              <div class="cmdsub">
                {menu === 'skill' &&
                  skills.map((id) => {
                    const sk = world.content.cat.skills[id] as unknown as { name: string; mp?: number; target?: string; cooldown?: number; rank_policy?: string; description?: string; channel?: string; power_pm?: number; effect?: Record<string, unknown> };
                    const rank = pet?.skill_ranks?.[id] ?? 1;
                    // Chi phí MP theo bậc (đồng bộ rankMP phía server): bậc 2 ×1.2, bậc 3 ×1.4 làm tròn lên.
                    const base = sk?.mp ?? 0;
                    const mp = sk?.rank_policy === 'damage_heal_3_ranks' && rank > 1 ? Math.ceil(base * (rank === 2 ? 1.2 : 1.4)) : base;
                    const cd = Math.max(0, (me?.cooldowns?.[id] ?? 0) - (live?.turn ?? 0));
                    const why = skillBlock(sk, mp, cd);
                    const aimed1 = sk?.target === 'enemy_one';
                    // Đánh một mình (PvE 1 pet): kỹ năng nhắm đồng đội áp lên chính pet (nợ D27, 3v3 ở P07).
                    const selfNote = sk?.target === 'ally_one' || sk?.target === 'ally_all' ? ' (lên bản thân)' : '';
                    return (
                      <button
                        key={id}
                        class="btn"
                        data-testid={`skill-${id}`}
                        data-why={why || undefined}
                        title={[skillText(id, sk), why ? `Không dùng được: ${why}` : ''].filter(Boolean).join(' — ')}
                        disabled={busy || why !== ''}
                        onClick={() => (aimed1 ? begin('skill', { skill_id: id }) : void act('skill', { skill_id: id }))}
                      >
                        {iconFor(`skill_${id}`) && <img class="sk-ico" src={iconFor(`skill_${id}`)!} alt="" />}
                        <span class="sk-txt">
                          <b>
                            {sk?.name ?? id}
                            {rank > 1 ? ` ${'★'.repeat(rank - 1)}` : ''}
                          </b>
                          <small>
                            {mp} MP{selfNote}
                            {skillPower(sk) ? ` · ${skillPower(sk)}` : ''}
                            {why ? ` · ${why}` : ''}
                          </small>
                        </span>
                      </button>
                    );
                  })}
                {menu === 'item' &&
                  consumables.map(([id, n]) => {
                    const why = itemWhy(id);
                    return (
                      <button key={id} class="btn" data-testid={`bitem-${id}`} disabled={busy || why !== ''} title={cat.items[id]?.description ?? ''} onClick={() => void act('item', { item_id: id })}>
                        {world.content.itemName(id)} ×{n}
                        {why ? <em class="why"> · {why}</em> : null}
                      </button>
                    );
                  })}
                {menu === 'seal' &&
                  sealList.map(([id, n]) => {
                    const why = sealWhy(id);
                    return (
                      <button key={id} class="btn" data-testid={`seal-${id}`} disabled={busy || why !== ''} title={cat.items[id]?.description ?? ''} onClick={() => (setMenu(null), begin('capture', { item_id: id }))}>
                        {world.content.itemName(id)} ×{n}
                        {why ? <em class="why"> · {why}</em> : null}
                      </button>
                    );
                  })}
                {menu !== null && (
                  <button class="btn" onClick={() => setMenu(null)}>
                    Trở về
                  </button>
                )}
              </div>
            )}
            <div class="cmds">
              <button class={`bbtn auto ${autoOn ? 'on' : ''}`} data-testid="act-auto" aria-pressed={autoOn} aria-label="Tự động" disabled={!live || (!autoOn && busy)} onClick={() => (setMore(false), setMenu(null), !autoOn && live && lead && lead.hp < lead.max_hp * AUTO_STOP_HP && (lowStop.current = live.id), setAutoOn(!autoOn), writeAuto(!autoOn))}>
                {iconFor('icon_auto') ? <img src={iconFor('icon_auto')!} alt="" /> : null}
                <span>{autoOn ? 'Dừng' : 'Tự động'}</span>
              </button>
              {round('attack', 'Tấn công', 'icon_attack', busy || myStatus.has('bind'), myStatus.has('bind') ? 'Bị trói' : '', () => begin('attack'))}
              {skills.length > 0 && round('skill', 'Kỹ năng', 'icon_magic', busy, '', () => (setMore(false), setMenu('skill')))}
              {round('defend', 'Phòng thủ', 'icon_defend', busy, '', () => void act('defend'))}
              {round('capture', `Bắt (${seals})`, 'capture_seal', busy || seals === 0 || !catchable || !bagRoom, seals === 0 ? 'Hết Phù' : !catchable ? 'Không bắt được' : !bagRoom ? 'Túi đầy' : '', () => (sealList.length === 1 ? begin('capture', { item_id: sealList[0]![0] }) : (setMore(false), setMenu('seal'))))}
              {round('flee', 'Chạy', 'icon_run', busy, '', () => void act('flee'))}
              {round('item', 'Vật phẩm', 'icon_inventory', busy || consumables.length === 0, 'Trống', () => (setMore(false), setMenu(menu === 'item' ? null : 'item')))}
            </div>
          </div>
        )}
      </div>
      {/* HDP (owner chốt 2026-12-15): bỏ khung trạng thái góc trên-trái; HP/MP chỉ là hai thanh mảnh dưới mỗi con, rê/chạm để xem số. */}
      <div class="bottom">
        <div class="log" ref={logRef} data-testid="battle-log">
          {lines.slice(-3).map((l, i) => (
            <div key={l + i}>{l}</div>
          ))}
        </div>
      </div>
    </div>
  );
}
