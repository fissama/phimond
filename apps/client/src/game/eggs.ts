// P16-S01 — trứng: mỗi quả chiếm 1 ô túi, ấp ở Ấp Sư Nimu (Phòng thú cưng), nở Lv1 và vào thẳng đội.
// Luật chính thức ở server (egg.go); đây chỉ để UI giải thích trước khi bấm.
import type { Character, Pet } from '@phimond/protocol';
import { MAX_PARTY, partyOf } from './party.ts';

/** Hình trứng theo tộc của linh thú bên trong. */
const EGG_ART: Record<string, string> = {
  bird: 'egg-blue-wings',
  beast: 'egg-brown-wings',
  dragon: 'egg-earth-shell',
  spirit: 'egg-gold-blue',
  plant: 'egg-green-sprout',
  insect: 'egg-purple-band',
  undead: 'egg-purple-star',
  demon: 'egg-red-horns',
};
export const eggArt = (race: string | undefined) => EGG_ART[race ?? ''] ?? 'egg-gold-blue';

/** Vì sao chưa ấp được: đội đủ 3, hoặc kho linh thú đầy. null = ấp được. */
export function hatchBlock(ch: Character): 'team' | 'storage' | null {
  if (partyOf(ch).length >= MAX_PARTY) return 'team';
  const s = ch.pet_storage;
  return s.max > 0 && s.used >= s.max ? 'storage' : null;
}

/** Đội hình sau khi cất một con dự bị về kho (con ra trận không cất được từ đây). */
export const partyWithout = (ch: Character, p: Pet): string[] => partyOf(ch).filter((x) => x.id !== p.id).map((x) => x.id);

/** Còn ô túi để nhận trứng khi bắt thú. */
export const eggRoom = (ch: Character) => ch.bag.used < ch.bag.max;
