import { useEffect, useRef, useState } from 'preact/hooks';
import type { Character } from '@phimond/protocol';
import { assetUrl } from '../assetUrl.ts';
import { viName } from '../game/content.ts';
import { partyOf } from '../game/party.ts';
import { fillText, shuffled, type StoryLine, type StoryPicture } from '../game/story.ts';
import type { GameWorld } from '../game/world.ts';
import { starterRite, storyScene } from '../state/ui.ts';
import { duckMusic } from './music.ts';
import { NpcPortrait } from './Overlays.tsx';
import { PetPortrait } from './PetArt.tsx';
import { Picture } from './StoryPicture.tsx';
import { gourdSfx, stoneSfx, sfx, typeTick, whistleSfx } from './sound.ts';

/** Diễn cảnh truyện (P17): từng câu một, chạm hoặc E/Space/Enter để qua, Esc hoặc nút Bỏ qua để xong luôn. */
export function StoryStage({ world, ch }: { world: GameWorld; ch: Character }) {
  const s = storyScene.value;
  // Lễ trao hậu duệ còn che thì chưa diễn.
  if (!s || starterRite.value) return null;
  return <Scene key={`${s.quest}:${s.slot}`} world={world} ch={ch} lines={s.scene.lines} stage={s.scene.stage} pictures={s.scene.pictures ?? []} quest={s.quest} done={s.done} />;
}

const WHISTLE_MS = 1900;
/** Sen nhắc rõ dần sau mỗi lần xếp sai. */
const ORDER_HINTS = ['Chưa phải. Bức cũ thì chim quay lung tung.', 'Đếm con quay sang phải ấy. Càng nhiều con quay phải thì càng mới.'];

function Scene({ world, ch, lines, stage, pictures, quest, done }: { world: GameWorld; ch: Character; lines: StoryLine[]; stage?: string; pictures: StoryPicture[]; quest: string; done: () => void }) {
  const dark = !!stage;
  const [i, setI] = useState(0);
  const [n, setN] = useState(0);
  const [held, setHeld] = useState(false);
  const [called, setCalled] = useState(false);
  const [over, setOver] = useState(false);
  const [miss, setMiss] = useState(0);
  const pick = useRef(0);
  const [sel, setSel] = useState(0);
  const timers = useRef<number[]>([]);
  const lead = partyOf(ch)[0];
  const line = lines[i];
  const said = line?.do === 'order' && miss ? ORDER_HINTS[Math.min(miss, ORDER_HINTS.length) - 1]! : line?.text;
  const text = said ? fillText(said, ch, lead ? viName(lead.name) : 'Linh thú') : '';
  const typing = n < text.length;
  const after = (ms: number, run: () => void) => timers.current.push(window.setTimeout(run, ms));
  const finish = () => {
    if (over) return;
    setOver(true);
    duckMusic(1);
    done();
  };
  const next = () => (i + 1 < lines.length ? setI(i + 1) : finish());
  const whistle = () => {
    whistleSfx();
    if (dark) after(500, () => setCalled(true));
    else world.engine.whistle();
  };

  useEffect(() => () => (timers.current.forEach(clearTimeout), duckMusic(1)), []);
  useEffect(() => {
    if (!line) return;
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    setN(reduce ? text.length : 0);
    setSel((pick.current = 0));
    const wait = line.pause ?? 0;
    if (line.fx === 'hush') world.engine.setHush('still'), duckMusic(0);
    else if (line.fx === 'turn') world.engine.setHush('turn');
    else if (line.fx === 'hush_end') world.engine.setHush(null), duckMusic(1);
    else if (line.fx === 'vanish') world.engine.storyVanish(quest);
    else if (line.fx === 'whistle') whistle();
    else if (line.fx === 'night' || line.fx === 'storm' || line.fx === 'calm') world.engine.setSky(line.fx);
    else if (line.fx === 'land') world.engine.landNext();
    else if (line.fx === 'nudge' || line.fx === 'spin') world.engine.spinDisc(line.fx === 'spin'), stoneSfx(line.fx === 'spin' ? 3 : 0.8);
    else if (line.fx === 'run') world.engine.herdRun(quest);
    else if (line.fx === 'gourd') gourdSfx();
    else if (line.fx === 'douse') world.engine.douse();
    else if (line.fx === 'lift' || line.fx === 'lift_end') world.engine.setLift(line.fx === 'lift');
    // Câu có nhịp nghỉ: chưa cho qua ngay, để khoảng lặng có thật.
    setHeld(wait > 0);
    if (!text && line.do !== 'whistle') after(Math.max(wait, 400), next);
    else if (wait) after(wait, () => setHeld(false));
  }, [i]);
  useEffect(() => {
    if (miss) setN(0);
  }, [miss]);
  useEffect(() => {
    if (!typing) return;
    const t = window.setInterval(() => setN((v) => (v % 3 === 0 && text[v] !== ' ' && typeTick(), v + 1)), line?.who === 'voice' ? 70 : 22);
    return () => window.clearInterval(t);
  }, [i, typing, miss]);

  const blow = () => {
    if (held) return;
    setHeld(true);
    whistle();
    after(WHISTLE_MS, next);
  };
  const press = () => {
    if (over || held) return;
    if (line?.do === 'whistle') return blow();
    if (ordering) return setN(text.length);
    if (!text) return;
    if (typing) return setN(text.length);
    if (line?.choices) return choose(pick.current);
    next();
  };
  const choose = (k: number) => {
    if (over || typing) return;
    pick.current = k;
    sfx('select');
    next();
  };
  // Xếp tranh: chạm lần lượt từ bức cũ nhất; sai thì người vẽ nhắc rồi xếp lại, không phạt.
  const deal = shuffled(pictures.length);
  const [order, setOrder] = useState<number[]>([]);
  const [at, setAt] = useState(0);
  const ordering = line?.do === 'order';
  const place = (k: number) => {
    if (held || order.length === pictures.length) return;
    const now = order.includes(k) ? order.filter((v) => v !== k) : [...order, k];
    setOrder(now);
    sfx('select');
    if (now.length < pictures.length) return;
    const right = now.every((v, i) => deal[v] === i);
    setHeld(true);
    after(right ? 900 : 700, () => (right ? next() : (setMiss((m) => m + 1), setOrder([]), setHeld(false))));
    if (right) sfx('buff');
  };
  const live = useRef({ press, finish, place, at });
  live.current = { press, finish, place, at };
  useEffect(() => {
    // Capture: cảnh giữ hết phím, nhân vật và phím tắt không chạy phía sau.
    const key = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || /^F\d/.test(e.code)) return;
      e.preventDefault();
      e.stopPropagation();
      if (e.repeat) return;
      if (e.code === 'Escape') return live.current.finish();
      if (lines[i]?.do === 'order') {
        const n = pictures.length;
        const d = { ArrowLeft: -1, KeyA: -1, ArrowUp: -1, ArrowRight: 1, KeyD: 1, ArrowDown: 1 }[e.code];
        const digit = /^(?:Digit|Numpad)([1-9])$/.exec(e.code)?.[1];
        if (d) setAt((v) => (v + d + n) % n);
        else if (digit && +digit <= n) live.current.place(+digit - 1);
        else if (['Enter', 'Space', 'KeyE'].includes(e.code)) live.current.place(live.current.at);
        return;
      }
      const step = { ArrowUp: -1, KeyW: -1, ArrowDown: 1, KeyS: 1 }[e.code];
      const max = lines[i]?.choices?.length ?? 0;
      if (step && max) setSel((pick.current = (pick.current + step + max) % max));
      else if (['Enter', 'Space', 'KeyE'].includes(e.code)) live.current.press();
    };
    window.addEventListener('keydown', key, true);
    return () => window.removeEventListener('keydown', key, true);
  }, [i]);

  if (!line || over) return null;
  const npc = line.who && line.who !== 'voice' ? line.who : null;
  const pet = npc === 'pet' ? lead : null;
  const name = line.name ?? (pet ? viName(pet.name) : npc ? world.content.cat.npcs[npc]?.name : '');
  const voice = line.who === 'voice';
  return (
    <div class={`story${dark ? ' dark' : ''}${voice ? ' hushed' : ''}${stage === 'dream' ? ' dream' : ''}`} data-testid="story-scene" style={stage && stage !== 'dream' ? { backgroundImage: `radial-gradient(ellipse at 50% 45%, rgba(8, 8, 14, 0.12) 20%, rgba(5, 6, 10, 0.78) 100%), url(${assetUrl(`battle/battle-bg-${stage}.png`)})` } : undefined} onClick={press}>
      <button class="story-skip" data-testid="story-skip" onClick={(e) => (e.stopPropagation(), finish())}>
        Bỏ qua
      </button>
      {dark && lead && !line.show && (
        <div class={`story-pet${called ? ' in' : ''}`} aria-hidden="true">
          <PetPortrait species={lead.species_id} size={232} />
        </div>
      )}
      {dark && called && <span class="story-rings" aria-hidden="true"><i /><i /><i /></span>}
      {!!line.show && pictures[line.show - 1] && (
        <div class="story-canvas" data-testid="story-picture">
          <Picture art={pictures[line.show - 1]!} player={`player-${ch.gender === 'female' ? 'female' : 'male'}`} />
        </div>
      )}
      {ordering && (
        <div class={`story-order${miss ? ` miss-${miss % 2}` : ''}`} data-testid="story-order" onClick={(e) => e.stopPropagation()}>
          <p>Chạm lần lượt từ bức cũ nhất tới bức mới nhất</p>
          <div>
            {deal.map((pic, k) => (
              <button key={pic} class={`${order.includes(k) ? 'on' : ''}${k === at ? ' at' : ''}`} data-testid={`story-order-${k}`} data-pic={pic} aria-label={`Bức tranh ${k + 1}${order.includes(k) ? `, thứ ${order.indexOf(k) + 1}` : ''}`} onClick={() => (setAt(k), place(k))}>
                <Picture art={pictures[pic]!} />
                {order.includes(k) && <b>{order.indexOf(k) + 1}</b>}
              </button>
            ))}
          </div>
        </div>
      )}
      {voice && (
        <p class="story-voice" data-testid="story-line">
          {text.slice(0, n)}
          <span class="rest">{text.slice(n)}</span>
        </p>
      )}
      {line.do === 'whistle' && !held && (
        <button class="story-whistle" data-testid="story-whistle" onClick={(e) => (e.stopPropagation(), blow())}>
          Huýt sáo
          <small>hai ngắn, một dài</small>
        </button>
      )}
      {text && !voice && (
        <div class="dialog skin-dialogue bottom story-box" role="dialog" aria-live="polite">
          <div class={`npc-bottom${npc ? '' : ' told'}`}>
            {pet ? (
              <div class="nb-portrait">
                <div class="nb-sock pet" data-testid="npc-portrait">
                  <PetPortrait species={pet.species_id} size={104} />
                </div>
              </div>
            ) : (
              npc && <NpcPortrait npcId={npc} />
            )}
            <div class="nb-main">
              {name && <div class="nb-name" data-testid="story-name">{name}</div>}
              <p class="nb-line" data-testid="story-line">
                <span>{text.slice(0, n)}</span>
                <span class="rest">{text.slice(n)}</span>
                {!typing && !held && !line.choices && !ordering && <span class="more" aria-hidden="true" />}
              </p>
            </div>
            {line.choices && !typing && (
              <div class="nb-choices">
                {line.choices.map((c, k) => (
                  <button key={c} class={`nb-choice${k === sel ? ' on' : ''}`} data-testid={`story-choice-${k}`} onPointerEnter={() => setSel((pick.current = k))} onClick={(e) => (e.stopPropagation(), choose(k))}>
                    {c}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
