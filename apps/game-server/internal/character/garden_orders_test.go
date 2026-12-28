package character

import (
	"strings"
	"testing"
)

func TestGardenOrdersRollOnEnterAndDaily(t *testing.T) {
	e, now := gardenEngine(t)
	o := e.Data.Garden.Rules.Orders
	c := inGarden(t, e)
	gd := c.Garden
	if len(gd.Orders) != o.PerDay || gd.OrdersDay != e.orderDay(*now) {
		t.Fatalf("vào vườn phải có %d đơn của hôm nay: %+v", o.PerDay, gd.Orders)
	}
	// Cấp 1 chỉ có Bạc Hà: mọi đơn một loại, số lượng = sản lượng trung bình × số lần thu.
	cr := e.Data.Garden.Crops["cr-bac-ha"]
	for k, ord := range gd.Orders {
		want := max(1, (o.Harvests[k]*(cr.YieldMin+cr.YieldMax)+1)/2)
		if len(ord.Items) != 1 || ord.Items[0].Crop != cr.ID || ord.Items[0].Qty != want || ord.Exp < 1 || ord.Gold < 1 || ord.Done {
			t.Fatalf("đơn %d sai: %+v (muốn %d)", k+1, ord, want)
		}
	}
	first := append([]GardenOrder(nil), gd.Orders...)
	// Cùng ngày: thao tác không đổi đơn.
	*now += 3_600_000
	command(t, e, c, "garden.orders", map[string]any{})
	if c.Garden.Orders[0].Items[0] != first[0].Items[0] {
		t.Fatal("cùng ngày không được đổi đơn")
	}
	// Sang ngày (theo giờ VN): thao tác bất kỳ làm mới, có sự kiện báo.
	c.Garden.Orders[0].Done = true
	*now += 86_400_000
	ev := command(t, e, c, "garden.orders", map[string]any{})
	gd = c.Garden // lệnh thành công thay bản sao vườn
	if len(ev) != 1 || ev[0].Type != "garden_orders_new" || gd.Orders[0].Done || gd.OrdersDay != e.orderDay(*now) {
		t.Fatalf("sang ngày phải làm mới đơn: %+v %+v", ev, gd.Orders)
	}
}

func TestGardenOrdersPickRecentDistinctCrops(t *testing.T) {
	e, now := gardenEngine(t)
	o := e.Data.Garden.Rules.Orders
	c := inGarden(t, e)
	c.Garden.Level = 40
	*now += 86_400_000
	command(t, e, c, "garden.orders", map[string]any{})
	var open []string
	for _, id := range e.Data.Garden.CropOrder {
		if e.Data.Garden.Crops[id].UnlockLevel <= 40 {
			open = append(open, id)
		}
	}
	recent := map[string]bool{}
	for _, id := range open[len(open)-o.RecentCrops:] {
		recent[id] = true
	}
	for k, ord := range c.Garden.Orders {
		if len(ord.Items) != o.Items[k] {
			t.Fatalf("đơn %d phải có %d loại: %+v", k+1, o.Items[k], ord)
		}
		seen := map[string]bool{}
		for _, it := range ord.Items {
			if !recent[it.Crop] || seen[it.Crop] {
				t.Fatalf("đơn %d phải lấy cây khác nhau trong %d cây mở gần nhất: %+v", k+1, o.RecentCrops, ord)
			}
			seen[it.Crop] = true
		}
	}
}

func TestGardenDeliverOrder(t *testing.T) {
	e, _ := gardenEngine(t)
	c := inGarden(t, e)
	gd := c.Garden
	ord := gd.Orders[0]
	it := ord.Items[0]
	mustFail(t, e, c, "garden.deliver", map[string]any{"slot": 1}, "Chưa đủ hàng")
	mustFail(t, e, c, "garden.deliver", map[string]any{"slot": 9}, "Không có đơn")
	gd.Produce[it.Crop] = it.Qty + 2
	gold, xp, lv := c.Gold, gd.XP, gd.Level
	ev := command(t, e, c, "garden.deliver", map[string]any{"slot": 1})
	gd = c.Garden
	if !gd.Orders[0].Done || gd.Produce[it.Crop] != 2 || c.Gold != gold+ord.Gold || (gd.XP <= xp && gd.Level == lv) {
		t.Fatalf("giao đơn sai: %+v vàng %d→%d", gd, gold, c.Gold)
	}
	if ev[0].Type != "garden_order_done" || !strings.Contains(ev[0].Message, "EXP vườn") {
		t.Fatalf("sự kiện giao đơn sai: %+v", ev)
	}
	mustFail(t, e, c, "garden.deliver", map[string]any{"slot": 1}, "đã giao")
}

func TestGardenOrderBonusRewards(t *testing.T) {
	e, _ := gardenEngine(t)
	o := e.Data.Garden.Rules.Orders
	c := inGarden(t, e)
	gd := c.Garden
	for k, ord := range gd.Orders {
		if ord.SeedQty != o.SeedQty[k] || ord.Crystals != o.Crystals[k] || (ord.SeedQty > 0 && ord.Seed != "cr-bac-ha") {
			t.Fatalf("đơn %d thưởng thêm sai: %+v", k+1, ord)
		}
	}
	if gd.Orders[0].SeedQty != 0 || gd.Orders[0].Crystals != 0 || gd.Orders[2].SeedQty == 0 || gd.Orders[2].Crystals == 0 {
		t.Fatalf("chỉ đơn khó nhất có hạt + Tinh Thạch: %+v", gd.Orders)
	}
	it := gd.Orders[2].Items[0]
	gd.Produce[it.Crop] = it.Qty
	seeds, crystals := gd.Seeds["cr-bac-ha"], c.Crystals
	ev := command(t, e, c, "garden.deliver", map[string]any{"slot": 3})
	if c.Garden.Seeds["cr-bac-ha"] != seeds+o.SeedQty[2] || c.Crystals != crystals+o.Crystals[2] {
		t.Fatalf("hạt %d→%d, Tinh Thạch %d→%d", seeds, c.Garden.Seeds["cr-bac-ha"], crystals, c.Crystals)
	}
	if !strings.Contains(ev[0].Message, "Tinh Thạch") || !strings.Contains(ev[0].Message, "hạt") {
		t.Fatalf("thông báo thiếu thưởng thêm: %+v", ev[0])
	}
}

// Giới hạn Tinh Thạch từ bảng đơn: tối đa 1 mỗi ngày (owner chốt 2026-12-28), dù giao đủ cả ba đơn.
func TestGardenOrdersCrystalsAtMostOnePerDay(t *testing.T) {
	e, _ := gardenEngine(t)
	total := 0
	for _, n := range e.Data.Garden.Rules.Orders.Crystals {
		total += n
	}
	if total > 1 {
		t.Fatalf("bảng đơn thưởng %d Tinh Thạch mỗi ngày, tối đa 1: %v", total, e.Data.Garden.Rules.Orders.Crystals)
	}
}
