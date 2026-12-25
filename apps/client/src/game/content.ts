import type { BattleEvent, Catalog, MapDef, Npc } from '@phimond/protocol';
import { Grid } from '../world/grid.ts';
import { fetchAsset } from '../assetUrl.ts';

/** Tên tiếng Việt cho nội dung server còn tên tiếng Anh (loài, vật phẩm, kỹ năng, trạng thái, công thức). */
type Dict = Record<string, Record<string, string | { name: string; description?: string }>>;
let dict: Dict = {};
const reverse = new Map<string, string>();

export async function loadDictionary(): Promise<void> {
  try {
    const r = await fetchAsset('i18n/vi.json');
    if (r.ok) dict = (await r.json()) as Dict;
  } catch {
    dict = {};
  }
}

function tr(kind: string, id: string, fallback: string): string {
  const t = dict[kind]?.[id];
  if (!t) return fallback;
  return typeof t === 'string' ? t : t.name;
}

/** Catalog đã gắn tên tiếng Việt và lưới đi được của từng map. */
export class Content {
  readonly grids = new Map<string, Grid>();

  constructor(readonly cat: Catalog) {
    for (const kind of ['species', 'items', 'skills', 'statuses'] as const) {
      const src = cat[kind] as Record<string, { name: string }>;
      for (const [id, v] of Object.entries(src)) {
        const vi = tr(kind, id, v.name);
        reverse.set(v.name, vi);
        v.name = vi;
      }
    }
    for (const m of Object.values(cat.maps)) {
      if (m.walk) this.grids.set(m.id, Grid.parse(m.walk, m.width, m.height || m.width));
    }
  }

  map(id: string): MapDef | undefined {
    return this.cat.maps[id];
  }
  grid(id: string): Grid | undefined {
    return this.grids.get(id);
  }
  /** Tầng gác phải hạ trước khi vào map này (0 = không cần, hoặc nhân vật đã hạ). */
  guardNeeded(mapId: string, cleared: Record<string, number> | undefined): number {
    const m = /^(.*)_f(\d+)$/.exec(mapId);
    const own = m && this.cat.towers?.[m[1]!];
    if (!own) return 0;
    const base = own.secret_of ?? m[1]!;
    const need = Math.max(0, ...(this.cat.towers![base]?.guard_floors ?? []).filter((g) => g < Number(m[2])));
    return need > (cleared?.[base] ?? 0) ? need : 0;
  }
  npcsOn(mapId: string): Npc[] {
    return Object.values(this.cat.npcs).filter((n) => n.map_id === mapId);
  }
  /** Bắt được ngoài hoang hay không (cùng luật content.CanCapture ở server). */
  canCapture(id: string): boolean {
    const s = this.cat.species[id] as unknown as { catchable?: boolean; star?: number } | undefined;
    const max = this.cat.rules?.capture_max_star ?? 0;
    return s?.catchable !== false && (max === 0 || (s?.star ?? 1) <= max);
  }

  speciesName(id: string): string {
    return this.cat.species[id]?.name ?? id;
  }
  itemName(id: string): string {
    return this.cat.items[id]?.name ?? id;
  }
  skillName(id: string): string {
    return this.cat.skills[id]?.name ?? id;
  }
  mapName(id: string): string {
    return this.cat.maps[id]?.name ?? this.cat.towers?.[id]?.name ?? MAP_NAMES[id] ?? id;
  }
}

/** Đổi tên gốc (tiếng Anh) server ghi trong tên pet/sự kiện sang tiếng Việt. */
export function viName(name: string): string {
  return reverse.get(name) ?? name;
}

/** Tên map chưa mở (đích bị khóa) để hiển thị. */
export const MAP_NAMES: Record<string, string> = {
  city_market: 'Thương Phố',
  city_royal_palace: 'Vương Cung',
  city_farm: 'Điền Trang Lục Dã',
};

export const STARTERS: Record<string, { name: string; blurb: string }> = {
  species_0021: { name: 'Tiên Chưởng', blurb: 'Hệ Thổ, thiên về phòng thủ: máu dày, giáp chắc, ra đòn bằng chính Phòng thủ nên giáp càng dày đánh càng đau; biết sẵn Thuẫn kích, lên cấp 5 học Địa chấn đánh cả đàn.' },
  species_0109: { name: 'Sa Hạt', blurb: 'Hệ Thổ, thiên về phép: sát thương phép cao, máu mỏng; học Linh kích Thổ để bắt đầu.' },
  species_0071: { name: 'Xích Ưng', blurb: 'Hệ Hỏa, thiên về vật lý: đánh mạnh và nhanh, dễ chơi nhất cho người mới; học Cường kích để bắt đầu.' },
};

export const ELEMENT_VI: Record<string, string> = { earth: 'Thổ', water: 'Thủy', wind: 'Phong', fire: 'Hỏa', neutral: 'Vô', light: 'Quang', dark: 'Ám' };
export const RACE_VI: Record<string, string> = { plant: 'Thực vật', insect: 'Côn trùng', beast: 'Thú', undead: 'Bất tử', dragon: 'Rồng', fish: 'Thủy tộc', bird: 'Phi cầm', demon: 'Ma', spirit: 'Linh' };
export const ITEM_DESC: Record<string, string> = {
  capture_seal: 'Dùng trong trận để bắt linh thú hoang 1★. Quái càng yếu máu càng dễ bắt. Bắt được sẽ là trứng.',
  potion: 'Hồi 120 HP cho linh thú. Dùng được trong và ngoài trận.',
  ether: 'Hồi 30 MP cho linh thú. Dùng được trong và ngoài trận.',
};

export const ROLE_LABEL: Record<string, string> = {
  forge: 'Lò rèn',
  appraise: 'Giám định',
  hatch: 'Ấp trứng',
  breed: 'Dung hợp',
  heal: 'Hồi phục',
  shop: 'Cửa hàng',
  learn: 'Học kỹ năng',
  quest: 'Nhiệm vụ',
  teleport: 'Dịch chuyển',
  guild: 'Bang hội',
  exchange: 'Sàn giao dịch',
  warehouse: 'Kho đồ',
  mailbox: 'Hòm thư',
  arena_info: 'Huyết Chiến Đài',
};
/** Chức năng có NPC nhưng chưa có ở server 1.0.0 (nợ N01/N04): báo "chưa mở". */
export const ROLE_NOT_OPEN = new Set(['guild', 'exchange', 'warehouse', 'mailbox', 'arena_info']);

const num = (s: string, i = 0) => Number((s.match(/\d+/g) ?? [])[i] ?? 0);

/** "Tên ×N, Tên khác ×M" → tên tiếng Việt kèm số lượng; số lượng lấy sau dấu ×, không lấy số trong tên (4★, 30 phút). */
export function itemGainText(msg: string): string {
  return msg
    .split(', ')
    .map((part) => {
      const m = /^(.*) ×(\d+)$/.exec(part);
      return m ? `${viName(m[1]!)} ×${m[2]}` : viName(part);
    })
    .join(', ');
}

/** Thông điệp sự kiện tiếng Việt cho log/trận đấu. `unitName` tra tên theo id đơn vị trận. */
export function eventText(e: BattleEvent, unitName: (id?: string) => string = () => ''): string {
  const a = unitName(e.actor_id);
  const t = unitName(e.target_id);
  switch (e.type) {
    case 'battle_start':
      return `Gặp ${viName(e.message.replace(/^Encountered /, ''))}!`;
    case 'skill_cast':
      return `${a} dùng ${viName(e.message.split(' used ')[1] ?? '')}`;
    case 'damage': {
      const d = e.detail ?? '';
      const tag = [d.includes('crit') ? 'Bạo kích!' : '', d.includes('super') ? 'Khắc hệ!' : d.includes('weak') ? 'Bị kháng hệ' : '', d.includes('guarded') ? 'Phòng thủ' : ''].filter(Boolean).join(' ');
      const src = d === 'poison' ? ' (Độc)' : d === 'burn' ? ' (Bỏng)' : '';
      return `${t} mất ${e.amount ?? 0} HP${src}${tag ? ` · ${tag}` : ''}`;
    }
    case 'shield_absorb':
      return `Khiên của ${t} hấp thụ ${e.amount ?? 0} sát thương`;
    case 'status_blocked':
      return `${t} không thể nhiễm hiệu ứng này`;
    case 'defend':
      return `${a} phòng thủ${e.amount ? ` · hồi ${e.amount} MP` : ''}`;
    case 'target_changed':
      return `Mục tiêu đã gục, chuyển sang ${t}`;
    case 'counter':
      return `${a} phản kích!`;
    case 'unit_down':
      return `${t || 'Linh thú'} gục ngã`;
    case 'action_fallback':
      return `${a} đổi hành động`;
    case 'mp_burn':
      return `${t} bị rút ${e.amount ?? 0} MP`;
    case 'pet_upgrade':
      return `Nâng bậc kỹ năng: ${viName(e.message)}`;
    case 'heal':
      return `${t} hồi ${e.amount ?? 0} HP`;
    case 'miss':
      return `${a} đánh trượt`;
    case 'status_applied':
      return `${t} bị hiệu ứng ${viName(e.message.split(' by ')[1] ?? '')}`;
    case 'status_resisted':
      return `${t} kháng được hiệu ứng`;
    case 'status_cleansed':
      return 'Hiệu ứng được gỡ bỏ';
    case 'status_expired':
      return 'Một hiệu ứng đã hết';
    case 'status_fatal':
      return 'Hiệu ứng chí mạng phát tác';
    case 'buff_applied':
      return `${t || 'Linh thú'} được cường hóa`;
    case 'action_blocked':
      return 'Không thể hành động lượt này';
    case 'item_spend':
      if (!/^Used |binding seal/.test(e.message)) return e.message; // câu tiếng Việt trọn vẹn từ server
      return e.message.includes('binding seal') ? 'Dùng một Phù Phong Ấn' : `Dùng ${viName(e.message.replace(/^Used /, ''))}`;
    case 'auto_care':
      return `Tự dùng ${(e.detail ?? '').split(',').map((x) => x.split(':')).map(([id, n]) => `${n} ${viName(id ?? '')}`).join(', ')}`;
    case 'pet_capture':
      return `Bắt được ${viName(e.message.split(' joined')[0] ?? '')}! Trứng đã vào túi`;
    case 'capture_failed':
      return 'Thú hoang đã thoát ra';
    case 'battle_win':
      return 'Chiến thắng!';
    case 'battle_loss':
      return 'Thất bại…';
    case 'battle_flee':
      return 'Đã chạy thoát';
    case 'battle_capture':
      return 'Trận đấu kết thúc';
    case 'battle_draw':
      return 'Hòa — hết lượt, quái đã bỏ đi';
    case 'currency_gain':
    case 'currency_spend':
      // P19: Tinh Thạch — server đã gửi câu tiếng Việt (không phải vàng).
      if ((e as { ledger?: { currency?: string } }).ledger?.currency === 'crystals') return e.message;
      if (e.type === 'currency_spend') return /Spent/.test(e.message) ? `Tiêu ${num(e.message)} vàng` : 'Đã trả phí';
      return /Earned/.test(e.message) ? `Nhận ${num(e.message)} vàng và ${num(e.message, 1)} EXP${/\(shared\)/.test(e.message) ? ' · chia EXP cả đội' : ''}` : `Nhận ${num(e.message)} vàng`;
    case 'item_gain':
      return /Quest supplies/.test(e.message) ? 'Nhận vật phẩm thưởng' : `Nhận ${itemGainText(e.message)}`;
    case 'pet_heal':
      return 'Linh thú đã hồi phục';
    case 'pet_learn':
      return `Học được ${viName(e.message.split(' learned ')[1] ?? '')}`;
    case 'pet_activate':
      return `${viName(e.message.replace(/ is following you$/, ''))} đi theo bạn`;
    case 'pet_appraise':
      return 'Đã giám định tiềm năng';
    case 'quest_accept':
      return `Nhận nhiệm vụ: ${e.message}`;
    case 'quest_complete':
      return `Hoàn thành: ${e.message}`;
    case 'starter_chosen':
      return `${viName(e.message.replace(/ đã chọn bạn$/, ''))} đã chọn bạn!`;
    case 'map_enter':
      return `Đến ${e.message}`;
    case 'level_up':
      return e.message;
    default:
      return e.message;
  }
}
