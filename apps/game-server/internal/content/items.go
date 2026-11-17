package content

import (
	"fmt"
	"sort"
)

// P19 — catalog vật phẩm v2 (xem .ai/plan/phases/P19-items/P19-design.md §4–§5).
// Mọi trường mới là tùy chọn trong items.json; Normalize điền mặc định theo kind để file v1 vẫn nạp được.

// Kind cũ giữ nguyên chuỗi (client đang kiểm heal/mp).
var itemKinds = []string{
	"heal", "mp", "capture", "breeding", "blessing",
	"special_material", "reroll", "blueprint", "exp_share", "exp_boost",
	"expansion", "utility", "equip_enhance", "garden_seed", "garden_bug", "quest",
}

// Nguồn hợp lệ cho allowlist `sources`.
var itemSources = []string{"shop", "crystal_shop", "drop", "quest", "event", "admin", "milestone", "system_return"}

const (
	BindingBound    = "bound"        // không bao giờ chuyển nhân vật khác
	BindingTradable = "tradable_p08" // P08 quyết có mở giao dịch hay không
)

// ItemEffect mô tả tác dụng khi dùng. Type: heal_hp, restore_mp, timed_exp_share, timed_exp_boost,
// expand_bag, expand_pet_storage, learn_blueprint, utility.
type ItemEffect struct {
	Type       string `json:"type"`
	Amount     int    `json:"amount,omitempty"`
	DurationMS int64  `json:"duration_ms,omitempty"`
	Multiplier int    `json:"multiplier,omitempty"`
	Slots      int    `json:"slots,omitempty"`
}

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
	"garden_seed":      {999, BindingTradable, []string{"drop", "shop", "event", "admin"}},
	"garden_bug":       {999, BindingTradable, []string{"drop", "event", "admin"}},
	"quest":            {99, BindingBound, []string{"quest"}},
}

// ShopEntry là một món trong quầy.
type ShopEntry struct {
	Item  string `json:"item"`
	Price int    `json:"price"`
}

// Shop: quầy của một NPC (khóa = id NPC) hoặc quầy Tinh Thạch (khóa "crystal", mở từ menu).
type Shop struct {
	Currency string      `json:"currency"` // gold | crystals
	Where    string      `json:"where,omitempty"`
	Stock    []ShopEntry `json:"stock"`
}

// CrystalShopID là khóa quầy Tinh Thạch trong shops.json.
const CrystalShopID = "crystal"

// IsHighBlueprint: bản vẽ 5★ hoặc thần thú — cấm trong mọi bảng rơi (D23/D30/D31).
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
				it.Sources = []string{"crystal_shop", "event", "admin"}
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
			if !ok || e.Price < 1 || seen[e.Item] {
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
		if it.IsHighBlueprint() && (it.HasSource("drop") || it.HasSource("shop") || it.HasSource("quest") || !it.Bound()) {
			return fmt.Errorf("item %s: bản vẽ 5★/thần thú chỉ từ event/admin/shop Tinh Thạch và phải khóa", id)
		}
		if it.Kind == "blueprint" {
			if it.Ref == nil || it.Ref.Star < 1 || it.Ref.Star > 5 {
				return fmt.Errorf("item %s: bản vẽ thiếu ref.star", id)
			}
			if _, ok := c.Species[it.Ref.SpeciesID]; !ok {
				return fmt.Errorf("item %s: bản vẽ trỏ loài lạ %q", id, it.Ref.SpeciesID)
			}
		}
		if it.HasSource("crystal_shop") && !it.Bound() {
			return fmt.Errorf("item %s: đồ có nguồn shop Tinh Thạch phải khóa", id)
		}
		if u := it.Use; u != nil {
			for _, ctx := range u.Contexts {
				if ctx != "field" && ctx != "battle" {
					return fmt.Errorf("item %s: ngữ cảnh dùng lạ %q", id, ctx)
				}
			}
		}
	}
	if c.Rules.BagSlotsBase < 1 || c.Rules.BagSlotsMax < c.Rules.BagSlotsBase {
		return fmt.Errorf("rules: bag_slots_base/bag_slots_max không hợp lệ")
	}
	return nil
}
