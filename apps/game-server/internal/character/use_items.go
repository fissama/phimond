package character

import (
	"fmt"
	"time"

	"phimond/server/internal/battle"
	"phimond/server/internal/content"
	"phimond/server/internal/inventory"
	"phimond/server/internal/mail"
	"phimond/server/internal/pet"
)

// P19e (D36) — dùng vật phẩm mở rộng: thuốc theo bậc/%, hồi sinh, thuốc giải, phù bắt theo sao/tộc,
// Phù Hồi Thành, Phù Truyền Tống, Hộp Quà, Rương Linh Thú, Kim Tiền Phù, Phúc Duyên Phù.
// Mọi kiểm tra chạy trước khi trừ đồ: sai điều kiện thì từ chối, không mất vật phẩm (P19-R03).

const (
	EffectGoldBoost = "gold_boost"
	EffectDropBoost = "drop_boost"
	// townMap: đích của Phù Hồi Thành.
	townMap = "city_square"
)

// DailyBuys đếm số lượng mua theo ngày (giờ Việt Nam) cho các món có daily_limit.
type DailyBuys struct {
	Day   string         `json:"day"`
	Count map[string]int `json:"count,omitempty"`
}

var vnZone = time.FixedZone("ICT", 7*3600)

func (e *Engine) dayKey() string { return time.UnixMilli(e.nowMS()).In(vnZone).Format("2006-01-02") }

// dailyLeft trả số còn được mua hôm nay (-1 = không giới hạn).
func (e *Engine) dailyLeft(c *Character, en content.ShopEntry) int {
	if en.DailyLimit <= 0 {
		return -1
	}
	used := 0
	if c.ShopDaily != nil && c.ShopDaily.Day == e.dayKey() {
		used = c.ShopDaily.Count[en.Item]
	}
	return max(0, en.DailyLimit-used)
}

func (e *Engine) addDaily(c *Character, item string, n int) {
	if c.ShopDaily == nil || c.ShopDaily.Day != e.dayKey() {
		c.ShopDaily = &DailyBuys{Day: e.dayKey()}
	}
	if c.ShopDaily.Count == nil {
		c.ShopDaily.Count = map[string]int{}
	}
	c.ShopDaily.Count[item] += n
}

// restoreAmount: lượng hồi = amount + pct% của tối đa.
func restoreAmount(fx content.ItemEffect, maxV int) int { return fx.Amount + maxV*fx.Pct/100 }

// itemUse: item.use ngoài trận.
func (e *Engine) itemUse(c *Character, d Intent) ([]Event, error) {
	it, ok := e.Data.Items[d.ItemID]
	if !ok || c.Inventory[it.ID] < 1 {
		return nil, fmt.Errorf("Không dùng được vật phẩm này")
	}
	if it.Use == nil {
		return nil, fmt.Errorf("Không dùng được vật phẩm này")
	}
	if !has(it.Use.Contexts, "field") {
		if has(it.Use.Contexts, "battle") {
			return nil, fmt.Errorf("Vật phẩm này chỉ dùng trong trận")
		}
		return nil, fmt.Errorf("Không dùng được vật phẩm này")
	}
	fx := it.Use.Effect
	var ev []Event
	switch fx.Type {
	case "heal_hp", "restore_mp", "revive":
		id := d.PetID
		if id == "" {
			id = c.ActivePetID
		}
		p, err := findPet(c, id)
		if err != nil {
			return nil, err
		}
		switch fx.Type {
		case "heal_hp":
			if p.HP >= p.MaxHP {
				return nil, fmt.Errorf("%s đang đầy", p.Name)
			}
			p.HP = min(p.MaxHP, p.HP+restoreAmount(fx, p.MaxHP))
		case "restore_mp":
			if p.MP >= p.MaxMP {
				return nil, fmt.Errorf("%s đang đầy", p.Name)
			}
			p.MP = min(p.MaxMP, p.MP+restoreAmount(fx, p.MaxMP))
		case "revive":
			if p.HP > 0 {
				return nil, fmt.Errorf("%s chưa gục", p.Name)
			}
			p.HP = max(1, min(p.MaxHP, restoreAmount(fx, p.MaxHP)))
		}
	case "timed_exp_share", "timed_exp_boost", "expand_bag", "expand_pet_storage", "learn_blueprint":
		return e.useEffectItem(c, it)
	case "timed_gold_boost", "timed_drop_boost":
		kind := EffectGoldBoost
		if fx.Type == "timed_drop_boost" {
			kind = EffectDropBoost
		}
		if err := e.activateEffect(c, kind, fx.Multiplier, fx.DurationMS); err != nil {
			return nil, err
		}
		ev = append(ev, event("effect_start", fmt.Sprintf("%s thêm %d phút chơi", effectName(TimedEffect{Kind: kind, Multiplier: fx.Multiplier}), fx.DurationMS/60_000)))
	case "return_town", "teleport":
		if c.Garden != nil && c.Garden.Inside {
			return nil, errInGarden
		}
		dest := townMap
		if fx.Type == "teleport" {
			dest = d.MapID
			m, ok := e.Data.Maps[dest]
			if !ok || !has(c.Visited, dest) || m.Kind == "transit_once" {
				return nil, fmt.Errorf("Chỉ dịch chuyển được tới nơi đã từng đến")
			}
			if err := e.mapGate(c, m); err != nil {
				return nil, err
			}
		} else if !has(c.Visited, townMap) {
			return nil, fmt.Errorf("Bạn chưa tới Quảng Trường lần nào")
		}
		if dest == c.MapID {
			return nil, fmt.Errorf("Bạn đang ở đây rồi")
		}
		ev = append(ev, e.placeAt(c, dest, e.Data.Maps[dest].SpawnDefault)...)
	case "open_box":
		inventory.Remove(c.Inventory, it.ID, 1) // trừ trước để ô hộp trống chứa được đồ bên trong
		got, err := e.deliverItems(c, fx.Contents, mail.KindOverflow, "", "")
		if err != nil {
			return nil, err // copy-on-success: hộp không mất
		}
		if len(fx.Contents) > 0 {
			ev = append(ev, event("item_gain", e.itemList(fx.Contents)))
		}
		ev = append(ev, got...)
		if fx.Gold > 0 {
			c.Gold += fx.Gold
			ev = append(ev, currencyEvent("gold", fx.Gold, "item.open", it.ID, c.Gold, fmt.Sprintf("Nhận %d vàng", fx.Gold)))
		}
		return append([]Event{event("item_spend", "Used "+it.Name)}, ev...), nil
	case "pet_chest":
		pool := e.Data.ChestSpecies(fx.Star)
		if len(pool) == 0 {
			return nil, fmt.Errorf("Rương rỗng")
		}
		// Trừ rương trước để ô của rương cuối chứa được trứng (copy-on-success: bị từ chối thì rương còn).
		if err := inventory.Remove(c.Inventory, it.ID, 1); err != nil {
			return nil, err
		}
		if err := e.eggRoom(c); err != nil {
			return nil, err
		}
		sid := pool[c.RNG.Int(len(pool))]
		p := e.addEgg(c, e.newPet(c, sid, 1, rollGrades(&c.RNG)), EggChest).Pet
		return []Event{event("item_spend", "Used "+it.Name), event("egg_gain", fmt.Sprintf("Nhận trứng %s %d★", p.Name, p.Star))}, nil
	default:
		return nil, fmt.Errorf("Không dùng được vật phẩm này")
	}
	if err := inventory.Remove(c.Inventory, it.ID, 1); err != nil {
		return nil, err
	}
	return append([]Event{event("item_spend", "Used "+it.Name)}, ev...), nil
}

// battleItemUsable kiểm item dùng trong trận cho pet u; trả lỗi (không mất đồ) nếu dùng vô ích.
func (e *Engine) battleItemUsable(it content.Item, u *battle.Unit) error {
	if it.Use == nil || !has(it.Use.Contexts, "battle") {
		return battleErr("item_unavailable", "Vật phẩm này không dùng trong trận được")
	}
	fx := it.Use.Effect
	if fx.Type == "cure" && len(e.curable(u, fx.Cure)) == 0 {
		return battleErr("nothing_to_cure", "Linh thú không có trạng thái cần giải")
	}
	return nil
}

// curable: trạng thái xấu của u thuộc nhóm kinds.
func (e *Engine) curable(u *battle.Unit, kinds []string) []string {
	var out []string
	for _, s := range u.Statuses {
		if st, ok := e.Data.Statuses[s.ID]; ok && has(kinds, st.Kind) {
			out = append(out, s.ID)
		}
	}
	return out
}

// applyBattleItem: hồi máu/MP và gỡ trạng thái cho u.
func (e *Engine) applyBattleItem(it content.Item, u *battle.Unit) {
	fx := it.Use.Effect
	switch fx.Type {
	case "heal_hp":
		u.HP = min(u.MaxHP, u.HP+restoreAmount(fx, u.MaxHP))
	case "restore_mp":
		u.MP = min(u.MaxMP, u.MP+restoreAmount(fx, u.MaxMP))
	}
	if len(fx.Cure) > 0 {
		gone := e.curable(u, fx.Cure)
		kept := u.Statuses[:0:0]
		for _, s := range u.Statuses {
			if !has(gone, s.ID) {
				kept = append(kept, s)
			}
		}
		u.Statuses = kept
	}
}

// captureSeal chọn phù cho lệnh bắt: mặc định Phù Phong Ấn; kiểm còn phù và phù hợp sao/tộc của quái.
func (e *Engine) captureSeal(c *Character, itemID string, foe *pet.Pet) (content.Item, error) {
	if itemID == "" {
		itemID = "capture_seal"
	}
	it, ok := e.Data.Items[itemID]
	if !ok || it.Kind != "capture" {
		return it, battleErr("no_seal", "Không có loại phù này")
	}
	if c.Inventory[it.ID] < 1 {
		return it, battleErr("no_seal", "Hết "+it.Name)
	}
	sp := e.Data.Species[foe.SpeciesID]
	if !it.Capture.Allows(sp.Star, sp.Race) {
		return it, battleErr("seal_mismatch", sealRule(it, e.Data))
	}
	return it, nil
}

// raceVI: tên tộc tiếng Việt cho thông báo (khớp RACE_VI của client).
var raceVI = map[string]string{"plant": "Thực vật", "insect": "Côn trùng", "beast": "Thú", "undead": "Bất tử", "dragon": "Rồng", "bird": "Phi cầm", "demon": "Ma", "spirit": "Linh"}

func sealRule(it content.Item, _ *content.Catalog) string {
	cs := it.Capture
	switch {
	case cs.Race != "" && cs.MaxStar > 0:
		return fmt.Sprintf("%s chỉ dùng cho quái tộc %s, tối đa %d★", it.Name, raceVI[cs.Race], cs.MaxStar)
	case cs.OnlyStar > 0:
		return fmt.Sprintf("%s chỉ dùng cho quái %d★", it.Name, cs.OnlyStar)
	case cs.MaxStar > 0:
		return fmt.Sprintf("%s chỉ dùng cho quái tối đa %d★", it.Name, cs.MaxStar)
	}
	return it.Name + " không dùng được cho quái này"
}

// sealMultiplier: hệ số nhân tỉ lệ bắt của phù (1 = thường).
func sealMultiplier(it content.Item) float64 {
	if it.Capture == nil || it.Capture.MultiplierPct <= 0 {
		return 1
	}
	return float64(it.Capture.MultiplierPct) / 100
}
