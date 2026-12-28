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
  /** Kéo dài vật nằm bẹt theo chiều sâu: hình vẽ sẵn góc nhìn chếch (cầu ván) hiện đúng như bản vẽ. */
  deep?: number;
  tint?: string;
  face?: string;
  from?: number;
  to?: number;
  down_from?: number;
  /** Nằm sẵn từ đầu. */
  lying?: boolean;
  /** Xong nhiệm vụ vẫn còn đó. */
  keep?: boolean;
  /** Còn đó tới khi nhiệm vụ này xong. */
  until?: string;
  /** Treo cao khỏi mặt đất. */
  up?: number;
  /** Ở trên không cho tới câu thứ mấy có fx `land`. */
  land?: number;
  /** Tới bằng đường đất thay vì từ trên trời: chạy vào từ mép màn hình, hoặc trồi lên khỏi cát (vật thì mọc lên). */
  enter?: 'left' | 'right' | 'dig';
  /** Khoét hình tròn trong ảnh (pixel) làm đĩa xoay được, chồng khít lên vật cùng ảnh đang có sẵn trên map. */
  spin?: { x: number; y: number; r: number };
  /** Đã đáp (nhiệm vụ xong). */
  landed?: boolean;
  /** Thú dữ quanh đây đậu yên, không nhào vào. */
  calm?: boolean;
  /** Dọn chỗ: thú dữ trong 7 ô tản đi hết. */
  clear?: boolean;
  /** Đèn nháy theo nhịp (`rhythm`) hoặc ánh mạch dâng lên (`spring`). */
  glow?: string;
  /** Trời riêng của đoạn truyện trên cả map. */
  sky?: 'night' | 'storm';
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
  do?: 'whistle' | 'order';
  fx?: 'whistle' | 'hush' | 'turn' | 'hush_end' | 'vanish' | 'night' | 'storm' | 'calm' | 'land' | 'douse' | 'nudge' | 'spin' | 'gourd' | 'run' | 'lift' | 'lift_end';
  /** Bức tranh thứ mấy (từ 1) giơ lên cùng câu này. */
  show?: number;
  pause?: number;
  choices?: string[];
}
/** Một hình trong tranh: x, y là chỗ chân đứng, h là chiều cao, đều tính theo phần trăm khung. */
export interface PictureItem {
  sprite?: string;
  pet?: string;
  player?: boolean;
  x: number;
  y: number;
  h: number;
  flip?: boolean;
  /** Chỉ lấy một phần của hình: [x, y, rộng, cao] tính bằng pixel. */
  crop?: [number, number, number, number];
  /** Có bóng dưới nước. */
  reflect?: boolean;
  /** Quầng sáng ấm tại chỗ này thay vì một hình. */
  glow?: string;
}
export interface StoryPicture {
  /** Nền khác bãi biển: một phông trong `hd2d/`, hoặc đường dẫn có gạch chéo (vd `battle/battle-bg-nightmare`). */
  bg?: string;
  tint?: 'night';
  items: PictureItem[];
}
export interface StoryScene {
  /** Diễn trên nền riêng phủ kín thay vì cảnh map: khoá nền trận (`battle-bg-<stage>`), vd nhớ lại Triệu Linh Điện; `dream` = nền tối, tranh hiện mờ giữa màn. */
  stage?: string;
  pictures?: StoryPicture[];
  /** Câu nhắc rõ dần mỗi lần xếp tranh sai. */
  hints?: string[];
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
      if (s.claimed && !p.keep && (!p.until || ch.quests[p.until]?.claimed)) return;
      if (p.map === map && s.progress >= (p.from ?? 0) && (!p.to || s.progress <= p.to)) {
        const down = !!p.down_from && s.progress >= p.down_from;
        out.push({ ...p, down, landed: s.claimed, key: `${q.id}/${i}${down ? '/down' : ''}`, quest: q.id });
      }
    });
  }
  return out;
}

/** Thứ tự bày tranh cho người chơi xếp: cố định, không bức nào nằm sẵn đúng chỗ. */
export const shuffled = (n: number): number[] => (n === 6 ? [3, 0, 5, 1, 2, 4] : [3, 0, 4, 1, 2].filter((v) => v < n));

/** Tên linh thú dẫn đội và tên nhân vật chèn vào lời. */
export function fillText(text: string, ch: Character, petName: string): string {
  return text.replaceAll('{pet}', petName).replaceAll('{player}', ch.name);
}
