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
    /** P03-UK: thứ tự ra tay của vòng sắp tới (ID đơn vị) — server tính đúng như luật, chỉ để hiển thị. Save cũ: rỗng. */
    order: list(z.string()),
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
    /** P16: độ cộng 0–99, nâng trần cấp (trần gốc theo sao + plus). */
    plus: z.number().optional().default(0),
    /** P11: tín dụng dòng dõi từng chỉ số (phân số n/d); chỉ gửi khi đã giám định. */
    credit: rec(z.object({ n: z.string(), d: z.string() })).optional(),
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
    /** Thế hệ (1 = bắt/nhận; con lai = max(bố, mẹ) + 1). */
    generation: z.number().optional().default(1),
    hp: z.number().optional().default(0),
    mp: z.number().optional().default(0),
    max_hp: z.number().optional().default(0),
    max_mp: z.number().optional().default(0),
    /** P14: phần cộng trang bị đang mặc; stats = chỉ số đã gồm trang bị (attack… ở trên là chỉ số vĩnh viễn). */
    gear: z
      .object({ pct_bp: rec(z.number()), flat_milli: rec(z.number()), crit_pm: z.number().optional().default(0), stats: rec(z.number()) })
      .passthrough()
      .nullable()
      .optional()
      .default(null),
  })
  .passthrough();
export type Pet = z.infer<typeof Pet>;

/** P16: trứng trong túi (1 ô mỗi quả). pet = linh thú Lv1 bên trong; tư chất ẩn tới khi giám định. */
export const Egg = z
  .object({
    id: z.string(),
    source: z.string().optional().default(''),
    pet: Pet,
    // Lần tẩy gần nhất; pending = đang chờ chọn bộ cũ hay bộ mới.
    roll: z.object({ stat: z.string().optional().default(''), old: z.record(z.string()), new: z.record(z.string()), pending: z.boolean().optional().default(false) }).passthrough().nullable().optional().default(null),
  })
  .passthrough();
export type Egg = z.infer<typeof Egg>;

export const Ancestor = z.object({ species_id: z.string(), name: z.string(), level: z.number(), star: z.number(), plus: z.number().optional().default(0), parents: list(z.string()) }).passthrough();
export type Ancestor = z.infer<typeof Ancestor>;

/** P16: số của ba kiểu ghép (data/balance/rules.json "fusion"). Mảng đánh số theo [sao của kết quả − 1]. */
const FusionCost = z.object({ gold: z.number(), soul: z.string(), leaf: z.string() });
export const FusionRules = z
  .object({
    min_level: z.number(),
    plus_max: z.number(),
    plus_bonus_max: list(z.number()),
    gold: list(z.number()),
    soul: list(z.string()),
    leaf: list(z.string()),
    special: rec(FusionCost),
    leaf_min_grade: z.string(),
    /** [sao − 1][cấp] → phần góp thưởng của một bố mẹ, đơn vị 1/1000; server tính sẵn. */
    plus_milli: list(list(z.number())),
  })
  .passthrough();
export type FusionRules = z.infer<typeof FusionRules>;

/** P14: một dòng chỉ số trang bị (kind: pct = điểm cơ bản, flat = cộng thẳng, pm = phần nghìn). */
export const GearLine = z.object({ stat: z.string(), kind: z.string(), value: z.number() }).passthrough();
export type GearLine = z.infer<typeof GearLine>;
export const GearItem = z
  .object({
    id: z.string(),
    slot: z.string(),
    star: z.number(),
    plus: z.number().optional().default(0),
    name: z.string().optional().default(''),
    main: list(GearLine),
    subs: list(GearLine),
    pet_id: z.string().optional().default(''),
    held_by_mail: z.string().optional().default(''),
    fail_streak: z.number().optional().default(0),
  })
  .passthrough();
export type GearItem = z.infer<typeof GearItem>;

/** Căn Mạch Linh Viên: một ô chậu (thời gian theo đồng hồ server, ms). */
export const GardenCell = z
  .object({
    pot: z.string(),
    crop: z.string().optional().default(''),
    planted_ms: z.number().optional().default(0),
    grown_ms: z.number().optional().default(0),
    settled_ms: z.number().optional().default(0),
    moist_until_ms: z.number().optional().default(0),
    mutation: z.number().optional().default(0),
    pest: z.string().optional().default(''),
    pest_at_ms: z.number().optional().default(0),
    need_ms: z.number().optional().default(0),
  })
  .passthrough();
export type GardenCell = z.infer<typeof GardenCell>;

export const GardenOrder = z
  .object({
    items: list(z.object({ crop: z.string(), qty: z.number() }).passthrough()),
    exp: z.number(),
    gold: z.number(),
    seed: z.string().optional(),
    seed_qty: z.number().optional().default(0),
    crystals: z.number().optional().default(0),
    done: z.boolean().optional().default(false),
  })
  .passthrough();
export type GardenOrder = z.infer<typeof GardenOrder>;

export const GardenState = z
  .object({
    level: z.number(),
    xp: z.number().optional().default(0),
    tiers: z.number(),
    cells: list(GardenCell),
    seeds: rec(z.number()),
    produce: rec(z.number()),
    book: rec(z.number()),
    drops: rec(z.number()),
    inside: z.boolean().optional().default(false),
    /** Bảng đơn hàng của ngày orders_day (ngày theo giờ rules.orders.day_offset_min). */
    orders: list(GardenOrder),
    orders_day: z.number().optional().default(0),
  })
  .passthrough();
export type GardenState = z.infer<typeof GardenState>;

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
    /** P20: loài đích đã học công thức từ bản vẽ (theo nhân vật). */
    blueprints: list(z.string()),
    /** P20-S05: loài khởi đầu đã chọn, quyết định bản vẽ nhiệm vụ tặng. */
    starter: z.string().optional(),
    quests: rec(z.object({ progress: z.number(), claimed: z.boolean() }).passthrough()),
    arena_tier: z.number().optional().default(0),
    battle: Battle.nullable().optional().default(null),
    // P01: map đã ghé, quái đang ẩn (id → Unix ms hiện lại) và giờ server lúc tạo snapshot.
    visited: list(z.string()),
    /** Tháp → tầng gác cao nhất đã hạ. */
    tower_cleared: rec(z.number()).optional(),
    /** Tự dùng thuốc sau trận và tiết kiệm MP khi đánh tự động; thiếu = tắt. */
    auto_care: z.object({ hp: z.number().optional(), mp: z.number().optional(), hp_item: z.string().optional(), mp_item: z.string().optional(), save_mp: z.boolean().optional() }).optional(),
    spawn_hidden: rec(z.number()),
    /** Phiên bản bãi quái chung tại lúc tạo snapshot (0 = quái riêng). */
    spawn_rev: z.number().optional().default(0),
    server_time_ms: z.number().optional().default(0),
    // P19: số ô túi (server tính; bản cũ thiếu thì 0/48).
    bag: z.object({ used: z.number(), max: z.number() }).optional().default({ used: 0, max: 48 }),
    /** P19c: hiệu ứng chia/nhân EXP; remaining_ms tính tới server_time_ms, chỉ trừ khi running. */
    effects: list(z.object({ kind: z.string(), multiplier: z.number().optional().default(0), remaining_ms: z.number(), running: z.boolean().optional().default(false) }).passthrough()),
    /** Căn Mạch Linh Viên (null tới lần đầu xuống vườn). */
    garden: GardenState.nullable().optional().default(null),
    /** P14: mọi trang bị (đang mặc: pet_id; chờ thư: held_by_mail; còn lại nằm trong túi, mỗi món 1 ô). */
    gear: list(GearItem),
    /** P16: trứng chưa ấp. */
    eggs: list(Egg),
    /** P16: bố mẹ và ông bà (đã rời tay) của linh thú/trứng đang giữ. */
    ancestors: rec(Ancestor),
    /** P03: kho linh thú (max 0 = không giới hạn). */
    pet_storage: z.object({ used: z.number(), max: z.number() }).optional().default({ used: 0, max: 0 }),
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
/** Server tự đẩy khi bãi quái chung của map đang đứng đổi (có người giành quái hoặc quái được trả lại). */
export const FieldMessage = z.object({
  op: z.literal('field'),
  request_id: z.string().optional().default(''),
  data: z.object({ map_id: z.string(), spawn_hidden: z.record(z.string(), z.number()), spawn_rev: z.number(), server_time_ms: z.number() }),
});
export type FieldState = z.infer<typeof FieldMessage>['data'];

/** P06-S01: người chơi khác cùng map, chỉ phần đổi so với tin trước. `reset` = bỏ mọi người đã biết. */
export const Actor = z.object({
  id: z.string(),
  name: z.string(),
  gender: z.string().optional(),
  level: z.number(),
  x: z.number(),
  y: z.number(),
  busy: z.boolean().optional(),
  /** Loài linh thú đang dắt theo. */
  pet: z.string().optional(),
});
export type Actor = z.infer<typeof Actor>;
export const PresenceMessage = z.object({
  op: z.literal('presence'),
  request_id: z.string().optional().default(''),
  data: z.object({ map_id: z.string(), reset: z.boolean().optional(), actors: z.array(Actor).optional(), gone: z.array(z.string()).optional() }),
});

/** P06-S03: người trong danh sách bạn bè, lời mời, chặn, hoặc người gửi/nhận tin. `id` là mã tạm, không phải id nhân vật. */
export const Person = z.object({ id: z.string(), name: z.string(), gender: z.string().optional(), level: z.number(), online: z.boolean().optional() });
export type Person = z.infer<typeof Person>;
/** Trọn danh sách xã hội, gửi khi vào game và mỗi khi đổi. Không nhận được tin này = máy chủ chưa mở chat. */
export const SocialMessage = z.object({
  op: z.literal('social'),
  request_id: z.string().optional().default(''),
  data: z.object({ friends: z.array(Person), incoming: z.array(Person), outgoing: z.array(Person), blocked: z.array(Person) }),
});
export type Social = z.infer<typeof SocialMessage>['data'];
export const ChatMessage = z.object({
  op: z.literal('chat'),
  request_id: z.string().optional().default(''),
  data: z.object({ seq: z.number(), channel: z.enum(['map', 'private']), text: z.string(), at: z.number(), from: Person, to: Person.optional(), mine: z.boolean().optional() }),
});
export type Chat = z.infer<typeof ChatMessage>['data'];
/** Lệnh chat/bạn bè đã xong; không kèm trạng thái nhân vật. */
export const AckMessage = z.object({ op: z.literal('ack'), request_id: z.string() });

/** Tài khoản vừa được mở ở nơi khác; máy chủ sắp đóng kết nối này. Client không được tự nối lại. */
export const ElsewhereMessage = z.object({ op: z.literal('elsewhere'), request_id: z.string().optional().default('') });

/** Game vừa đóng cửa bảo trì; máy chủ sắp đóng kết nối này. */
export const MaintenanceMessage = z.object({ op: z.literal('maintenance'), request_id: z.string().optional().default('') });

/** Lệnh chat và bạn bè (không đổi nhân vật nên không nằm trong IntentMap). */
export interface SocialOps {
  'chat.send': { channel: 'map' | 'private' | 'guild'; text: string; id?: string };
  'social.request': { id: string };
  'social.accept': { id: string };
  'social.remove': { id: string };
  'social.block': { id: string };
  'social.unblock': { id: string };
  'social.report': { id: string };
}

export const ServerMessage = z.discriminatedUnion('op', [StateMessage, ErrorMessage, FieldMessage, PresenceMessage, SocialMessage, ChatMessage, AckMessage, ElsewhereMessage, MaintenanceMessage]);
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
/** P15-D02: bãi quái — một loài, cấp cố định level…level+spread (0 = bãi cũ chưa gán cấp). */
export const SpawnZone = z
  .object({ id: z.string(), species: list(z.string()), level: z.number().optional().default(0), spread: z.number().optional().default(0) })
  .passthrough();
export type SpawnZone = z.infer<typeof SpawnZone>;
export const MapDef = z
  .object({
    id: z.string(),
    name: z.string(),
    kind: z.string().optional().default(''),
    theme: z.string().optional().default(''),
    level: z.array(z.number()).nullable().optional().default(null),
    /** Cấp NGƯỜI CHƠI tối thiểu để vào map (server kiểm). */
    min_level: z.number().optional().default(0),
    width: z.number(),
    height: z.number().optional().default(0),
    spawn_default: Point.optional(),
    respawn_to: z.string().optional(),
    portals: list(Portal),
    pillar: Pillar.nullable().optional().default(null),
    pedestals: list(Pedestal),
    spawn_zones: list(SpawnZone),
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
    /** P19e: icon dùng chung (bản vẽ theo tộc); trống = id. */
    icon: z.string().optional(),
    /** P20: bản vẽ trỏ tới loài đích. */
    ref: z.object({ species_id: z.string().optional(), star: z.number().optional(), special: z.boolean().optional() }).passthrough().nullable().optional().default(null),
    /** P19e: phù bắt theo sao/tộc (multiplier_pct 100 = ×1). */
    capture: z.object({ multiplier_pct: z.number(), max_star: z.number().optional(), only_star: z.number().optional(), race: z.string().optional() }).passthrough().nullable().optional().default(null),
  })
  .passthrough();
export type ItemDef = z.infer<typeof ItemDef>;

export const GardenCrop = z
  .object({ id: z.string(), name: z.string(), full_name: z.string().optional().default(''), family: z.string(), unlock_level: z.number(), grow_s: z.number(), seed_price: z.number(), sell_price: z.number(), yield_min: z.number(), yield_max: z.number(), exp: z.number(), atlas: z.string() })
  .passthrough();
export type GardenCrop = z.infer<typeof GardenCrop>;
export const GardenPot = z
  .object({ id: z.string(), name: z.string(), grade: z.number(), grow_cut_pct: z.number(), mutation_bonus_pct: z.number().optional().default(0), unlock_level: z.number(), upgrade_cost: z.number(), atlas: z.string() })
  .passthrough();
export type GardenPot = z.infer<typeof GardenPot>;
export const GardenRules = z
  .object({
    slots_per_tier: z.number(),
    tiers: list(z.object({ tier: z.number(), unlock_level: z.number(), unlock_cost: z.number(), sealed: z.boolean().optional().default(false) }).passthrough()),
    level_exp: list(z.number()),
    max_level: z.number(),
    moist_share_pct: z.number(),
    moist_min_s: z.number(),
    moist_max_s: z.number(),
    moist_full_from_s: z.number().optional().default(0),
    first_plant_grow_s: z.number().optional().default(0),
    tend_unlock_level: z.number().optional().default(5),
    tend_enabled: z.boolean().optional().default(false),
    pest_yield_cut_pct: z.number().optional().default(0),
    orders: z
      .object({
        per_day: z.number(),
        day_offset_min: z.number(),
        recent_crops: z.number(),
        items: z.array(z.number()),
        harvests: z.array(z.number()),
        exp_pct: z.array(z.number()),
        gold_pct: z.number(),
        seed_qty: z.array(z.number()).optional(),
        crystals: z.array(z.number()).optional(),
      })
      .passthrough()
      .optional(),
    /** Triều Mạch: mỗi tuần (giờ VN, thứ Hai 0h) một họ cây được cộng biến dị và EXP, quay vòng theo cycle. */
    tide: z.object({ cycle: z.array(z.string()), mutation_pct: z.number(), exp_pct: z.number() }).passthrough().optional(),
    stages: list(z.object({ id: z.string(), from_pct: z.number() })),
    families: rec(z.string()),
    stack_max: z.number(),
    mutations: list(z.object({ level: z.number(), name: z.string(), chance_pm: z.number(), yield_mul: z.number() }).passthrough()),
    pests: list(z.object({ id: z.string(), name: z.string(), min_tier: z.number(), drop: z.string(), drop_name: z.string(), drop_price: z.number() }).passthrough()),
    entrance: z.object({ map: z.string(), x: z.number(), y: z.number() }),
    exit_map: z.string(),
  })
  .passthrough();
export type GardenRules = z.infer<typeof GardenRules>;
export const GardenCatalog = z
  .object({ rules: GardenRules, crops: rec(GardenCrop), pots: rec(GardenPot), crop_order: list(z.string()), default_pot: z.string() })
  .passthrough();
export type GardenCatalog = z.infer<typeof GardenCatalog>;

/** P14: catalog trang bị (data/gear/gear.json). */
export const GearAmount = z.object({ pct_bp: z.number().optional().default(0), flat: z.number().optional().default(0), pm: z.number().optional().default(0) }).passthrough();
export const GearCatalog = z
  .object({
    max_plus: z.number(),
    slots: list(z.object({ id: z.string(), name: z.string(), main: list(z.object({ stat: z.string(), weight: z.number() }).passthrough()) }).passthrough()),
    stat_kinds: rec(z.string()),
    /** Hệ số phần cộng thẳng kèm dòng chính % (owner 2026-12-15); mặc định 1. */
    main_add_mult: rec(z.number()).optional().default({}),
    stars: list(
      z
        .object({
          star: z.number(),
          main: GearAmount,
          main_add: z.number().optional().default(0),
          subs: z.number(),
          sub_max: GearAmount,
          forge: z.object({ gold: z.number(), materials: rec(z.number()) }).passthrough(),
          enhance: z.object({ stone: z.string(), gold_per_level: z.number() }).passthrough(),
        })
        .passthrough(),
    ),
    enhance: z
      .object({
        per_level_bp: z.number(),
        levels: list(z.object({ to: z.number(), rate_bp: z.number(), stones: z.number() }).passthrough()),
        fail_bonus_bp: z.number(),
        safe_level: z.number(),
        guard_item: z.string().optional().default(''),
      })
      .passthrough(),
    salvage_pct: z.number(),
    carry_plus_pct: z.number(),
    names: rec(list(z.string())),
  })
  .passthrough();
export type GearCatalog = z.infer<typeof GearCatalog>;

export const Catalog = z
  .object({
    species: rec(z.object({ id: z.string(), name: z.string() }).passthrough()),
    skills: rec(z.object({ id: z.string(), name: z.string() }).passthrough()),
    statuses: rec(z.object({ id: z.string(), name: z.string() }).passthrough()),
    maps: rec(MapDef),
    npcs: rec(Npc),
    items: rec(ItemDef),
    /** P19: quầy theo NPC (khóa = id NPC) và quầy Tinh Thạch ("crystal"). */
    shops: rec(z.object({ currency: z.string(), where: z.string().optional(), stock: list(z.object({ item: z.string(), price: z.number(), daily_limit: z.number().optional() }).passthrough()) }).passthrough()),
    quests: rec(z.object({ id: z.string(), name: z.string() }).passthrough()),
    /** P17: cảnh thoại cốt truyện; thiếu = truyện tắt. */
    story_scenes: rec(z.object({ stage: z.string().optional(), lines: list(z.object({}).passthrough()) }).passthrough()).optional(),
    /** Căn Mạch Linh Viên; thiếu = server chưa có vườn. */
    garden: GardenCatalog.optional(),
    /** P14: trang bị pet; thiếu = server chưa mở trang bị. */
    gear: GearCatalog.optional(),
    /** P20-S04: sao → id map đang rơi bản vẽ sao đó (không kèm tỉ lệ); thiếu = server cũ. */
    /** P16: cặp ghép ra thần thú (thứ tự không quan trọng). */
    special_recipes: list(z.object({ target: z.string(), parents: z.tuple([z.string(), z.string()]) })),
    blueprint_maps: rec(list(z.string())).optional(),
    /** Tháp nhiều tầng: id map tháp → tên, cổng vùng, số tầng, các tầng có quái gác (P01-B4). */
    towers: rec(z.object({ name: z.string(), gate: z.string(), floors: z.number(), level_first: z.number(), guard_floors: list(z.number()), secret_of: z.string().optional() })).optional(),
    /** Luật chung (data/balance/rules.json). Client chỉ đọc phần EXP (P15) để hiển thị thanh EXP đúng server. */
    rules: z
      .object({
        xp_per_level: z.number().optional().default(25),
        xp_curve: list(z.object({ a: z.number(), p: z.number() })),
        trainer_xp_curve: z.object({ a: z.number(), p: z.number() }).nullable().optional().default(null),
        trainer_level_cap: z.number().optional().default(0),
        level_caps: list(z.number()),
        /** Ngoài hoang chỉ bắt được tới sao này; 0 = không giới hạn. */
        capture_max_star: z.number().optional().default(0),
        /** P15-S05: quái hơn linh thú quá `free` cấp thì mỗi cấp đánh đau thêm `damage_pct`%. */
        level_gap: z.object({ free: z.number(), damage_pct: z.number() }).optional().default({ free: 0, damage_pct: 0 }),
        fusion: FusionRules.optional(),
        /** P20-S05: loài khởi đầu → sao → loài của bản vẽ nhiệm vụ tặng. */
        starter_branches: rec(rec(z.string())).optional(),
        /** P04: pet khởi đầu → linh thú 1★ được tặng ở nhiệm vụ dung hợp đầu. */
        starter_partners: rec(z.object({ species: z.string() }).passthrough()).optional(),
      })
      .passthrough()
      .optional(),
  })
  .passthrough();
export type Catalog = z.infer<typeof Catalog>;
