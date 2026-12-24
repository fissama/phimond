import type { Character, Pet } from '@phimond/protocol';
import { viName } from './content.ts';

/** Bảng lên cấp sau trận (P04): chỉ số tăng bao nhiêu và vừa đủ cấp học chiêu nào. */
export interface LevelUp {
  id: string;
  name: string;
  from: number;
  to: number;
  stats: { label: string; before: number; after: number }[];
  learn: string[];
}
type Cat = { species: Record<string, unknown>; skills: Record<string, unknown> };

const STATS: [string, (p: Pet) => number][] = [
  ['HP', (p) => p.max_hp],
  ['MP', (p) => p.max_mp],
  ['Tấn công', (p) => p.attack],
  ['Phép', (p) => p.magic],
  ['Phòng thủ', (p) => p.defense],
  ['Tốc độ', (p) => p.speed],
];

/** Linh thú lên cấp giữa hai bản nhân vật; con ra trận đứng đầu và đủ chỉ số, con dự bị chỉ ghi cấp cho gọn. */
export function levelUps(before: Pet[], after: Character, cat: Cat): LevelUp[] {
  const old = new Map(before.map((p) => [p.id, p]));
  return after.pets
    .filter((p) => (old.get(p.id)?.level ?? p.level) < p.level)
    .sort((a, b) => Number(b.id === after.active_pet_id) - Number(a.id === after.active_pet_id))
    .map((p) => {
      const o = old.get(p.id)!;
      const lead = p.id === after.active_pet_id;
      const pool = (cat.species[p.species_id] as { skills?: string[] } | undefined)?.skills ?? [];
      return {
        id: p.id,
        name: viName(p.name),
        from: o.level,
        to: p.level,
        stats: lead ? STATS.map(([label, of]) => ({ label, before: of(o), after: of(p) })).filter((s) => s.after > s.before) : [],
        learn: pool
          .map((id) => ({ id, ...(cat.skills[id] as { name?: string; learn_level?: number } | undefined) }))
          .filter((s) => (s.learn_level ?? 0) > o.level && (s.learn_level ?? 0) <= p.level && !p.learned.includes(s.id))
          .map((s) => viName(s.name ?? s.id)),
      };
    });
}
