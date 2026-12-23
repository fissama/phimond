package content

import (
	"fmt"
	"sort"
)

// P19 — catalog vật phẩm v2 (xem .ai/plan/phases/P19-items/P19-design.md §4–§5).
// Mọi trường mới là tùy chọn trong items.json; Normalize điền mặc định theo kind để file v1 vẫn nạp được.

// Kind cũ giữ nguyên chuỗi (client đang kiểm heal/mp).
var itemKinds = []string{
	"heal", "mp", "cure", "revive", "capture", "breeding", "blessing",
	"special_material", "reroll", "blueprint", "exp_share", "exp_boost",
	"expansion", "utility", "equip_enhance", "forge_material", "garden_seed", "garden_bug", "quest",
}

// Nguồn hợp lệ cho allowlist `sources`.
var itemSources = []string{"shop", "crystal_shop", "drop", "quest", "event", "admin", "milestone", "system_return"}

const (
	BindingBound    = "bound"        // không bao giờ chuyển nhân vật khác
	BindingTradable = "tradable_p08" // P08 quyết có mở giao dịch hay không
)

// ItemEffect mô tả tác dụng khi dùng (xem effectTypes).
type ItemEffect struct {
	Type       string `json:"type"`
	Amount     int    `json:"amount,omitempty"`
	DurationMS int64  `json:"duration_ms,omitempty"`
	Multiplier int    `json:"multiplier,omitempty"`
	Slots      int    `json:"slots,omitempty"`
	// P19e: hồi theo % tối đa (cộng thêm Amount nếu có); Cure: nhóm trạng thái xấu được gỡ
	// (control, restraint, debuff, dot); Star: sao pet của Rương Linh Thú; Contents/Gold: đồ trong Hộp Quà.
	Pct      int            `json:"pct,omitempty"`
	Cure     []string       `json:"cure,omitempty"`
	Star     int            `json:"star,omitempty"`
	Contents map[string]int `json:"contents,omitempty"`
	Gold     int            `json:"gold,omitempty"`
}

// CaptureSpec: luật của một loại phù bắt (P19e, D36-7). Không khai báo = phù thường ×1, mọi sao.
// MultiplierPct nhân tỉ lệ bắt (100 = ×1). MaxStar/OnlyStar/Race giới hạn quái dùng được.
type CaptureSpec struct {
	MultiplierPct int    `json:"multiplier_pct"`
	MaxStar       int    `json:"max_star,omitempty"`
	OnlyStar      int    `json:"only_star,omitempty"`
	Race          string `json:"race,omitempty"`
}

// Allows báo phù có dùng được cho quái (sao, tộc) không.
func (cs *CaptureSpec) Allows(star int, race string) bool {
	if cs == nil {
		return true
	}
	return (cs.MaxStar == 0 || star <= cs.MaxStar) && (cs.OnlyStar == 0 || star == cs.OnlyStar) && (cs.Race == "" || race == cs.Race)
}

// effectTypes: tác dụng hợp lệ và ngữ cảnh được phép.
var effectTypes = map[string][]string{
	"heal_hp": {"field", "battle"}, "restore_mp": {"field", "battle"}, "cure": {"battle"}, "revive": {"field"},
	"timed_exp_share": {"field"}, "timed_exp_boost": {"field"}, "timed_gold_boost": {"field"}, "timed_drop_boost": {"field"},
	"expand_bag": {"field"}, "expand_pet_storage": {"field"}, "learn_blueprint": {"field"},
	"return_town": {"field"}, "teleport": {"field"}, "open_box": {"field"}, "pet_chest": {"field"}, "utility": {"field"},
}

// cureKinds: nhóm trạng thái xấu có thể gỡ (khớp statuses.json kind).
var cureKinds = []string{"control", "restraint", "debuff", "dot"}

// ItemUse: nơi dùng được (field, battle) và tác dụng.
type ItemUse struct {
	Contexts []string   `json:"contexts"`
	Effect   ItemEffect `json:"effect"`
}

// ItemRef tham chiếu sang phase khác: bản vẽ (P20), cường hoá trang bị (P14), vườn (P16).
type ItemRef struct {
	SpeciesID string `json:"species_id,omitempty"`
	Star      int    `json:"star,omitempty"`
	Special   bool   `json:"special,omitempty"`
	External  string `json:"external,omitempty"`
}

type kindDefault struct {
	stack   int
	binding string
	sources []string
}

var kindDefaults = map[string]kindDefault{
	"heal":             {99, BindingTradable, []string{"shop", "quest", "event", "admin"}},
	"mp":               {99, BindingTradable, []string{"shop", "quest", "event", "admin"}},
	"cure":             {99, BindingTradable, []string{"shop", "quest", "event", "admin"}},
	"revive":           {99, BindingTradable, []string{"shop", "quest", "event", "admin"}},
	"capture":          {99, BindingTradable, []string{"shop", "quest", "event", "admin"}},
	"breeding":         {999, BindingTradable, []string{"shop", "quest", "event", "admin"}},
	"blessing":         {999, BindingTradable, []string{"shop", "quest", "event", "admin"}},
	"special_material": {999, BindingBound, []string{"crystal_shop", "event", "admin"}},
	"reroll":           {99, BindingBound, []string{"crystal_shop", "event", "admin"}},
	"blueprint":        {99, BindingTradable, []string{"drop", "quest", "event", "admin"}},
	"exp_share":        {99, BindingBound, []string{"crystal_shop", "event", "admin"}},
	"exp_boost":        {99, BindingBound, []string{"crystal_shop", "event", "admin"}},
	"expansion":        {99, BindingBound, []string{"crystal_shop", "event", "admin"}},
	"utility":          {99, BindingBound, []string{"crystal_shop", "event", "admin"}},
	"equip_enhance":    {999, BindingBound, []string{"drop", "crystal_shop", "event", "admin"}},
	"forge_material":   {999, BindingTradable, []string{"drop", "shop", "event", "admin"}},
	"garden_seed":      {999, BindingTradable, []string{"drop", "shop", "event", "admin"}},
	"garden_bug":       {999, BindingTradable, []string{"drop", "event", "admin"}},
	"quest":            {99, BindingBound, []string{"quest"}},
}

// ShopEntry là một món trong quầy.
type ShopEntry struct {
	Item  string `json:"item"`
	Price int    `json:"price"`
	// DailyLimit: số lượng tối đa một nhân vật mua mỗi ngày (giờ Việt Nam); 0 = không giới hạn.
	DailyLimit int `json:"daily_limit,omitempty"`
}

// Shop: quầy của một NPC (khóa = id NPC) hoặc quầy Tinh Thạch (khóa "crystal", mở từ menu).
type Shop struct {
	Currency string      `json:"currency"` // gold | crystals
	Where    string      `json:"where,omitempty"`
	Stock    []ShopEntry `json:"stock"`
}

// CrystalShopID là khóa quầy Tinh Thạch trong shops.json.
const CrystalShopID = "crystal"

// IsHighBlueprint: bản vẽ 5★ hoặc thần thú — chỉ từ event/admin (P20-D10), cấm trong mọi bảng rơi, quầy, nhiệm vụ, mốc.
func (it Item) IsHighBlueprint() bool {
	return it.Kind == "blueprint" && it.Ref != nil && (it.Ref.Star >= 5 || it.Ref.Special)
}

// Bound báo item không bao giờ được chuyển nhân vật.
func (it Item) Bound() bool { return it.Binding == BindingBound }

// HasSource kiểm allowlist nguồn.
func (it Item) HasSource(src string) bool { return contains(it.Sources, src) }

// Sellable: bán được cho NPC lấy vàng.
func (it Item) Sellable() bool { return !it.Bound() && it.SellPrice != nil && *it.SellPrice > 0 }

// CanDiscard: được bỏ khỏi túi.
func (it Item) CanDiscard() bool { return it.Discardable != nil && *it.Discardable }

// normalizeItems điền mặc định v2 theo kind (chạy trước Validate).
func (c *Catalog) normalizeItems() {
	ratio := c.Rules.SellRatioPct
	if ratio <= 0 {
		ratio = 25
	}
	for id, it := range c.Items {
		d, ok := kindDefaults[it.Kind]
		if !ok {
			continue // Validate báo kind lạ
		}
		if it.Schema == 0 {
			it.Schema = 1
		}
		if it.Icon == "" {
			it.Icon = id
		}
		if it.Rarity == 0 {
			it.Rarity = 1
			if it.Kind == "blueprint" && it.Ref != nil && it.Ref.Star > 0 {
				it.Rarity = it.Ref.Star
			}
		}
		if it.StackLimit == 0 {
			it.StackLimit = d.stack
		}
		if it.Binding == "" {
			it.Binding = d.binding
			if it.IsHighBlueprint() {
				it.Binding = BindingBound
			}
		}
		if it.Sources == nil {
			it.Sources = append([]string(nil), d.sources...)
			if it.IsHighBlueprint() {
				it.Sources = []string{"event", "admin"}
			}
		}
		if it.SellPrice == nil {
			sp := 0
			if it.Binding == BindingTradable && it.Price > 0 {
				sp = it.Price * ratio / 100
			}
			it.SellPrice = &sp
		}
		if it.Discardable == nil {
			v := it.Kind != "quest" && it.Kind != "expansion"
			it.Discardable = &v
		}
		if it.Use == nil {
			switch it.Kind {
			case "heal":
				it.Use = &ItemUse{Contexts: []string{"field", "battle"}, Effect: ItemEffect{Type: "heal_hp", Amount: it.Power}}
			case "mp":
				it.Use = &ItemUse{Contexts: []string{"field", "battle"}, Effect: ItemEffect{Type: "restore_mp", Amount: it.Power}}
			}
		}
		c.Items[id] = it
	}
}

// ShopFor trả quầy của NPC. ok=false khi NPC chưa khai báo quầy (chỉ xảy ra với NPC thử nghiệm
// được thêm sau Validate; dữ liệu thật bị Validate bắt buộc có quầy).
func (c *Catalog) ShopFor(npcID string) (Shop, bool) {
	s, ok := c.Shops[npcID]
	return s, ok
}

// LegacyStock: quầy mặc định cho NPC không có khai báo = mọi item có giá và cho phép nguồn shop.
func (c *Catalog) LegacyStock() Shop {
	ids := make([]string, 0, len(c.Items))
	for id, it := range c.Items {
		if it.Price > 0 && it.HasSource("shop") {
			ids = append(ids, id)
		}
	}
	sort.Strings(ids)
	s := Shop{Currency: "gold"}
	for _, id := range ids {
		s.Stock = append(s.Stock, ShopEntry{Item: id, Price: c.Items[id].Price})
	}
	return s
}

func (c *Catalog) validateItems() error {
	minGold := map[string]int{}
	for sid, s := range c.Shops {
		if s.Currency != "gold" && s.Currency != "crystals" {
			return fmt.Errorf("shop %s: currency %q không hợp lệ", sid, s.Currency)
		}
		if sid == CrystalShopID {
			if s.Currency != "crystals" {
				return fmt.Errorf("shop %s phải dùng Tinh Thạch", sid)
			}
		} else {
			n, ok := c.NPCs[sid]
			if !ok || !contains(n.Roles, "shop") {
				return fmt.Errorf("shop %s không phải NPC có chức năng shop", sid)
			}
			if s.Currency != "gold" {
				return fmt.Errorf("shop NPC %s chỉ bán bằng vàng", sid)
			}
		}
		seen := map[string]bool{}
		for _, e := range s.Stock {
			it, ok := c.Items[e.Item]
			if !ok || e.Price < 1 || e.DailyLimit < 0 || seen[e.Item] {
				return fmt.Errorf("shop %s: món %q không hợp lệ", sid, e.Item)
			}
			seen[e.Item] = true
			need := "shop"
			if s.Currency == "crystals" {
				need = "crystal_shop"
			}
			if !it.HasSource(need) {
				return fmt.Errorf("shop %s: %s không cho phép nguồn %s", sid, e.Item, need)
			}
			if s.Currency == "gold" {
				if v, ok := minGold[e.Item]; !ok || e.Price < v {
					minGold[e.Item] = e.Price
				}
			}
		}
	}
	for _, n := range c.NPCs {
		if contains(n.Roles, "shop") {
			if _, ok := c.Shops[n.ID]; !ok {
				return fmt.Errorf("NPC %s có chức năng shop nhưng chưa có quầy trong shops.json", n.ID)
			}
		}
	}
	for id, it := range c.Items {
		if id != it.ID || it.Price < 0 || it.Power < 0 || !contains(itemKinds, it.Kind) {
			return fmt.Errorf("invalid item %s", id)
		}
		if it.StackLimit < 1 || it.Rarity < 1 || it.Rarity > 5 || (it.Binding != BindingBound && it.Binding != BindingTradable) {
			return fmt.Errorf("item %s: stack/rarity/binding không hợp lệ", id)
		}
		for _, s := range it.Sources {
			if !contains(itemSources, s) {
				return fmt.Errorf("item %s: nguồn lạ %q", id, s)
			}
		}
		sp := 0
		if it.SellPrice != nil {
			sp = *it.SellPrice
		}
		if sp < 0 || (it.Bound() && sp > 0) {
			return fmt.Errorf("item %s: sell_price không hợp lệ (đồ khóa không bán được)", id)
		}
		if v, ok := minGold[id]; ok && sp >= v {
			return fmt.Errorf("item %s: giá bán %d phải thấp hơn giá mua %d", id, sp, v)
		}
		if it.IsHighBlueprint() {
			if !it.Bound() {
				return fmt.Errorf("item %s: bản vẽ 5★/thần thú phải khóa", id)
			}
			for _, s := range it.Sources {
				if s != "event" && s != "admin" {
					return fmt.Errorf("item %s: bản vẽ 5★/thần thú chỉ từ event/admin, không nhận nguồn %s (P20-D10)", id, s)
				}
			}
		}
		// P19e (D36-2, D36-5): nguyên liệu rèn và đá cường hoá theo bậc ref.star 1–5.
		// Bậc 1–3 mua vàng/rơi; bậc 4–5 chỉ Tinh Thạch hoặc rơi (mật thất), phải khóa, không bán bằng vàng.
		if it.Kind == "forge_material" || (it.Kind == "equip_enhance" && it.Ref != nil && it.Ref.Star > 0) {
			if it.Ref == nil || it.Ref.Star < 1 || it.Ref.Star > 5 {
				return fmt.Errorf("item %s: thiếu ref.star (bậc 1–5)", id)
			}
			if it.Ref.Star >= 4 && (it.HasSource("shop") || !it.Bound()) {
				return fmt.Errorf("item %s: bậc %d★ không bán bằng vàng và phải khóa (D36-5)", id, it.Ref.Star)
			}
			if it.Ref.Star <= 3 && it.HasSource("crystal_shop") {
				return fmt.Errorf("item %s: bậc %d★ không bán bằng Tinh Thạch (D36-2)", id, it.Ref.Star)
			}
		}
		if it.Kind == "blueprint" {
			if it.Ref == nil || it.Ref.Star < 1 || it.Ref.Star > 5 {
				return fmt.Errorf("item %s: bản vẽ thiếu ref.star", id)
			}
			sp, ok := c.Species[it.Ref.SpeciesID]
			if !ok {
				return fmt.Errorf("item %s: bản vẽ trỏ loài lạ %q", id, it.Ref.SpeciesID)
			}
			// Sai sao hoặc quên ref.special thì thần thú 4★ sẽ lọt qua khóa nguồn như bản vẽ 4★ thường.
			if it.Ref.Star != sp.Star || it.Ref.Special != (sp.Class == "special") {
				return fmt.Errorf("item %s: ref.star/ref.special lệch với loài %s", id, sp.ID)
			}
		}
		if it.HasSource("crystal_shop") && !it.Bound() {
			return fmt.Errorf("item %s: đồ có nguồn shop Tinh Thạch phải khóa", id)
		}
		if u := it.Use; u != nil {
			if err := c.validateUse(id, it); err != nil {
				return err
			}
		}
		if it.Capture != nil {
			cs := it.Capture
			if it.Kind != "capture" || cs.MultiplierPct < 100 || cs.MultiplierPct > 500 || cs.MaxStar < 0 || cs.MaxStar > 5 || cs.OnlyStar < 0 || cs.OnlyStar > 5 {
				return fmt.Errorf("item %s: phù bắt không hợp lệ", id)
			}
			if cs.Race != "" {
				if _, ok := c.Races[cs.Race]; !ok {
					return fmt.Errorf("item %s: tộc lạ %q", id, cs.Race)
				}
			}
			// Không phù nào tăng tỉ lệ bắt 5★ (giữ D23 "5★ không cày quái").
			if cs.MultiplierPct > 100 && !(cs.MaxStar >= 1 && cs.MaxStar <= 4) && !(cs.OnlyStar >= 1 && cs.OnlyStar <= 4) {
				return fmt.Errorf("item %s: phù tăng tỉ lệ phải giới hạn quái ≤ 4★", id)
			}
		}
	}
	if c.Rules.PetStorageBase < 0 || (c.Rules.PetStorageBase > 0 && c.Rules.PetStorageMax < c.Rules.PetStorageBase) {
		return fmt.Errorf("rules: pet_storage_base/pet_storage_max không hợp lệ")
	}
	if c.Rules.BagSlotsBase < 1 || c.Rules.BagSlotsMax < c.Rules.BagSlotsBase {
		return fmt.Errorf("rules: bag_slots_base/bag_slots_max không hợp lệ")
	}
	return nil
}

// validateUse kiểm tác dụng P19/P19e: ngữ cảnh khớp loại tác dụng, số liệu trong khoảng, tham chiếu tồn tại.
func (c *Catalog) validateUse(id string, it Item) error {
	u := it.Use
	allowed, ok := effectTypes[u.Effect.Type]
	if !ok {
		return fmt.Errorf("item %s: tác dụng lạ %q", id, u.Effect.Type)
	}
	if len(u.Contexts) == 0 {
		return fmt.Errorf("item %s: thiếu ngữ cảnh dùng", id)
	}
	for _, ctx := range u.Contexts {
		if !contains(allowed, ctx) {
			return fmt.Errorf("item %s: %s không dùng được ở ngữ cảnh %q", id, u.Effect.Type, ctx)
		}
	}
	fx := u.Effect
	if fx.Pct < 0 || fx.Pct > 100 || fx.Amount < 0 {
		return fmt.Errorf("item %s: lượng hồi không hợp lệ", id)
	}
	for _, k := range fx.Cure {
		if !contains(cureKinds, k) {
			return fmt.Errorf("item %s: nhóm trạng thái lạ %q", id, k)
		}
	}
	switch fx.Type {
	case "heal_hp", "restore_mp":
		if fx.Amount == 0 && fx.Pct == 0 {
			return fmt.Errorf("item %s: thiếu lượng hồi", id)
		}
	case "cure":
		if len(fx.Cure) == 0 {
			return fmt.Errorf("item %s: thuốc giải thiếu nhóm trạng thái", id)
		}
	case "revive":
		if fx.Pct < 1 {
			return fmt.Errorf("item %s: hồi sinh cần pct ≥ 1", id)
		}
	case "timed_gold_boost", "timed_drop_boost":
		if fx.DurationMS <= 0 || fx.Multiplier <= 100 || fx.Multiplier > 300 {
			return fmt.Errorf("item %s: bùa thời gian cần duration_ms > 0 và multiplier (phần trăm) 101–300", id)
		}
	case "pet_chest":
		if fx.Star < 1 || fx.Star > 4 {
			return fmt.Errorf("item %s: Rương Linh Thú chỉ 1★–4★", id)
		}
		if len(c.ChestSpecies(fx.Star)) == 0 {
			return fmt.Errorf("item %s: không có loài %d★ nào để mở ra", id, fx.Star)
		}
	case "open_box":
		if len(fx.Contents) == 0 && fx.Gold <= 0 {
			return fmt.Errorf("item %s: hộp quà rỗng", id)
		}
		for iid, n := range fx.Contents {
			if _, ok := c.Items[iid]; !ok || n < 1 || iid == id {
				return fmt.Errorf("item %s: đồ trong hộp %q không hợp lệ", id, iid)
			}
			if c.Items[iid].IsHighBlueprint() {
				return fmt.Errorf("item %s: hộp không được chứa bản vẽ 5★/thần thú %s (P20-D10)", id, iid)
			}
		}
	}
	return nil
}

// ChestSpecies: loài Rương Linh Thú có thể mở ra — loài thường (không thần thú), bắt được, đúng sao; theo thứ tự id.
func (c *Catalog) ChestSpecies(star int) []string {
	var out []string
	for id, sp := range c.Species {
		if sp.Star == star && sp.Class != "special" && sp.Catchable {
			out = append(out, id)
		}
	}
	sort.Strings(out)
	return out
}
