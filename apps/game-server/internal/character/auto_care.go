package character

import (
	"fmt"
	"strings"

	"phimond/server/internal/content"
	"phimond/server/internal/inventory"
	"phimond/server/internal/pet"
)

// AutoCare: thiết lập tự chăm sóc khi đi farm (owner chốt 2026-12-15, P15-D09). nil = tắt hết; nhân vật mới bật sẵn
// hồi HP dưới 50% (owner chốt 2026-12-25), nhân vật cũ giữ nguyên lựa chọn của họ.
type AutoCare struct {
	// HP, MP: ngưỡng % của linh thú chính; sau trận mà thấp hơn thì tự dùng thuốc trong túi. 0 = tắt.
	HP int `json:"hp,omitempty"`
	MP int `json:"mp,omitempty"`
	// HPItem, MPItem: loại thuốc muốn dùng; rỗng = tự chọn loại rẻ đủ dùng, không đụng thuốc đắt.
	HPItem string `json:"hp_item,omitempty"`
	MPItem string `json:"mp_item,omitempty"`
	// SaveMP: đánh tự động chỉ dùng chiêu nhẹ, bỏ bùa lợi, khống chế và chiêu tốn MP.
	SaveMP bool `json:"save_mp,omitempty"`
}

const (
	autoCareMaxPct = 90
	// autoItemMaxPrice: thuốc đắt hơn mức này chỉ dùng khi người chơi chọn đích danh.
	autoItemMaxPrice = 100
	autoItemMaxCount = 10
	// lightSkillMP: chiêu "nhẹ" cho farm — Linh kích 3 MP, sóng và càn quét nhẹ 10–12 MP.
	lightSkillMP = 12
)

// autoCareSet: lệnh settings.auto_care — thay toàn bộ thiết lập.
func (e *Engine) autoCareSet(c *Character, d Intent) ([]Event, error) {
	for _, v := range []int{d.HPPct, d.MPPct} {
		if v < 0 || v > autoCareMaxPct {
			return nil, fmt.Errorf("Ngưỡng phải từ 0 đến %d%%", autoCareMaxPct)
		}
	}
	for id, kind := range map[string]string{d.HPItem: "heal_hp", d.MPItem: "restore_mp"} {
		if id != "" && !fieldItem(e.Data.Items[id], kind) {
			return nil, fmt.Errorf("Không dùng được vật phẩm này")
		}
	}
	a := &AutoCare{HP: d.HPPct, MP: d.MPPct, HPItem: d.HPItem, MPItem: d.MPItem, SaveMP: d.SaveMP}
	if *a == (AutoCare{}) {
		a = nil
	}
	c.AutoCare = a
	return nil, nil
}

func fieldItem(it content.Item, kind string) bool {
	return it.Use != nil && it.Use.Effect.Type == kind && has(it.Use.Contexts, "field")
}

// careItem chọn thuốc cho một lần dùng: loại chỉ định; hoặc rẻ nhất trong các loại đủ kéo lên ngưỡng một lần, không loại
// nào đủ thì loại hồi nhiều nhất đang có. Hòa theo id để kết quả luôn như nhau.
func (e *Engine) careItem(c *Character, kind, want string, need, maxV int) *content.Item {
	if want != "" {
		if it, ok := e.Data.Items[want]; ok && c.Inventory[want] > 0 {
			return &it
		}
		return nil
	}
	var best *content.Item
	better := func(a, b content.Item) bool {
		ra, rb := restoreAmount(a.Use.Effect, maxV), restoreAmount(b.Use.Effect, maxV)
		if (ra >= need) != (rb >= need) {
			return ra >= need
		}
		if ra >= need && a.Price != b.Price {
			return a.Price < b.Price
		}
		if ra != rb {
			return ra > rb
		}
		return a.ID < b.ID
	}
	for id, n := range c.Inventory {
		it, ok := e.Data.Items[id]
		if n < 1 || !ok || !fieldItem(it, kind) || it.Price > autoItemMaxPrice {
			continue
		}
		if best == nil || better(it, *best) {
			x := it
			best = &x
		}
	}
	return best
}

// autoCare dùng thuốc cho linh thú chính sau trận hoang theo thiết lập; hết thuốc thì nhắc một câu.
func (e *Engine) autoCare(c *Character, emit func(Event)) {
	a := c.AutoCare
	if a == nil {
		return
	}
	p, err := findPet(c, c.ActivePetID)
	if err != nil || p.HP <= 0 {
		return
	}
	var used, missing []string
	run := func(pct int, kind, want, label string, cur func(*pet.Pet) *int, maxV int) {
		if pct <= 0 {
			return
		}
		count := map[string]int{}
		var order []string
		v := cur(p)
		for i := 0; i < autoItemMaxCount && *v*100 < pct*maxV; i++ {
			it := e.careItem(c, kind, want, (pct*maxV+99)/100-*v, maxV)
			if it == nil {
				missing = append(missing, label)
				break
			}
			if inventory.Remove(c.Inventory, it.ID, 1) != nil {
				break
			}
			*v = min(maxV, *v+restoreAmount(it.Use.Effect, maxV))
			if count[it.ID]++; count[it.ID] == 1 {
				order = append(order, it.ID)
			}
		}
		for _, id := range order {
			used = append(used, fmt.Sprintf("%s:%d", e.Data.Items[id].Name, count[id]))
		}
	}
	run(a.HP, "heal_hp", a.HPItem, "HP", func(p *pet.Pet) *int { return &p.HP }, p.MaxHP)
	run(a.MP, "restore_mp", a.MPItem, "MP", func(p *pet.Pet) *int { return &p.MP }, p.MaxMP)
	if len(used) > 0 {
		ev := event("auto_care", "Tự dùng thuốc")
		ev.Detail = strings.Join(used, ",") // tên:số lượng — client đổi tên sang tiếng Việt
		emit(ev)
	}
	if len(missing) > 0 {
		emit(event("auto_care_empty", "Hết thuốc hồi "+strings.Join(missing, " và ")+" để tự dùng"))
	}
}
