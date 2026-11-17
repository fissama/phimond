import { z } from 'zod';

// Chuẩn hóa: server cũ có thể trả null cho mảng; client coi là rỗng.
const list = <T extends z.ZodTypeAny>(item: T) =>
  z.preprocess((v) => (v === null || v === undefined ? [] : v), z.array(item));
const rec = <T extends z.ZodTypeAny>(item: T) =>
  z.preprocess((v) => (v === null || v === undefined ? {} : v), z.record(item));

export const BattleEvent = z
  .object({
    seq: z.number().int(),
    type: z.string(),
    actor_id: z.string().optional().default(''),
    target_id: z.string().optional().default(''),
    amount: z.number().optional().default(0),
    message: z.string().optional().default(''),
    /** Nhãn phụ P13: crit, super, weak, poison, burn, grace, resisted… (chỉ để hiển thị). */
    detail: z.string().optional().default(''),
  })
  .passthrough();
export type BattleEvent = z.infer<typeof BattleEvent>;

export const BattleUnit = z
  .object({
    id: z.string(),
    name: z.string(),
    side: z.enum(['player', 'enemy']),
    species_id: z.string(),
    level: z.number().optional(),
    hp: z.number(),
    max_hp: z.number(),
    mp: z.number().optional().default(0),
    max_mp: z.number().optional().default(0),
    statuses: list(z.object({ id: z.string(), remaining: z.number() }).passthrough()),
    /** Buff/debuff chỉ số phần trăm: amount_bp > 0 là tăng (điểm cơ bản). */
    buffs: list(z.object({ id: z.string(), stat: z.string(), amount_bp: z.number(), remaining: z.number() }).passthrough()),
    shield: z.object({ amount: z.number() }).passthrough().nullable().optional().default(null),
    /** Kỹ năng → vòng đầu tiên dùng lại được. */
    cooldowns: rec(z.number()),
  })
  .passthrough();
export type BattleUnit = z.infer<typeof BattleUnit>;

export const Battle = z
  .object({
    id: z.string(),
    turn: z.number().int(),
    phase: z.string(),
    result: z.string().optional().default(''),
    units: list(BattleUnit),
  })
  .passthrough();
export type Battle = z.infer<typeof Battle>;

export const Pet = z
  .object({
    id: z.string(),
    species_id: z.string(),
    name: z.string(),
    level: z.number(),
    xp: z.number().optional().default(0),
    gender: z.string().optional().default(''),
    star: z.number().optional().default(1),
    appraised: z.boolean().optional().default(false),
    strengthening: z.number().optional().default(0),
    retired: z.boolean().optional().default(false),
    skills: list(z.string()),
    /** Bậc kỹ năng (chỉ ghi khi > 1). */
    skill_ranks: rec(z.number()),
    learned: list(z.string()),
    inherited_pool: list(z.string()),
    /** Bậc tăng trưởng từng chỉ số (D…Perfect); server chỉ gửi sau khi giám định. */
    grades: rec(z.string()).optional(),
    bonus_milli: rec(z.number()).optional(),
    attack: z.number().optional().default(0),
    magic: z.number().optional().default(0),
    defense: z.number().optional().default(0),
    speed: z.number().optional().default(0),
    status_resistance: z.number().optional().default(0),
    parents: list(z.string()),
    hp: z.number().optional().default(0),
    mp: z.number().optional().default(0),
    max_hp: z.number().optional().default(0),
    max_mp: z.number().optional().default(0),
  })
  .passthrough();
export type Pet = z.infer<typeof Pet>;

export const Character = z
  .object({
    id: z.string(),
    name: z.string(),
    gender: z.enum(['male', 'female']).optional(),
    /** true: ô mới, chưa đặt tên/giới tính (chỉ nhận character.create). */
    draft: z.boolean().optional(),
    level: z.number(),
    xp: z.number().optional().default(0),
    gold: z.number().optional().default(0),
    crystals: z.number().optional().default(0),
    map_id: z.string(),
    x: z.number(),
    y: z.number().optional().default(0),
    active_pet_id: z.string().optional().default(''),
    // v1.0.1: đội hình tối đa 3 linh thú, phần tử đầu là con chính (server luôn gửi; bản cũ thiếu thì rỗng).
    party: list(z.string()),
    revision: z.number().int(),
    pets: list(Pet),
    inventory: rec(z.number()),
    recipes: list(z.string()),
    quests: rec(z.object({ progress: z.number(), claimed: z.boolean() }).passthrough()),
    arena_tier: z.number().optional().default(0),
    battle: Battle.nullable().optional().default(null),
    // P01: map đã ghé, quái đang ẩn (id → Unix ms hiện lại) và giờ server lúc tạo snapshot.
    visited: list(z.string()),
    spawn_hidden: rec(z.number()),
    server_time_ms: z.number().optional().default(0),
    // P19: số ô túi (server tính; bản cũ thiếu thì 0/48).
    bag: z.object({ used: z.number(), max: z.number() }).optional().default({ used: 0, max: 48 }),
    /** P19c: hiệu ứng chia/nhân EXP; remaining_ms tính tới server_time_ms, chỉ trừ khi running. */
    effects: list(z.object({ kind: z.string(), multiplier: z.number().optional().default(0), remaining_ms: z.number(), running: z.boolean().optional().default(false) }).passthrough()),
  })
  .passthrough();
export type Character = z.infer<typeof Character>;

export const StateData = z
  .object({
    character: Character,
    events: list(BattleEvent),
    presentation: z
      .object({ battle_id: z.string().optional(), completed_battle: Battle.optional() })
      .passthrough()
      .optional(),
  })
  .passthrough();

export const StateMessage = z.object({
  op: z.literal('state'),
  request_id: z.string().optional().default(''),
  sequence: z.number().int(),
  data: StateData,
});
export const ErrorMessage = z.object({
  op: z.literal('error'),
  request_id: z.string().optional().default(''),
  data: z.object({ message: z.string() }).passthrough(),
});
export const ServerMessage = z.discriminatedUnion('op', [StateMessage, ErrorMessage]);
export type ServerMessage = z.infer<typeof ServerMessage>;

export const AuthResponse = z.object({ token: z.string().min(1), character_id: z.string() });

// P01 (ADR-P01-01): tọa độ ô, x sang phải, y xuống dưới. Trường cũ (x/spawn) giữ tùy chọn cho client cũ.
export const Point = z.object({ x: z.number(), y: z.number(), face: z.enum(['up', 'down', 'left', 'right']).optional() }).passthrough();
export type Point = z.infer<typeof Point>;
const Rect = z.tuple([z.number(), z.number(), z.number(), z.number()]);
export const Portal = z
  .object({
    id: z.string(),
    to: z.string(),
    rect: Rect.optional(),
    arrive: Point.optional(),
    locked: z.boolean().optional().default(false),
    requires: z.string().optional(),
    redirect: z.object({ if_visited: z.string(), to: z.string(), arrive: Point }).optional(),
    x: z.number().optional(),
    spawn: z.number().optional(),
  })
  .passthrough();
export type Portal = z.infer<typeof Portal>;
export const WildSpawn = z
  .object({ id: z.string(), species_id: z.string(), x: z.number(), y: z.number(), zone: z.string().optional(), respawn_s: z.number().optional() })
  .passthrough();
export type WildSpawn = z.infer<typeof WildSpawn>;
export const Pillar = z
  .object({
    x: z.number(),
    y: z.number(),
    npc: z.string(),
    dest: list(z.object({ map: z.string(), arrive: Point.optional(), locked: z.boolean().optional().default(false), min_level: z.number().optional() }).passthrough()),
  })
  .passthrough();
export type Pillar = z.infer<typeof Pillar>;
export const Pedestal = z.object({ index: z.number(), x: z.number(), y: z.number(), starter: z.string(), species: z.string() }).passthrough();
export type Pedestal = z.infer<typeof Pedestal>;
export const MapDef = z
  .object({
    id: z.string(),
    name: z.string(),
    kind: z.string().optional().default(''),
    theme: z.string().optional().default(''),
    level: z.array(z.number()).nullable().optional().default(null),
    width: z.number(),
    height: z.number().optional().default(0),
    spawn_default: Point.optional(),
    respawn_to: z.string().optional(),
    portals: list(Portal),
    pillar: Pillar.nullable().optional().default(null),
    pedestals: list(Pedestal),
    wild_spawns: list(WildSpawn),
    spawns: list(z.string()),
    walk: z.string().optional().default(''),
    layout: list(z.string()),
    facades: rec(z.string()),
    backdrop: z.string().nullable().optional().default(null),
  })
  .passthrough();
export type MapDef = z.infer<typeof MapDef>;
export const Npc = z
  .object({
    id: z.string(),
    name: z.string(),
    map_id: z.string(),
    x: z.number(),
    y: z.number().optional().default(0),
    face: z.string().optional(),
    roles: list(z.string()),
    dialogue: z.string().optional().default(''),
  })
  .passthrough();
export type Npc = z.infer<typeof Npc>;
/** P19 catalog v2: mọi trường mới tùy chọn (server điền mặc định theo kind). */
export const ItemDef = z
  .object({
    id: z.string(),
    name: z.string(),
    kind: z.string().optional().default(''),
    price: z.number().optional().default(0),
    description: z.string().optional(),
    rarity: z.number().optional().default(1),
    stack_limit: z.number().optional().default(99),
    binding: z.string().optional().default('tradable_p08'),
    sell_price: z.number().optional().default(0),
    discardable: z.boolean().optional().default(true),
    use: z.object({ contexts: list(z.string()), effect: z.object({ type: z.string() }).passthrough() }).passthrough().nullable().optional().default(null),
  })
  .passthrough();
export type ItemDef = z.infer<typeof ItemDef>;

export const Catalog = z
  .object({
    species: rec(z.object({ id: z.string(), name: z.string() }).passthrough()),
    skills: rec(z.object({ id: z.string(), name: z.string() }).passthrough()),
    statuses: rec(z.object({ id: z.string(), name: z.string() }).passthrough()),
    maps: rec(MapDef),
    npcs: rec(Npc),
    items: rec(ItemDef),
    /** P19: quầy theo NPC (khóa = id NPC) và quầy Tinh Thạch ("crystal"). */
    shops: rec(z.object({ currency: z.string(), where: z.string().optional(), stock: list(z.object({ item: z.string(), price: z.number() })) }).passthrough()),
    recipes: rec(z.object({ id: z.string(), name: z.string() }).passthrough()),
    quests: rec(z.object({ id: z.string(), name: z.string() }).passthrough()),
  })
  .passthrough();
export type Catalog = z.infer<typeof Catalog>;
