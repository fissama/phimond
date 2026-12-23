package character

import (
	"fmt"
	"phimond/server/internal/content"
	"phimond/server/internal/inventory"
	"phimond/server/internal/world"
	"sort"
)

// P19a — túi theo ô, quầy NPC, bán/bỏ (thiết kế: .ai/plan/phases/P19-items/P19-design.md §5–§6).

// bagCapacity: số ô tối đa của túi nhân vật.
func (e *Engine) bagCapacity(c *Character) int { return inventory.Capacity(c.BagSlots, e.Data.Rules) }

// bagUsed: số ô đang dùng.
// Trang bị chưa mặc (P14) và trứng (P16) chiếm mỗi món 1 ô.
func (e *Engine) bagUsed(c *Character) int {
	return inventory.SlotsUsed(c.Inventory, e.Data.Items, bagInstanceSlots(c))
}

// errBagFull báo cần thêm bao nhiêu ô.
func errBagFull(need int) error { return fmt.Errorf("Túi đầy: cần thêm %d ô trống", need) }

// shopNear tìm NPC shop đang đứng gần: theo npc_id nếu có, nếu không lấy NPC shop gần nhất (ổn định theo khoảng cách rồi id).
// Trả quầy của NPC; NPC chưa khai báo quầy (chỉ có ở NPC thử nghiệm) dùng quầy mặc định cũ.
func (e *Engine) shopNear(c *Character, npcID string) (content.NPC, content.Shop, error) {
	var found *content.NPC
	if npcID != "" {
		n, err := e.npcNear(c, npcID)
		if err != nil || !has(n.Roles, "shop") {
			return n, content.Shop{}, fmt.Errorf("Hãy đến gần NPC bán hàng")
		}
		found = &n
	} else {
		ids := []string{}
		for id, n := range e.Data.NPCs {
			if n.MapID == c.MapID && has(n.Roles, "shop") && world.Chebyshev(n.X, n.Y, c.X, c.Y) <= interactRange {
				ids = append(ids, id)
			}
		}
		if len(ids) == 0 {
			return content.NPC{}, content.Shop{}, fmt.Errorf("Hãy đến gần NPC có chức năng shop")
		}
		sort.Slice(ids, func(i, j int) bool {
			a, b := e.Data.NPCs[ids[i]], e.Data.NPCs[ids[j]]
			da, db := world.Chebyshev(a.X, a.Y, c.X, c.Y), world.Chebyshev(b.X, b.Y, c.X, c.Y)
			if da != db {
				return da < db
			}
			return ids[i] < ids[j]
		})
		n := e.Data.NPCs[ids[0]]
		found = &n
	}
	s, ok := e.Data.ShopFor(found.ID)
	if !ok {
		s = e.Data.LegacyStock()
	}
	return *found, s, nil
}

func stockPrice(s content.Shop, id string) (int, bool) {
	en, ok := stockEntry(s, id)
	return en.Price, ok
}

func stockEntry(s content.Shop, id string) (content.ShopEntry, bool) {
	for _, en := range s.Stock {
		if en.Item == id {
			return en, true
		}
	}
	return content.ShopEntry{}, false
}

// checkDaily: món có giới hạn ngày (P19e) — từ chối nếu mua vượt phần còn lại hôm nay.
func (e *Engine) checkDaily(c *Character, en content.ShopEntry, it content.Item, qty int) error {
	if left := e.dailyLeft(c, en); left >= 0 && qty > left {
		if left == 0 {
			return fmt.Errorf("Hôm nay đã mua đủ %s (tối đa %d mỗi ngày)", it.Name, en.DailyLimit)
		}
		return fmt.Errorf("Hôm nay chỉ còn mua được %d %s", left, it.Name)
	}
	return nil
}

// shopBuy: mua ở quầy NPC (vàng). Kiểm còn ô trước khi trừ tiền; thiếu ô thì từ chối cả lệnh.
func (e *Engine) shopBuy(c *Character, d Intent) ([]Event, error) {
	if d.NPCID == content.CrystalShopID {
		return e.crystalBuy(c, d)
	}
	_, s, err := e.shopNear(c, d.NPCID)
	if err != nil {
		return nil, err
	}
	it, ok := e.Data.Items[d.ItemID]
	if !ok || d.Quantity < 1 || d.Quantity > 99 {
		return nil, fmt.Errorf("Vật phẩm hoặc số lượng không hợp lệ")
	}
	en, ok := stockEntry(s, it.ID)
	if !ok {
		return nil, fmt.Errorf("NPC này không bán %s", it.Name)
	}
	price := en.Price
	if err := e.checkDaily(c, en, it, d.Quantity); err != nil {
		return nil, err
	}
	cost := price * d.Quantity
	if c.Gold < cost {
		return nil, fmt.Errorf("Không đủ vàng")
	}
	if need := inventory.Need(c.Inventory, e.Data.Items, map[string]int{it.ID: d.Quantity}, e.bagCapacity(c), bagInstanceSlots(c)); need > 0 {
		return nil, errBagFull(need)
	}
	c.Gold -= cost
	if en.DailyLimit > 0 {
		e.addDaily(c, it.ID, d.Quantity)
	}
	inventory.Add(c.Inventory, map[string]int{it.ID: d.Quantity})
	return []Event{event("item_gain", fmt.Sprintf("%s ×%d", it.Name, d.Quantity)), currencyEvent("gold", -cost, "shop.buy", it.ID, c.Gold, fmt.Sprintf("Spent %d gold", cost))}, nil
}

// crystalBuy: quầy Tinh Thạch (mở từ menu, không cần NPC). Chỉ có hàng khi shops.json khai báo quầy "crystal".
func (e *Engine) crystalBuy(c *Character, d Intent) ([]Event, error) {
	s, ok := e.Data.ShopFor(content.CrystalShopID)
	if !ok {
		return nil, fmt.Errorf("Quầy Tinh Thạch chưa mở")
	}
	it, ok := e.Data.Items[d.ItemID]
	if !ok || d.Quantity < 1 || d.Quantity > 99 {
		return nil, fmt.Errorf("Vật phẩm hoặc số lượng không hợp lệ")
	}
	en, ok := stockEntry(s, it.ID)
	if !ok {
		return nil, fmt.Errorf("Quầy Tinh Thạch không bán %s", it.Name)
	}
	price := en.Price
	if err := e.checkDaily(c, en, it, d.Quantity); err != nil {
		return nil, err
	}
	cost := price * d.Quantity
	if c.Crystals < cost {
		return nil, fmt.Errorf("Không đủ Tinh Thạch")
	}
	if need := inventory.Need(c.Inventory, e.Data.Items, map[string]int{it.ID: d.Quantity}, e.bagCapacity(c), bagInstanceSlots(c)); need > 0 {
		return nil, errBagFull(need)
	}
	c.Crystals -= cost
	if en.DailyLimit > 0 {
		e.addDaily(c, it.ID, d.Quantity)
	}
	inventory.Add(c.Inventory, map[string]int{it.ID: d.Quantity})
	return []Event{event("item_gain", fmt.Sprintf("%s ×%d", it.Name, d.Quantity)), currencyEvent("crystals", -cost, "shop.crystal", it.ID, c.Crystals, fmt.Sprintf("Đã dùng %d Tinh Thạch", cost))}, nil
}

// itemSell: bán cho NPC shop lấy vàng; đồ khóa hoặc giá bán 0 không bán được.
func (e *Engine) itemSell(c *Character, d Intent) ([]Event, error) {
	if _, _, err := e.shopNear(c, d.NPCID); err != nil {
		return nil, err
	}
	it, ok := e.Data.Items[d.ItemID]
	if !ok || d.Quantity < 1 || d.Quantity > 999 {
		return nil, fmt.Errorf("Vật phẩm hoặc số lượng không hợp lệ")
	}
	if !it.Sellable() {
		return nil, fmt.Errorf("%s không bán được", it.Name)
	}
	if err := inventory.Remove(c.Inventory, it.ID, d.Quantity); err != nil {
		return nil, err
	}
	gain := *it.SellPrice * d.Quantity
	c.Gold += gain
	return []Event{event("item_spend", fmt.Sprintf("Bán %s ×%d", it.Name, d.Quantity)), currencyEvent("gold", gain, "item.sell", it.ID, c.Gold, fmt.Sprintf("Received %d gold", gain))}, nil
}

// itemDiscard: bỏ đồ khỏi túi. Id không còn trong catalog (đồ cũ) vẫn bỏ được.
func (e *Engine) itemDiscard(c *Character, d Intent) ([]Event, error) {
	if d.Quantity < 1 || d.Quantity > 999 {
		return nil, fmt.Errorf("Số lượng không hợp lệ")
	}
	name := d.ItemID
	if it, ok := e.Data.Items[d.ItemID]; ok {
		if !it.CanDiscard() {
			return nil, fmt.Errorf("%s không bỏ được", it.Name)
		}
		name = it.Name
	}
	if err := inventory.Remove(c.Inventory, d.ItemID, d.Quantity); err != nil {
		return nil, err
	}
	return []Event{event("item_discard", fmt.Sprintf("Đã bỏ %s ×%d", name, d.Quantity))}, nil
}
