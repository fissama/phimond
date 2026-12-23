// P20-S04 — danh mục công thức: loài nào đã học, đang có bản vẽ, và bản vẽ lấy ở đâu.
import type { Character } from '@phimond/protocol';
import type { SpeciesInfo } from './breeding.ts';

export type RecipeState = 'known' | 'have' | 'none';
export type RecipeEntry = { species: string; item: string; name: string; star: number; race: string; special: boolean; state: RecipeState };
type BlueprintItem = { kind: string; ref?: { species_id?: string } };

/** Nhóm của danh mục: '1'…'5' theo sao cho loài thường, 'special' cho thần thú. */
export const RECIPE_TABS = ['1', '2', '3', '4', '5', 'special'];
const RANK: Record<RecipeState, number> = { have: 0, known: 1, none: 2 };

/** Mọi bản vẽ trong một nhóm: học được ngay đứng đầu, rồi đã học, rồi chưa có; cùng nhóm thì theo tên. */
export function recipeEntries(tab: string, items: Record<string, unknown>, species: Record<string, SpeciesInfo>, ch: Pick<Character, 'blueprints' | 'inventory'>): RecipeEntry[] {
  const known = new Set(ch.blueprints);
  const out: RecipeEntry[] = [];
  for (const [item, raw] of Object.entries(items)) {
    const it = raw as BlueprintItem;
    const id = it.ref?.species_id ?? '';
    const s = species[id];
    if (it.kind !== 'blueprint' || !s) continue;
    const special = s.class === 'special';
    if (tab !== (special ? 'special' : String(s.star))) continue;
    out.push({ species: id, item, name: s.name ?? id, star: s.star ?? 1, race: s.race ?? '', special, state: known.has(id) ? 'known' : (ch.inventory[item] ?? 0) > 0 ? 'have' : 'none' });
  }
  return out.sort((a, b) => RANK[a.state] - RANK[b.state] || a.name.localeCompare(b.name, 'vi'));
}

export type RecipeSources = { maps: string[]; quests: string[]; /** Chỉ có qua sự kiện, không rơi. */ event: boolean };
type GiftQuest = { name: string; gift_blueprint?: { star: number; by: string } };

/** Nơi lấy bản vẽ. Nhiệm vụ "theo pet khởi đầu" chỉ tính cho đúng loài của nhánh nhân vật và khi chưa nhận thưởng. */
export function recipeSources(
  e: RecipeEntry,
  cat: { blueprint_maps?: Record<string, string[]>; quests: Record<string, unknown>; rules?: { starter_branches?: Record<string, Record<string, string>> } },
  ch: { starter?: string; quests: Record<string, { claimed: boolean }> },
): RecipeSources {
  if (e.special || e.star >= 5) return { maps: [], quests: [], event: true };
  const mine = cat.rules?.starter_branches?.[ch.starter ?? '']?.[String(e.star)];
  const quests = Object.entries(cat.quests)
    .filter(([id, raw]) => {
      const g = (raw as GiftQuest).gift_blueprint;
      return g?.star === e.star && g.by === 'starter' && mine === e.species && !ch.quests[id]?.claimed;
    })
    .map(([, raw]) => (raw as GiftQuest).name);
  return { maps: cat.blueprint_maps?.[String(e.star)] ?? [], quests, event: false };
}
