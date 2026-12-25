// P16 — ba kiểu ghép ở Lão Sư Haru: hiện trước kết quả và điều còn thiếu trước khi người chơi mất hai linh thú.
// Luật chính thức ở server (fusion.go); độ cộng dùng đúng bảng server gửi (rules.fusion.plus_milli), không tự tính lại.
import type { Character, FusionRules, Pet } from '@phimond/protocol';
import { RACE_VI, viName } from './content.ts';

export type SpeciesInfo = { name?: string; race?: string; star?: number; class?: string; element?: string; base?: Record<string, number>; growth_milli?: Record<string, number> };
export type SpeciesMap = Record<string, SpeciesInfo>;
export type SpecialRecipe = { target: string; parents: [string, string] };
export type FusionMode = 'star' | 'plus' | 'myth';

/** Linh thú có thể làm bố/mẹ: chưa thả, không chờ trong hòm thư. */
export const usablePets = (ch: Character) => ch.pets.filter((p) => !p.retired && !(p as { held_by_mail?: string }).held_by_mail);

/** Trần cấp: trần gốc theo sao + độ cộng. */
export const levelCap = (caps: number[] | undefined, star: number, plus: number) => ((caps?.length ? caps : [60, 70, 80, 90, 100])[Math.max(1, Math.min(5, star)) - 1] ?? 60) + plus;

const share = (f: FusionRules, star: number, level: number) => {
  const row = f.plus_milli[star - 1] ?? [];
  return row[Math.min(level, row.length - 1)] ?? 0;
};
/** Thưởng độ cộng của một cặp cùng sao (tối thiểu 1). */
export const plusBonus = (f: FusionRules, star: number, la: number, lb: number) => Math.max(1, Math.floor((share(f, star, la) + share(f, star, lb)) / 2000));

export type PlusPreview = { a: number; b: number; bonus: number; total: number; /** Phần vượt trần, sẽ mất. */ lost: number; /** Thưởng nếu luyện cả hai tới trần gốc. */ best: number };
export function plusPreview(f: FusionRules, a: Pet, b: Pet): PlusPreview {
  const bonus = plusBonus(f, a.star, a.level, b.level);
  const sum = a.plus + b.plus + bonus;
  return { a: a.plus, b: b.plus, bonus, total: Math.min(f.plus_max, sum), lost: Math.max(0, sum - f.plus_max), best: f.plus_bonus_max[a.star - 1] ?? bonus };
}

export function fusionCost(f: FusionRules, star: number, special: boolean): { gold: number; soul: string; leaf: string } {
  const none = { gold: 0, soul: '', leaf: '' };
  if (special) return f.special[String(star)] ?? none;
  return { gold: f.gold[star - 1] ?? 0, soul: f.soul[star - 1] ?? '', leaf: f.leaf[star - 1] ?? '' };
}

/** Đích ghép được của một thẻ, chỉ tính công thức đã học: nâng sao = loài thường 2★+, thần thú = loài đặc biệt. */
export function targets(mode: 'star' | 'myth', learned: string[], species: SpeciesMap): string[] {
  return learned
    .filter((id) => {
      const s = species[id];
      return !!s && (mode === 'myth' ? s.class === 'special' : s.class !== 'special' && (s.star ?? 1) >= 2);
    })
    .sort((x, y) => (species[x]!.star ?? 0) - (species[y]!.star ?? 0) || (species[x]!.name ?? '').localeCompare(species[y]!.name ?? '', 'vi'));
}

/** Hai con này (chưa xét cấp) có ghép ra `target` được không. Cường hoá: target = loài con chính. */
export function pairFits(mode: FusionMode, target: string, a: Pet, b: Pet, species: SpeciesMap, special: SpecialRecipe[]): boolean {
  if (a.id === b.id) return false;
  const [sa, sb, t] = [species[a.species_id], species[b.species_id], species[target]];
  if (!sa || !sb || !t) return false;
  if (mode === 'plus') return a.species_id === target && sa.star === sb.star;
  if (mode === 'myth') return special.some((r) => r.target === target && ((r.parents[0] === a.species_id && r.parents[1] === b.species_id) || (r.parents[1] === a.species_id && r.parents[0] === b.species_id)));
  const from = (t.star ?? 1) - 1;
  return sa.star === from && sb.star === from && (sa.race === t.race || sb.race === t.race);
}

/**
 * Linh thú đặt được vào một ô khi ô kia đang là `other` (undefined = chưa chọn). Chỉ trả con thật sự ghép được:
 * chưa chọn ô kia thì con nào còn tìm được bạn ghép trong kho cũng hiện. Cấp cao đứng trước.
 */
export function candidates(mode: FusionMode, target: string, slot: 'a' | 'b', other: Pet | undefined, pets: Pet[], species: SpeciesMap, special: SpecialRecipe[], learned: string[]): Pet[] {
  const fits = (p: Pet, o: Pet) => {
    const [a, b] = slot === 'a' ? [p, o] : [o, p];
    return pairFits(mode, mode === 'plus' ? a.species_id : target, a, b, species, special) && (mode !== 'plus' || learned.includes(a.species_id));
  };
  const byLevel = (x: Pet, y: Pet) => y.level - x.level || y.plus - x.plus;
  if (other) return pets.filter((p) => fits(p, other)).sort(byLevel);
  if (mode === 'plus' && slot === 'a') return pets.filter((p) => learned.includes(p.species_id)).sort(byLevel);
  return pets.filter((p) => pets.some((o) => fits(p, o))).sort(byLevel);
}

/** Trong kho đã có một cặp đủ cấp để ghép ra loài này chưa (danh mục công thức: "Đã đủ bố mẹ"). */
export function parentsReady(target: string, ch: Character, species: SpeciesMap, special: SpecialRecipe[], f: FusionRules | undefined): boolean {
  const t = species[target];
  if (!t || !f) return false;
  const pets = usablePets(ch).filter((p) => p.level >= f.min_level);
  const mode: FusionMode = t.class === 'special' ? 'myth' : (t.star ?? 1) >= 2 ? 'star' : 'plus';
  return pets.some((a) => pets.some((b) => pairFits(mode, target, a, b, species, special)));
}

export type Need = { id: string; need: number; have: number };
/** Vàng và nguyên liệu; id 'gold' là vàng. */
export function costNeeds(f: FusionRules, star: number, special: boolean, leaf: boolean, ch: Character): Need[] {
  const c = fusionCost(f, star, special);
  const out: Need[] = [{ id: 'gold', need: c.gold, have: ch.gold }, { id: c.soul, need: 1, have: ch.inventory[c.soul] ?? 0 }];
  if (leaf) out.push({ id: c.leaf, need: 1, have: ch.inventory[c.leaf] ?? 0 });
  return out;
}

/** Việc còn thiếu, câu đầu tiên hiện cạnh nút Ghép. null = ghép được. */
export function fusionBlock(f: FusionRules, a: Pet | undefined, b: Pet | undefined, needs: Need[], ch: Character, itemName: (id: string) => string): string | null {
  if (!a || !b) return 'Chọn đủ hai linh thú.';
  const low = [a, b].filter((p) => p.level < f.min_level);
  if (low.length) return `${low.map((p) => `${viName(p.name)} (Lv ${p.level})`).join(', ')} cần Lv ${f.min_level}.`;
  const miss = needs.find((n) => n.have < n.need);
  if (miss) return miss.id === 'gold' ? `Thiếu ${miss.need - miss.have} vàng.` : `Thiếu ${itemName(miss.id)}.`;
  if (ch.bag.used >= ch.bag.max) return 'Túi đầy, cần 1 ô trống cho trứng.';
  return null;
}

type SkillInfo = { inheritance?: string[]; exclusive_species?: string };
/** Kỹ năng con được phép học nhờ kế thừa: kỹ năng đang có của bố mẹ mà tộc của con dùng được. */
export function inheritSkills(a: Pet, b: Pet, race: string, skills: Record<string, unknown>): string[] {
  return [...new Set([...a.skills, ...b.skills])].filter((id) => {
    const s = skills[id] as SkillInfo | undefined;
    return !!s && !s.exclusive_species && !!s.inheritance?.includes(race);
  });
}

const GRADE_MAIN: Record<string, number> = { D: 900, C: 950, B: 1000, A: 1030, S: 1060, SS: 1080, Perfect: 1100 };
const GRADE_AUX: Record<string, number> = { D: 970, C: 985, B: 1000, A: 1009, S: 1018, SS: 1024, Perfect: 1030 };
const STATS: [string, string, number, number][] = [
  ['hp', 'HP', 500, 0.15], ['atk', 'Tấn công', 50, 0.15], ['mag', 'Phép', 50, 0.15], ['def', 'Phòng thủ', 50, 0.15], ['spd', 'Tốc độ', 100, 0.04], ['status_resistance', 'Kháng', 50, 0.04],
];
/**
 * Chỉ số kế thừa của con (P11 F02/F03), làm tròn xuống để hiển thị. null = có con chưa giám định nên chưa biết trước.
 * Server tính lại bằng phân số chính xác khi ghép.
 */
export function inheritPreview(a: Pet, b: Pet, species: SpeciesMap, caps: number[] | undefined): { label: string; add: number }[] | null {
  if (!a.appraised || !b.appraised) return null;
  const [sa, sb] = [species[a.species_id], species[b.species_id]];
  const train = (p: Pet, s?: SpeciesInfo) => (p.level - 20) / Math.max(1, levelCap(caps, s?.star ?? p.star, 0) - 20);
  const t = Math.max(0, Math.min(train(a, sa), train(b, sb)));
  const grown = (p: Pet, s: SpeciesInfo | undefined, k: string) => {
    const mult = (k === 'spd' || k === 'status_resistance' ? GRADE_AUX : GRADE_MAIN)[p.grades?.[k] ?? 'B'] ?? 1000;
    return (s?.base?.[k] ?? 0) + Math.floor(((s?.growth_milli?.[k] ?? 0) * mult * (Math.max(1, p.level) - 1)) / 1e6);
  };
  const credit = (p: Pet, k: string) => {
    const c = p.credit?.[k];
    return c && Number(c.d) > 0 ? Number(c.n) / Number(c.d) : 0;
  };
  return STATS.map(([k, label, r, coef]) => {
    const q = Math.max(credit(a, k), credit(b, k)) + coef * ((grown(a, sa, k) + grown(b, sb, k)) / 2) * t;
    return { label, add: Math.floor(r * (Math.sqrt(1 + (2 * q) / r) - 1) + 1e-9) };
  }).filter((x) => x.add > 0);
}

const permanent = (s: SpeciesInfo | undefined, k: string, level: number, grade: string, bonus: number) => {
  const mult = (k === 'spd' || k === 'status_resistance' ? GRADE_AUX : GRADE_MAIN)[grade] ?? 1000;
  return (s?.base?.[k] ?? 0) + Math.floor(((s?.growth_milli?.[k] ?? 0) * mult * (Math.max(1, level) - 1)) / 1e6) + bonus;
};
export type Compare = { level: number; than: string; rows: { label: string; now: number; then: number }[] };
/**
 * "Có đáng không?": cùng cấp với con mạnh hơn trong hai bố mẹ thì con mới (tính tư chất B, bậc hay ra nhất) hơn kém bao
 * nhiêu. Chỉ số gốc, không tính trang bị. null khi chưa giám định đủ.
 */
export function compareChild(a: Pet, b: Pet, target: string, species: SpeciesMap, caps: number[] | undefined): Compare | null {
  const inherit = inheritPreview(a, b, species, caps);
  if (!inherit) return null;
  const old = b.level > a.level && a.species_id !== target ? b : a;
  const [so, st] = [species[old.species_id], species[target]];
  const plus = (label: string) => inherit.find((x) => x.label === label)?.add ?? 0;
  const row = (k: string, label: string) => ({
    label,
    now: permanent(so, k, old.level, old.grades?.[k] ?? 'B', Math.floor((old.bonus_milli?.[k] ?? 0) / 1000)),
    then: permanent(st, k, old.level, 'B', plus(label)),
  });
  const [atk, mag] = [row('atk', 'Tấn công'), row('mag', 'Phép')];
  return { level: old.level, than: old.name, rows: [row('hp', 'HP'), mag.then > atk.then ? mag : atk, row('def', 'Phòng thủ')] };
}

/** So tư chất trước/sau khi tẩy: 1 = lên bậc, −1 = xuống, 0 = như cũ. */
const GRADE_ORDER = ['D', 'C', 'B', 'A', 'S', 'SS', 'Perfect'];
/** Tóm tắt tư chất cho hàng danh sách: hai bậc cao nhất đang có, vd "1 S, 2 A". null = chưa giám định. */
export function gradeSummary(p: Pet): string | null {
  if (!p.appraised || !p.grades) return null;
  const all = Object.values(p.grades);
  return [...GRADE_ORDER].reverse().map((g) => [g, all.filter((x) => x === g).length] as const).filter(([, n]) => n > 0).slice(0, 2).map(([g, n]) => `${n} ${g}`).join(', ');
}
/** Thứ tự trứng trong ổ: sao cao, độ cộng cao, tư chất tốt đứng trước; bằng nhau thì trứng cũ trước. */
export const eggOrder = (star: (p: Pet) => number) => {
  const score = (p: Pet) => (p.appraised && p.grades ? Object.values(p.grades).reduce((s, g) => s + 3 ** GRADE_ORDER.indexOf(g), 0) : -1);
  return (x: { pet: Pet }, y: { pet: Pet }) => star(y.pet) - star(x.pet) || y.pet.plus - x.pet.plus || score(y.pet) - score(x.pet);
};
export const gradeDelta = (before: string | undefined, after: string | undefined) => Math.sign(GRADE_ORDER.indexOf(after ?? '') - GRADE_ORDER.indexOf(before ?? ''));

export const raceName = (race: string | undefined) => RACE_VI[race ?? ''] ?? race ?? '';

/** Người trong phả hệ: linh thú còn giữ, trứng, hoặc bản ghi rút gọn của con đã rời tay. */
export type Kin = { species_id: string; name: string; level: number; plus: number; parents: string[] };
/** Phả hệ: bố mẹ và ông bà. */
export function lineage(ch: Character, p: Pet): { parents: (Kin | null)[]; grand: (Kin | null)[] } {
  const find = (id: string): Kin | null => ch.pets.find((x) => x.id === id) ?? ch.ancestors[id] ?? null;
  const parents = p.parents.map(find);
  return { parents, grand: parents.flatMap((x) => (x?.parents ?? []).map(find)) };
}

/** Trứng tách được: sinh từ ghép và còn bản ghi cả hai bố mẹ. */
export const canSplit = (ch: Character, p: Pet) => p.parents.length === 2 && p.parents.every((id) => !!ch.ancestors[id]);

/** Gợi ý cho nhiệm vụ dung hợp đầu tiên (P04): loài ra theo nhánh khởi đầu, linh thú khởi đầu và bạn ghép được tặng. */
export function firstFusion(ch: Character, rules?: { starter_branches?: Record<string, Record<string, string>>; starter_partners?: Record<string, { species: string }> }): { goal: string; a: string; b: string } | null {
  const q = ch.quests.next_generation;
  const goal = rules?.starter_branches?.[ch.starter ?? '']?.['2'];
  if (!q || q.claimed || q.progress > 0 || !goal) return null;
  const partner = rules?.starter_partners?.[ch.starter ?? '']?.species;
  const best = (species?: string) => usablePets(ch).filter((p) => p.species_id === species && p.level >= 20).sort((x, y) => y.level - x.level)[0]?.id ?? '';
  return { goal, a: best(ch.starter), b: best(partner) };
}

/** Trong túi có bản vẽ 2★ trở lên chưa học không (bản vẽ 1★ không mở được gì ở thẻ Dung hợp). */
export const unreadBlueprint = (ch: Character, items: Record<string, { ref?: { species_id?: string; star?: number } | null; use?: { effect?: { type?: string } | null } | null }>) =>
  Object.entries(ch.inventory ?? {}).some(([id, n]) => n > 0 && items[id]?.use?.effect?.type === 'learn_blueprint' && (items[id]!.ref?.star ?? 0) >= 2 && !ch.blueprints.includes(items[id]!.ref?.species_id ?? ''));
