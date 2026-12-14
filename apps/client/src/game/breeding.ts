// P03-R04 — chuẩn bị dung hợp: kiểm từng điều kiện của công thức và chi phí, để UI giải thích điều còn thiếu
// trước khi người chơi xác nhận tiêu hai linh thú. Luật chính thức nằm ở server (breeding_methods.go); P16 nghiệm thu.
import type { Character, Pet } from '@phimond/protocol';

export type RecipeDef = {
  id: string;
  parent_a: string;
  parent_b: string;
  result: string;
  min_level: number;
  min_player_level: number;
  opposite_gender: boolean;
  same_star: boolean;
  cross_race: boolean;
  consume_parents: boolean;
  soul_cost: number;
  gold_cost: number;
};
export type SpeciesInfo = { name?: string; race?: string };
export type Check = { ok: boolean; text: string };

/** Linh thú có thể làm bố/mẹ: chưa thả, không chờ trong hòm thư. */
export const usablePets = (ch: Character) => ch.pets.filter((p) => !p.retired && !(p as { held_by_mail?: string }).held_by_mail);

/** Danh sách điều kiện (đủ/thiếu) cho cặp bố mẹ a (chính) và b (phụ) theo công thức. */
export function synthChecks(r: RecipeDef, a: Pet | undefined, b: Pet | undefined, ch: Character, species: Record<string, SpeciesInfo>, blessing: number): Check[] {
  const sp = (id: string) => species[id]?.name ?? id;
  const out: Check[] = [];
  out.push({ ok: !!a && a.species_id === r.parent_a, text: `Con chính là ${sp(r.parent_a)}` });
  out.push({ ok: !!b && b.species_id === r.parent_b && b.id !== a?.id, text: `Con phụ là ${sp(r.parent_b)} (khác con chính)` });
  out.push({ ok: !!a && !!b && a.level >= r.min_level && b.level >= r.min_level, text: `Cả hai đạt Lv ${r.min_level}${a && b ? ` (đang ${a.level} và ${b.level})` : ''}` });
  if (r.min_player_level > 1) out.push({ ok: ch.level >= r.min_player_level, text: `Nhân vật đạt cấp ${r.min_player_level}` });
  if (r.opposite_gender) out.push({ ok: !!a && !!b && !!a.gender && a.gender !== b.gender, text: 'Một đực, một cái' });
  if (r.same_star) out.push({ ok: !!a && !!b && a.star === b.star, text: 'Cùng số sao' });
  if (r.cross_race) out.push({ ok: !!a && !!b && species[a.species_id]?.race !== species[b.species_id]?.race, text: 'Khác tộc' });
  out.push({ ok: ch.gold >= r.gold_cost, text: `${r.gold_cost} vàng (có ${ch.gold})` });
  const soul = ch.inventory['synthesis_soul'] ?? 0;
  out.push({ ok: soul >= r.soul_cost, text: `${r.soul_cost} Hồn Hợp Thành (có ${soul})` });
  if (blessing > 0) {
    const leaf = ch.inventory['blessing_leaf'] ?? 0;
    out.push({ ok: leaf >= blessing, text: `${blessing} Lá Chúc Phúc (có ${leaf})` });
  }
  return out;
}

/** Thế hệ con: lớn hơn thế hệ lớn nhất của bố mẹ một bậc (giống server Inherit). */
export const childGeneration = (a: Pet, b: Pet) => Math.max(a.generation ?? 1, b.generation ?? 1) + 1;

/** Phả hệ: bố mẹ và ông bà (tìm trong mọi linh thú của nhân vật, kể cả đã thả/đã dung hợp). */
export function lineage(ch: Character, p: Pet): { parents: (Pet | null)[]; grand: (Pet | null)[] } {
  const by = new Map(ch.pets.map((x) => [x.id, x] as const));
  const parents = (p.parents ?? []).map((id) => by.get(id) ?? null);
  const grand = parents.flatMap((x) => (x?.parents ?? []).map((id) => by.get(id) ?? null));
  return { parents, grand };
}
