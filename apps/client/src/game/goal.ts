import type { Character } from '@phimond/protocol';
import type { Content } from './content.ts';
import { questGoal, routes, trainingSpot, type Goal } from './guide.ts';
import { npcLabel, questHint, questViews, type QuestView } from './quests.ts';

/** Máu dưới mức này thì nhắc đi hồi phục trước khi đánh tiếp. */
export const LOW_HP = 0.4;
/** Người chữa thương gần nhất khi linh thú chính yếu máu; null khi còn khoẻ hoặc chưa tới được ai. */
export function healGoal(ch: Character, content: Content): (Goal & { name: string }) | null {
  const pet = ch.pets.find((p) => p.id === ch.active_pet_id);
  if (!pet || ch.battle || pet.hp >= pet.max_hp * LOW_HP) return null;
  for (const map of routes(content, ch, ch.map_id).keys()) {
    const n = content.npcsOn(map).find((x) => x.roles.includes('heal'));
    if (n) return { map, npc: n.id, name: n.name };
  }
  return null;
}

/**
 * Mục tiêu hiện tại hiện ở HUD (đánh giá G2: người mới không biết làm gì). Suy ra từ trạng thái nhân vật,
 * không lưu riêng nên không lệch với server.
 */
export function currentGoal(ch: Character, content: Content): { title: string; detail: string } | null {
  if (ch.battle) return null;
  const hasPet = ch.pets.some((p) => !p.retired);
  if (!hasPet && ch.eggs.length > 0) return { title: 'Ấp trứng', detail: `Đội đang trống. Mang trứng tới ${npcLabel(content, 'pet_hatch')}` };
  if (!hasPet) {
    return {
      title: 'Chọn linh thú đầu tiên',
      detail: ch.map_id.includes('summoning_hall') ? 'Đi tới một bệ đá rồi bấm Chọn' : 'Về Triệu Linh Điện để chọn bệ đá',
    };
  }
  const v = openQuests(ch, content)[0];
  if (!v) {
    const at = trainingSpot(content, ch, ch.map_id);
    return { title: 'Tự do khám phá', detail: at ? `Luyện linh thú ở ${content.mapName(at.map)}, săn bản vẽ để dung hợp` : 'Luyện linh thú và săn bản vẽ để dung hợp' };
  }
  if (v.ready) return { title: v.q.name, detail: `Xong. Gặp ${npcLabel(content, questGoal(v, content, ch, ch.map_id)?.npc) || 'NPC nhiệm vụ'} để nhận thưởng` };
  if (v.s) return { title: v.q.name, detail: questHint(v, content, ch) };
  if (v.available) return { title: v.q.name, detail: `Nhận nhiệm vụ: gặp ${npcLabel(content, v.q.giver) || 'NPC nhiệm vụ'}` };
  const at = trainingSpot(content, ch, ch.map_id);
  return { title: v.q.name, detail: `Lên cấp nhân vật ${v.needLevel} (đang cấp ${ch.level})${at ? `. Luyện ở ${content.mapName(at.map)}` : ''}` };
}

/**
 * Việc trong sổ, xếp đúng thứ tự khung mục tiêu dùng: dòng đầu luôn là việc đang hiện ở HUD.
 * Xong chờ thưởng → đang làm (theo chuyện chính thì nhận việc cùng map trước) → nhận được ngay (sát cấp mình trước) → việc gần nhất còn thiếu cấp.
 */
export function openQuests(ch: Character, content: Content): QuestView[] {
  const views = questViews(ch, content);
  // Chuyện chính làm được ngay ở map này đứng trước, rồi tới việc khác, việc phụ đứng cuối.
  const rank = (v: QuestView) => (!v.q.story ? 1 : v.q.story.optional ? 3 : questGoal(v, content, ch, ch.map_id)?.map === ch.map_id ? 0 : 2);
  const ready = views.filter((v) => v.ready);
  const active = views.filter((v) => v.s && !v.s.claimed && !v.ready).sort((a, b) => rank(a) - rank(b));
  const free = views.filter((v) => v.available).sort((a, b) => (b.q.min_level ?? 0) - (a.q.min_level ?? 0));
  const soon = views.filter((v) => v.needLevel && !v.q.story?.optional).sort((a, b) => a.needLevel! - b.needLevel!);
  // Đang theo chuyện chính mà người giao việc đứng ngay map này: nhận trước đã, kẻo đi tới đầu kia rồi lại phải quay về.
  const here = active[0]?.q.story ? free.filter((v) => content.cat.npcs[v.q.giver ?? '']?.map_id === ch.map_id) : [];
  return [...ready, ...here, ...active, ...free.filter((v) => !here.includes(v)), ...soon.slice(0, 1)];
}
