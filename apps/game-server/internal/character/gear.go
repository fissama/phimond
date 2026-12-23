package character

import (
	"fmt"
	"phimond/server/internal/battle"
	"phimond/server/internal/content"
	"phimond/server/internal/inventory"
	"phimond/server/internal/mail"
	"phimond/server/internal/pet"
	"sort"
)

// P14 — trang bị pet (thiết kế .ai/plan/phases/P14-equipment/P14-design.md).
//
// Mỗi món là một bản thể trong Character.Gear. Món chưa mặc chiếm 1 ô túi; món đang mặc trỏ PetID; món chờ trong
// hòm thư (túi đầy khi pet bị thả/dung hợp) có HeldByMail và không chiếm ô. Chỉ số của món luôn suy ra từ catalog
// (ô, sao, cấp cường hoá, lượt gieo dòng phụ) nên chỉnh data/gear/gear.json áp cho cả đồ đã rèn.

// GearItem là một món trang bị.
type GearItem struct {
	ID   string `json:"id"`
	Slot string `json:"slot"`
	Star int    `json:"star"`
	// Plus: cấp cường hoá 0..max_plus.
	Plus int       `json:"plus"`
	Subs []GearSub `json:"subs,omitempty"`
	// PetID: pet đang mặc ("" = nằm trong túi).
	PetID string `json:"pet_id,omitempty"`
	// HeldByMail: id thư đang giữ món (P19-R03a); món chờ thư không mặc/cường hoá/phân giải được.
	HeldByMail string `json:"held_by_mail,omitempty"`
	// FailStreak: số lần cường hoá trượt liên tiếp (mỗi lần cộng fail_bonus_bp vào tỉ lệ, thành công thì về 0).
	FailStreak int `json:"fail_streak,omitempty"`
}

// GearSub: một dòng phụ; RollPM là lượt gieo 0..1000 (giá trị = 50%..100% trần của sao).
type GearSub struct {
	Stat   string `json:"stat"`
	RollPM int    `json:"roll_pm"`
}

func (e *Engine) gearCatalog() (*content.Gear, error) {
	if e.Data.Gear == nil {
		return nil, fmt.Errorf("Trang bị chưa mở ở bản này")
	}
	return e.Data.Gear, nil
}

// gearBagSlots: số ô túi trang bị đang chiếm (món chưa mặc, không chờ thư).
func gearBagSlots(c *Character) int {
	n := 0
	for _, g := range c.Gear {
		if g.PetID == "" && g.HeldByMail == "" {
			n++
		}
	}
	return n
}

func findGear(c *Character, id string) (*GearItem, error) {
	for _, g := range c.Gear {
		if g.ID == id {
			if g.HeldByMail != "" {
				return nil, fmt.Errorf("Trang bị này đang chờ trong hòm thư")
			}
			return g, nil
		}
	}
	return nil, fmt.Errorf("Không tìm thấy trang bị")
}

// petStar: sao hiện tại của pet (pet cũ thiếu trường thì lấy sao loài).
func (e *Engine) petStar(p *pet.Pet) int {
	if p.Star > 0 {
		return p.Star
	}
	return e.Data.Species[p.SpeciesID].Star
}

func (e *Engine) gearName(g *GearItem) string {
	if e.Data.Gear == nil {
		return g.Slot
	}
	return e.Data.Gear.Name(g.Slot, g.Star)
}

func (e *Engine) gearLabel(g *GearItem) string {
	if g.Plus > 0 {
		return fmt.Sprintf("%s +%d", e.gearName(g), g.Plus)
	}
	return e.gearName(g)
}

// gearLine là một dòng chỉ số đã tính (cho client và tổng hợp lên pet).
type gearLine struct {
	Stat  string `json:"stat"`
	Kind  string `json:"kind"`
	Value int    `json:"value"`
}

// gearLines trả dòng chính và dòng phụ của một món theo catalog hiện hành.
func (e *Engine) gearLines(g *GearItem) (main, subs []gearLine) {
	cat := e.Data.Gear
	if cat == nil {
		return nil, nil
	}
	if slot, ok := cat.Slot(g.Slot); ok {
		for _, m := range slot.Main {
			main = append(main, gearLine{m.Stat, cat.StatKinds[m.Stat], cat.MainValue(g.Star, m, g.Plus)})
			if add := cat.MainAddValue(g.Star, m, g.Plus); add > 0 {
				main = append(main, gearLine{m.Stat, content.GearFlat, add})
			}
		}
	}
	for _, s := range g.Subs {
		subs = append(subs, gearLine{s.Stat, cat.StatKinds[s.Stat], cat.SubValue(g.Star, s.Stat, s.RollPM)})
	}
	return main, subs
}

// refreshGear tính lại phần cộng trang bị của mọi pet rồi Recalculate. Món trỏ tới pet không còn dùng được (đã thả,
// dung hợp, chờ thư) hoặc pet đã khác sao với món được trả về túi. Trả true nếu có thay đổi (để transport lưu lại khi nạp).
func (e *Engine) refreshGear(c *Character) bool {
	changed := false
	usable := map[string]*pet.Pet{}
	for _, p := range c.Pets {
		if p.Usable() {
			usable[p.ID] = p
		}
	}
	bonus := map[string]*pet.GearBonus{}
	for _, g := range c.Gear {
		if g.PetID == "" {
			continue
		}
		p := usable[g.PetID]
		// Pet đổi sao (nâng sao ở P16) thì đồ khác sao tự về túi (D36-3: đồ N★ chỉ cho pet đúng N★).
		if p == nil || g.HeldByMail != "" || g.Star != e.petStar(p) {
			g.PetID = ""
			changed = true
			continue
		}
		b := bonus[p.ID]
		if b == nil {
			b = &pet.GearBonus{FlatMilli: map[string]int{}, PctBP: map[string]int{}}
			bonus[p.ID] = b
		}
		main, subs := e.gearLines(g)
		for _, l := range append(main, subs...) {
			switch l.Kind {
			case content.GearPct:
				b.PctBP[l.Stat] += l.Value
			case content.GearFlat:
				b.FlatMilli[l.Stat] += l.Value * 1000
			case content.GearPM:
				b.CritPM += l.Value
			}
		}
	}
	for _, p := range c.Pets {
		before := p.Gear
		p.Gear = bonus[p.ID]
		if p.Gear != nil {
			if len(p.Gear.FlatMilli) == 0 {
				p.Gear.FlatMilli = nil
			}
			if len(p.Gear.PctBP) == 0 {
				p.Gear.PctBP = nil
			}
		}
		if _, ok := e.Data.Species[p.SpeciesID]; ok {
			maxHP, maxMP := p.MaxHP, p.MaxMP
			e.Recalculate(p)
			changed = changed || maxHP != p.MaxHP || maxMP != p.MaxMP
		}
		if !sameBonus(before, p.Gear) {
			changed = true
		}
	}
	return changed
}

func sameBonus(a, b *pet.GearBonus) bool {
	if a == nil || b == nil {
		return a == b
	}
	eq := func(x, y map[string]int) bool {
		if len(x) != len(y) {
			return false
		}
		for k, v := range x {
			if y[k] != v {
				return false
			}
		}
		return true
	}
	return a.CritPM == b.CritPM && eq(a.FlatMilli, b.FlatMilli) && eq(a.PctBP, b.PctBP) && eq(a.Stats, b.Stats)
}

// critBonus: phần nghìn bạo kích cộng thêm từ trang bị của đơn vị (quái hoang không có).
func critBonus(u *battle.Unit) int64 {
	if u == nil || u.Pet == nil || u.Pet.Gear == nil {
		return 0
	}
	return int64(u.Pet.Gear.CritPM)
}

// gearView là dạng gửi client của một món.
func (e *Engine) gearViews(c *Character) []map[string]any {
	out := []map[string]any{}
	for _, g := range c.Gear {
		main, subs := e.gearLines(g)
		v := map[string]any{"id": g.ID, "slot": g.Slot, "star": g.Star, "plus": g.Plus, "name": e.gearName(g), "main": main, "subs": subs}
		if main == nil {
			v["main"] = []gearLine{}
		}
		if subs == nil {
			v["subs"] = []gearLine{}
		}
		if g.PetID != "" {
			v["pet_id"] = g.PetID
		}
		if g.HeldByMail != "" {
			v["held_by_mail"] = g.HeldByMail
		}
		if g.FailStreak > 0 {
			v["fail_streak"] = g.FailStreak
		}
		out = append(out, v)
	}
	return out
}

// ---- lệnh ----

func isGearOp(op string) bool {
	switch op {
	case "gear.equip", "gear.unequip", "gear.forge", "gear.enhance", "gear.salvage", "gear.discard":
		return true
	}
	return false
}

func (e *Engine) gearOp(c *Character, op string, d Intent) ([]Event, error) {
	if _, err := e.gearCatalog(); err != nil {
		return nil, err
	}
	var ev []Event
	var err error
	switch op {
	case "gear.equip":
		ev, err = e.gearEquip(c, d)
	case "gear.unequip":
		ev, err = e.gearUnequip(c, d)
	case "gear.forge":
		ev, err = e.gearForge(c, d)
	case "gear.enhance":
		ev, err = e.gearEnhance(c, d)
	case "gear.salvage":
		ev, err = e.gearSalvage(c, d)
	case "gear.discard":
		ev, err = e.gearDiscard(c, d)
	}
	if err != nil {
		return nil, err
	}
	e.refreshGear(c)
	return ev, nil
}

// bagRoom kiểm túi còn đủ chỗ cho trạng thái hiện tại (gọi SAU khi đã đổi state; lệnh lỗi thì state bị bỏ).
func (e *Engine) bagRoom(c *Character) error {
	if over := e.bagUsed(c) - e.bagCapacity(c); over > 0 {
		return errBagFull(over)
	}
	return nil
}

// gearEquip: mặc món cho pet đúng sao (D36-3). Ô đã có món thì món cũ về túi; món đang ở pet khác thì chuyển sang.
func (e *Engine) gearEquip(c *Character, d Intent) ([]Event, error) {
	g, err := findGear(c, d.GearID)
	if err != nil {
		return nil, err
	}
	p, err := findPet(c, d.PetID)
	if err != nil {
		return nil, err
	}
	if star := e.petStar(p); g.Star != star {
		return nil, fmt.Errorf("%s là đồ %d★, chỉ linh thú %d★ mặc được (%s là %d★)", e.gearName(g), g.Star, g.Star, p.Name, star)
	}
	if g.PetID == p.ID {
		return nil, fmt.Errorf("%s đang mặc món này rồi", p.Name)
	}
	usedBefore := e.bagUsed(c)
	var ev []Event
	for _, o := range c.Gear {
		if o != g && o.PetID == p.ID && o.Slot == g.Slot {
			o.PetID = ""
			ev = append(ev, event("gear_unequip", fmt.Sprintf("%s tháo %s", p.Name, e.gearLabel(o))))
		}
	}
	g.PetID = p.ID
	// Đổi món cùng ô không tốn thêm ô; chỉ chặn khi túi vốn đã chật hơn trước (chuyển từ pet khác sang).
	if e.bagUsed(c) > usedBefore {
		if err := e.bagRoom(c); err != nil {
			return nil, err
		}
	}
	return append(ev, event("gear_equip", fmt.Sprintf("%s mặc %s", p.Name, e.gearLabel(g)))), nil
}

func (e *Engine) gearUnequip(c *Character, d Intent) ([]Event, error) {
	g, err := findGear(c, d.GearID)
	if err != nil {
		return nil, err
	}
	if g.PetID == "" {
		return nil, fmt.Errorf("Món này đang ở trong túi")
	}
	name := g.PetID
	for _, p := range c.Pets {
		if p.ID == g.PetID {
			name = p.Name
		}
	}
	g.PetID = ""
	if err := e.bagRoom(c); err != nil {
		return nil, fmt.Errorf("Túi đầy, không tháo được %s", e.gearName(g))
	}
	return []Event{event("gear_unequip", fmt.Sprintf("%s tháo %s", name, e.gearLabel(g)))}, nil
}

// takeItems trừ một bộ nguyên liệu; thiếu thì trả lỗi liệt kê phần thiếu (state chưa đổi).
func (e *Engine) takeItems(c *Character, need map[string]int) error {
	missing := map[string]int{}
	for id, n := range need {
		if have := c.Inventory[id]; have < n {
			missing[id] = n - have
		}
	}
	if len(missing) > 0 {
		return fmt.Errorf("Thiếu nguyên liệu: %s", e.itemList(missing))
	}
	for _, id := range sortedKeys(need) {
		if err := inventory.Remove(c.Inventory, id, need[id]); err != nil {
			return err
		}
	}
	return nil
}

// gearForge: rèn món mới ở Thợ Rèn (ô + sao). Có gear_id: dùng món cũ cùng ô, kém 1 sao làm phôi, món mới giữ
// carry_plus_pct% cấp cường hoá của món cũ (làm tròn xuống); món cũ mất, không hoàn nguyên liệu.
func (e *Engine) gearForge(c *Character, d Intent) ([]Event, error) {
	if err := e.near(c, "forge"); err != nil {
		return nil, fmt.Errorf("Hãy đến gần Thợ Rèn")
	}
	cat := e.Data.Gear
	slot, ok := cat.Slot(d.GearSlot)
	if !ok {
		return nil, fmt.Errorf("Ô trang bị không hợp lệ")
	}
	st, ok := cat.Star(d.Star)
	if !ok {
		return nil, fmt.Errorf("Sao trang bị phải từ 1 đến 5")
	}
	if c.Gold < st.Forge.Gold {
		return nil, fmt.Errorf("Không đủ vàng (cần %d)", st.Forge.Gold)
	}
	plus := 0
	var ev []Event
	if d.GearID != "" {
		old, err := findGear(c, d.GearID)
		if err != nil {
			return nil, err
		}
		if old.Slot != slot.ID || old.Star != d.Star-1 || old.PetID != "" {
			return nil, fmt.Errorf("Phôi phải là món %s %d★ đang nằm trong túi", slot.Name, d.Star-1)
		}
		plus = old.Plus * cat.CarryPlusPct / 100
		ev = append(ev, event("gear_consume", fmt.Sprintf("Đã dùng %s làm phôi", e.gearLabel(old))))
		c.Gear = removeGear(c.Gear, old)
	}
	if err := e.takeItems(c, st.Forge.Materials); err != nil {
		return nil, err
	}
	c.Gold -= st.Forge.Gold
	g := &GearItem{ID: c.id("gear"), Slot: slot.ID, Star: d.Star, Plus: plus}
	// Dòng phụ: chọn không trùng trong kho, bỏ chỉ số đã là dòng chính của ô; giá trị gieo 0..1000.
	pool := []string{}
	for _, s := range cat.SubPool {
		dup := false
		for _, m := range slot.Main {
			dup = dup || m.Stat == s
		}
		if !dup {
			pool = append(pool, s)
		}
	}
	for i := 0; i < st.Subs && len(pool) > 0; i++ {
		k := c.RNG.Int(len(pool))
		g.Subs = append(g.Subs, GearSub{Stat: pool[k], RollPM: c.RNG.Int(1001)})
		pool = append(pool[:k], pool[k+1:]...)
	}
	c.Gear = append(c.Gear, g)
	if err := e.bagRoom(c); err != nil {
		return nil, err
	}
	ev = append(ev, event("gear_forge", "Rèn thành công "+e.gearLabel(g)),
		event("gear_cost", "Đã dùng "+e.itemList(st.Forge.Materials)),
		currencyEvent("gold", -st.Forge.Gold, "gear.forge", g.ID, c.Gold, fmt.Sprintf("Spent %d gold", st.Forge.Gold)))
	return ev, nil
}

func removeGear(list []*GearItem, g *GearItem) []*GearItem {
	out := list[:0:0]
	for _, x := range list {
		if x != g {
			out = append(out, x)
		}
	}
	return out
}

// enhanceCost trả số đá, vàng và tỉ lệ (điểm cơ bản, đã cộng bù trượt) cho lần cường hoá tiếp theo của món.
func (e *Engine) enhanceCost(g *GearItem) (stone string, stones, gold, rateBP int, ok bool) {
	cat := e.Data.Gear
	st, okS := cat.Star(g.Star)
	lv, okL := cat.Level(g.Plus + 1)
	if !okS || !okL || g.Plus >= cat.MaxPlus {
		return "", 0, 0, 0, false
	}
	rate := min(10000, lv.RateBP+g.FailStreak*cat.Enhance.FailBonusBP)
	return st.Enhance.Stone, lv.Stones, st.Enhance.GoldPerLevel * (g.Plus + 1), rate, true
}

// gearEnhance: cường hoá +1 ở Thợ Rèn (D36-4). Trượt: từ +6 trở lên tụt 1 cấp (không dưới safe_level), không
// bao giờ mất món; Bùa Bảo Hộ (chỉ dùng được khi đang ≥ safe_level+1) chặn tụt và mất sau lần thử.
func (e *Engine) gearEnhance(c *Character, d Intent) ([]Event, error) {
	if err := e.near(c, "forge"); err != nil {
		return nil, fmt.Errorf("Hãy đến gần Thợ Rèn")
	}
	cat := e.Data.Gear
	g, err := findGear(c, d.GearID)
	if err != nil {
		return nil, err
	}
	stone, stones, gold, rate, ok := e.enhanceCost(g)
	if !ok {
		return nil, fmt.Errorf("%s đã đạt cấp tối đa +%d", e.gearName(g), cat.MaxPlus)
	}
	risky := g.Plus > cat.Enhance.SafeLevel
	if d.Guard && (!risky || cat.Enhance.GuardItem == "") {
		return nil, fmt.Errorf("Chỉ cần Bùa Bảo Hộ khi cường hoá từ +%d trở lên", cat.Enhance.SafeLevel+1)
	}
	need := map[string]int{stone: stones}
	if d.Guard {
		need[cat.Enhance.GuardItem]++
	}
	if c.Gold < gold {
		return nil, fmt.Errorf("Không đủ vàng (cần %d)", gold)
	}
	if err := e.takeItems(c, need); err != nil {
		return nil, err
	}
	c.Gold -= gold
	ev := []Event{event("gear_cost", "Đã dùng "+e.itemList(need)), currencyEvent("gold", -gold, "gear.enhance", g.ID, c.Gold, fmt.Sprintf("Spent %d gold", gold))}
	from := g.Plus
	if c.RNG.Int(10000) < rate {
		g.Plus++
		g.FailStreak = 0
		return append([]Event{{Type: "gear_enhance", Detail: "success", Amount: g.Plus, Message: fmt.Sprintf("Cường hoá thành công: %s +%d → +%d", e.gearName(g), from, g.Plus)}}, ev...), nil
	}
	g.FailStreak++
	msg := fmt.Sprintf("Cường hoá thất bại: %s giữ +%d", e.gearName(g), g.Plus)
	detail := "fail"
	if risky && !d.Guard {
		g.Plus = max(cat.Enhance.SafeLevel, g.Plus-1)
		msg = fmt.Sprintf("Cường hoá thất bại: %s tụt +%d → +%d", e.gearName(g), from, g.Plus)
		detail = "drop"
	} else if risky {
		msg = fmt.Sprintf("Cường hoá thất bại: Bùa Bảo Hộ giữ %s ở +%d", e.gearName(g), g.Plus)
		detail = "guarded"
	}
	return append([]Event{{Type: "gear_enhance", Detail: detail, Amount: g.Plus, Message: msg}}, ev...), nil
}

// salvageReturn: nguyên liệu trả lại khi phân giải (salvage_pct% công thức rèn, làm tròn xuống).
func (e *Engine) salvageReturn(g *GearItem) map[string]int {
	out := map[string]int{}
	st, ok := e.Data.Gear.Star(g.Star)
	if !ok {
		return out
	}
	for id, n := range st.Forge.Materials {
		if k := n * e.Data.Gear.SalvagePct / 100; k > 0 {
			out[id] = k
		}
	}
	return out
}

// gearSalvage: phân giải món trong túi ở Thợ Rèn, nhận lại một phần nguyên liệu.
func (e *Engine) gearSalvage(c *Character, d Intent) ([]Event, error) {
	if err := e.near(c, "forge"); err != nil {
		return nil, fmt.Errorf("Hãy đến gần Thợ Rèn")
	}
	g, err := findGear(c, d.GearID)
	if err != nil {
		return nil, err
	}
	if g.PetID != "" {
		return nil, fmt.Errorf("Hãy tháo %s trước khi phân giải", e.gearName(g))
	}
	back := e.salvageReturn(g)
	c.Gear = removeGear(c.Gear, g)
	if need := inventory.Need(c.Inventory, e.Data.Items, back, e.bagCapacity(c), bagInstanceSlots(c)); need > 0 {
		return nil, errBagFull(need)
	}
	inventory.Add(c.Inventory, back)
	ev := []Event{event("gear_salvage", "Đã phân giải "+e.gearLabel(g))}
	if len(back) > 0 {
		ev = append(ev, event("item_gain", e.itemList(back)))
	}
	return ev, nil
}

// gearDiscard: bỏ món trong túi (ở đâu cũng được; không nhận lại gì).
func (e *Engine) gearDiscard(c *Character, d Intent) ([]Event, error) {
	g, err := findGear(c, d.GearID)
	if err != nil {
		return nil, err
	}
	if g.PetID != "" {
		return nil, fmt.Errorf("Hãy tháo %s trước khi bỏ", e.gearName(g))
	}
	c.Gear = removeGear(c.Gear, g)
	return []Event{event("item_discard", "Đã bỏ "+e.gearLabel(g))}, nil
}

// stripGear tháo mọi món của các pet sắp rời đội vĩnh viễn (thả, làm nguyên liệu cường hoá/dung hợp; P14-R02).
// Món về túi; phần không vừa đi vào MỘT thư equipment_return bắt buộc nhận (P19-R03a). Không có hòm thư mà túi
// không đủ chỗ thì từ chối cả lệnh (không bao giờ mất đồ). key: khóa lệnh để thư không trùng khi retry.
func (e *Engine) stripGear(c *Character, pets []*pet.Pet, key string) ([]Event, error) {
	ids := map[string]bool{}
	for _, p := range pets {
		ids[p.ID] = true
	}
	var taken []*GearItem
	for _, g := range c.Gear {
		if g.PetID != "" && ids[g.PetID] {
			taken = append(taken, g)
		}
	}
	if len(taken) == 0 {
		return nil, nil
	}
	sort.SliceStable(taken, func(i, j int) bool { return taken[i].ID < taken[j].ID })
	room := e.bagCapacity(c) - e.bagUsed(c)
	var ev []Event
	var mailIDs []string
	for _, g := range taken {
		g.PetID = ""
		if room > 0 {
			room--
			ev = append(ev, event("gear_unequip", e.gearLabel(g)+" đã về túi"))
			continue
		}
		mailIDs = append(mailIDs, g.ID)
	}
	if len(mailIDs) > 0 {
		if c.box == nil {
			return nil, fmt.Errorf("Túi đầy: cần thêm %d ô cho trang bị được tháo ra", len(mailIDs))
		}
		id, _, err := e.sendMailID(c, mail.Draft{Kind: mail.KindEquipmentReturn, SourceKey: key, Title: "Trang bị được tháo ra",
			Body:   "Linh thú rời đội nên trang bị được tháo ra. Túi đầy nên các món này chờ ở đây; dọn túi rồi nhận lại.",
			Attach: mail.Attachments{EquipmentIDs: mailIDs}, MustDeliver: true})
		if err != nil {
			return nil, err
		}
		for _, g := range taken {
			for _, m := range mailIDs {
				if g.ID == m {
					g.HeldByMail = id
				}
			}
		}
		ev = append(ev, event("mail_new", fmt.Sprintf("Túi đầy: %d trang bị đã vào hòm thư", len(mailIDs))))
	}
	e.refreshGear(c)
	return ev, nil
}

func (e *Engine) anyGearBonus(c *Character) bool {
	for _, p := range c.Pets {
		if p.Gear != nil {
			return true
		}
	}
	return false
}
