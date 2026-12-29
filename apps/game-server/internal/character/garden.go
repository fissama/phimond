package character

import (
	"fmt"
	"strings"

	"phimond/server/internal/content"
	"phimond/server/internal/world"
)

// Căn Mạch Linh Viên: vườn ngầm riêng của mỗi nhân vật. Vườn là một trạng thái (Inside), không phải map:
// nhân vật vẫn ở chỗ cũ trên server nhưng không đi lại/đánh được cho tới khi rời vườn. Rời vườn luôn
// đưa về Quảng Trường. Tăng trưởng tính lười theo đồng hồ server (không có tick nền).

// Garden là trạng thái vườn lưu cùng nhân vật.
type Garden struct {
	Level int `json:"level"`
	XP    int `json:"xp"`
	// Tiers: số tầng đã mở (tầng 1 mở sẵn). Cells dài Tiers × slots_per_tier, ô (tầng t, chỗ s) ở (t-1)*slots + s-1.
	Tiers   int            `json:"tiers"`
	Cells   []GardenCell   `json:"cells"`
	Seeds   map[string]int `json:"seeds"`
	Produce map[string]int `json:"produce"`
	// Book: số lần đã thu mỗi loại cây (sách sưu tập). Drops: vật phẩm rơi khi bắt sâu.
	Book   map[string]int `json:"book"`
	Drops  map[string]int `json:"drops"`
	Inside bool           `json:"inside,omitempty"`
	// Orders: bảng đơn hàng của ngày OrdersDay (garden_orders.go); làm mới khi sang ngày lúc người chơi thao tác.
	Orders    []GardenOrder `json:"orders,omitempty"`
	OrdersDay int64         `json:"orders_day,omitempty"`
	// FirstPlanted: tài khoản đã gieo lần đầu (lần đầu chín nhanh theo rules.first_plant_grow_s). Chỉ đặt một lần, không bao giờ xoá.
	FirstPlanted bool `json:"first_planted,omitempty"`
}

// GardenCell là một ô chậu. GrownMS là thời gian chín đã tích lũy tới SettledMS; cây chỉ lớn khi đất còn ẩm
// (trước MoistUntilMS). Hết ẩm = khát, ngừng lớn tới khi được tưới.
type GardenCell struct {
	Pot          string `json:"pot"`
	Crop         string `json:"crop,omitempty"`
	PlantedMS    int64  `json:"planted_ms,omitempty"`
	GrownMS      int64  `json:"grown_ms,omitempty"`
	SettledMS    int64  `json:"settled_ms,omitempty"`
	MoistUntilMS int64  `json:"moist_until_ms,omitempty"`
	// Mutation: cấp biến dị (0 = thường), quyết định lúc gieo. Pest: loài sâu sẽ xuất hiện khi GrownMS chạm PestAtMS.
	// Sâu không làm cây ngừng lớn; bắt sâu (garden.clear_pest) được vật phẩm + EXP, để sâu tới lúc thu thì mất một phần sản lượng.
	Mutation int    `json:"mutation,omitempty"`
	Pest     string `json:"pest,omitempty"`
	PestAtMS int64  `json:"pest_at_ms,omitempty"`
	// NeedMS: thời gian chín riêng của lần gieo đầu tiên (0 = theo bảng cây và chậu).
	NeedMS int64 `json:"need_ms,omitempty"`
}

var (
	errGardenOff     = fmt.Errorf("Căn Mạch Linh Viên chưa mở")
	errInGarden      = fmt.Errorf("Hãy rời Căn Mạch Linh Viên trước")
	errNotInGarden   = fmt.Errorf("Bạn chưa ở trong Căn Mạch Linh Viên")
	errFarWell       = fmt.Errorf("Hãy đến gần Giếng Linh Mạch")
	errBadCell       = fmt.Errorf("Ô chậu không hợp lệ")
	errCellBusy      = fmt.Errorf("Chậu này đang có cây")
	errCellEmpty     = fmt.Errorf("Chậu này chưa có cây")
	errNotRipe       = fmt.Errorf("Cây chưa chín")
	errUnknownCrop   = fmt.Errorf("Không có loại cây này")
	errGardenGold    = fmt.Errorf("Không đủ vàng")
	errBadQuantity   = fmt.Errorf("Số lượng không hợp lệ")
	errNoSeed        = fmt.Errorf("Hết hạt giống loại này")
	errNoProduce     = fmt.Errorf("Không đủ nông sản để bán")
	errStackFull     = fmt.Errorf("Kho vườn đã đầy loại này")
	errPotMax        = fmt.Errorf("Chậu đã ở hạng cao nhất")
	errAllTiersOpen  = fmt.Errorf("Đã mở hết các tầng")
	errBadPot        = fmt.Errorf("Kiểu chậu không hợp lệ")
	errAlreadyInside = fmt.Errorf("Bạn đang ở trong Căn Mạch Linh Viên")
	errNoPest        = fmt.Errorf("Không có sâu ở chậu này")
)

// gardenBlocked: lệnh cần vị trí trên map, không dùng được khi đang ở trong vườn.
var gardenBlocked = map[string]bool{"world.move": true, "world.portal": true, "world.encounter": true,
	"pillar.travel": true, "arena.challenge": true, "starter.choose": true, "npc.interact": true, "story.act": true}

// gardenOp xử lý mọi lệnh "garden.*".
func (e *Engine) gardenOp(c *Character, op string, d Intent) ([]Event, error) {
	g := e.Data.Garden
	if g == nil {
		return nil, errGardenOff
	}
	now := e.nowMS()
	switch op {
	case "garden.enter":
		return e.gardenEnter(c, d.Source)
	case "garden.leave":
		if c.Garden == nil || !c.Garden.Inside {
			return nil, errNotInGarden
		}
		c.Garden.Inside = false
		to := e.Data.Maps[g.Rules.ExitMap]
		return append([]Event{event("garden_leave", "Bạn trở lên mặt đất")}, e.placeAt(c, to.ID, to.SpawnDefault)...), nil
	}
	if c.Garden == nil || !c.Garden.Inside {
		return nil, errNotInGarden
	}
	gd := c.Garden
	var pre []Event
	if e.refreshOrders(c, gd, now) {
		pre = append(pre, Event{Type: "garden_orders_new", Amount: len(gd.Orders), Message: "Bảng đơn hàng hôm nay đã có đơn mới"})
	}
	switch op {
	case "garden.orders":
		return pre, nil
	case "garden.deliver":
		ev, err := e.gardenDeliver(c, gd, d.Slot)
		return append(pre, ev...), err
	}
	ev, err := e.gardenCellOp(c, gd, op, d, now)
	if err != nil {
		return nil, err
	}
	return append(pre, ev...), nil
}

// gardenCellOp: các lệnh trong vườn ngoài bảng đơn (mua/bán, tầng, chậu, ô).
func (e *Engine) gardenCellOp(c *Character, gd *Garden, op string, d Intent, now int64) ([]Event, error) {
	g := e.Data.Garden
	switch op {
	case "garden.buy_seed":
		cr, err := e.unlockedCrop(gd, d.CropID)
		if err != nil {
			return nil, err
		}
		if d.Quantity < 1 || d.Quantity > 99 {
			return nil, errBadQuantity
		}
		if gd.Seeds[cr.ID]+d.Quantity > g.Rules.StackMax {
			return nil, errStackFull
		}
		cost := cr.SeedPrice * d.Quantity
		if c.Gold < cost {
			return nil, errGardenGold
		}
		c.Gold -= cost
		gd.Seeds[cr.ID] += d.Quantity
		return []Event{event("garden_seed_gain", fmt.Sprintf("Hạt %s ×%d", cr.Name, d.Quantity)),
			currencyEvent("gold", -cost, "garden.seed", cr.ID, c.Gold, fmt.Sprintf("Đã trả %d vàng", cost))}, nil
	case "garden.sell":
		if d.Quantity < 1 || d.Quantity > g.Rules.StackMax {
			return nil, errBadQuantity
		}
		stock, name, price := gd.Produce, "", 0
		if cr, ok := g.Crops[d.CropID]; ok {
			name, price = cr.Name, cr.SellPrice
		} else if p, ok := g.PestByDrop(d.CropID); ok {
			stock, name, price = gd.Drops, p.DropName, p.DropPrice
		} else {
			return nil, errUnknownCrop
		}
		if stock[d.CropID] < d.Quantity {
			return nil, errNoProduce
		}
		gain := price * d.Quantity
		stock[d.CropID] -= d.Quantity
		if stock[d.CropID] == 0 {
			delete(stock, d.CropID)
		}
		c.Gold += gain
		return []Event{event("garden_sell", fmt.Sprintf("Bán %s ×%d", name, d.Quantity)),
			currencyEvent("gold", gain, "garden.sell", d.CropID, c.Gold, fmt.Sprintf("Nhận %d vàng", gain))}, nil
	case "garden.unlock_tier":
		next, ok := g.Tier(gd.Tiers + 1)
		if !ok {
			return nil, errAllTiersOpen
		}
		if gd.Level < next.UnlockLevel {
			return nil, fmt.Errorf("Cần cấp vườn %d để mở tầng %d", next.UnlockLevel, next.Tier)
		}
		if c.Gold < next.UnlockCost {
			return nil, errGardenGold
		}
		c.Gold -= next.UnlockCost
		gd.Tiers++
		for i := 0; i < g.Rules.SlotsPerTier; i++ {
			gd.Cells = append(gd.Cells, GardenCell{Pot: g.DefaultPot})
		}
		kind := "garden_tier_open"
		if next.Sealed {
			kind = "garden_seal_break"
		}
		return []Event{event(kind, fmt.Sprintf("Tầng %d đã mở", next.Tier)),
			currencyEvent("gold", -next.UnlockCost, "garden.tier", fmt.Sprint(next.Tier), c.Gold, fmt.Sprintf("Đã trả %d vàng", next.UnlockCost))}, nil
	}
	if op == "garden.tend" {
		return e.gardenTend(c, gd, d.CropID, now)
	}
	cell, err := e.gardenCell(gd, d.Tier, d.Slot)
	if err != nil {
		return nil, err
	}
	e.settle(cell, now)
	switch op {
	case "garden.plant":
		if cell.Crop != "" {
			return nil, errCellBusy
		}
		cr, err := e.unlockedCrop(gd, d.CropID)
		if err != nil {
			return nil, err
		}
		if gd.Seeds[cr.ID] < 1 {
			return nil, errNoSeed
		}
		return []Event{e.plantCell(c, gd, cell, cr, d.Tier, now)}, nil
	case "garden.clear_pest":
		ev, xp, err := e.catchPest(gd, cell)
		if err != nil {
			return nil, err
		}
		return append([]Event{ev}, e.gardenXP(gd, xp)...), nil
	case "garden.water":
		if cell.Crop == "" {
			return nil, errCellEmpty
		}
		if cell.GrownMS >= e.needMS(cell) {
			return nil, fmt.Errorf("Cây đã chín, hãy thu hoạch")
		}
		cell.MoistUntilMS = now + e.moistMS(cell)
		return []Event{event("garden_water", "Đã tưới")}, nil
	case "garden.harvest":
		ev, xp, err := e.harvestCell(c, gd, cell)
		if err != nil {
			return nil, err
		}
		return append([]Event{ev}, e.gardenXP(gd, xp)...), nil
	case "garden.upgrade_pot":
		cur := g.Pots[cell.Pot]
		next := g.PotOfGrade(cur.Grade + 1)
		if len(next) == 0 {
			return nil, errPotMax
		}
		to := next[0]
		if gd.Level < to.UnlockLevel {
			return nil, fmt.Errorf("Cần cấp vườn %d để nâng chậu hạng %d", to.UnlockLevel, to.Grade)
		}
		if c.Gold < to.UpgradeCost {
			return nil, errGardenGold
		}
		c.Gold -= to.UpgradeCost
		cell.Pot = to.ID
		e.progress(c, "garden_pot_upgrade", to.ID) // mốc cho quest dạy nâng chậu (P17)
		return []Event{event("garden_pot_upgrade", fmt.Sprintf("Chậu lên hạng %d: %s", to.Grade, to.Name)),
			currencyEvent("gold", -to.UpgradeCost, "garden.pot", to.ID, c.Gold, fmt.Sprintf("Đã trả %d vàng", to.UpgradeCost))}, nil
	case "garden.set_pot":
		cur, want := g.Pots[cell.Pot], g.Pots[d.PotID]
		if want.ID == "" || want.Grade != cur.Grade {
			return nil, errBadPot
		}
		cell.Pot = want.ID
		return []Event{event("garden_pot_skin", "Đổi kiểu chậu: "+want.Name)}, nil
	}
	return nil, fmt.Errorf("unsupported operation")
}

// plantCell gieo cây vào ô trống (đã kiểm hạt/cấp): trừ hạt, tưới luôn, quyết định biến dị và sâu.
func (e *Engine) plantCell(c *Character, gd *Garden, cell *GardenCell, cr content.GardenCrop, tier int, now int64) Event {
	gd.Seeds[cr.ID]--
	if gd.Seeds[cr.ID] == 0 {
		delete(gd.Seeds, cr.ID)
	}
	*cell = GardenCell{Pot: cell.Pot, Crop: cr.ID, PlantedMS: now, SettledMS: now}
	if first := int64(e.Data.Garden.Rules.FirstPlantGrowS); first > 0 && !gd.FirstPlanted && first*1000 < e.needMS(cell) {
		cell.NeedMS = first * 1000 // móc nhử 2 phút đầu: lần gieo đầu của tài khoản chín rất nhanh
	}
	gd.FirstPlanted = true
	cell.MoistUntilMS = now + e.moistMS(cell) // gieo xong là tưới luôn
	e.rollPlant(c, cell, tier)
	return Event{Type: "garden_plant", TargetID: cr.ID, Amount: cell.Mutation, Message: "Đã gieo " + cr.Name}
}

// pestActive: sâu đã xuất hiện trên ô (ô đã settle).
func pestActive(cell *GardenCell) bool {
	return cell.Crop != "" && cell.Pest != "" && cell.GrownMS >= cell.PestAtMS
}

// catchPest bắt sâu đang bám: nhận vật phẩm rơi; trả EXP thưởng để người gọi cộng.
func (e *Engine) catchPest(gd *Garden, cell *GardenCell) (Event, int, error) {
	g := e.Data.Garden
	if !pestActive(cell) {
		return Event{}, 0, errNoPest
	}
	p, _ := g.Pest(cell.Pest)
	if gd.Drops[p.Drop]+1 > g.Rules.StackMax {
		return Event{}, 0, errStackFull
	}
	cell.Pest, cell.PestAtMS = "", 0
	gd.Drops[p.Drop]++
	ev := Event{Type: "garden_pest_caught", TargetID: p.ID, Amount: 1, Message: fmt.Sprintf("Bắt được %s, nhận %s", p.Name, p.DropName)}
	return ev, g.Crops[cell.Crop].Exp * g.Rules.PestExpPct / 100, nil
}

// harvestCell thu cây đã chín (ô đã settle). Sâu còn bám thì mất pest_yield_cut_pct% sản lượng (tối thiểu 1).
// Trả EXP thưởng để người gọi cộng.
func (e *Engine) harvestCell(c *Character, gd *Garden, cell *GardenCell) (Event, int, error) {
	g := e.Data.Garden
	if cell.Crop == "" {
		return Event{}, 0, errCellEmpty
	}
	if cell.GrownMS < e.needMS(cell) {
		return Event{}, 0, errNotRipe
	}
	cr := g.Crops[cell.Crop]
	n := cr.YieldMin + c.RNG.Int(cr.YieldMax-cr.YieldMin+1)
	mut := cell.Mutation
	if mut > 0 && mut <= len(g.Rules.Mutations) {
		n *= g.Rules.Mutations[mut-1].YieldMul
	}
	bitten := pestActive(cell)
	if bitten {
		n = max(1, n*(100-g.Rules.PestYieldCutPct)/100)
	}
	if gd.Produce[cr.ID]+n > g.Rules.StackMax {
		return Event{}, 0, errStackFull
	}
	gd.Produce[cr.ID] += n
	gd.Book[cr.ID]++
	*cell = GardenCell{Pot: cell.Pot}
	msg := fmt.Sprintf("Thu %s ×%d", cr.Name, n)
	if mut > 0 {
		msg = fmt.Sprintf("%s biến dị %s! Thu %s ×%d", cr.Name, g.Rules.Mutations[mut-1].Name, cr.Name, n)
	}
	if bitten {
		msg += " (sâu đã cắn mất một phần)"
	}
	return Event{Type: "garden_harvest", Amount: n, TargetID: cr.ID, Detail: fmt.Sprint(mut), Message: msg}, e.harvestExp(cr, e.nowMS()), nil
}

// gardenTend "chăm cả vườn" bằng một lệnh: ở mọi tầng đã mở, bắt sâu, thu cây chín, tưới cây khát và (nếu có
// seedID và còn hạt) gieo lại chậu trống. Bỏ qua ô không làm được (kho đầy, hết hạt); EXP cộng một lần ở cuối.
// Mỗi sự kiện theo ô có ActorID "cell:<chỉ số 0-based>" để client chạy hiệu ứng đúng chậu.
func (e *Engine) gardenTend(c *Character, gd *Garden, seedID string, now int64) ([]Event, error) {
	g := e.Data.Garden
	if !g.Rules.TendEnabled {
		return nil, fmt.Errorf("Chưa có công cụ chăm cả vườn")
	}
	if gd.Level < g.Rules.TendUnlockLevel {
		return nil, fmt.Errorf("Cần cấp vườn %d để chăm cả vườn", g.Rules.TendUnlockLevel)
	}
	var seed *content.GardenCrop
	if seedID != "" {
		cr, err := e.unlockedCrop(gd, seedID)
		if err != nil {
			return nil, err
		}
		seed = &cr
	}
	per := g.Rules.SlotsPerTier
	var ev []Event
	xp, caught, cut, watered, planted, skipped := 0, 0, 0, 0, 0, 0
	for i := range gd.Cells {
		cell := &gd.Cells[i]
		if i >= gd.Tiers*per {
			break
		}
		e.settle(cell, now)
		tag := fmt.Sprintf("cell:%d", i)
		if pestActive(cell) {
			if x, gain, err := e.catchPest(gd, cell); err == nil {
				x.ActorID = tag
				ev, xp, caught = append(ev, x), xp+gain, caught+1
			} else {
				skipped++
			}
		}
		if cell.Crop != "" && cell.GrownMS >= e.needMS(cell) {
			if x, gain, err := e.harvestCell(c, gd, cell); err == nil {
				x.ActorID = tag
				ev, xp, cut = append(ev, x), xp+gain, cut+1
			} else {
				skipped++
				continue
			}
		}
		switch {
		case cell.Crop == "" && seed != nil && gd.Seeds[seed.ID] > 0:
			x := e.plantCell(c, gd, cell, *seed, i/per+1, now)
			x.ActorID = tag
			ev, planted = append(ev, x), planted+1
		case cell.Crop != "" && now >= cell.MoistUntilMS && cell.GrownMS < e.needMS(cell):
			cell.MoistUntilMS = now + e.moistMS(cell)
			ev, watered = append(ev, Event{Type: "garden_water", ActorID: tag, Message: "Đã tưới"}), watered+1
		}
	}
	if caught+cut+watered+planted == 0 {
		if skipped > 0 {
			return nil, errStackFull
		}
		return nil, fmt.Errorf("Vườn chưa có việc gì cần làm")
	}
	parts := []string{}
	for _, p := range []struct {
		n    int
		what string
	}{{cut, "thu %d cây"}, {caught, "bắt %d sâu"}, {watered, "tưới %d chậu"}, {planted, "gieo %d hạt"}} {
		if p.n > 0 {
			parts = append(parts, fmt.Sprintf(p.what, p.n))
		}
	}
	msg := "Đã chăm vườn: " + strings.Join(parts, ", ")
	if skipped > 0 {
		msg += fmt.Sprintf(" (bỏ qua %d chậu vì kho đầy)", skipped)
	}
	ev = append(ev, Event{Type: "garden_tend", Amount: caught + cut + watered + planted, Message: msg})
	if xp > 0 {
		ev = append(ev, e.gardenXP(gd, xp)...)
	}
	return ev, nil
}

// gardenEnter: vào vườn từ giếng ở Điền Trang (đứng kề) hoặc từ nút Menu (ở đâu cũng được, ngoài trận).
func (e *Engine) gardenEnter(c *Character, source string) ([]Event, error) {
	g := e.Data.Garden
	if !c.started() {
		return nil, errNeedStarter
	}
	if c.Garden != nil && c.Garden.Inside {
		return nil, errAlreadyInside
	}
	switch source {
	case "well":
		w := g.Rules.Entrance
		if c.MapID != w.Map || world.Chebyshev(c.X, c.Y, w.X, w.Y) > interactRange {
			return nil, errFarWell
		}
	case "menu":
	default:
		return nil, fmt.Errorf("Nguồn vào vườn không hợp lệ")
	}
	ev := []Event{}
	if c.Garden == nil {
		c.Garden = &Garden{Level: 1, Tiers: 1, Seeds: map[string]int{}, Produce: map[string]int{}, Book: map[string]int{}, Drops: map[string]int{}}
		for i := 0; i < g.Rules.SlotsPerTier; i++ {
			c.Garden.Cells = append(c.Garden.Cells, GardenCell{Pot: g.DefaultPot})
		}
		for id, n := range g.Rules.StarterSeeds {
			c.Garden.Seeds[id] += n
		}
		ev = append(ev, event("garden_first_visit", "Linh Mạch tặng bạn ít hạt giống đầu tiên"))
	}
	c.Garden.normalize()
	c.Garden.Inside = true
	e.refreshOrders(c, c.Garden, e.nowMS())
	return append(ev, event("garden_enter", "Bạn bước xuống Căn Mạch Linh Viên")), nil
}

// normalize điền map rỗng cho save cũ/JSON thiếu trường.
func (g *Garden) normalize() {
	if g.Seeds == nil {
		g.Seeds = map[string]int{}
	}
	if g.Produce == nil {
		g.Produce = map[string]int{}
	}
	if g.Book == nil {
		g.Book = map[string]int{}
	}
	if g.Drops == nil {
		g.Drops = map[string]int{}
	}
}

func (e *Engine) unlockedCrop(gd *Garden, id string) (content.GardenCrop, error) {
	cr, ok := e.Data.Garden.Crops[id]
	if !ok {
		return cr, errUnknownCrop
	}
	if gd.Level < cr.UnlockLevel {
		return cr, fmt.Errorf("Cần cấp vườn %d để trồng %s", cr.UnlockLevel, cr.Name)
	}
	return cr, nil
}

// gardenCell trả ô (tầng, chỗ) 1-based nếu tầng đã mở.
func (e *Engine) gardenCell(gd *Garden, tier, slot int) (*GardenCell, error) {
	per := e.Data.Garden.Rules.SlotsPerTier
	if tier < 1 || tier > gd.Tiers || slot < 1 || slot > per {
		return nil, errBadCell
	}
	i := (tier-1)*per + slot - 1
	if i >= len(gd.Cells) {
		return nil, errBadCell
	}
	gd.normalize()
	return &gd.Cells[i], nil
}

// needMS: thời gian chín của cây trong ô, đã trừ phần chậu rút ngắn.
func (e *Engine) needMS(cell *GardenCell) int64 {
	if cell.NeedMS > 0 {
		return cell.NeedMS
	}
	g := e.Data.Garden
	cr := g.Crops[cell.Crop]
	cut := g.Pots[cell.Pot].GrowCutPct
	return int64(cr.GrowS) * 1000 * int64(100-cut) / 100
}

// moistMS: một lần tưới giữ ẩm một phần thời gian chín, kẹp trong [moist_min_s, moist_max_s]. Cây chín lâu
// (từ moist_full_from_s) thì một lần tưới giữ ẩm tới khi chín: người vào ít không bị phạt.
func (e *Engine) moistMS(cell *GardenCell) int64 {
	r := e.Data.Garden.Rules
	need := e.needMS(cell)
	if r.MoistFullFromS > 0 && need >= int64(r.MoistFullFromS)*1000 {
		return need
	}
	ms := need * int64(r.MoistSharePct) / 100
	return min(max(ms, int64(r.MoistMinS)*1000), int64(r.MoistMaxS)*1000)
}

// settle cộng thời gian lớn từ lần tính trước tới now; cây chỉ lớn khi còn ẩm (sâu không làm dừng).
func (e *Engine) settle(cell *GardenCell, now int64) {
	if cell.Crop == "" || now <= cell.SettledMS {
		return
	}
	if end := min(now, cell.MoistUntilMS); end > cell.SettledMS {
		cell.GrownMS += end - cell.SettledMS
	}
	cell.SettledMS = now
	cell.GrownMS = min(cell.GrownMS, e.needMS(cell))
}

// tideFamily: họ cây được Triều Mạch dâng ở thời điểm nowMS ("" nếu tắt). Tuần tính theo giờ VN (UTC+7), thứ Hai 0h là đầu tuần;
// 1970-01-01 là thứ Năm nên số tuần = (số ngày VN + 3) / 7.
func (e *Engine) tideFamily(nowMS int64) string {
	cyc := e.Data.Garden.Rules.Tide.Cycle
	if len(cyc) == 0 {
		return ""
	}
	days := (nowMS + 7*3_600_000) / 86_400_000
	return cyc[int((days+3)/7)%len(cyc)]
}

// mutationBonusPct: tổng % cộng vào tỉ lệ biến dị của ô lúc gieo: chậu + Triều Mạch nếu cây thuộc họ đang được dâng.
func (e *Engine) mutationBonusPct(cell *GardenCell, nowMS int64) int {
	g := e.Data.Garden
	bonus := g.Pots[cell.Pot].MutationBonusPct
	if fam := e.tideFamily(nowMS); fam != "" && g.Crops[cell.Crop].Family == fam {
		bonus += g.Rules.Tide.MutationPct
	}
	return bonus
}

// harvestExp: EXP vườn khi thu một cây; họ đang được Triều Mạch dâng cộng thêm ExpPct% (ít nhất +1).
func (e *Engine) harvestExp(cr content.GardenCrop, nowMS int64) int {
	t := e.Data.Garden.Rules.Tide
	if fam := e.tideFamily(nowMS); fam != "" && cr.Family == fam && t.ExpPct > 0 {
		return max(cr.Exp+1, cr.Exp*(100+t.ExpPct)/100)
	}
	return cr.Exp
}

// rollPlant quyết định biến dị và sâu bọ lúc gieo (RNG nhân vật, xác định được để test).
func (e *Engine) rollPlant(c *Character, cell *GardenCell, tier int) {
	r := e.Data.Garden.Rules
	roll, acc := c.RNG.Int(1000), 0
	bonus := e.mutationBonusPct(cell, e.nowMS()) // chậu hạng cao (G25) và Triều Mạch tăng tỉ lệ biến dị
	for i := len(r.Mutations) - 1; i >= 0; i-- { // hiếm nhất trước
		acc += r.Mutations[i].ChancePM * (100 + bonus) / 100
		if roll < acc {
			cell.Mutation = r.Mutations[i].Level
			break
		}
	}
	if c.RNG.Int(1000) >= r.PestChancePM {
		return
	}
	total := 0
	for _, p := range r.Pests {
		if p.MinTier <= tier {
			total += p.Weight
		}
	}
	if total == 0 {
		return
	}
	pick := c.RNG.Int(total)
	for _, p := range r.Pests {
		if p.MinTier > tier {
			continue
		}
		if pick < p.Weight {
			cell.Pest = p.ID
			break
		}
		pick -= p.Weight
	}
	pct := r.PestAtMinPct + c.RNG.Int(r.PestAtMaxPct-r.PestAtMinPct+1)
	cell.PestAtMS = e.needMS(cell) * int64(pct) / 100
}

// GardenStage trả giai đoạn hiện tại của ô (seed/sprout/grow/sparkle/ripe) và cờ khát, tính tới now.
// Dùng cho test và cho client tham chiếu; không đổi trạng thái lưu.
func (e *Engine) GardenStage(cell GardenCell, now int64) (stage string, thirsty bool) {
	if cell.Crop == "" {
		return "", false
	}
	e.settle(&cell, now)
	need := e.needMS(&cell)
	pct := int(cell.GrownMS * 100 / need)
	for _, s := range e.Data.Garden.Rules.Stages {
		if pct >= s.FromPct {
			stage = s.ID
		}
	}
	return stage, cell.GrownMS < need && now >= cell.MoistUntilMS
}

// GardenPestActive báo ô đang có sâu bám (tính tới now).
func (e *Engine) GardenPestActive(cell GardenCell, now int64) bool {
	if cell.Crop == "" || cell.Pest == "" {
		return false
	}
	e.settle(&cell, now)
	return cell.GrownMS >= cell.PestAtMS
}

// gardenXP cộng EXP vườn và lên cấp.
func (e *Engine) gardenXP(gd *Garden, xp int) []Event {
	r := e.Data.Garden.Rules
	gd.XP += xp
	ev := []Event{{Type: "garden_exp", Amount: xp, Message: fmt.Sprintf("+%d EXP vườn", xp)}}
	for gd.Level < r.MaxLevel && gd.XP >= r.LevelExp[gd.Level] {
		gd.XP -= r.LevelExp[gd.Level]
		gd.Level++
		ev = append(ev, Event{Type: "garden_level", Amount: gd.Level, Message: fmt.Sprintf("Vườn lên cấp %d", gd.Level)})
	}
	if gd.Level >= r.MaxLevel {
		gd.XP = 0
	}
	return ev
}

// leaveGardenOnLoad: nạp nhân vật khi đang ở trong vườn (mất kết nối/đăng nhập lại) thì đưa lên Quảng Trường.
func (e *Engine) leaveGardenOnLoad(c *Character) bool {
	if c.Garden == nil || !c.Garden.Inside || e.Data.Garden == nil {
		return false
	}
	c.Garden.Inside = false
	to := e.Data.Maps[e.Data.Garden.Rules.ExitMap]
	c.MapID, c.X, c.Y = to.ID, to.SpawnDefault.X, to.SpawnDefault.Y
	return true
}

func isGardenOp(op string) bool { return strings.HasPrefix(op, "garden.") }
