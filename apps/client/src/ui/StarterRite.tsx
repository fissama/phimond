import { useEffect, useState } from 'preact/hooks';
import type { Character } from '@phimond/protocol';
import { STARTERS } from '../game/content.ts';
import type { GameWorld } from '../game/world.ts';
import { hd2dUrl } from '../render/assets.ts';
import { loading, starterRite } from '../state/ui.ts';
import { PetPortrait } from './PetArt.tsx';
import { sfx } from './sound.ts';

const GIVE_MS = 1300;
const MIN_MS = 3400;

/**
 * Lễ trao hậu duệ (P04): thần thú sáng lên, một đốm sáng rơi xuống thành linh thú khởi đầu. Che luôn lúc đổi map nên
 * khoảnh khắc nhận bạn đồng hành không còn là màn đen. Chạm hoặc phím bất kỳ để bỏ qua; map chưa tải xong thì chờ.
 */
export function StarterRite({ world, ch }: { world: GameWorld; ch: Character }) {
  const rite = starterRite.value;
  const [given, setGiven] = useState(false);
  const [over, setOver] = useState(false);
  const busy = loading.value !== null || ch.pets.length === 0;
  useEffect(() => {
    if (!rite) return;
    setGiven(false);
    setOver(false);
    const a = window.setTimeout(() => (setGiven(true), sfx('sparkle')), GIVE_MS);
    const b = window.setTimeout(() => setOver(true), MIN_MS);
    // Lỡ map tải hỏng: không giữ người chơi trong lễ mãi.
    const c = window.setTimeout(() => (starterRite.value = null), 15000);
    const key = (e: KeyboardEvent) => {
      if (e.repeat) return;
      // Phím xác nhận/lùi chỉ để bỏ qua lễ; phím tắt (túi, linh thú…) vẫn chạy như thường.
      if (['Escape', 'Enter', 'Space', 'KeyE'].includes(e.code)) e.stopPropagation();
      setGiven(true);
      setOver(true);
    };
    window.addEventListener('keydown', key, true);
    return () => (window.clearTimeout(a), window.clearTimeout(b), window.clearTimeout(c), window.removeEventListener('keydown', key, true));
  }, [rite]);
  useEffect(() => {
    if (rite && over && !busy) starterRite.value = null;
  }, [rite, over, busy]);
  if (!rite) return null;
  const pet = ch.pets.find((p) => p.species_id === rite.species);
  const first = pet?.skills[0];
  return (
    <div class={`rite${given ? ' given' : ''}`} data-testid="starter-rite" onPointerDown={() => (setGiven(true), setOver(true))}>
      <img class="rite-god" src={hd2dUrl(rite.guardian.art)} alt="" />
      <i class="rite-orb" aria-hidden="true" />
      <div class="rite-child" aria-hidden="true">
        <PetPortrait species={rite.species} size={232} />
      </div>
      <div class="rite-say">
        {given ? (
          <>
            <b>{STARTERS[rite.species]?.name ?? ''} đã chọn bạn!</b>
            <span>
              Hậu duệ của {rite.guardian.name}
              {first ? ` · Đòn đầu tiên: ${world.content.cat.skills[first]?.name ?? first}` : ''}
            </span>
          </>
        ) : (
          <>
            <b>{rite.guardian.name}</b>
            <span>Mira: “{rite.guardian.farewell}”</span>
          </>
        )}
      </div>
    </div>
  );
}
