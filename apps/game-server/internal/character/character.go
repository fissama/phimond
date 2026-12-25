package character

import (
	"encoding/json"
	"fmt"
	"phimond/server/internal/battle"
	"phimond/server/internal/content"
	"phimond/server/internal/mail"
	"phimond/server/internal/pet"
	"sort"
	"time"
)

// RNG is the per-character, deterministic PRNG used for combat rolls,
// breeding, capture and appraisal. Moved verbatim from internal/game/model.go.
type RNG struct {
	State uint64 `json:"state"`
}

func (r *RNG) Next() uint64 {
	if r.State == 0 {
		r.State = 0x9e3779b97f4a7c15
	}
	x := r.State
	x ^= x << 13
	x ^= x >> 7
	x ^= x << 17
	r.State = x
	return x
}
func (r *RNG) Int(n int) int {
	if n <= 0 {
		return 0
	}
	return int(r.Next() % uint64(n))
}
func (r *RNG) Float() float64 { return float64(r.Next()>>11) / (1 << 53) }

// QuestState is the per-character progress tracker for a quest id. Moved
// verbatim from internal/game/model.go.
type QuestState struct {
	Progress int  `json:"progress"`
	Claimed  bool `json:"claimed"`
}

// Event is the wire-format description of a domain outcome emitted by Apply.
// Moved verbatim from internal/game/model.go.
type Event struct {
	Seq      int    `json:"seq"`
	Type     string `json:"type"`
	ActorID  string `json:"actor_id,omitempty"`
	TargetID string `json:"target_id,omitempty"`
	Amount   int    `json:"amount,omitempty"`
	Message  string `json:"message"`
	// Detail: nhãn phụ cho client (crit, super, weak, poison, burn, grace, resisted, absorbed…); không ảnh hưởng luật.
	Detail string `json:"detail,omitempty"`
	// Ledger: sổ nguồn/tiêu tiền (P19 §9.2), đi vào audit_events để đo kinh tế; client bỏ qua.
	Ledger *Ledger `json:"ledger,omitempty"`
}

// Ledger ghi một lần thay đổi vàng/Tinh Thạch.
type Ledger struct {
	Currency string `json:"currency"`
	Delta    int    `json:"delta"`
	Reason   string `json:"reason"`
	Ref      string `json:"ref,omitempty"`
	Balance  int    `json:"balance"`
}

// Character is the top-level aggregate that the transport persists and the
// Engine mutates. Field types reference the pet/ and battle/ packages per
// the §3 split. Moved verbatim from internal/game/model.go with type
// renames to the new packages.
type Character struct {
	ID          string                 `json:"id"`
	Name        string                 `json:"name"`
	// Gender: "male" | "female" (chọn khi tạo nhân vật; nhân vật cũ để trống = nam).
	Gender string `json:"gender,omitempty"`
	// Draft: ô nhân vật mới tạo, chưa đặt tên/giới tính (chỉ nhận intent character.create).
	Draft       bool                   `json:"draft,omitempty"`
	Level       int                    `json:"level"`
	XP          int                    `json:"xp"`
	// XPCurve: phiên bản đường cong EXP mà XP dư trong cấp đang theo (P15-D06). 0 = công thức cũ 25 × cấp.
	XPCurve int `json:"xp_curve,omitempty"`
	Gold        int                    `json:"gold"`
	Crystals    int                    `json:"crystals"`
	MapID       string                 `json:"map_id"`
	X           int                    `json:"x"`
	Y           int                    `json:"y"`
	ActivePetID string                 `json:"active_pet_id"`
	// Party: đội hình tối đa 3 linh thú theo thứ tự (phần tử đầu là con chính = ActivePetID). Rỗng với tài khoản cũ:
	// Snapshot dựng đội từ ActivePetID và thứ tự Pets (xem EffectiveParty).
	Party       []string               `json:"party,omitempty"`
	Revision    int                    `json:"revision"`
	Pets        []*pet.Pet             `json:"pets"`
	Inventory   map[string]int         `json:"inventory"`
	// Recipes: công thức kiểu cũ (trước P20), chỉ còn để đọc save cũ; MigrateLegacy đổi sang Blueprints rồi xoá.
	Recipes []string `json:"recipes,omitempty"`
	// Blueprints: loài đích đã học công thức từ bản vẽ (P20-D01: theo nhân vật, học một lần dùng mãi).
	Blueprints []string `json:"blueprints,omitempty"`
	// Starter: loài pet khởi đầu, quyết định nhánh bản vẽ nhiệm vụ tặng (P20-D06). Thả pet đó cũng không đổi nhánh.
	Starter string `json:"starter,omitempty"`
	Quests      map[string]*QuestState `json:"quests"`
	// Talks đếm số lần nói chuyện với từng NPC (xoay câu thoại).
	Talks     map[string]int `json:"talks,omitempty"`
	ArenaTier int            `json:"arena_tier"`
	Battle    *Battle        `json:"battle"`
	History   []*Battle      `json:"battle_history,omitempty"`
	RNG       RNG            `json:"rng"`
	Counter   int            `json:"counter"`
	Events    []Event        `json:"last_events,omitempty"`
	// Visited là các map đã từng vào (P01: cổng Rừng Sâu đổi đích sau lần đầu tới Hoàng Môn).
	Visited []string `json:"visited,omitempty"`
	// TowerCleared: tháp → tầng gác cao nhất đã hạ (P01-B4); mở vĩnh viễn các tầng kế tiếp.
	TowerCleared map[string]int `json:"tower_cleared,omitempty"`
	// ShopDaily: số lượng đã mua hôm nay của món có giới hạn ngày (P19e, Rương Linh Thú 4★).
	ShopDaily *DailyBuys `json:"shop_daily,omitempty"`
	// SpawnHidden: điểm quái đang ẩn sau trận → thời điểm hiện lại (Unix ms). Quái riêng từng người (P01-R05).
	SpawnHidden map[string]int64 `json:"spawn_hidden,omitempty"`
	// BagSlots: số ô túi đã mở rộng (P19); 0 = mặc định rules.bag_slots_base. Túi vẫn là Inventory map[string]int.
	BagSlots int `json:"bag_slots,omitempty"`
	// Milestones: mốc Tinh Thạch đã nhận (P19, một lần mỗi nhân vật).
	Milestones map[string]bool `json:"milestones,omitempty"`
	// Effects: hiệu ứng thời gian chia/nhân EXP (P19c); LastSeenMS: lệnh bền gần nhất (giới hạn trừ giờ khi server sập).
	Effects    []TimedEffect `json:"effects,omitempty"`
	LastSeenMS int64         `json:"last_seen_ms,omitempty"`
	// Garden: Căn Mạch Linh Viên (nil tới lần đầu xuống vườn).
	Garden *Garden `json:"garden,omitempty"`
	// PetSlots: số chỗ kho linh thú mở thêm bằng Chuồng Mở Rộng (P03), cộng vào pet_storage_base.
	PetSlots int `json:"pet_slots,omitempty"`
	// Gear: mọi trang bị của nhân vật (P14), mỗi món một bản thể. Món chưa mặc chiếm 1 ô túi.
	Gear []*GearItem `json:"gear,omitempty"`
	// Eggs: trứng chưa ấp (P16), mỗi trứng chiếm 1 ô túi.
	Eggs []*Egg `json:"eggs,omitempty"`
	// Archive: linh thú đã rời tay (bố mẹ đã ghép, đã thả), id → bản ghi JSON nguyên trạng (P16). Không gửi client.
	Archive map[string]json.RawMessage `json:"archive,omitempty"`
	// AutoCare: tự dùng thuốc sau trận và tiết kiệm MP khi đánh tự động (nil = tắt; nhân vật mới bật HP 50%).
	AutoCare *AutoCare `json:"auto_care,omitempty"`
	// box: hòm thư trong giao dịch đang áp (không lưu).
	box mail.Tx
}

// Battle is the live battle aggregate. The Commands and Events slices still
// reference the local Intent/Event types so the live aggregate can be
// decoded without crossing the battle/ package boundary. Moved verbatim from
// internal/game/battle.go with the Units slice targeting the battle/ Unit.
type Battle struct {
	ID       string         `json:"id"`
	Turn     int            `json:"turn"`
	Phase    string         `json:"phase"`
	Result   string         `json:"result"`
	Units    []*battle.Unit `json:"units"`
	Seed     uint64         `json:"seed"`
	RNG      RNG            `json:"rng"`
	Arena    bool           `json:"arena"`
	SpawnID  string         `json:"spawn_id,omitempty"`
	// Shared: quái lấy từ bãi chung (giành bằng Field.Claim).
	Shared   bool     `json:"shared,omitempty"`
	Commands []Intent       `json:"commands"`
	Events   []Event        `json:"events"`
	Sequence int            `json:"sequence"`
	// StatusSeq: bộ đếm thứ tự áp trạng thái (hòa khi gỡ theo "cũ hơn").
	StatusSeq int `json:"status_seq,omitempty"`
	// StartedMS: lúc bắt đầu trận (P19c: hiệu ứng còn chạy lúc bắt đầu thì vẫn tính khi kết thúc).
	StartedMS int64 `json:"started_ms,omitempty"`
	// Order (P03-UK): thứ tự ra tay của vòng sắp tới (ID đơn vị còn sống), đúng như fight.order() sẽ tính khi
	// người chơi ra lệnh — chỉ để client hiện thanh thứ tự lượt; không dùng cho luật. Save cũ không có trường này:
	// client ẩn thanh tới vòng sau.
	Order []string `json:"order,omitempty"`
	// ZoneRole: vai bãi lúc vào trận (P15-D08: "guard", "secret"; rỗng = thường) — quyết định hệ số thưởng.
	ZoneRole string `json:"zone_role,omitempty"`
	// Story: id nhiệm vụ của trận truyện (P17): không bắt được, không rơi đồ; thắng thì qua bước truyện.
	Story string `json:"story,omitempty"`
	// SaveMP: chép từ AutoCare lúc vào trận.
	SaveMP bool `json:"save_mp,omitempty"`
}

// Intent is the request payload parsed from a single WebSocket envelope.
// Moved verbatim from internal/game/service.go.
type Intent struct {
	Direction string `json:"direction"`
	SpawnID   string `json:"spawn_id,omitempty"`
	PortalID  string `json:"portal_id"`
	NPCID     string `json:"npc_id"`
	PetID     string `json:"pet_id"`
	PetIDs    []string `json:"pet_ids,omitempty"`
	SkillID   string `json:"skill_id"`
	ParentA   string `json:"parent_a"`
	ParentB   string `json:"parent_b"`
	// TargetSpecies: loài đích khi nâng sao theo công thức đã học (P20-S02).
	TargetSpecies string `json:"target_species,omitempty"`
	Blessing  int    `json:"blessing"`
	QuestID   string `json:"quest_id"`
	ItemID    string `json:"item_id"`
	Quantity  int    `json:"quantity"`
	BattleID  string `json:"battle_id"`
	Turn      int    `json:"turn"`
	Choice    string `json:"choice"`
	TargetID  string `json:"target_id,omitempty"`
	ReplaceID string `json:"replace_id,omitempty"`
	Pedestal  *int   `json:"pedestal,omitempty"`
	MapID     string `json:"map_id,omitempty"`
	Name      string `json:"name,omitempty"`
	Gender    string `json:"gender,omitempty"`
	MailID    string `json:"mail_id,omitempty"`
	// Căn Mạch Linh Viên: nguồn vào (well|menu), ô (tầng/chỗ 1-based), cây, kiểu chậu.
	Source string `json:"source,omitempty"`
	Tier   int    `json:"tier,omitempty"`
	Slot   int    `json:"slot,omitempty"`
	CropID string `json:"crop_id,omitempty"`
	PotID  string `json:"pot_id,omitempty"`
	// P14 trang bị: món, ô (weapon|armor|…), sao, dùng Bùa Bảo Hộ.
	GearID   string `json:"gear_id,omitempty"`
	GearSlot string `json:"gear_slot,omitempty"`
	Star     int    `json:"star,omitempty"`
	Guard    bool   `json:"guard,omitempty"`
	// P16: trứng.
	EggID string `json:"egg_id,omitempty"`
	// Stat: chỉ số chọn tẩy bằng Đá Tẩy Đơn (rỗng = tẩy cả sáu).
	Stat string `json:"stat,omitempty"`
	// Fresh: chọn sau khi tẩy cả sáu, true = lấy bộ mới, false = giữ bộ cũ.
	Fresh bool `json:"fresh,omitempty"`
	// settings.auto_care: ngưỡng %, thuốc chọn sẵn, tiết kiệm MP.
	HPPct  int    `json:"hp_pct,omitempty"`
	MPPct  int    `json:"mp_pct,omitempty"`
	HPItem string `json:"hp_item,omitempty"`
	MPItem string `json:"mp_item,omitempty"`
	SaveMP bool   `json:"save_mp,omitempty"`
}

// Engine is the orchestrator over the content catalog. Methods on *Engine
// live alongside the dispatcher in this package because they all read
// content through the shared e.Data pointer; placing them in their domain
// packages would create an import cycle through the methods the Apply
// dispatcher must call. The structural split (data types in pet/ and
// battle/) preserves the §3 layout while keeping the call graph acyclic.
type Engine struct {
	Data *content.Catalog
	// Now là đồng hồ cho cooldown quái; test thay bằng đồng hồ giả.
	Now func() time.Time
	// Field: bãi quái dùng chung (nil = quái riêng từng nhân vật).
	Field Field
}

func (e *Engine) nowMS() int64 {
	if e.Now == nil {
		return time.Now().UnixMilli()
	}
	return e.Now().UnixMilli()
}

// id allocates a monotonic per-character id of the given kind. Moved
// verbatim from internal/game/model.go.
func (c *Character) id(kind string) string {
	c.Counter++
	return fmt.Sprintf("%s_%s_%d", c.ID, kind, c.Counter)
}

// findPet returns the pet with the given id that has not been retired.
// Moved verbatim from internal/game/model.go.
func findPet(c *Character, id string) (*pet.Pet, error) {
	for _, p := range c.Pets {
		if p.ID == id && !p.Retired {
			if p.HeldByMail != "" {
				return nil, fmt.Errorf("%s đang chờ trong hòm thư", p.Name)
			}
			return p, nil
		}
	}
	return nil, fmt.Errorf("Không tìm thấy linh thú này")
}

// LineageNode is the read-only tree shape returned by Engine.Lineage.
// Moved verbatim from internal/game/model.go.
type LineageNode struct {
	Pet     *pet.Pet       `json:"pet"`
	Parents []*LineageNode `json:"parents"`
}

// has reports whether s appears in list. Moved verbatim from
// internal/game/model.go.
func has(list []string, s string) bool {
	for _, v := range list {
		if v == s {
			return true
		}
	}
	return false
}

// sortedKeys returns the keys of m in lexicographic order. Moved verbatim
// from internal/game/model.go.
func sortedKeys[V any](m map[string]V) []string {
	keys := make([]string, 0, len(m))
	for k := range m {
		keys = append(keys, k)
	}
	sort.Strings(keys)
	return keys
}

// event constructs a wire-format event with the given kind/message.
// Moved verbatim from internal/game/model.go.
func event(kind, message string) Event { return Event{Type: kind, Message: message} }

// currencyEvent: sự kiện đổi tiền kèm sổ ghi (currency: gold | crystals).
func currencyEvent(currency string, delta int, reason, ref string, balance int, message string) Event {
	kind := "currency_gain"
	if delta < 0 {
		kind = "currency_spend"
	}
	return Event{Type: kind, Message: message, Ledger: &Ledger{Currency: currency, Delta: delta, Reason: reason, Ref: ref, Balance: balance}}
}
