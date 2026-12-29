package content

import (
	"errors"
	"fmt"
	"io/fs"

	"phimond/server/internal/world"
)

// Căn Mạch Linh Viên (vườn ngầm): dữ liệu sinh bởi tools/garden/garden_balance.py vào data/garden.

// GardenCrop là một Linh Thảo trồng được.
type GardenCrop struct {
	ID          string `json:"id"`
	Name        string `json:"name"`
	FullName    string `json:"full_name"`
	Family      string `json:"family"`
	UnlockLevel int    `json:"unlock_level"`
	GrowS       int    `json:"grow_s"`
	SeedPrice   int    `json:"seed_price"`
	SellPrice   int    `json:"sell_price"`
	YieldMin    int    `json:"yield_min"`
	YieldMax    int    `json:"yield_max"`
	Exp         int    `json:"exp"`
	Atlas       string `json:"atlas"`
}

// GardenPot là một kiểu chậu (mỗi hạng có hai kiểu, chọn tự do trong hạng).
type GardenPot struct {
	ID          string `json:"id"`
	Name        string `json:"name"`
	Grade       int    `json:"grade"`
	GrowCutPct  int    `json:"grow_cut_pct"`
	// MutationBonusPct: tăng tỉ lệ biến dị (%, nhân với chance_pm của mọi mức) khi gieo trong chậu này.
	MutationBonusPct int `json:"mutation_bonus_pct"`
	UnlockLevel int    `json:"unlock_level"`
	UpgradeCost int    `json:"upgrade_cost"`
	Atlas       string `json:"atlas"`
}

// GardenTier là một tầng 10 ô.
type GardenTier struct {
	Tier        int  `json:"tier"`
	UnlockLevel int  `json:"unlock_level"`
	UnlockCost  int  `json:"unlock_cost"`
	Sealed      bool `json:"sealed"`
}

// GardenStage là ngưỡng giai đoạn theo % thời gian chín.
type GardenStage struct {
	ID      string `json:"id"`
	FromPct int    `json:"from_pct"`
}

// GardenMutation là một cấp biến dị (quyết định lúc gieo).
type GardenMutation struct {
	Level    int    `json:"level"`
	Name     string `json:"name"`
	ChancePM int    `json:"chance_pm"`
	YieldMul int    `json:"yield_mul"`
}

// GardenPest là một loài sâu bọ; MinTier: tầng thấp nhất (1-based) có thể gặp.
type GardenPest struct {
	ID        string `json:"id"`
	Name      string `json:"name"`
	Weight    int    `json:"weight"`
	MinTier   int    `json:"min_tier"`
	Drop      string `json:"drop"`
	DropName  string `json:"drop_name"`
	DropPrice int    `json:"drop_price"`
}

// GardenEntrance là điểm tương tác dẫn xuống vườn (giếng ở Điền Trang).
type GardenEntrance struct {
	Map string `json:"map"`
	X   int    `json:"x"`
	Y   int    `json:"y"`
}

// GardenRules là luật chung của vườn.
// GardenOrderRules: bảng đơn hàng hằng ngày. Đơn thứ k cần Items[k] loại cây (chọn trong RecentCrops cây mở gần
// nhất), mỗi loại bằng sản lượng trung bình của Harvests[k] lần thu; thưởng ExpPct[k]% EXP của số lần thu đó và
// GoldPct% giá bán. Ngày đổi lúc 0 giờ theo UTC + DayOffsetMin phút.
type GardenOrderRules struct {
	PerDay       int   `json:"per_day"`
	DayOffsetMin int   `json:"day_offset_min"`
	RecentCrops  int   `json:"recent_crops"`
	Items        []int `json:"items"`
	Harvests     []int `json:"harvests"`
	ExpPct       []int `json:"exp_pct"`
	GoldPct      int   `json:"gold_pct"`
	// SeedQty[k]: số hạt cây mở mới nhất tặng khi giao đơn k; Crystals[k]: Tinh Thạch tặng.
	SeedQty  []int `json:"seed_qty"`
	Crystals []int `json:"crystals"`
}

type GardenRules struct {
	ID            string       `json:"id"`
	SlotsPerTier  int          `json:"slots_per_tier"`
	Tiers         []GardenTier `json:"tiers"`
	LevelExp      []int        `json:"level_exp"`
	MaxLevel      int          `json:"max_level"`
	MoistSharePct int          `json:"moist_share_pct"`
	MoistMinS     int          `json:"moist_min_s"`
	MoistMaxS     int          `json:"moist_max_s"`
	// MoistFullFromS: cây chín lâu từ ngưỡng này (giây) thì một lần tưới giữ ẩm tới khi chín (0 = tắt).
	MoistFullFromS int `json:"moist_full_from_s"`
	// FirstPlantGrowS: lần gieo đầu tiên của tài khoản chín sau chừng này giây (0 = tắt). Chỉ rút ngắn, không kéo dài.
	FirstPlantGrowS int `json:"first_plant_grow_s"`
	// TendUnlockLevel: cấp vườn mở lệnh "chăm cả vườn" (garden.tend).
	TendUnlockLevel int `json:"tend_unlock_level"`
	// TendEnabled: bật lệnh garden.tend cho người chơi. Mặc định tắt (G14): chăm tay từng chậu; chăm tự động sẽ do pet
	// trợ thủ theo tầng làm và trừ Tinh Thạch theo giờ.
	TendEnabled bool              `json:"tend_enabled"`
	Stages          []GardenStage     `json:"stages"`
	Families        map[string]string `json:"families"`
	StarterSeeds    map[string]int    `json:"starter_seeds"`
	StackMax        int               `json:"stack_max"`
	Mutations       []GardenMutation  `json:"mutations"`
	PestChancePM    int               `json:"pest_chance_pm"`
	PestAtMinPct    int               `json:"pest_at_min_pct"`
	PestAtMaxPct    int               `json:"pest_at_max_pct"`
	PestExpPct      int               `json:"pest_exp_pct"`
	// PestYieldCutPct: thu hoạch khi sâu còn bám thì mất bấy nhiêu % sản lượng (sâu không làm cây ngừng lớn).
	PestYieldCutPct int              `json:"pest_yield_cut_pct"`
	Orders          GardenOrderRules `json:"orders"`
	Tide            GardenTide       `json:"tide"`
	Pests           []GardenPest     `json:"pests"`
	Entrance        GardenEntrance   `json:"entrance"`
	ExitMap         string           `json:"exit_map"`
	Evidence
}

// Garden gom toàn bộ dữ liệu vườn; nil nếu data/garden chưa có (vườn tắt).
type Garden struct {
	Rules GardenRules           `json:"rules"`
	Crops map[string]GardenCrop `json:"crops"`
	Pots  map[string]GardenPot  `json:"pots"`
	// CropOrder: thứ tự cây theo cấp mở (để client hiển thị).
	CropOrder []string `json:"crop_order"`
	// DefaultPot: chậu hạng 1 đầu tiên (mọi ô mới đều dùng).
	DefaultPot string `json:"default_pot"`
	potOrder   []string
}

// SeedCrops trả id cây hạt có thể rơi từ quái cấp level: unlock_level trong [level−window, level], theo thứ tự cây.
// Cửa sổ rỗng thì dùng cây gần nhất bên dưới (không bao giờ vượt cấp quái); không có cây nào ≤ level thì rỗng.
func (g *Garden) SeedCrops(level, window int) []string {
	if g == nil || level < 1 {
		return nil
	}
	var in []string
	best, bestLv := "", 0
	for _, id := range g.CropOrder {
		lv := g.Crops[id].UnlockLevel
		if lv > level {
			continue
		}
		if lv >= level-window {
			in = append(in, id)
		}
		if lv > bestLv {
			best, bestLv = id, lv
		}
	}
	if len(in) > 0 {
		return in
	}
	if best != "" {
		return []string{best}
	}
	return nil
}

// PestByDrop trả loài sâu có vật phẩm rơi id.
func (g *Garden) PestByDrop(drop string) (GardenPest, bool) {
	for _, p := range g.Rules.Pests {
		if p.Drop == drop {
			return p, true
		}
	}
	return GardenPest{}, false
}

// Pest trả loài sâu theo id.
func (g *Garden) Pest(id string) (GardenPest, bool) {
	for _, p := range g.Rules.Pests {
		if p.ID == id {
			return p, true
		}
	}
	return GardenPest{}, false
}

// Tier trả thông tin tầng (1-based).
func (g *Garden) Tier(n int) (GardenTier, bool) {
	if n < 1 || n > len(g.Rules.Tiers) {
		return GardenTier{}, false
	}
	return g.Rules.Tiers[n-1], true
}

// PotOfGrade trả các kiểu chậu cùng hạng (theo thứ tự file).
func (g *Garden) PotOfGrade(grade int) []GardenPot {
	var out []GardenPot
	for _, id := range g.potOrder {
		if p := g.Pots[id]; p.Grade == grade {
			out = append(out, p)
		}
	}
	return out
}

func (c *Catalog) loadGarden(root fs.FS) error {
	var rules GardenRules
	if err := read(root, "garden/garden.json", &rules); err != nil {
		if errors.Is(err, fs.ErrNotExist) {
			return nil
		}
		return err
	}
	var crops []GardenCrop
	var pots []GardenPot
	if err := read(root, "garden/crops.json", &crops); err != nil {
		return err
	}
	if err := read(root, "garden/pots.json", &pots); err != nil {
		return err
	}
	g := &Garden{Rules: rules, Crops: map[string]GardenCrop{}, Pots: map[string]GardenPot{}}
	for _, cr := range crops {
		if _, dup := g.Crops[cr.ID]; dup {
			return fmt.Errorf("garden: cây %s bị trùng", cr.ID)
		}
		g.Crops[cr.ID] = cr
		g.CropOrder = append(g.CropOrder, cr.ID)
	}
	for _, p := range pots {
		if _, dup := g.Pots[p.ID]; dup {
			return fmt.Errorf("garden: chậu %s bị trùng", p.ID)
		}
		g.Pots[p.ID] = p
		g.potOrder = append(g.potOrder, p.ID)
		if g.DefaultPot == "" && p.Grade == 1 {
			g.DefaultPot = p.ID
		}
	}
	c.Garden = g
	return nil
}

// validateGarden kiểm dữ liệu vườn (gọi trong Validate, sau khi có map).
func (c *Catalog) validateGarden() error {
	g := c.Garden
	if g == nil {
		return nil
	}
	r := g.Rules
	if r.SlotsPerTier < 1 || len(r.Tiers) < 1 || r.MaxLevel < 2 || len(r.LevelExp) != r.MaxLevel || r.StackMax < 1 ||
		r.MoistSharePct < 1 || r.MoistMinS < 1 || r.MoistMaxS < r.MoistMinS || len(r.Stages) == 0 {
		return fmt.Errorf("garden: luật không hợp lệ")
	}
	for i, t := range r.Tiers {
		if t.Tier != i+1 || t.UnlockCost < 0 || (i > 0 && t.UnlockLevel < r.Tiers[i-1].UnlockLevel) {
			return fmt.Errorf("garden: tầng %d không hợp lệ", i+1)
		}
	}
	if r.Tiers[0].UnlockLevel > 1 || r.Tiers[0].UnlockCost != 0 {
		return fmt.Errorf("garden: tầng 1 phải mở sẵn")
	}
	for i := 2; i < len(r.LevelExp); i++ {
		if r.LevelExp[i] < r.LevelExp[i-1] || r.LevelExp[i] < 1 {
			return fmt.Errorf("garden: EXP cấp %d không đơn điệu", i)
		}
	}
	prevPct := -1
	for _, s := range r.Stages {
		if s.FromPct <= prevPct || s.FromPct > 100 {
			return fmt.Errorf("garden: ngưỡng giai đoạn %s không hợp lệ", s.ID)
		}
		prevPct = s.FromPct
	}
	if len(g.Crops) == 0 || len(g.Pots) == 0 || g.DefaultPot == "" {
		return fmt.Errorf("garden: thiếu cây hoặc chậu")
	}
	prevLv := 0
	for _, id := range g.CropOrder {
		cr := g.Crops[id]
		if _, ok := r.Families[cr.Family]; !ok {
			return fmt.Errorf("garden: cây %s có họ lạ %q", id, cr.Family)
		}
		if cr.UnlockLevel < prevLv || cr.UnlockLevel < 1 || cr.UnlockLevel > r.MaxLevel || cr.GrowS < 1 ||
			cr.SeedPrice < 0 || cr.SellPrice < 0 || cr.YieldMin < 1 || cr.YieldMax < cr.YieldMin || cr.Exp < 1 || cr.Atlas == "" {
			return fmt.Errorf("garden: cây %s không hợp lệ", id)
		}
		prevLv = cr.UnlockLevel
	}
	if first := g.Crops[g.CropOrder[0]]; first.UnlockLevel != 1 {
		return fmt.Errorf("garden: phải có cây mở ở cấp 1")
	}
	for id, n := range r.StarterSeeds {
		if _, ok := g.Crops[id]; !ok || n < 1 {
			return fmt.Errorf("garden: hạt quà %s không hợp lệ", id)
		}
	}
	for grade := 1; grade <= g.maxGrade(); grade++ {
		if len(g.PotOfGrade(grade)) == 0 {
			return fmt.Errorf("garden: thiếu chậu hạng %d", grade)
		}
	}
	for id, p := range g.Pots {
		if p.GrowCutPct < 0 || p.GrowCutPct >= 100 || p.UpgradeCost < 0 || p.Atlas == "" {
			return fmt.Errorf("garden: chậu %s không hợp lệ", id)
		}
	}
	prevMut, sumPM := 0, 0
	for _, mu := range r.Mutations {
		if mu.Level != prevMut+1 || mu.ChancePM < 0 || mu.YieldMul < 2 {
			return fmt.Errorf("garden: biến dị cấp %d không hợp lệ", mu.Level)
		}
		prevMut, sumPM = mu.Level, sumPM+mu.ChancePM
	}
	if sumPM > 1000 || r.PestChancePM < 0 || r.PestChancePM > 1000 || r.PestAtMinPct < 1 || r.PestAtMaxPct < r.PestAtMinPct || r.PestAtMaxPct > 99 || r.PestExpPct < 0 ||
		r.PestYieldCutPct < 0 || r.PestYieldCutPct > 90 || r.MoistFullFromS < 0 || r.FirstPlantGrowS < 0 || r.TendUnlockLevel < 1 || r.TendUnlockLevel > r.MaxLevel ||
		!validOrders(r.Orders) || !validTide(r.Tide, r.Families) {
		return fmt.Errorf("garden: xác suất biến dị/sâu không hợp lệ")
	}
	pestIDs := map[string]bool{}
	for _, p := range r.Pests {
		if p.ID == "" || pestIDs[p.ID] || pestIDs[p.Drop] || p.Weight < 1 || p.MinTier < 1 || p.MinTier > len(r.Tiers) || p.Drop == "" || p.DropPrice < 0 {
			return fmt.Errorf("garden: sâu %s không hợp lệ", p.ID)
		}
		if _, clash := g.Crops[p.Drop]; clash {
			return fmt.Errorf("garden: vật phẩm sâu %s trùng id cây", p.Drop)
		}
		pestIDs[p.ID], pestIDs[p.Drop] = true, true
	}
	if r.PestChancePM > 0 && (len(r.Pests) == 0 || r.Pests[0].MinTier != 1) {
		return fmt.Errorf("garden: cần ít nhất một loài sâu ở tầng 1")
	}
	m, ok := c.Maps[r.Entrance.Map]
	if !ok {
		return fmt.Errorf("garden: map lối vào %q không có", r.Entrance.Map)
	}
	if m.grid.Walkable(r.Entrance.X, r.Entrance.Y) || !world.ReachesNear(m.grid.Reachable(m.SpawnDefault), r.Entrance.X, r.Entrance.Y, 1) {
		return fmt.Errorf("garden: giếng lối vào phải chặn ô và tới gần được")
	}
	if _, ok := c.Maps[r.ExitMap]; !ok {
		return fmt.Errorf("garden: map ra %q không có", r.ExitMap)
	}
	return nil
}

func (g *Garden) maxGrade() int {
	m := 0
	for _, p := range g.Pots {
		m = max(m, p.Grade)
	}
	return m
}

// MaxGrade là hạng chậu cao nhất.
func (g *Garden) MaxGrade() int { return g.maxGrade() }

// GardenTide: "Triều Mạch". Mỗi tuần (giờ VN, thứ Hai 0h) Mạch dâng về một họ cây, quay vòng theo Cycle (id họ trong
// Families, không ngẫu nhiên để người chơi lên kế hoạch). Họ được dâng: +MutationPct% tỉ lệ biến dị lúc gieo (cộng với bonus
// chậu) và +ExpPct% EXP vườn khi thu. Cycle rỗng = tắt.
type GardenTide struct {
	Cycle       []string `json:"cycle"`
	MutationPct int      `json:"mutation_pct"`
	ExpPct      int      `json:"exp_pct"`
}

func validTide(t GardenTide, families map[string]string) bool {
	if t.MutationPct < 0 || t.MutationPct > 500 || t.ExpPct < 0 || t.ExpPct > 500 {
		return false
	}
	for _, f := range t.Cycle {
		if _, ok := families[f]; !ok {
			return false
		}
	}
	return true
}

func validOrders(o GardenOrderRules) bool {
	if o.PerDay < 1 || o.PerDay > 6 || len(o.Items) != o.PerDay || len(o.Harvests) != o.PerDay || len(o.ExpPct) != o.PerDay ||
		len(o.SeedQty) != o.PerDay || len(o.Crystals) != o.PerDay ||
		o.RecentCrops < 1 || o.GoldPct < 0 || o.GoldPct > 100 || o.DayOffsetMin < -720 || o.DayOffsetMin > 840 {
		return false
	}
	for k := 0; k < o.PerDay; k++ {
		if o.Items[k] < 1 || o.Items[k] > o.RecentCrops || o.Harvests[k] < 1 || o.ExpPct[k] < 0 || o.SeedQty[k] < 0 || o.SeedQty[k] > 99 || o.Crystals[k] < 0 || o.Crystals[k] > 20 {
			return false
		}
	}
	return true
}
