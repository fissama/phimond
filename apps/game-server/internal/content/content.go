// Package content loads the versioned reconstruction catalog. It contains no player state.
package content

import (
	"encoding/json"
	"fmt"
	"io/fs"
	"math"
	"os"
	"path"
	"phimond/server/internal/world"
	"sort"
)

type Evidence struct {
	Confidence string `json:"confidence"`
	Source     string `json:"source"`
}

// Species là một loài trong danh mục P11/P13 (160 loài; số liệu sinh từ tools/p01/apply_p11_p13.py).
// Base/GrowthMilli có đủ 6 chỉ số (hp, atk, mag, def, spd, status_resistance); MP tách riêng (P11 F04).
type Species struct {
	ID            string         `json:"id"`
	Name          string         `json:"name"`
	Race          string         `json:"race"`
	Element       string         `json:"element"`
	Star          int            `json:"star"`
	Class         string         `json:"class"` // normal | special
	Roles         []string       `json:"roles"`
	PrimaryRole   string         `json:"primary_role"`
	SecondaryRole string         `json:"secondary_role,omitempty"`
	Base          map[string]int `json:"base"`
	GrowthMilli   map[string]int `json:"growth_milli"`
	MPBase        int            `json:"mp_base"`
	MPGrowthMilli int            `json:"mp_growth_milli"`
	// Skills là Native Pool (P13): kỹ năng loài này được học; không tự cấp.
	Skills      []string `json:"skills"`
	CaptureRate float64  `json:"capture_rate"`
	Catchable   bool     `json:"catchable"`
	Description string   `json:"description,omitempty"`
	Evidence
}

// Effect là phần hiệu ứng của kỹ năng P13 (xác suất theo phần nghìn, tỉ lệ theo điểm cơ bản, công suất theo phần nghìn).
type Effect struct {
	Status        string `json:"status,omitempty"`
	ChancePM      int    `json:"chance_pm,omitempty"`
	Stat          string `json:"stat,omitempty"`
	AmountBP      int    `json:"amount_bp,omitempty"`
	PenetrationPM int    `json:"penetration_pm,omitempty"`
	Hits          int    `json:"hits,omitempty"`
	SelfBuff      string `json:"self_buff,omitempty"`
	Cleanse       string `json:"cleanse,omitempty"`
	CleanseOne    bool   `json:"cleanse_one,omitempty"`
	TickPowerPM   int    `json:"tick_power_pm,omitempty"`
	ShieldMAGPM   int    `json:"shield_mag_pm,omitempty"`
	ShieldHPPM    int    `json:"shield_hp_pm,omitempty"`
	HealMAGPM     int    `json:"heal_mag_pm,omitempty"`
	HealFlat      int    `json:"heal_flat,omitempty"`
	// Scale: "def" = sát thương tính theo Thủ thay vì Công/Phép (Thuẫn kích của pet thủ). Rỗng = theo kind.
	Scale string `json:"scale,omitempty"`
}

// Skill là kỹ năng P13 v7.1. Hành vi chi tiết theo id nằm ở internal/character/combat.go.
type Skill struct {
	ID               string   `json:"id"`
	Name             string   `json:"name"`
	Element          string   `json:"element"`
	Kind             string   `json:"kind"` // physical|magic|control|debuff|buff|heal|shield|cleanse|dispel|resource|revive
	Target           string   `json:"target"`
	MPCost           int      `json:"mp"`
	Cooldown         int      `json:"cooldown"`
	LearnLevel       int      `json:"learn_level"`
	Description      string   `json:"description"`
	Functions        []string `json:"functions"`
	Inheritance      []string `json:"inheritance"`
	PowerPM          int      `json:"power_pm"`
	Effect           Effect   `json:"effect"`
	RankPolicy       string   `json:"rank_policy"`
	Channel          string   `json:"channel"` // physical | magic | utility
	Shape            string   `json:"shape"`
	DamageMode       string   `json:"damage_mode"`
	ExclusiveSpecies string   `json:"exclusive_species,omitempty"`
	Evidence
}

// Status mô tả loại trạng thái để hiển thị; hành vi theo P13 §5 nằm trong code.
type Status struct {
	ID   string `json:"id"`
	Name string `json:"name"`
	Kind string `json:"kind"` // control | restraint | debuff | dot | buff | grace
	Evidence
}
type Race struct {
	ID        string `json:"id"`
	Name      string `json:"name"`
	Element   string `json:"element"`
	Status    string `json:"status"`
	Cleanse   string `json:"cleanse"`
	Specialty string `json:"specialty"`
	Evidence
}

// Portal là cổng trên map P01 (ADR-P01-01): vùng chữ nhật, điểm đến X/Y, khóa và điều kiện.
type Portal struct {
	ID       string       `json:"id"`
	Rect     world.Rect   `json:"rect"`
	To       string       `json:"to"`
	Arrive   *world.Point `json:"arrive,omitempty"`
	Locked   bool         `json:"locked,omitempty"`
	Requires string       `json:"requires,omitempty"`
	Redirect *Redirect    `json:"redirect,omitempty"`
}

// Redirect đổi đích cổng khi người chơi đã từng tới map IfVisited (vd Rừng Sâu → Quảng Trường sau lần đầu).
type Redirect struct {
	IfVisited string      `json:"if_visited"`
	To        string      `json:"to"`
	Arrive    world.Point `json:"arrive"`
}

// Pillar là trụ đá dịch chuyển; người chơi đứng kề trụ hoặc NPC vận hành để dùng.
type Pillar struct {
	X    int          `json:"x"`
	Y    int          `json:"y"`
	NPC  string       `json:"npc"`
	Dest []PillarDest `json:"dest"`
}
type PillarDest struct {
	Map      string       `json:"map"`
	Arrive   *world.Point `json:"arrive,omitempty"`
	Locked   bool         `json:"locked,omitempty"`
	MinLevel int          `json:"min_level,omitempty"`
}

// Pedestal là bệ triệu hồi ở Triệu Linh Điện; chọn bệ để nhận pet khởi đầu (P01 §7 câu 1).
type Pedestal struct {
	Index   int    `json:"index"`
	X       int    `json:"x"`
	Y       int    `json:"y"`
	Starter string `json:"starter"`
	Species string `json:"species"`
	// Display là thần thú 5★ trưng bày trên bệ (chỉ hiển thị phía client; nhận được pet 1★ Species).
	Display string `json:"display,omitempty"`
}

// NPCPlace là vị trí NPC trong file map; map là nguồn chuẩn cho vị trí.
type NPCPlace struct {
	ID   string `json:"id"`
	X    int    `json:"x"`
	Y    int    `json:"y"`
	Face string `json:"face,omitempty"`
}

// SpawnZone là vùng quái theo kế hoạch P12; điểm quái cụ thể nằm ở WildSpawns.
type SpawnZone struct {
	ID       string     `json:"id"`
	Rect     world.Rect `json:"rect"`
	Species  []string   `json:"species"`
	MaxAlive int        `json:"max_alive"`
	RespawnS int        `json:"respawn_s"`
	// P15-D02: bãi quái có cấp cố định (một loài, quái trong bãi cấp Level…Level+Spread, Spread ≤ 2).
	// 0 = bãi cũ chưa gán cấp: cấp quái theo dải map như trước.
	Level  int `json:"level,omitempty"`
	Spread int `json:"spread,omitempty"`
	// P15-D08: vai bãi — "" thường, "guard" quái gác tầng, "secret" mật thất; hệ số trong rules.zone_roles.
	Role string `json:"role,omitempty"`
}

type Map struct {
	ID            string            `json:"id"`
	Name          string            `json:"name"`
	Kind          string            `json:"kind"`
	Theme         string            `json:"theme,omitempty"`
	Level         []int             `json:"level"`
	Width         int               `json:"width"`
	Height        int               `json:"height"`
	SpawnDefault  world.Point       `json:"spawn_default"`
	RespawnTo     string            `json:"respawn_to"`
	Portals       []Portal          `json:"portals"`
	Pillar        *Pillar           `json:"pillar,omitempty"`
	Pedestals     []Pedestal        `json:"pedestals,omitempty"`
	NPCPlaces     []NPCPlace        `json:"npcs"`
	SpawnZones    []SpawnZone       `json:"spawn_zones"`
	WildSpawns    []WildSpawn       `json:"wild_spawns"`
	Walk          string            `json:"walk"`
	Layout        []string          `json:"layout,omitempty"`
	Facades       map[string]string `json:"facades,omitempty"`
	Backdrop      *string           `json:"backdrop"`
	Spawns        []string          `json:"spawns"`
	MinLevel      int               `json:"min_level"`
	ArenaRequired int               `json:"arena_required"`
	// EncounterWeights: trọng số số quái mỗi trận hoang của riêng map này (rỗng = rules.encounter_weights).
	EncounterWeights []int `json:"encounter_weights,omitempty"`
	Evidence
	grid *world.Grid
}

// Grid trả lưới đi được đã kiểm (nạp lúc Load).
func (m Map) Grid() *world.Grid { return m.grid }

// LevelRange trả khoảng cấp quái; map không có quái trả (1, 1).
func (m Map) LevelRange() (int, int) {
	if len(m.Level) == 2 && m.Level[0] >= 1 && m.Level[1] >= m.Level[0] {
		return m.Level[0], m.Level[1]
	}
	return 1, 1
}

// Zone trả bãi quái theo id (nil nếu không có).
func (m Map) Zone(id string) *SpawnZone {
	for i := range m.SpawnZones {
		if m.SpawnZones[i].ID == id {
			return &m.SpawnZones[i]
		}
	}
	return nil
}

// ValidateZones (P15-D02): bãi có cấp phải một loài, cấp nằm trong dải map, chênh trong bãi ≤ 2 cấp, mọi điểm
// quái của bãi đúng loài đó.
func (m Map) ValidateZones() error {
	lo, hi := m.LevelRange()
	for _, z := range m.SpawnZones {
		if z.Level == 0 && z.Spread == 0 {
			continue
		}
		if len(z.Species) != 1 {
			return fmt.Errorf("map %s/%s: bãi có cấp phải đúng một loài", m.ID, z.ID)
		}
		if z.Spread < 0 || z.Spread > 2 || z.Level < lo || z.Level+z.Spread > hi {
			return fmt.Errorf("map %s/%s: cấp %d+%d ngoài dải map %d–%d hoặc chênh > 2", m.ID, z.ID, z.Level, z.Spread, lo, hi)
		}
		for _, w := range m.WildSpawns {
			if w.Zone == z.ID && w.SpeciesID != z.Species[0] {
				return fmt.Errorf("map %s/%s: điểm %s khác loài của bãi", m.ID, z.ID, w.ID)
			}
		}
	}
	return nil
}

// Stable per-map contact positions are shared by the renderer and encounter validation.
// P01: sinh từ spawn_zones bởi tools/p01/build_maps.py, không phải dữ liệu lịch sử.
type WildSpawn struct {
	ID        string `json:"id"`
	Zone      string `json:"zone,omitempty"`
	SpeciesID string `json:"species_id"`
	X         int    `json:"x"`
	Y         int    `json:"y"`
	RespawnS  int    `json:"respawn_s,omitempty"`
}
type NPC struct {
	ID       string   `json:"id"`
	Name     string   `json:"name"`
	MapID    string   `json:"map_id"`
	X        int      `json:"x"`
	Y        int      `json:"y"`
	Face     string   `json:"face,omitempty"`
	Roles    []string `json:"roles"`
	Dialogue string   `json:"dialogue,omitempty"`
	// Lines: câu thoại thêm, đổi theo tiến độ (số nhiệm vụ đã xong) để NPC không lặp một câu mãi.
	Lines []string `json:"lines,omitempty"`
	Evidence
}
type Item struct {
	ID    string `json:"id"`
	Name  string `json:"name"`
	Kind  string `json:"kind"`
	Price int    `json:"price"`
	Power int    `json:"power"`
	Evidence
	// P19 catalog v2 (tùy chọn trong file; normalizeItems điền mặc định theo kind).
	Schema      int      `json:"schema,omitempty"`
	Description string   `json:"description,omitempty"`
	Icon        string   `json:"icon,omitempty"`
	Rarity      int      `json:"rarity,omitempty"`
	StackLimit  int      `json:"stack_limit,omitempty"`
	Binding     string   `json:"binding,omitempty"`
	SellPrice   *int     `json:"sell_price,omitempty"`
	Discardable *bool    `json:"discardable,omitempty"`
	Use         *ItemUse `json:"use,omitempty"`
	Sources     []string `json:"sources,omitempty"`
	Ref         *ItemRef `json:"ref,omitempty"`
	// Capture: luật phù bắt (P19e); chỉ cho kind capture.
	Capture *CaptureSpec `json:"capture,omitempty"`
}
type Quest struct {
	ID          string         `json:"id"`
	Name        string         `json:"name"`
	Description string         `json:"description"`
	Kind        string         `json:"kind"`
	Target      string         `json:"target"`
	Count       int            `json:"count"`
	Gold        int            `json:"gold"`
	XP          int            `json:"xp"`
	Items       map[string]int `json:"items"`
	// GiftSkill: "starter_attack" = khi nhận nhiệm vụ, pet đang theo được tặng một đòn tấn công cấp 1 của loài (hoặc Cường kích).
	GiftSkill string `json:"gift_skill,omitempty"`
	// Requires: nhiệm vụ phải hoàn thành (đã nhận thưởng) trước khi nhận nhiệm vụ này (chuỗi Đợt A).
	Requires string `json:"requires,omitempty"`
	// Giver: NPC giao nhiệm vụ; nhận phải đứng gần NPC này (báo cáo ở NPC nhiệm vụ nào cũng được).
	Giver string `json:"giver,omitempty"`
	// WildPack: số quái mỗi trận hoang tới khi đạt mục tiêu nhiệm vụ này, kể cả lúc chưa nhận (0 = theo encounter_weights).
	// Dùng cho nhiệm vụ dạy đánh: người mới gặp một quái, không bị cả đàn làm khó.
	WildPack int `json:"wild_pack,omitempty"`
	// MinLevel: cấp nhân vật tối thiểu để nhận (0 = không cần).
	MinLevel int `json:"min_level,omitempty"`
	// MinGardenLevel: cấp vườn tối thiểu để nhận (0 = không cần). Dùng cho quest dạy nâng chậu (kind garden_pot_upgrade).
	MinGardenLevel int `json:"min_garden_level,omitempty"`
	// TargetStar: với pet_breed, chỉ tính con đúng sao này (0 = mọi sao).
	TargetStar int `json:"target_star,omitempty"`
	// GiftBlueprint: thưởng một bản vẽ chọn lúc nhận thưởng (P20-S05).
	GiftBlueprint *BlueprintGift `json:"gift_blueprint,omitempty"`
	// GiftPet: khi nhận nhiệm vụ, tặng một linh thú 1★ hợp với linh thú khởi đầu (rules.starter_partners) ở cấp này, để
	// lần dung hợp đầu có sẵn con thứ hai (P04, owner 2026-12-24).
	GiftPet *PetGift `json:"gift_pet,omitempty"`
	// Say: câu của NPC theo tình trạng nhiệm vụ; thiếu câu nào thì dùng lời chào thường.
	Say *QuestSay `json:"say,omitempty"`
	// Story: các bước truyện (P17), chỉ với Kind "story"; khai báo ở data/story/quests.json.
	Story *Story `json:"story,omitempty"`
	Evidence
}

// BlueprintGift: bản vẽ Star★. By "starter" = theo nhánh pet khởi đầu (rules.starter_branches); "random" = loài bất kỳ.
// Cả hai ưu tiên loài nhân vật chưa học.
type BlueprintGift struct {
	Star int    `json:"star"`
	By   string `json:"by"`
}

// PetGift: linh thú tặng theo pet khởi đầu, ở cấp Level.
type PetGift struct {
	Level int `json:"level"`
}

// QuestSay: câu của người giao. Active = đang làm dở, Done = làm xong tới báo cáo, After = sau khi đã nhận thưởng.
// Met là câu của người được nhờ gặp (talk_npc), hoặc của NPC nhiệm vụ ở map phải tới (reach_map).
type QuestSay struct {
	Active string `json:"active,omitempty"`
	Met    string `json:"met,omitempty"`
	Done   string `json:"done,omitempty"`
	After  string `json:"after,omitempty"`
}

// StarterPartner: bạn ghép đầu tiên của một pet khởi đầu, kèm kỹ năng đã học sẵn.
type StarterPartner struct {
	Species string   `json:"species"`
	Skills  []string `json:"skills"`
}

type Rules struct {
	ID            string `json:"id"`
	AppraisalCost int    `json:"appraisal_cost"`
	HealCost      int    `json:"heal_cost"`
	// SkillSlots: số kỹ năng hiện tại tối đa (P13-D02 = 6). Đòn thường không chiếm ô.
	SkillSlots         int     `json:"skill_slots"`
	CaptureHPScale     float64 `json:"capture_hp_scale"`
	CaptureStatusBonus float64 `json:"capture_status_bonus"`
	CaptureCap         float64 `json:"capture_cap"`
	XPPerLevel         int     `json:"xp_per_level"`
	BattleXP           int     `json:"battle_xp"`
	// BattleXPRamp: EXP mỗi quái giảm dần theo cấp quái — đủ 100% tới cấp From, còn Pct% từ cấp To (rỗng = luôn 100%).
	BattleXPRamp XPRamp `json:"battle_xp_ramp"`
	// WinMPBP: MP hồi cho pet ra trận sau trận thắng (điểm cơ bản MP tối đa, 1000 = 10%).
	WinMPBP    int `json:"win_mp_bp"`
	BattleGold int `json:"battle_gold"`
	// P02-D06: vàng mỗi quái = BattleGoldBase + BattleGoldPerLevel × cấp quái (cả hai 0 = dùng BattleGold cố định, dữ liệu cũ).
	BattleGoldBase     int `json:"battle_gold_base"`
	BattleGoldPerLevel int `json:"battle_gold_per_level"`
	// PackReward[i]: hệ số thưởng cả trận khi encounter có i+1 quái, áp lên thưởng trung bình một quái
	// (rỗng/thiếu = nhân đủ số quái như trước P02).
	PackReward []float64 `json:"pack_reward"`
	// P02-D09 Phòng thủ: phần sát thương trực tiếp giữ lại (điểm cơ bản, 5000 = 50%) và MP hồi (điểm cơ bản MP tối đa).
	DefendDamageBP int `json:"defend_damage_bp"`
	DefendMPBP     int `json:"defend_mp_bp"`
	// LevelCaps[star-1]: cấp tối đa theo Sao (P11: 60/70/80/90/100, chưa tính Plus).
	LevelCaps     []int `json:"level_caps"`
	BattleTurnCap int   `json:"battle_turn_cap"`
	// EncounterWeights[i] = trọng số encounter hoang có i+1 quái cùng loài (rỗng = luôn 1 quái, tương thích dữ liệu cũ).
	EncounterWeights []int `json:"encounter_weights"`
	// PackScale[i] = hệ số HP và sát thương của mỗi quái khi encounter có i+1 quái (rỗng/thiếu = 1).
	// Lớp điều chỉnh encounter áp sau chỉ số nội tại (P11 §7); nợ cân bằng cho P15.
	PackScale []float64 `json:"pack_scale"`
	// WildScale nhân HP và sát thương mọi quái hoang (0 = 1).
	WildScale           float64  `json:"wild_scale"`
	Elements            []string `json:"elements"`
	MovementAllowedKeys []string `json:"movement_allowed_keys"`
	// P19: túi theo ô (mặc định/tối đa), tỉ lệ bán lại NPC (% giá tham chiếu).
	BagSlotsBase int `json:"bag_slots_base"`
	BagSlotsMax  int `json:"bag_slots_max"`
	// P03: kho linh thú (pet chưa thả, không chờ thư). 0 = không giới hạn (catalog cũ).
	PetStorageBase int `json:"pet_storage_base"`
	PetStorageMax  int `json:"pet_storage_max"`
	SellRatioPct int `json:"sell_ratio_pct"`
	// MailboxSoftCap: số thư chưa nhận tối đa cho thư không bắt buộc (đồ rơi); thư trả đồ/pet/quà luôn nhận.
	MailboxSoftCap int `json:"mailbox_soft_cap"`
	// EffectMaxMS: trần tổng thời gian còn lại của một hiệu ứng chia/nhân EXP (P19c).
	EffectMaxMS int64 `json:"effect_max_ms"`
	// P15-D01: EXP lên cấp kế need(L) = round(A × L^P) theo bậc loài: 0–4 = 1★…5★ thường, 5 = 5★ đặc biệt
	// (4★ đặc biệt dùng bậc của 4★). Rỗng = công thức cũ xp_per_level × L.
	XPCurve []XPTier `json:"xp_curve"`
	// TrainerXPCurve: đường cong trainer (P15-D04). Rỗng = như pet bậc 0.
	TrainerXPCurve *XPTier `json:"trainer_xp_curve,omitempty"`
	// P15-D05: cấp quái tối đa (tầng cuối/mật thất Lv200); quái không bị trần cấp theo sao của loài. 0 = 200.
	MonsterLevelCap int `json:"monster_level_cap,omitempty"`
	// TrainerLevelCap: cấp trainer tối đa (P15-D05). 0 = cấp tối đa của 5★.
	TrainerLevelCap int `json:"trainer_level_cap"`
	// ZoneRoles (P15-D08): hệ số theo vai bãi — EXP/vàng (phần trăm), sức quái (thay wild_scale), số quái cố định.
	ZoneRoles map[string]ZoneRole `json:"zone_roles,omitempty"`
	// CaptureMaxStar: chỉ bắt được linh thú hoang tới sao này (owner 2026-12-25: 1). Sao cao hơn phải dung hợp. 0 = không giới hạn.
	CaptureMaxStar int `json:"capture_max_star"`
	// Endgame: quái mạnh dần ở dải cấp cao để người chơi cần linh thú 4★ (owner 2026-12-25).
	Endgame EndgameRamp `json:"endgame"`
	// LevelGap: quái hơn linh thú ra trận quá nhiều cấp thì đánh đau hơn.
	LevelGap LevelGap `json:"level_gap"`
	// XPLevelDiff (P15-D03): EXP mỗi quái nhân theo chênh cấp quái − pet của từng pet nhận EXP.
	XPLevelDiff XPLevelDiff `json:"xp_level_diff"`
	// Fusion (P16): số của ba kiểu ghép.
	Fusion Fusion `json:"fusion"`
	// StarterBranches (P20-D06): pet khởi đầu → sao → loài của bản vẽ nhiệm vụ tặng.
	StarterBranches map[string]map[int]string `json:"starter_branches"`
	// StarterPartners (P04): pet khởi đầu → linh thú 1★ tặng ở nhiệm vụ dung hợp đầu.
	StarterPartners map[string]StarterPartner `json:"starter_partners"`
	Evidence
}

// XPTier: tham số đường cong EXP một bậc.
type XPTier struct {
	A float64 `json:"a"`
	P float64 `json:"p"`
}

// XPLevelDiff: chênh |cấp quái − cấp pet| ≤ FullWithin → 100%; mỗi cấp xa hơn trừ StepPct%; quá ZeroBeyond → 0.
// Tất cả 0 = không áp (100%).
type XPLevelDiff struct {
	FullWithin int `json:"full_within"`
	StepPct    int `json:"step_pct"`
	ZeroBeyond int `json:"zero_beyond"`
}

// CanCapture: loài này bắt được ngoài hoang hay không. `catchable` là theo loài (thần thú thì không), trần sao là luật chung.
func (c *Catalog) CanCapture(species string) bool {
	sp, ok := c.Species[species]
	return ok && sp.Catchable && (c.Rules.CaptureMaxStar == 0 || sp.Star <= c.Rules.CaptureMaxStar)
}

// EndgameRamp: hệ số nhân HP và sức đánh của quái, tăng đều từ 1 ở cấp From tới Wild (quái gác: Guard) ở cấp To.
// Trận dài hơn nên EXP cũng tăng đều từ 100% ở From tới XPPct ở XPTo. Tất cả 0 = không áp.
type EndgameRamp struct {
	From  int     `json:"from"`
	To    int     `json:"to"`
	Wild  float64 `json:"wild"`
	Guard float64 `json:"guard"`
	XPTo  int     `json:"xp_to"`
	XPPct int     `json:"xp_pct"`
}

func rampAt(level, from, to int) float64 {
	return max(0, min(1, float64(level-from)/float64(to-from)))
}

// Scale: hệ số sức của quái cấp level ở bãi có vai role.
func (g EndgameRamp) Scale(level int, role string) float64 {
	if g.To <= g.From {
		return 1
	}
	top := g.Wild
	if role == "guard" {
		top = g.Guard
	}
	return 1 + (top-1)*rampAt(level, g.From, g.To)
}

// XP: phần trăm EXP của quái cấp level.
func (g EndgameRamp) XP(level int) float64 {
	if g.XPTo <= g.From {
		return 100
	}
	return 100 + float64(g.XPPct-100)*rampAt(level, g.From, g.XPTo)
}

func (g EndgameRamp) valid() bool {
	return g == EndgameRamp{} || g.From >= 1 && g.To > g.From && g.Wild >= 1 && g.Wild <= 10 && g.Guard >= 1 && g.Guard <= 10 &&
		g.XPTo > g.From && g.XPPct >= 100 && g.XPPct <= 1000
}

// LevelGap: quái hơn linh thú tới Free cấp thì không đổi; mỗi cấp xa hơn cộng DamagePct% sức đánh.
type LevelGap struct {
	Free      int `json:"free"`
	DamagePct int `json:"damage_pct"`
}

// Pct: phần trăm sức đánh cộng thêm của quái cấp foe trước linh thú cấp pet.
func (g LevelGap) Pct(foe, pet int) int {
	return max(0, foe-pet-g.Free) * g.DamagePct
}

// XPRamp: xem Rules.BattleXPRamp.
type XPRamp struct {
	From int `json:"from"`
	To   int `json:"to"`
	Pct  int `json:"pct"`
}

// MonsterXP: EXP gốc một quái cấp L (chưa tính chênh cấp, số quái, vai bãi).
func (r Rules) MonsterXP(level int) int {
	level = max(1, level)
	xp := r.BattleXP * level
	x := r.BattleXPRamp
	pct := 100.0
	if x.Pct > 0 && level > x.From {
		pct = float64(x.Pct)
		if level < x.To {
			pct = 100 - (100-pct)*float64(level-x.From)/float64(x.To-x.From)
		}
	}
	return int(math.Round(float64(xp) * pct / 100 * r.Endgame.XP(level) / 100))
}

// XPTierOf: bậc đường cong EXP của một loài (P15-D01).
func XPTierOf(star int, class string) int {
	t := max(0, min(4, star-1))
	if class == "special" && star >= 5 {
		t = 5
	}
	return t
}

// XPNeed: EXP cần để lên từ cấp L ở bậc tier.
func (r Rules) XPNeed(tier, level int) int {
	if len(r.XPCurve) == 0 {
		return max(1, level*r.XPPerLevel)
	}
	t := r.XPCurve[max(0, min(len(r.XPCurve)-1, tier))]
	return xpNeed(t, level)
}

// TrainerXPNeed: EXP cần để trainer lên từ cấp L.
func (r Rules) TrainerXPNeed(level int) int {
	if r.TrainerXPCurve != nil {
		return xpNeed(*r.TrainerXPCurve, level)
	}
	return r.XPNeed(0, level)
}

// TrainerCap: cấp trainer tối đa.
// ZoneRole: thưởng và sức của một vai bãi (P15-D08). Scale 0 = dùng wild_scale; Pack 0 = encounter thường.
type ZoneRole struct {
	XPPct   int     `json:"xp_pct"`
	GoldPct int     `json:"gold_pct"`
	Scale   float64 `json:"scale"`
	Pack    int     `json:"pack"`
}

// MonsterCap: cấp quái tối đa (P15-D05), mặc định 200.
func (r Rules) MonsterCap() int {
	if r.MonsterLevelCap > 0 {
		return r.MonsterLevelCap
	}
	return 200
}

func (r Rules) TrainerCap() int {
	if r.TrainerLevelCap > 0 {
		return r.TrainerLevelCap
	}
	return r.LevelCap(5)
}

func xpNeed(t XPTier, level int) int {
	return max(1, int(math.Round(t.A*math.Pow(float64(max(1, level)), t.P))))
}

// XPDiffPct: phần trăm EXP theo chênh cấp d = cấp quái − cấp pet (P15-D03).
func (r Rules) XPDiffPct(d int) int {
	c := r.XPLevelDiff
	if c.FullWithin == 0 && c.StepPct == 0 && c.ZeroBeyond == 0 {
		return 100
	}
	ad := max(d, -d)
	if ad <= c.FullWithin {
		return 100
	}
	if ad > c.ZeroBeyond {
		return 0
	}
	return max(0, 100-c.StepPct*(ad-c.FullWithin))
}

// LevelCap trả cấp tối đa của một loài theo Sao.
func (r Rules) LevelCap(star int) int {
	if star >= 1 && star <= len(r.LevelCaps) {
		return r.LevelCaps[star-1]
	}
	return 60
}

type Catalog struct {
	Species  map[string]Species `json:"species"`
	Skills   map[string]Skill   `json:"skills"`
	Statuses map[string]Status  `json:"statuses"`
	Races    map[string]Race    `json:"races"`
	Maps     map[string]Map     `json:"maps"`
	NPCs     map[string]NPC     `json:"npcs"`
	Items    map[string]Item    `json:"items"`
	// Shops: quầy theo NPC + quầy Tinh Thạch (P19, data/shops/shops.json).
	Shops map[string]Shop `json:"shops"`
	// Mốc Tinh Thạch và quà event (P19b); không gửi cho client.
	Milestones map[string]Milestone `json:"-"`
	Events     map[string]Event     `json:"-"`
	// Drops: bảng rơi theo map/loài (P19c); không gửi cho client.
	Drops   Drops             `json:"-"`
	Quests  map[string]Quest  `json:"quests"`
	// StoryScenes: cảnh thoại của cốt truyện (P17), rỗng khi truyện tắt.
	StoryScenes map[string]StoryScene `json:"story_scenes,omitempty"`
	Rules   Rules             `json:"rules"`
	// Garden: Căn Mạch Linh Viên (data/garden); nil nếu chưa có dữ liệu.
	Garden *Garden `json:"garden,omitempty"`
	// Gear: trang bị pet (P14, data/gear/gear.json); nil = chưa mở.
	Gear *Gear `json:"gear,omitempty"`
	// World: dải cấp toàn thế giới (P15 S03, data/world/levels.json); nil = chưa có. Không gửi cho client.
	World *WorldLevels `json:"-"`
	// Towers: tháp nhiều tầng đã sinh (P01-B4), theo id map tháp.
	Towers map[string]TowerInfo `json:"towers,omitempty"`
	// BlueprintMaps: sao → map đang rơi bản vẽ sao đó, map cấp thấp trước (P20-S04, suy từ Drops; không kèm tỉ lệ).
	BlueprintMaps map[int][]string `json:"blueprint_maps"`
	// SpecialRecipes: các cặp ghép ra thần thú (P16, 28 cặp P13 v7).
	SpecialRecipes []SpecialRecipe `json:"special_recipes"`
	// LegacySpecies ánh xạ id loài trước P11 sang id chuẩn (tùy chọn, chỉ để chuyển save cũ).
	LegacySpecies map[string]string `json:"-"`
	// BannedWords: từ bị che trong chat và tên hiện cho người khác (data/social/banned_words.json); không gửi cho client.
	BannedWords []string `json:"-"`
}

func read(root fs.FS, name string, out any) error {
	b, e := fs.ReadFile(root, name)
	if e != nil {
		return e
	}
	if e = json.Unmarshal(b, out); e != nil {
		return fmt.Errorf("%s: %w", name, e)
	}
	return nil
}

// Load đọc catalog từ thư mục data trên đĩa.
func Load(root string) (*Catalog, error) { return LoadFS(os.DirFS(root)) }

// LoadFS đọc catalog từ một fs.FS (đĩa hoặc go:embed, dùng cho bản wasm demo).
func LoadFS(root fs.FS) (*Catalog, error) {
	c := &Catalog{}
	for _, v := range []struct {
		p string
		v any
	}{{"pets/species.json", &c.Species}, {"skills/skills.json", &c.Skills}, {"skills/statuses.json", &c.Statuses}, {"pets/races.json", &c.Races}, {"npcs/npcs.json", &c.NPCs}, {"items/items.json", &c.Items}, {"quests/quests.json", &c.Quests}, {"balance/rules.json", &c.Rules}, {"shops/shops.json", &c.Shops}, {"milestones/milestones.json", &c.Milestones}, {"events/events.json", &c.Events}, {"drops/drops.json", &c.Drops}} {
		if e := read(root, v.p, v.v); e != nil {
			return nil, e
		}
	}
	if b, err := fs.ReadFile(root, "pets/legacy_species.json"); err == nil {
		if err := json.Unmarshal(b, &c.LegacySpecies); err != nil {
			return nil, fmt.Errorf("pets/legacy_species.json: %w", err)
		}
	}
	if b, err := fs.ReadFile(root, "social/banned_words.json"); err == nil {
		var f struct {
			Words []string `json:"words"`
		}
		if err := json.Unmarshal(b, &f); err != nil {
			return nil, fmt.Errorf("social/banned_words.json: %w", err)
		}
		c.BannedWords = f.Words
	}
	if err := c.loadMaps(root); err != nil {
		return nil, err
	}
	if err := c.loadGarden(root); err != nil {
		return nil, err
	}
	if err := c.loadGear(root); err != nil {
		return nil, err
	}
	if err := c.loadWorldLevels(root); err != nil {
		return nil, err
	}
	if err := c.expandTowers(root); err != nil {
		return nil, err
	}
	if err := c.loadSpecialRecipes(root); err != nil {
		return nil, err
	}
	if err := c.loadStory(root); err != nil {
		return nil, err
	}
	if err := c.Rules.buildFusion(); err != nil {
		return nil, err
	}
	c.normalizeItems()
	c.BlueprintMaps = c.blueprintMaps()
	return c, c.Validate()
}

// loadMaps đọc mọi map P01 trong maps/p01/*.json (ADR-P01-01), dựng lưới đi được và
// gắn vị trí NPC từ map vào danh mục NPC (map là nguồn chuẩn cho vị trí).
func (c *Catalog) loadMaps(root fs.FS) error {
	files, err := fs.Glob(root, "maps/p01/*.json")
	if err != nil {
		return err
	}
	if len(files) == 0 {
		return fmt.Errorf("không có map nào trong maps/p01")
	}
	sort.Strings(files)
	c.Maps = map[string]Map{}
	for _, f := range files {
		var m Map
		if err := read(root, f, &m); err != nil {
			return err
		}
		if want := path.Base(f); want != m.ID+".json" {
			return fmt.Errorf("%s: id %q không khớp tên file", f, m.ID)
		}
		if m.grid, err = world.ParseWalk(m.Walk, m.Width, m.Height); err != nil {
			return fmt.Errorf("map %s: %w", m.ID, err)
		}
		// level là cấp quái khuyến nghị (P12), không phải điều kiện vào map.
		seen := map[string]bool{}
		m.Spawns = []string{}
		for _, z := range m.SpawnZones {
			for _, s := range z.Species {
				if !seen[s] {
					seen[s] = true
					m.Spawns = append(m.Spawns, s)
				}
			}
		}
		if m.WildSpawns == nil {
			m.WildSpawns = []WildSpawn{}
		}
		if _, dup := c.Maps[m.ID]; dup {
			return fmt.Errorf("map %s bị trùng", m.ID)
		}
		c.Maps[m.ID] = m
		for _, p := range m.NPCPlaces {
			n, ok := c.NPCs[p.ID]
			if !ok {
				return fmt.Errorf("map %s đặt NPC %s không có trong npcs.json", m.ID, p.ID)
			}
			if n.MapID != "" && n.MapID != m.ID {
				return fmt.Errorf("NPC %s thuộc map %s nhưng được đặt ở %s", p.ID, n.MapID, m.ID)
			}
			n.MapID, n.X, n.Y, n.Face = m.ID, p.X, p.Y, p.Face
			c.NPCs[p.ID] = n
		}
	}
	return nil
}

func (c *Catalog) Validate() error {
	if len(c.Species) == 0 || len(c.Maps) == 0 || c.Rules.SkillSlots < 1 || len(c.Rules.LevelCaps) != 5 || c.Rules.XPPerLevel <= 0 || c.Rules.BattleTurnCap < 1 || len(c.Rules.Elements) == 0 || len(c.Rules.MovementAllowedKeys) == 0 {
		return fmt.Errorf("invalid catalog/rules")
	}
	elementSeen := map[string]bool{}
	for _, e := range c.Rules.Elements {
		if e == "" || elementSeen[e] {
			return fmt.Errorf("invalid element list")
		}
		elementSeen[e] = true
	}
	for id, s := range c.Species {
		if id != s.ID || s.Star < 1 || s.Star > 5 || s.Confidence == "" {
			return fmt.Errorf("invalid species %s", id)
		}
		if _, ok := c.Races[s.Race]; !ok {
			return fmt.Errorf("unknown race %s", s.Race)
		}
		if !elementSeen[s.Element] {
			return fmt.Errorf("species %s uses unknown element %s", id, s.Element)
		}
		if s.Class != "normal" && s.Class != "special" {
			return fmt.Errorf("species %s has invalid class %q", id, s.Class)
		}
		for _, k := range s.Skills {
			if _, ok := c.Skills[k]; !ok {
				return fmt.Errorf("unknown skill %s", k)
			}
		}
	}
	for id, s := range c.Skills {
		if id != s.ID || s.MPCost < 0 || s.Cooldown < 0 || s.PowerPM < 0 || s.LearnLevel < 1 {
			return fmt.Errorf("invalid skill %s", id)
		}
		if st := s.Effect.Status; st != "" {
			if _, ok := c.Statuses[st]; !ok {
				return fmt.Errorf("skill %s uses unknown status %s", id, st)
			}
		}
		if cl := s.Effect.Cleanse; cl != "" {
			if _, ok := c.Statuses[cl]; !ok {
				return fmt.Errorf("skill %s cleanses unknown status %s", id, cl)
			}
		}
		if s.ExclusiveSpecies != "" {
			if _, ok := c.Species[s.ExclusiveSpecies]; !ok {
				return fmt.Errorf("skill %s exclusive to unknown species %s", id, s.ExclusiveSpecies)
			}
		}
	}
	for starter, branch := range c.Rules.StarterBranches {
		for star, id := range branch {
			if s, ok := c.Species[id]; !ok || s.Star != star || s.Class != "normal" || s.Race != c.Species[starter].Race {
				return fmt.Errorf("rules.starter_branches[%s][%d]: %q phải là loài thường %d★ cùng tộc", starter, star, id, star)
			}
		}
	}
	for id, m := range c.Maps {
		if err := c.validateMap(id, m); err != nil {
			return err
		}
	}
	for _, n := range c.NPCs {
		if _, ok := c.Maps[n.MapID]; !ok {
			return fmt.Errorf("NPC %s chưa được đặt lên map nào", n.ID)
		}
	}
	if err := c.validateGarden(); err != nil {
		return err
	}
	return c.validateEffects()
}

func contains(values []string, value string) bool {
	for _, v := range values {
		if v == value {
			return true
		}
	}
	return false
}
func (c *Catalog) validateEffects() error {
	r := c.Rules
	if r.CaptureCap <= 0 || r.CaptureCap > 1 {
		return fmt.Errorf("invalid balance ranges")
	}
	if n := len(r.XPCurve); n != 0 && n != 6 {
		return fmt.Errorf("rules.xp_curve cần đúng 6 bậc (1★…5★ thường, 5★ đặc biệt), có %d", n)
	}
	for i, t := range r.XPCurve {
		if t.A <= 0 || t.P < 1 || t.P > 4 {
			return fmt.Errorf("rules.xp_curve[%d] không hợp lệ: a=%v p=%v", i, t.A, t.P)
		}
	}
	if x := r.BattleXPRamp; x != (XPRamp{}) && (x.From < 1 || x.To <= x.From || x.Pct < 1 || x.Pct > 100) {
		return fmt.Errorf("rules.battle_xp_ramp không hợp lệ")
	}
	if r.CaptureMaxStar < 0 || r.CaptureMaxStar > 5 {
		return fmt.Errorf("rules.capture_max_star %d ngoài 0–5", r.CaptureMaxStar)
	}
	if !r.Endgame.valid() {
		return fmt.Errorf("rules.endgame không hợp lệ: %+v", r.Endgame)
	}
	if r.LevelGap.Free < 0 || r.LevelGap.DamagePct < 0 || r.LevelGap.DamagePct > 100 {
		return fmt.Errorf("rules.level_gap không hợp lệ: %+v", r.LevelGap)
	}
	if r.WinMPBP < 0 || r.WinMPBP > 10000 {
		return fmt.Errorf("rules.win_mp_bp không hợp lệ")
	}
	if d := r.XPLevelDiff; d.FullWithin < 0 || d.StepPct < 0 || d.ZeroBeyond < d.FullWithin {
		return fmt.Errorf("rules.xp_level_diff không hợp lệ")
	}
	for i := 1; i < len(r.LevelCaps); i++ {
		if r.LevelCaps[i] < r.LevelCaps[i-1] {
			return fmt.Errorf("level_caps must not decrease")
		}
	}
	kinds := []string{"physical", "magic", "control", "debuff", "buff", "heal", "shield", "cleanse", "dispel", "resource", "revive"}
	targets := []string{"enemy_one", "enemy_all", "self", "ally_one", "ally_all", "ally_other", "ally_fainted"}
	for id, s := range c.Skills {
		if !contains(kinds, s.Kind) || !contains(targets, s.Target) || !contains([]string{"physical", "magic", "utility"}, s.Channel) || s.Confidence == "" {
			return fmt.Errorf("invalid skill effect %s", id)
		}
		if s.Effect.Scale != "" && s.Effect.Scale != "def" {
			return fmt.Errorf("skill %s: effect.scale không hợp lệ", id)
		}
	}
	for id, s := range c.Statuses {
		if id != s.ID || s.Name == "" {
			return fmt.Errorf("invalid status %s", id)
		}
	}
	for id, q := range c.Quests {
		if id != q.ID || q.Count < 1 || q.Gold < 0 || q.XP < 0 {
			return fmt.Errorf("invalid quest %s", id)
		}
		for item, n := range q.Items {
			if _, ok := c.Items[item]; !ok || n < 1 {
				return fmt.Errorf("invalid quest reward %s", item)
			}
		}
		if g := q.GiftBlueprint; g != nil && (g.Star < 1 || g.Star > 4 || (g.By != "starter" && g.By != "random")) {
			return fmt.Errorf("quest %s: gift_blueprint chỉ 1★–4★, by starter|random (5★ không có trong nhiệm vụ)", id)
		}
		if g := q.GiftPet; g != nil {
			if err := c.validatePetGift(q, g); err != nil {
				return err
			}
		}
		if q.MinLevel < 0 || q.TargetStar < 0 || q.TargetStar > 5 || q.MinGardenLevel < 0 {
			return fmt.Errorf("quest %s: min_level/target_star/min_garden_level không hợp lệ", id)
		}
		if q.Kind == "pet_capture" && q.Target != "" && !c.CanCapture(q.Target) {
			return fmt.Errorf("quest %s bắt %s nhưng loài này không bắt được", id, q.Target)
		}
		if q.Requires != "" {
			if _, ok := c.Quests[q.Requires]; !ok || q.Requires == id {
				return fmt.Errorf("quest %s requires unknown quest %s", id, q.Requires)
			}
		}
		if q.Giver != "" {
			if n, ok := c.NPCs[q.Giver]; !ok || !contains(n.Roles, "quest") {
				return fmt.Errorf("quest %s giver %s is not a quest NPC", id, q.Giver)
			}
		}
	}
	if err := c.validateStory(); err != nil {
		return err
	}
	if err := c.validateItems(); err != nil {
		return err
	}
	if err := c.validateGear(); err != nil {
		return err
	}
	if err := c.validateFusion(); err != nil {
		return err
	}
	if err := c.validateEventsAndMilestones(); err != nil {
		return err
	}
	if err := c.validateDrops(); err != nil {
		return err
	}
	for id, sp := range c.Species {
		for _, k := range []string{"hp", "atk", "mag", "def", "spd", "status_resistance"} {
			if sp.Base[k] < 1 || sp.GrowthMilli[k] < 1 {
				return fmt.Errorf("invalid species stat %s/%s", id, k)
			}
		}
		if sp.MPBase < 1 || sp.MPGrowthMilli < 0 {
			return fmt.Errorf("invalid species mp %s", id)
		}
		if sp.CaptureRate < 0 || sp.CaptureRate > 1 {
			return fmt.Errorf("invalid capture rate %s", id)
		}
	}
	for role, z := range c.Rules.ZoneRoles {
		if role == "" || z.XPPct < 0 || z.GoldPct < 0 || z.Scale < 0 || z.Pack < 0 || z.Pack > len(c.Rules.PackReward) {
			return fmt.Errorf("rules.zone_roles.%s không hợp lệ", role)
		}
	}
	for id, m := range c.Maps {
		for _, z := range m.SpawnZones {
			if _, ok := c.Rules.ZoneRoles[z.Role]; z.Role != "" && !ok {
				return fmt.Errorf("map %s bãi %s: vai %q không có trong rules.zone_roles", id, z.ID, z.Role)
			}
		}
	}
	return c.validateWorldLevels()
}

// validateMap áp luật ADR-P01-01: điểm đặt đi được, điểm đến không nằm trong/kề cổng của map đích,
// mọi cổng/NPC/bệ/điểm quái tới được từ spawn_default, đích cổng tồn tại hoặc bị khóa.
func (c *Catalog) validateMap(id string, m Map) error {
	g := m.grid
	if id != m.ID || g == nil {
		return fmt.Errorf("invalid map %s", id)
	}
	if err := m.ValidateZones(); err != nil {
		return err
	}
	if len(m.EncounterWeights) > 0 {
		total := 0
		for _, w := range m.EncounterWeights {
			if w < 0 {
				return fmt.Errorf("map %s: encounter_weights không được âm", id)
			}
			total += w
		}
		if total == 0 || len(m.EncounterWeights) > 3 {
			return fmt.Errorf("map %s: encounter_weights cần 1–3 trọng số, tổng > 0", id)
		}
	}
	if !g.Walkable(m.SpawnDefault.X, m.SpawnDefault.Y) {
		return fmt.Errorf("map %s: spawn_default bị chặn", id)
	}
	if _, ok := c.Maps[m.RespawnTo]; !ok {
		return fmt.Errorf("map %s: respawn_to %q không có", id, m.RespawnTo)
	}
	reach := g.Reachable(m.SpawnDefault)
	arrival := func(to string, a *world.Point, what string) error {
		t, ok := c.Maps[to]
		if !ok {
			return fmt.Errorf("map %s/%s: map đích %q không có (thiếu locked?)", id, what, to)
		}
		if a == nil || !t.grid.Walkable(a.X, a.Y) {
			return fmt.Errorf("map %s/%s: điểm đến ở %s không đi được", id, what, to)
		}
		for _, q := range t.Portals {
			if q.Rect.Near(a.X, a.Y, 1) {
				return fmt.Errorf("map %s/%s: điểm đến nằm trong/kề cổng %s của %s", id, what, q.ID, to)
			}
		}
		return nil
	}
	ids := map[string]bool{}
	for _, p := range m.Portals {
		if p.ID == "" || ids[p.ID] || p.Rect[2] < 1 || p.Rect[3] < 1 {
			return fmt.Errorf("map %s: cổng %q không hợp lệ", id, p.ID)
		}
		ids[p.ID] = true
		found, reachDist := false, 0
		if p.Locked {
			reachDist = 1 // cổng khóa chỉ cần đứng kề để đọc thông báo "chưa mở"
		}
		for y := p.Rect[1]; y < p.Rect[1]+p.Rect[3]; y++ {
			for x := p.Rect[0]; x < p.Rect[0]+p.Rect[2]; x++ {
				found = found || world.ReachesNear(reach, x, y, reachDist)
			}
		}
		if !found {
			return fmt.Errorf("map %s: không tới được cổng %s", id, p.ID)
		}
		if p.Locked {
			continue
		}
		if err := arrival(p.To, p.Arrive, p.ID); err != nil {
			return err
		}
		if p.Requires != "" && p.Requires != "has_pet" {
			return fmt.Errorf("map %s: cổng %s có điều kiện lạ %q", id, p.ID, p.Requires)
		}
		if r := p.Redirect; r != nil {
			if _, ok := c.Maps[r.IfVisited]; !ok {
				return fmt.Errorf("map %s: redirect của %s dùng map lạ %q", id, p.ID, r.IfVisited)
			}
			a := r.Arrive
			if err := arrival(r.To, &a, p.ID+"/redirect"); err != nil {
				return err
			}
		}
	}
	if p := m.Pillar; p != nil {
		if !world.ReachesNear(reach, p.X, p.Y, 1) {
			return fmt.Errorf("map %s: không tới được trụ đá", id)
		}
		for _, d := range p.Dest {
			if !d.Locked {
				if err := arrival(d.Map, d.Arrive, "pillar"); err != nil {
					return err
				}
			}
		}
	}
	for _, n := range m.NPCPlaces {
		if g.Walkable(n.X, n.Y) || !world.ReachesNear(reach, n.X, n.Y, 1) {
			return fmt.Errorf("map %s: NPC %s phải chặn ô đứng và tới gần được", id, n.ID)
		}
	}
	for _, p := range m.Pedestals {
		if _, ok := c.Species[p.Species]; !ok || !world.ReachesNear(reach, p.X, p.Y, 1) {
			return fmt.Errorf("map %s: bệ %d không hợp lệ", id, p.Index)
		}
	}
	spawnIDs := map[string]bool{}
	for _, s := range m.WildSpawns {
		if _, ok := c.Species[s.SpeciesID]; !ok || spawnIDs[s.ID] || !reach[[2]int{s.X, s.Y}] || s.RespawnS < 1 {
			return fmt.Errorf("map %s: điểm quái %s không hợp lệ", id, s.ID)
		}
		spawnIDs[s.ID] = true
	}
	for _, s := range m.Spawns {
		if _, ok := c.Species[s]; !ok {
			return fmt.Errorf("unknown spawn %s", s)
		}
	}
	return nil
}
