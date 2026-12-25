// Mô tả kỹ năng cho người chơi. `description` trong data/skills là ghi chú thiết kế (AoE, MAG, tier, floor…), không hiện ra ngoài.
// Đòn đánh thuần dựng từ số trong data nên đổi số là chữ đổi theo; kỹ năng có luật riêng viết tay ở OWN.
// tests/unit/skillText.test.ts bắt: mọi kỹ năng có chữ, không còn từ kỹ thuật, mọi con số khớp ghi chú thiết kế.
export type SkillLike = { target?: string; channel?: string; power_pm?: number; damage_mode?: string; effect?: Record<string, unknown>; description?: string };

const pct = (pm: number) => `${Math.round(pm / 10)}%`;
const statOf = (s: SkillLike) => (s.effect?.scale === 'def' ? 'Phòng thủ' : s.channel === 'physical' ? 'Tấn công' : 'Phép');

/** "110% Phép, 1 địch" — dòng ngắn trong bảng lệnh. '' nếu không phải đòn đánh. */
export function skillPower(s: SkillLike | undefined): string {
  if (!s?.power_pm) return '';
  const hits = Number(s.effect?.hits ?? 1);
  return `${hits > 1 ? `${hits} lần ` : ''}${pct(s.power_pm)} ${statOf(s)}, ${s.target === 'enemy_all' ? 'mọi địch' : '1 địch'}`;
}

/** Chiêu đánh một địch mà yếu hơn đòn thường miễn phí của con này (đòn thường = 100% số cao nhất trong Công, Phép, Thủ). */
export function belowBasic(s: SkillLike | undefined, p: { atk: number; mag: number; def: number }): boolean {
  if (!s?.power_pm || s.target === 'enemy_all') return false;
  const stat = s.effect?.scale === 'def' ? p.def : s.channel === 'physical' ? p.atk : p.mag;
  return stat * s.power_pm * Number(s.effect?.hits ?? 1) < Math.max(p.atk, p.mag, p.def) * 1000;
}

const cure = (st: string) => `Giải ${st} cho một linh thú phe mình. Chỉ dùng được khi có trạng thái này.`;
const OWN: Record<string, (hit: string) => string> = {
  pierce: (h) => `${h}, bỏ qua 30% Phòng thủ của địch. Khiên vẫn chặn được.`,
  double: (h) => `${h}. Hai lần đánh tính chí mạng riêng.`,
  drain: (h) => `${h} và hồi cho mình 25% lượng HP địch mất.`,
  counter: () => 'Trong 2 lượt, sau khi trúng đòn thì đánh trả bằng 50% Tấn công hoặc Phòng thủ (lấy số cao hơn), mỗi lượt một lần.',
  heal: () => 'Hồi HP cho một linh thú phe mình bằng 150% Phép, cộng 10.',
  group_heal: () => 'Hồi HP cho cả đội, mỗi con bằng 85% Phép, cộng 6.',
  group_heal_super: () => 'Hồi HP cho cả đội, mỗi con bằng 110% Phép, cộng 10.',
  shield: () => 'Tạo khiên bằng 120% Phép cộng 8% HP tối đa, giữ 2 lượt. Khiên mới chỉ thay khiên cũ khi dày hơn.',
  guard: () => 'Tăng 25% Phòng thủ của mình trong 2 lượt.',
  protect: () => 'Tăng 20% Phòng thủ cho một linh thú phe mình trong 2 lượt.',
  regen: () => 'Hồi dần HP cuối 2 lượt tới, mỗi lần bằng 60% Phép, cộng 4.',
  haste: () => 'Tăng 20% Tốc độ cho một linh thú phe mình trong 2 lượt.',
  beast_instinct: () => 'Tăng 20% Tấn công của mình trong 2 lượt, đổi lại giảm 10% Phòng thủ.',
  meditate: () => 'Chuyển 10 MP cho đồng đội, hao thêm 2 MP. Không dùng cho mình được.',
  attack_up: () => 'Tăng 20% Tấn công cho cả đội trong 2 lượt.',
  magic_up: () => 'Tăng 20% Phép cho cả đội trong 2 lượt.',
  magic_focus: () => 'Tăng 20% Phép của mình trong 2 lượt.',
  resilience: () => 'Tăng 25% Kháng trạng thái của mình trong 2 lượt.',
  revive: () => 'Cứu một đồng đội đã gục dậy với 25% HP. Mỗi trận dùng một lần.',
  sleep: () => '75% cơ hội ru ngủ: địch mất 1 lượt, trúng đòn thì tỉnh.',
  bind: () => '80% cơ hội trói: địch không dùng được đòn vật lý trong 2 lượt.',
  silence: () => '80% cơ hội câm lặng: địch không dùng được phép trong 2 lượt.',
  blind: () => '85% cơ hội làm mù: địch giảm 20% độ chính xác trong 2 lượt.',
  petrify: () => '70% cơ hội hóa đá: địch mất 1 lượt nhưng được tăng 25% Phòng thủ khi còn hóa đá.',
  confuse: () => '75% cơ hội gây hỗn loạn: lượt sau địch chỉ đánh thường, mục tiêu ngẫu nhiên.',
  misfortune: () => '80% cơ hội gieo vận xui: địch nhận ít hơn 25% HP khi được hồi, trong 2 lượt.',
  weaken_atk: () => '85% cơ hội giảm 20% Tấn công của địch trong 2 lượt.',
  weaken_mag: () => '85% cơ hội giảm 20% Phép của địch trong 2 lượt.',
  break_def: () => '85% cơ hội giảm 20% Phòng thủ của địch trong 2 lượt.',
  slow: () => '85% cơ hội giảm 20% Tốc độ của địch trong 2 lượt.',
  frailty: () => '80% cơ hội giảm 10% Tấn công và Phép của địch trong 2 lượt.',
  poison: (h) => `${h}. 70% cơ hội gây độc: mất thêm máu bằng 30% Tấn công mỗi lượt, 2 lượt.`,
  burn: (h) => `${h}. 70% cơ hội gây cháy: mất thêm máu bằng 30% Phép mỗi lượt, 2 lượt.`,
  cleanse: () => 'Giải 1 trạng thái xấu cho một linh thú phe mình, ưu tiên thứ làm mất lượt.',
  wake: () => cure('ngủ'),
  free: () => cure('trói'),
  song: () => cure('câm lặng'),
  sight: () => cure('mù'),
  dissolve: () => cure('hóa đá'),
  order: () => cure('hỗn loạn'),
  bless: () => cure('vận xui'),
  dispel: () => 'Xóa 1 hiệu ứng có lợi của địch, ưu tiên khiên.',
  extinguish: () => 'Dập cháy cho một linh thú phe mình và tạo khiên bằng 50% Phép trong 1 lượt.',
  mana_burn: (h) => `${h} và đốt tối đa 10 MP của địch.`,
  death_scythe: (h) => `${h}. 70% cơ hội gieo vận xui: địch nhận ít hơn 25% HP khi được hồi, trong 2 lượt.`,
  love_kiss: () => 'Tạo khiên bằng 180% Phép cộng 10% HP tối đa, giữ 1 lượt.',
  azure_tide: (h) => `${h}. 70% cơ hội giảm 20% Tốc độ của địch trong 2 lượt.`,
  tiger_gale: (h) => `${h}. Đánh trúng thì tăng 20% Tốc độ của mình trong 2 lượt.`,
  vermilion_ember: (h) => `${h}. 70% cơ hội gây cháy: mất thêm máu bằng 30% Phép mỗi lượt, 2 lượt.`,
  turtle_tide: () => 'Dập cháy nếu có, rồi tạo khiên bằng 120% Phép cộng 8% HP tối đa, giữ 2 lượt.',
  empress_eclipse: (h) => `${h}. 70% cơ hội khiến địch nhận ít hơn 25% HP khi được hồi, trong 2 lượt.`,
  giant_bastion: (h) => `${h}. Đánh trúng thì tăng 25% Phòng thủ của mình trong 2 lượt.`,
  flower_radiance: () => 'Giải 1 trạng thái xấu, rồi hồi HP bằng 150% Phép, cộng 10.',
  dual_seal_light: (h) => `${h}. Đánh trúng thì tăng 30% Phép của mình trong 2 lượt.`,
  inverse_seal_dark: (h) => `${h}. 75% cơ hội giảm 30% Tấn công của địch trong 2 lượt.`,
};

export function skillText(id: string, s: SkillLike | undefined): string {
  if (!s) return '';
  const hits = Number(s.effect?.hits ?? 1);
  const hit = s.power_pm ? `Đánh ${s.target === 'enemy_all' ? 'mọi địch' : 'một địch'}${hits > 1 ? ` ${hits} lần` : ''} bằng ${pct(s.power_pm)} ${statOf(s)}` : '';
  const own = OWN[id];
  if (own) return own(hit);
  return hit ? `${hit}.` : '';
}
