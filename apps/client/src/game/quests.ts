import type { Character } from '@phimond/protocol';
import type { Content } from './content.ts';
import { unreadBlueprint } from './fusion.ts';
import type { StoryDef } from './story.ts';

export interface QuestDef {
  id: string;
  name: string;
  description?: string;
  kind: string;
  target?: string;
  count?: number;
  gold?: number;
  xp?: number;
  items?: Record<string, number>;
  requires?: string;
  giver?: string;
  min_level?: number;
  target_star?: number;
  gift_blueprint?: { star: number; by: 'starter' | 'random' };
  /** Nhận nhiệm vụ là được tặng ngay một linh thú 1★ hợp với linh thú khởi đầu, ở cấp này. */
  gift_pet?: { level: number };
  /** P17: nhiệm vụ truyện — tự nhận, tự trả, đi theo từng bước. */
  story?: StoryDef;
}
export interface QuestView {
  q: QuestDef;
  s?: { progress: number; claimed: boolean };
  ready: boolean;
  /** Chưa nhận và đã đủ điều kiện (xong nhiệm vụ trước). */
  available: boolean;
  /** Đã xong nhiệm vụ trước nhưng nhân vật chưa đủ cấp: cấp cần có. */
  needLevel?: number;
}

/** Trạng thái chuỗi nhiệm vụ theo thứ tự dữ liệu (server kiểm lại requires/giver khi nhận). */
export function questViews(ch: Character, content: Content): QuestView[] {
  const quests = Object.values(content.cat.quests) as unknown as QuestDef[];
  return quests.map((q) => {
    const s = ch.quests[q.id] as QuestView['s'];
    const prevDone = !q.requires || !!ch.quests[q.requires]?.claimed;
    const low = ch.level < (q.min_level ?? 0);
    return { q, s, ready: !!s && !s.claimed && s.progress >= (q.count ?? 1), available: !s && prevDone && !low && !q.story, // nhiệm vụ truyện server tự nhận
      needLevel: !s && prevDone && low ? q.min_level : undefined };
  });
}

export function npcLabel(content: Content, id?: string): string {
  if (!id) return '';
  const n = content.cat.npcs[id] as { name?: string; map_id?: string } | undefined;
  if (!n) return id;
  return `${n.name ?? id}${n.map_id ? ` (${content.mapName(n.map_id)})` : ''}`;
}

/** Câu hướng dẫn cụ thể cho nhiệm vụ đang làm. */
export function questHint(v: QuestView, content: Content, ch: Character): string {
  const { q, s } = v;
  const n = q.count ?? 1;
  const prog = `${Math.min(s?.progress ?? 0, n)}/${n}`;
  if (q.story) return q.story.steps[s?.progress ?? 0]?.hint ?? '';
  switch (q.kind) {
    case 'battle_win':
      return `Thắng trận${q.target ? ` với ${content.speciesName(q.target)}` : ''} · ${prog}`;
    case 'pet_capture':
      return `Bắt linh thú: làm yếu rồi dùng Phù Phong Ấn · ${prog}`;
    case 'talk_npc':
      return `Nói chuyện với ${npcLabel(content, q.target)}`;
    case 'reach_map':
      return `Đi tới ${content.mapName(q.target ?? '')}`;
    case 'pet_breed':
      if (unreadBlueprint(ch, content.cat.items)) return 'Mở Túi đồ học bản vẽ trước, rồi mang hai linh thú tới Haru';
      return `Dung hợp ra trứng${q.target_star ? ` ${q.target_star}★` : ''} ở ${npcLabel(content, 'pet_master')} · ${prog}`;
    case 'garden_pot_upgrade':
      return `Vào Căn Mạch Linh Viên, chạm một chậu rồi chọn Nâng chậu, ${prog}`;
    case 'pet_hatch':
      return `Ấp trứng${q.target_star ? ` ${q.target_star}★` : ''} ở ${npcLabel(content, 'pet_hatch')} · ${prog}`;
    default:
      return `Tiến độ ${prog}`;
  }
}

/** P03-UK: trang trí nhãn NPC trên bản đồ. */
export interface NpcDecor {
  role?: string;
  mark?: 'new' | 'done' | 'active';
}

/** Vai trò chính để tô màu tên NPC (ưu tiên chức năng người chơi cần tìm) và huy hiệu nhiệm vụ. */
const ROLE_ORDER = ['quest', 'shop', 'forge', 'hatch', 'heal', 'learn', 'teleport', 'guild'];
export function npcDecor(ch: Character, content: Content): Record<string, NpcDecor> {
  const out: Record<string, NpcDecor> = {};
  for (const [id, n] of Object.entries(content.cat.npcs as Record<string, { roles?: string[] }>)) {
    const role = ROLE_ORDER.find((r) => n.roles?.includes(r));
    if (role) out[id] = { role };
  }
  const mark = (id: string | undefined, m: NonNullable<NpcDecor['mark']>) => {
    if (!id) return;
    const cur = out[id]?.mark;
    // ? (báo cáo) quan trọng nhất, rồi ! (nhận mới), rồi ! bạc (đang làm).
    const rank = { done: 3, new: 2, active: 1 } as const;
    if (!cur || rank[m] > rank[cur]) out[id] = { ...out[id], mark: m };
  };
  for (const v of questViews(ch, content)) {
    if (v.available) mark(v.q.giver, 'new');
    else if (v.ready) for (const [id, n] of Object.entries(content.cat.npcs)) n.roles.includes('quest') && mark(id, 'done'); // báo cáo ở NPC nhiệm vụ nào cũng được
    else if (v.s && !v.s.claimed && v.q.kind === 'talk_npc') mark(v.q.target, 'active');
    else if (v.s && !v.s.claimed && v.q.kind === 'pet_hatch') mark('pet_hatch', 'active');
    else if (v.s && !v.s.claimed && v.q.story) mark(v.q.story.steps[v.s.progress]?.npc, 'new');
  }
  return out;
}
