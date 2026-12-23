// P03-R04 — chuẩn bị dung hợp: kiểm từng điều kiện của công thức và chi phí, để UI giải thích điều còn thiếu
// trước khi người chơi xác nhận tiêu hai linh thú. Luật chính thức nằm ở server (breeding_methods.go); P16 nghiệm thu.
import type { Character, Pet } from '@phimond/protocol';
import { RACE_VI } from './content.ts';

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
  /** P20: nâng sao theo loài đích — hai con `from`★ bất kỳ, ít nhất một con thuộc `race`. Trống = công thức cũ (đúng hai loài). */
  star_up?: { from: number; race: string };
};
export type SpeciesInfo = { name?: string; race?: string; star?: number; class?: string };
export type StarUpRule = { min_level: number; gold: number[]; souls: number[] };

/** Công thức đã học chia hai nhóm: dùng được ngay (loài thường 2★–5★, sao thấp trước) và chờ bản sau (1★ cường hoá, thần thú). */
export function starUpRecipes(learned: string[], species: Record<string, SpeciesInfo>, rule: StarUpRule | undefined): { ready: RecipeDef[]; later: string[] } {
  const ready: RecipeDef[] = [];
  const later: string[] = [];
  for (const id of learned) {
    const s = species[id];
    const star = s?.star ?? 0;
    if (!s || !rule) continue;
    if (star < 2 || s.class === 'special') {
      later.push(id);
      continue;
    }
    ready.push({
      id: `star:${id}`, parent_a: '', parent_b: '', result: id, min_level: rule.min_level, min_player_level: 1, opposite_gender: false, same_star: false, cross_race: false,
      consume_parents: true, soul_cost: rule.souls[star - 1] ?? 0, gold_cost: rule.gold[star - 1] ?? 0, star_up: { from: star - 1, race: s.race ?? '' },
    });
  }
  ready.sort((a, b) => a.star_up!.from - b.star_up!.from || (species[a.result]?.name ?? '').localeCompare(species[b.result]?.name ?? '', 'vi'));
  return { ready, later };
}

/** Linh thú đặt được vào một ô: công thức cũ đòi đúng loài; nâng sao đòi đúng sao, con cùng tộc đứng trước rồi tới cấp cao. */
export function candidates(r: RecipeDef, side: 'a' | 'b', pets: Pet[], otherId: string, species: Record<string, SpeciesInfo>): Pet[] {
  const free = pets.filter((p) => p.id !== otherId);
  const su = r.star_up;
  if (!su) return free.filter((p) => p.species_id === (side === 'a' ? r.parent_a : r.parent_b));
  const kin = (p: Pet) => (species[p.species_id]?.race === su.race ? 0 : 1);
  return free.filter((p) => species[p.species_id]?.star === su.from).sort((x, y) => kin(x) - kin(y) || y.level - x.level);
}
/** Một điều kiện dung hợp. kind dùng để UI xếp chỗ: chọn con (pick), cấp, vật phẩm/vàng (cost), luật thêm của bản vẽ (rule). */
export type Check = { ok: boolean; text: string; kind: 'pick' | 'level' | 'cost' | 'rule'; icon?: string; need?: number; have?: number };

/** Linh thú có thể làm bố/mẹ: chưa thả, không chờ trong hòm thư. */
export const usablePets = (ch: Character) => ch.pets.filter((p) => !p.retired && !(p as { held_by_mail?: string }).held_by_mail);

/**
 * Điều kiện cho cặp a (con chính) + b (con phụ) theo bản vẽ đã mở. Owner 2026-12-15: chỉ cần đúng loài, đủ cấp tối thiểu
 * và đủ vật phẩm; giới tính/sao/tộc chỉ xét khi bản vẽ bật cờ tương ứng (data hiện để tắt).
 */
export function synthChecks(r: RecipeDef, a: Pet | undefined, b: Pet | undefined, ch: Character, species: Record<string, SpeciesInfo>, blessing: number): Check[] {
  const sp = (id: string) => species[id]?.name ?? id;
  const out: Check[] = [];
  const su = r.star_up;
  const fits = (p: Pet | undefined, need: string) => !!p && (su ? species[p.species_id]?.star === su.from : p.species_id === need);
  const want = (need: string) => (su ? `${su.from}★` : sp(need));
  out.push({ kind: 'pick', ok: fits(a, r.parent_a), text: `Chọn con chính (${want(r.parent_a)})` });
  out.push({ kind: 'pick', ok: fits(b, r.parent_b) && b!.id !== a?.id, text: `Chọn con phụ (${want(r.parent_b)})` });
  if (su) out.push({ kind: 'rule', ok: [a, b].some((p) => !!p && species[p.species_id]?.race === su.race), text: `Một con tộc ${RACE_VI[su.race] ?? su.race}` });
  const lows = [a, b].filter((p): p is Pet => !!p && p.level < r.min_level);
  out.push({ kind: 'level', ok: !!a && !!b && lows.length === 0, text: lows.length ? `${lows.map((p) => p.name).join(', ')} cần Lv ${r.min_level}` : `Cả hai Lv ${r.min_level}+` });
  if (r.min_player_level > 1) out.push({ kind: 'level', ok: ch.level >= r.min_player_level, text: `Nhân vật cấp ${r.min_player_level}` });
  if (r.opposite_gender) out.push({ kind: 'rule', ok: !!a && !!b && !!a.gender && a.gender !== b.gender, text: 'Một đực, một cái' });
  if (r.same_star) out.push({ kind: 'rule', ok: !!a && !!b && a.star === b.star, text: 'Cùng số sao' });
  if (r.cross_race) out.push({ kind: 'rule', ok: !!a && !!b && species[a.species_id]?.race !== species[b.species_id]?.race, text: 'Khác tộc' });
  out.push({ kind: 'cost', ok: ch.gold >= r.gold_cost, text: 'Vàng', icon: 'gold', need: r.gold_cost, have: ch.gold });
  const soul = ch.inventory['synthesis_soul'] ?? 0;
  out.push({ kind: 'cost', ok: soul >= r.soul_cost, text: 'Hồn Hợp Thành', icon: 'synthesis_soul', need: r.soul_cost, have: soul });
  if (blessing > 0) {
    const leaf = ch.inventory['blessing_leaf'] ?? 0;
    out.push({ kind: 'cost', ok: leaf >= blessing, text: 'Lá Chúc Phúc', icon: 'blessing_leaf', need: blessing, have: leaf });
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
