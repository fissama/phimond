// Danh sách intent hợp lệ và dữ liệu đi kèm. Số phải là JSON integer.
export type Direction = 'left' | 'right' | 'up' | 'down';
export type BattleChoice = 'attack' | 'skill' | 'capture' | 'item' | 'auto' | 'flee' | 'defend';

export interface IntentMap {
  'auth.session': { token: string };
  'character.get': Record<string, never>;
  /** Hoàn tất ô nhân vật mới: đặt tên (2–16 ký tự) và chọn nam/nữ. */
  'character.create': { name: string; gender: 'male' | 'female' };
  'world.move': { direction: Direction };
  'world.portal': { portal_id: string };
  'world.encounter': { spawn_id?: string };
  /** P01: chọn bệ đá ở Triệu Linh Điện (đứng kề bệ). */
  'starter.choose': { pedestal: number };
  /** P01: dùng trụ đá dịch chuyển (đứng kề trụ hoặc Trụ Sư). */
  'pillar.travel': { map_id: string };
  'npc.interact': { npc_id: string };
  'pet.appraise': { pet_id: string };
  /** P16: trứng. hatch/appraise phải đứng kề Ấp Sư Nimu. */
  'egg.hatch': { egg_id: string };
  'egg.appraise': { egg_id: string };
  'egg.discard': { egg_id: string };
  /** P16: tẩy tư chất; có stat = Đá Tẩy Đơn, không có = Đá Tẩy Tư Chất (cả sáu). */
  'egg.reroll': { egg_id: string; stat?: string };
  /** P16: Phù Phân Linh — trứng dung hợp về lại hai bố mẹ. */
  'egg.reroll_pick': { egg_id: string; fresh: boolean };
  'egg.split': { egg_id: string };
  /** P16: Phù Hoàn Noãn — linh thú về trứng. */
  'pet.to_egg': { pet_id: string };
  'pet.activate': { pet_id: string };
  /** v1.0.1: đặt đội hình (1–3 linh thú); phần tử đầu thành con chính. */
  'pet.party_set': { pet_ids: string[] };
  'pet.learn': { pet_id: string; skill_id: string; /** Bắt buộc khi pet đã đủ 6 kỹ năng: kỹ năng bị thay. */ replace_id?: string };
  /** P13: nâng bậc kỹ năng sát thương/hồi phục (bậc 2, rồi 3) tại NPC dạy kỹ năng. */
  'pet.skill_upgrade': { pet_id: string; skill_id: string };
  'pet.release': { pet_id: string };
  /** P03: đổi tên bằng Thẻ Đặt Tên (2–16 ký tự). */
  'pet.rename': { pet_id: string; name: string };
  'pet.heal': Record<string, never>;
  /** v1.0.0: dùng thuốc ngoài trận (mặc định linh thú đang theo). */
  'item.use': { item_id: string; pet_id?: string; map_id?: string };
  /** Tự chăm sóc khi farm: ngưỡng % (0 = tắt), thuốc chỉ định (rỗng = tự chọn), đánh tự động tiết kiệm MP. Thay cả bộ. */
  'settings.auto_care': { hp_pct: number; mp_pct: number; hp_item: string; mp_item: string; save_mp: boolean };
  /** P16: nâng sao hoặc ghép thần thú ra trứng target_species theo công thức đã học. */
  'breeding.synthesize': { parent_a: string; parent_b: string; target_species: string; blessing: 0 | 1 };
  /** P16: cường hoá — parent_a là con chính (giữ loài), parent_b cùng sao. */
  'breeding.reinforce': { parent_a: string; parent_b: string; blessing: 0 | 1 };
  'quest.accept': { quest_id: string };
  'quest.claim': { quest_id: string };
  /** P17: đã diễn xong cảnh của bước truyện thứ slot (= tiến độ hiện tại) và đang đứng đúng chỗ. */
  'story.act': { quest_id: string; slot: number };
  /** P19: npc_id chọn quầy (thiếu = NPC shop gần nhất); "crystal" = quầy Tinh Thạch (mở từ menu). */
  'shop.buy': { item_id: string; quantity: number; npc_id?: string };
  /** P19: bán cho NPC shop lấy vàng (đồ khóa không bán được). */
  'item.sell': { item_id: string; quantity: number; npc_id?: string };
  /** P19: bỏ đồ khỏi túi (đồ nhiệm vụ không bỏ được). */
  'item.discard': { item_id: string; quantity: number };
  /** P19: nhận một thư (trọn thư hoặc không); mail.claim_all nhận lần lượt cũ → mới. */
  'mail.claim': { mail_id: string };
  'mail.claim_all': Record<string, never>;
  'arena.challenge': Record<string, never>;
  /** Căn Mạch Linh Viên: vào từ giếng ở Điền Trang (đứng kề) hoặc từ nút Menu; rời vườn luôn về Quảng Trường. */
  'garden.enter': { source: 'well' | 'menu' };
  'garden.leave': Record<string, never>;
  'garden.buy_seed': { crop_id: string; quantity: number };
  /** tier/slot 1-based. */
  'garden.plant': { tier: number; slot: number; crop_id: string };
  'garden.water': { tier: number; slot: number };
  'garden.harvest': { tier: number; slot: number };
  'garden.clear_pest': { tier: number; slot: number };
  /** crop_id: id cây (nông sản) hoặc id vật phẩm sâu rơi (drop-*). */
  'garden.sell': { crop_id: string; quantity: number };
  'garden.upgrade_pot': { tier: number; slot: number };
  'garden.set_pot': { tier: number; slot: number; pot_id: string };
  'garden.unlock_tier': Record<string, never>;
  /** Chăm cả vườn (mở từ rules.tend_unlock_level): bắt sâu, thu cây chín, tưới cây khát; có crop_id thì gieo lại chậu trống. */
  'garden.tend': { crop_id?: string };
  /** Làm mới bảng đơn nếu đã sang ngày (không làm gì khác). */
  'garden.orders': Record<string, never>;
  /** Giao đơn thứ slot (1-based) bằng nông sản trong kho. */
  'garden.deliver': { slot: number };
  /** P14: mặc trang bị cho linh thú đúng sao (ô đã có món thì món cũ về túi). */
  'gear.equip': { gear_id: string; pet_id: string };
  'gear.unequip': { gear_id: string };
  /** P14 (đứng kề Thợ Rèn): rèn món mới; gear_id = phôi cùng ô kém 1 sao (giữ một phần cấp cường hoá). */
  'gear.forge': { gear_slot: string; star: number; gear_id?: string };
  /** P14 (đứng kề Thợ Rèn): cường hoá +1; guard = dùng Bùa Bảo Hộ (chỉ từ +6). */
  'gear.enhance': { gear_id: string; guard?: boolean };
  'gear.salvage': { gear_id: string };
  'gear.discard': { gear_id: string };
  'battle.action': { battle_id: string; turn: number; choice: BattleChoice; skill_id?: string; item_id?: string; target_id?: string };
}
export type IntentOp = keyof IntentMap;

export interface ClientEnvelope<K extends IntentOp = IntentOp> {
  op: K;
  request_id: string;
  data: IntentMap[K];
}
