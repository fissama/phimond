import type { Character } from '@phimond/protocol';
import type { Content } from './content.ts';
import type { QuestDef } from './quests.ts';

/**
 * Cốt truyện chính (P17). Dữ liệu ở `data/story/`, server giữ tiến độ: `quests[id].progress` = số bước đã qua.
 * Client diễn cảnh của bước hiện tại rồi mới gửi `story.act`, nên tải lại giữa cảnh chỉ là xem lại từ đầu cảnh đó.
 */
export interface StoryStep {
  kind: 'talk' | 'scene' | 'inspect' | 'whistle' | 'battle';
  npc?: string;
  map?: string;
  x?: number;
  y?: number;
  r?: number;
  scene: string;
  hint: string;
  label?: string;
}
export interface StoryPropDef {
  map: string;
  x: number;
  y: number;
  sprite?: string;
  npc?: string;
  pet?: string;
  label?: string;
  scale?: number;
  flat?: boolean;
  tint?: string;
  face?: string;
  from?: number;
  to?: number;
  down_from?: number;
  /** Nằm sẵn từ đầu. */
  lying?: boolean;
  /** Xong nhiệm vụ vẫn còn đó. */
  keep?: boolean;
  /** Linh thú đang nằm (suy từ down_from). */
  down?: boolean;
}
export interface StoryDef {
  chapter: string;
  icon?: string;
  optional?: boolean;
  steps: StoryStep[];
  props?: StoryPropDef[];
}
export interface StoryLine {
  who?: string;
  name?: string;
  text?: string;
  do?: 'whistle';
  fx?: 'whistle' | 'hush' | 'turn' | 'hush_end' | 'vanish';
  pause?: number;
  choices?: string[];
}
export interface StoryScene {
  /** Diễn trên nền riêng phủ kín thay vì cảnh map: khoá nền trận (`battle-bg-<stage>`), vd nhớ lại Triệu Linh Điện. */
  stage?: string;
  lines: StoryLine[];
}

/** Bước đang chờ làm của một nhiệm vụ truyện. */
export interface ActiveStep {
  quest: string;
  slot: number;
  step: StoryStep;
  optional: boolean;
}

const storyQuests = (content: Content) => (Object.values(content.cat.quests) as unknown as QuestDef[]).filter((q) => q.story);

export function activeSteps(ch: Character, content: Content): ActiveStep[] {
  const out: ActiveStep[] = [];
  for (const q of storyQuests(content)) {
    const s = ch.quests[q.id];
    const step = s && !s.claimed ? q.story!.steps[s.progress] : undefined;
    if (step) out.push({ quest: q.id, slot: s!.progress, step, optional: !!q.story!.optional });
  }
  return out.sort((a, b) => Number(a.optional) - Number(b.optional));
}

/** Chỗ làm bước này: ô trung tâm và bán kính. NPC thì đứng kề. */
export function stepPlace(step: StoryStep, content: Content): { map: string; x: number; y: number; r: number } | null {
  if (step.npc) {
    const n = content.cat.npcs[step.npc];
    return n ? { map: n.map_id, x: n.x, y: n.y, r: 1 } : null;
  }
  return step.map ? { map: step.map, x: step.x ?? 0, y: step.y ?? 0, r: step.r ?? 1 } : null;
}

export function inReach(a: ActiveStep, content: Content, map: string, c: { x: number; y: number }): boolean {
  const p = stepPlace(a.step, content);
  return !!p && p.map === map && Math.max(Math.abs(p.x - c.x), Math.abs(p.y - c.y)) <= p.r;
}

/** Chữ trên nút tương tác. */
export const stepLabel = (s: StoryStep): string => s.label ?? ({ talk: 'Nói', whistle: 'Huýt sáo', inspect: 'Xem', battle: 'Tới gần', scene: 'Xem' } as const)[s.kind];

/** Vật và người chỉ người chơi này thấy lúc này (dấu chân, quả trứng, chú lạc đường…). */
export function storyProps(ch: Character, content: Content, map: string): (StoryPropDef & { key: string; quest: string })[] {
  const out: (StoryPropDef & { key: string; quest: string })[] = [];
  for (const q of storyQuests(content)) {
    const s = ch.quests[q.id];
    if (!s) continue;
    q.story!.props?.forEach((p, i) => {
      if (s.claimed && !p.keep) return;
      if (p.map === map && s.progress >= (p.from ?? 0) && (!p.to || s.progress <= p.to)) {
        const down = !!p.down_from && s.progress >= p.down_from;
        out.push({ ...p, down, key: `${q.id}/${i}${down ? '/down' : ''}`, quest: q.id });
      }
    });
  }
  return out;
}

/** Tên linh thú dẫn đội và tên nhân vật chèn vào lời. */
export function fillText(text: string, ch: Character, petName: string): string {
  return text.replaceAll('{pet}', petName).replaceAll('{player}', ch.name);
}
