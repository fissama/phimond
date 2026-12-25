import type { Character, MapDef, Npc } from '@phimond/protocol';
import type { Content } from './content.ts';
import type { QuestView } from './quests.ts';
import { partyOf } from './party.ts';
import { stepPlace } from './story.ts';

/** Đích của một nhiệm vụ: NPC, loài quái ở một bãi, hoặc chỉ cần tới map. */
/** story = id nhiệm vụ truyện: đích là chỗ làm bước hiện tại. */
export type Goal = { map: string; npc?: string; species?: string; story?: string };
/** Chặng đi trong map đang đứng để tới gần đích. */
export type Hop = { portal: MapDef['portals'][number] } | { pillar: string };

const canEnter = (content: Content, ch: Character, mapId: string) => {
  const m = content.map(mapId);
  return !!m && (m.min_level ?? 0) <= ch.level && content.guardNeeded(mapId, ch.tower_cleared) === 0;
};

/** Các map tới được từ `from` theo thứ tự gần → xa (số lần chuyển map), kèm chặng đầu tiên phải đi. Bỏ cổng khoá và map chưa đủ điều kiện. */
export function routes(content: Content, ch: Character, from: string): Map<string, Hop | null> {
  const out = new Map<string, Hop | null>([[from, null]]);
  const queue = [from];
  while (queue.length) {
    const id = queue.shift()!;
    const m = content.map(id);
    if (!m) continue;
    const next: [string, Hop][] = [];
    for (const p of m.portals) {
      if (p.locked || !p.rect) continue;
      const r = p.redirect as { if_visited?: string; to?: string } | undefined;
      next.push([r?.if_visited && r.to && ch.visited.includes(r.if_visited) ? r.to : p.to, { portal: p }]);
    }
    for (const d of m.pillar?.dest ?? []) if (!d.locked && ch.level >= (d.min_level ?? 0)) next.push([d.map, { pillar: d.map }]);
    for (const [to, hop] of next) {
      if (out.has(to) || !canEnter(content, ch, to)) continue;
      out.set(to, id === from ? hop : (out.get(id) ?? null));
      queue.push(to);
    }
  }
  return out;
}

/** Bãi quái hợp cấp linh thú dẫn đầu nhất trong các map tới được: sát cấp trước, gần trước. Không tính quái gác và mật thất. */
export function trainingSpot(content: Content, ch: Character, here: string): Goal | null {
  const lead = partyOf(ch)[0]?.level ?? ch.level;
  let best: { goal: Goal; gap: number } | null = null;
  for (const id of routes(content, ch, here).keys()) {
    for (const z of content.map(id)?.spawn_zones ?? []) {
      if (z.level <= 0 || (z as { role?: string }).role) continue;
      const gap = Math.abs(z.level - lead);
      if (!best || gap < best.gap) best = { goal: { map: id, species: z.species[0] }, gap };
    }
  }
  return best?.goal ?? null;
}

const questNpc = (n: Npc) => n.roles.includes('quest');

/** Nơi cần tới cho nhiệm vụ này lúc này; null khi không có gì để dẫn (bắt thú tuỳ ý mà quanh đây không có bãi, chưa đủ cấp…). */
export function questGoal(v: QuestView, content: Content, ch: Character, here: string): Goal | null {
  const { q, s } = v;
  if (s?.claimed) return null;
  if (v.needLevel) return trainingSpot(content, ch, here);
  const npc = (id?: string): Goal | null => {
    const n = id ? content.cat.npcs[id] : undefined;
    return n ? { map: n.map_id, npc: n.id } : null;
  };
  if (!s) return npc(q.giver);
  if (q.story) {
    const step = q.story.steps[s.progress];
    const at = step && stepPlace(step, content);
    return at ? { map: at.map, npc: step.npc, story: q.id } : null;
  }
  const reach = routes(content, ch, here);
  if (v.ready) {
    // Server cho báo cáo ở mọi NPC nhiệm vụ: chọn người gần nhất, ngang nhau thì ưu tiên người giao.
    for (const map of reach.keys()) {
      const on = content.npcsOn(map).filter(questNpc);
      const pick = on.find((n) => n.id === q.giver) ?? on[0];
      if (pick) return { map, npc: pick.id };
    }
    return npc(q.giver);
  }
  switch (q.kind) {
    case 'talk_npc':
      return npc(q.target);
    case 'pet_hatch':
      return npc('pet_hatch');
    case 'pet_breed':
      return npc('pet_master');
    case 'reach_map':
      return q.target ? { map: q.target } : null;
    case 'battle_win':
    case 'pet_capture':
      for (const map of reach.keys()) {
        const w = content.map(map)?.wild_spawns.find((x) => (!q.target || x.species_id === q.target) && x.zone !== 'guard');
        if (w) return { map, species: q.target || undefined };
      }
      return null;
    default:
      return null;
  }
}

/** Chữ trên nút dẫn đường; ok=false khi chưa đi được. */
export function goalLabel(goal: Goal, content: Content, ch: Character, here: string): { text: string; ok: boolean } {
  if (goal.map !== here) {
    const hop = routes(content, ch, here).get(goal.map);
    const name = content.mapName(goal.map);
    const who = goal.npc ? `${content.cat.npcs[goal.npc]?.name ?? ''}, ` : '';
    if (!hop) return { text: `${who}${name}: chưa tới được`, ok: false };
    return { text: 'pillar' in hop ? `Tới trụ dịch chuyển (${who}${name})` : `Tới cổng ${content.mapName(hop.portal.to)}${hop.portal.to === goal.map ? '' : ` (${who}${name})`}`, ok: true };
  }
  if (goal.npc) return { text: `Đi tới ${content.cat.npcs[goal.npc]?.name ?? ''}`, ok: true };
  if (goal.story) return { text: 'Đi tới chỗ cần tới', ok: true };
  return { text: goal.species ? `Tới bãi ${content.speciesName(goal.species)}` : 'Tới bãi quái gần nhất', ok: true };
}
