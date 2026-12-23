// P03-R04 — chuẩn bị dung hợp: kiểm từng điều kiện của công thức và chi phí, để UI giải thích điều còn thiếu
// trước khi người chơi xác nhận tiêu hai linh thú. Luật chính thức nằm ở server (starup.go); P16 nghiệm thu.
import type { Character, Pet } from '@phimond/protocol';
import { RACE_VI } from './content.ts';

/** Công thức nâng sao: hai con `from`★ bất kỳ, ít nhất một con thuộc `race`, ra `result`. */
export type RecipeDef = { id: string; result: string; from: number; race: string; min_level: number; soul_cost: number; gold_cost: number };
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
    ready.push({ id: `star:${id}`, result: id, from: star - 1, race: s.race ?? '', min_level: rule.min_level, soul_cost: rule.souls[star - 1] ?? 0, gold_cost: rule.gold[star - 1] ?? 0 });
  }
  ready.sort((a, b) => a.from - b.from || (species[a.result]?.name ?? '').localeCompare(species[b.result]?.name ?? '', 'vi'));
  return { ready, later };
}

/** Linh thú đặt được vào một ô: đúng sao, con cùng tộc với đích đứng trước rồi tới cấp cao. */
export function candidates(r: RecipeDef, pets: Pet[], otherId: string, species: Record<string, SpeciesInfo>): Pet[] {
  const kin = (p: Pet) => (species[p.species_id]?.race === r.race ? 0 : 1);
  return pets.filter((p) => p.id !== otherId && species[p.species_id]?.star === r.from).sort((x, y) => kin(x) - kin(y) || y.level - x.level);
}

/** Một điều kiện dung hợp. kind dùng để UI xếp chỗ: chọn con (pick), cấp, vật phẩm/vàng (cost), luật thêm của bản vẽ (rule). */
export type Check = { ok: boolean; text: string; kind: 'pick' | 'level' | 'cost' | 'rule'; icon?: string; need?: number; have?: number };

/** Linh thú có thể làm bố/mẹ: chưa thả, không chờ trong hòm thư. */
export const usablePets = (ch: Character) => ch.pets.filter((p) => !p.retired && !(p as { held_by_mail?: string }).held_by_mail);

/** Điều kiện cho cặp a (con chính) + b (con phụ): đúng sao, một con cùng tộc với đích, đủ cấp, đủ vàng và nguyên liệu. */
export function synthChecks(r: RecipeDef, a: Pet | undefined, b: Pet | undefined, ch: Character, species: Record<string, SpeciesInfo>, blessing: number): Check[] {
  const out: Check[] = [];
  const fits = (p: Pet | undefined) => !!p && species[p.species_id]?.star === r.from;
  out.push({ kind: 'pick', ok: fits(a), text: `Chọn con chính (${r.from}★)` });
  out.push({ kind: 'pick', ok: fits(b) && b!.id !== a?.id, text: `Chọn con phụ (${r.from}★)` });
  out.push({ kind: 'rule', ok: [a, b].some((p) => !!p && species[p.species_id]?.race === r.race), text: `Một con tộc ${RACE_VI[r.race] ?? r.race}` });
  const lows = [a, b].filter((p): p is Pet => !!p && p.level < r.min_level);
  out.push({ kind: 'level', ok: !!a && !!b && lows.length === 0, text: lows.length ? `${lows.map((p) => p.name).join(', ')} cần Lv ${r.min_level}` : `Cả hai Lv ${r.min_level}+` });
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
