package character

import (
	"errors"
	"fmt"
	"maps"

	"phimond/server/internal/inventory"
	"phimond/server/internal/pet"
)

// P16-S04 — vật phẩm tác động lên trứng (thiết kế §5), dùng ở chỗ Ấp Sư Nimu.
const (
	itemReroll    = "grade_reroll"     // Đá Tẩy Tư Chất: rút lại cả sáu chỉ số
	itemRerollOne = "grade_reroll_one" // Đá Tẩy Đơn: rút lại một chỉ số tự chọn
	itemReturn    = "egg_return"       // Phù Hoàn Noãn: linh thú → trứng
	itemSplit     = "egg_split"        // Phù Phân Linh: trứng dung hợp → hai bố mẹ

	// EggReturn: trứng từ Phù Hoàn Noãn.
	EggReturn = "revert"
)

func (e *Engine) spend(c *Character, id string) error {
	if c.Inventory[id] < 1 {
		return fmt.Errorf("Cần 1 %s", e.Data.Items[id].Name)
	}
	return inventory.Remove(c.Inventory, id, 1)
}

var errPickFirst = errors.New("Chọn giữ bộ tư chất cũ hay lấy bộ mới trước đã")

func (g *Egg) pending() bool { return g.Roll != nil && g.Roll.Pending }

// rerollEgg rút lại tư chất; viên đá luôn mất nhưng tư chất không bao giờ bị kéo xuống ngoài ý muốn (chủ dự án chốt
// 24/12): bộ mới hơn hẳn thì lấy, không hơn chỗ nào thì giữ bộ cũ, có lên có xuống thì chờ người chơi chọn.
// Phải giám định trước, để thấy đang có gì.
func (e *Engine) rerollEgg(c *Character, id, stat string) ([]Event, error) {
	i, err := e.eggAt(c, id)
	if err != nil {
		return nil, err
	}
	g := c.Eggs[i]
	p := g.Pet
	if g.pending() {
		return nil, errPickFirst
	}
	if !p.Appraised {
		return nil, fmt.Errorf("Giám định trứng trước rồi hãy tẩy")
	}
	item := itemReroll
	if stat != "" {
		if !has(StatKeys, stat) {
			return nil, fmt.Errorf("Không có chỉ số này")
		}
		item = itemRerollOne
	}
	if err := e.spend(c, item); err != nil {
		return nil, err
	}
	fresh := rollGrades(&c.RNG)
	if stat != "" {
		one := maps.Clone(p.Grades)
		one[stat] = fresh[stat]
		fresh = one
	}
	up, down := false, false
	for _, k := range StatKeys {
		d := gradeRank(fresh[k]) - gradeRank(p.Grades[k])
		up, down = up || d > 0, down || d < 0
	}
	g.Roll = &EggRoll{Stat: stat, Old: maps.Clone(p.Grades), New: fresh, Pending: up && down}
	msg := "Ra không hơn, trứng " + p.Name + " giữ tư chất cũ"
	switch {
	case up && down:
		msg = "Trứng " + p.Name + " có chỗ lên chỗ xuống, chọn bộ muốn giữ"
	case up:
		msg = "Tư chất trứng " + p.Name + " đã lên"
		p.Grades = maps.Clone(fresh)
		e.refill(p)
	}
	return []Event{event("item_spend", "Đã dùng "+e.Data.Items[item].Name), {Type: "egg_reroll", ActorID: p.ID, Detail: stat, Message: msg}}, nil
}

// pickRoll chốt lần tẩy cả sáu có lên có xuống.
func (e *Engine) pickRoll(c *Character, id string, fresh bool) ([]Event, error) {
	i, err := e.eggAt(c, id)
	if err != nil {
		return nil, err
	}
	g := c.Eggs[i]
	if !g.pending() {
		return nil, fmt.Errorf("Trứng này không có tư chất nào đang chờ chọn")
	}
	msg := "Trứng " + g.Pet.Name + " giữ tư chất cũ"
	if fresh {
		g.Pet.Grades = maps.Clone(g.Roll.New)
		e.refill(g.Pet)
		msg = "Trứng " + g.Pet.Name + " nhận tư chất mới"
	}
	g.Roll = nil
	return []Event{{Type: "egg_reroll", ActorID: g.Pet.ID, Message: msg}}, nil
}

// returnToEgg: linh thú về lại trứng. Giữ loài, sao, độ cộng, tư chất, kế thừa, kỹ năng, bố mẹ; cấp và EXP về đầu.
func (e *Engine) returnToEgg(c *Character, id string) ([]Event, error) {
	if e.near(c, "hatch") != nil {
		return nil, fmt.Errorf("Hãy tới gặp Ấp Sư Nimu ở Phòng thú cưng")
	}
	p, err := findPet(c, id)
	if err != nil {
		return nil, err
	}
	if party := c.EffectiveParty(); len(party) == 1 && party[0] == p.ID {
		return nil, fmt.Errorf("%s là linh thú duy nhất trong đội", p.Name)
	}
	if err := e.spend(c, itemReturn); err != nil {
		return nil, err
	}
	if err := e.eggRoom(c); err != nil {
		return nil, err
	}
	source := EggReturn
	if len(p.Parents) == 2 {
		source = EggFusion
	}
	e.addEgg(c, p, source) // giữ ô túi trước đồ tháo ra
	gearEv, err := e.stripGear(c, []*pet.Pet{p}, "return:"+p.ID)
	if err != nil {
		return nil, err
	}
	c.removePet(p)
	p.Level, p.XP = 1, 0
	e.refill(p)
	return append([]Event{event("item_spend", "Đã dùng "+e.Data.Items[itemReturn].Name), event("egg_gain", p.Name+" đã trở về trứng")}, gearEv...), nil
}

// refill tính lại chỉ số rồi hồi đầy HP/MP (chỉ dùng cho linh thú trong trứng).
func (e *Engine) refill(p *pet.Pet) {
	e.Recalculate(p)
	p.HP, p.MP = p.MaxHP, p.MaxMP
}
