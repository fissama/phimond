import type { Catalog, Character } from '@phimond/protocol';

type Pet = Character['pets'][number];
const STATS = [
  ['max_hp', 'Máu'],
  ['max_mp', 'MP'],
  ['attack', 'Tấn công'],
  ['magic', 'Phép'],
  ['defense', 'Phòng thủ'],
  ['speed', 'Tốc độ'],
] as const;
const read = (p: Pet, k: string): number => Number((p as unknown as Record<string, unknown>)[k] ?? 0);

/** Cấp và chỉ số của một linh thú lúc vào trận. */
export type PetMark = { level: number; stats: Record<string, number> };
export type LevelUp = { id: string; name: string; species: string; from: number; to: number; stats: { label: string; to: number; gain: number }[]; learn: string[] };

export function markPets(ch: Character): Record<string, PetMark> {
  return Object.fromEntries(ch.pets.map((p) => [p.id, { level: p.level, stats: Object.fromEntries(STATS.map(([k]) => [k, read(p, k)])) }]));
}

/** Linh thú nào lên cấp so với lúc vào trận, từng chỉ số tăng bao nhiêu, và chiêu của loài vừa đủ cấp học. Con ra trận đứng đầu. */
export function levelUps(before: Record<string, PetMark>, ch: Character, cat: Catalog): LevelUp[] {
  const out: LevelUp[] = [];
  for (const p of [...ch.pets].sort((a, b) => Number(b.id === ch.active_pet_id) - Number(a.id === ch.active_pet_id))) {
    const old = before[p.id];
    if (!old || p.level <= old.level) continue;
    const own = (cat.species[p.species_id] as unknown as { skills?: string[] } | undefined)?.skills ?? [];
    const learn = own.filter((id) => {
      const need = (cat.skills[id] as unknown as { learn_level?: number } | undefined)?.learn_level ?? 1;
      return need > old.level && need <= p.level && !p.skills.includes(id);
    });
    out.push({
      id: p.id,
      name: p.name,
      species: p.species_id,
      from: old.level,
      to: p.level,
      stats: STATS.map(([k, label]) => ({ label, to: read(p, k), gain: read(p, k) - (old.stats[k] ?? 0) })).filter((s) => s.gain > 0),
      learn: learn.map((id) => cat.skills[id]?.name ?? id),
    });
  }
  return out;
}
