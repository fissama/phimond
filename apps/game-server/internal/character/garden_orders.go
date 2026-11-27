package character

import (
	"fmt"
	"strings"
)

// GardenOrder là một đơn hàng trong bảng đơn hằng ngày của vườn: giao đủ Items (lấy từ kho nông sản) để nhận
// Exp vườn + Gold. Đơn đã giao giữ lại với Done để người chơi thấy hôm nay đã xong bao nhiêu.
type GardenOrder struct {
	Items []GardenOrderItem `json:"items"`
	Exp   int               `json:"exp"`
	Gold  int               `json:"gold"`
	Done  bool              `json:"done,omitempty"`
	// Seed/SeedQty: hạt thưởng thêm (cây mở mới nhất lúc tạo đơn); Crystals: Tinh Thạch thưởng.
	Seed     string `json:"seed,omitempty"`
	SeedQty  int    `json:"seed_qty,omitempty"`
	Crystals int    `json:"crystals,omitempty"`
}

// GardenOrderItem: một loại cây và số lượng cần giao.
type GardenOrderItem struct {
	Crop string `json:"crop"`
	Qty  int    `json:"qty"`
}

// orderDay: số ngày (theo giờ rules.orders.day_offset_min) chứa thời điểm nowMS.
func (e *Engine) orderDay(nowMS int64) int64 {
	off := int64(e.Data.Garden.Rules.Orders.DayOffsetMin) * 60_000
	return (nowMS + off) / 86_400_000
}

// refreshOrders tạo bảng đơn mới khi sang ngày (hoặc lần đầu). Trả true nếu vừa làm mới.
func (e *Engine) refreshOrders(c *Character, gd *Garden, nowMS int64) bool {
	day := e.orderDay(nowMS)
	if gd.OrdersDay == day && len(gd.Orders) > 0 {
		return false
	}
	gd.OrdersDay = day
	gd.Orders = e.rollOrders(c, gd)
	return true
}

// rollOrders sinh bảng đơn theo cấp vườn hiện tại: chọn ngẫu nhiên (RNG của nhân vật) trong các cây mở gần nhất.
func (e *Engine) rollOrders(c *Character, gd *Garden) []GardenOrder {
	g := e.Data.Garden
	o := g.Rules.Orders
	var open []string
	for _, id := range g.CropOrder {
		if g.Crops[id].UnlockLevel <= gd.Level {
			open = append(open, id)
		}
	}
	if len(open) > o.RecentCrops {
		open = open[len(open)-o.RecentCrops:]
	}
	orders := make([]GardenOrder, 0, o.PerDay)
	for k := 0; k < o.PerDay; k++ {
		pool := append([]string(nil), open...)
		n := min(o.Items[k], len(pool))
		var ord GardenOrder
		exp, gold := 0, 0
		for i := 0; i < n; i++ {
			j := i + c.RNG.Int(len(pool)-i)
			pool[i], pool[j] = pool[j], pool[i]
			cr := g.Crops[pool[i]]
			h := o.Harvests[k]
			qty := max(1, (h*(cr.YieldMin+cr.YieldMax)+1)/2)
			ord.Items = append(ord.Items, GardenOrderItem{Crop: cr.ID, Qty: qty})
			exp += h * cr.Exp
			gold += qty * cr.SellPrice
		}
		ord.Exp = max(1, exp*o.ExpPct[k]/100)
		if len(open) > 0 && o.SeedQty[k] > 0 {
			ord.Seed, ord.SeedQty = open[len(open)-1], o.SeedQty[k]
		}
		ord.Crystals = o.Crystals[k]
		ord.Gold = max(1, gold*o.GoldPct/100)
		orders = append(orders, ord)
	}
	return orders
}

// gardenDeliver giao đơn thứ slot (1-based) bằng nông sản trong kho.
func (e *Engine) gardenDeliver(c *Character, gd *Garden, slot int) ([]Event, error) {
	g := e.Data.Garden
	if slot < 1 || slot > len(gd.Orders) {
		return nil, fmt.Errorf("Không có đơn này")
	}
	ord := &gd.Orders[slot-1]
	if ord.Done {
		return nil, fmt.Errorf("Đơn này đã giao rồi")
	}
	var lack []string
	for _, it := range ord.Items {
		if have := gd.Produce[it.Crop]; have < it.Qty {
			lack = append(lack, fmt.Sprintf("%s %d/%d", g.Crops[it.Crop].Name, have, it.Qty))
		}
	}
	if len(lack) > 0 {
		return nil, fmt.Errorf("Chưa đủ hàng: %s", strings.Join(lack, ", "))
	}
	for _, it := range ord.Items {
		gd.Produce[it.Crop] -= it.Qty
		if gd.Produce[it.Crop] == 0 {
			delete(gd.Produce, it.Crop)
		}
	}
	ord.Done = true
	c.Gold += ord.Gold
	msg := fmt.Sprintf("Giao đơn xong: +%d EXP vườn, +%d vàng", ord.Exp, ord.Gold)
	if ord.SeedQty > 0 {
		gd.Seeds[ord.Seed] = min(gd.Seeds[ord.Seed]+ord.SeedQty, g.Rules.StackMax)
		msg += fmt.Sprintf(", +%d hạt %s", ord.SeedQty, g.Crops[ord.Seed].Name)
	}
	if ord.Crystals > 0 {
		c.Crystals += ord.Crystals
		msg += fmt.Sprintf(", +%d Tinh Thạch", ord.Crystals)
	}
	ev := []Event{
		{Type: "garden_order_done", Amount: slot, Message: msg},
		currencyEvent("gold", ord.Gold, "garden.order", fmt.Sprint(slot), c.Gold, fmt.Sprintf("Nhận %d vàng", ord.Gold)),
	}
	if ord.Crystals > 0 {
		ev = append(ev, currencyEvent("crystals", ord.Crystals, "garden.order", fmt.Sprint(slot), c.Crystals, fmt.Sprintf("Nhận %d Tinh Thạch", ord.Crystals)))
	}
	return append(ev, e.gardenXP(gd, ord.Exp)...), nil
}
