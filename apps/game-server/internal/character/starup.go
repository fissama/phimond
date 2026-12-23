package character

import (
	"fmt"

	"phimond/server/internal/pet"
)

// P20-S02 — nâng sao theo loài đích đã học từ bản vẽ (P10-D26): hai bố mẹ cùng N★, đủ cấp, ít nhất một con cùng tộc với
// đích; ra đích N+1★ và tiêu cả hai. P16 sẽ đổi kết quả thành trứng, thêm cường hoá (bản vẽ 1★) và công thức thần thú.
func (e *Engine) starUp(c *Character, d Intent) ([]Event, error) {
	target, ok := e.Data.Species[d.TargetSpecies]
	if !ok || !c.KnowsBlueprint(target.ID) {
		return nil, fmt.Errorf("Bạn chưa học công thức này")
	}
	if target.Class == "special" {
		return nil, fmt.Errorf("Công thức thần thú %s mở ở bản sau", target.Name)
	}
	if target.Star < 2 {
		return nil, fmt.Errorf("Công thức 1★ dùng để cường hoá, mở ở bản sau")
	}
	a, err := findPet(c, d.ParentA)
	if err != nil {
		return nil, err
	}
	b, err := findPet(c, d.ParentB)
	if err != nil {
		return nil, err
	}
	if a.ID == b.ID {
		return nil, fmt.Errorf("Cần hai linh thú khác nhau")
	}
	sa, sb := e.Data.Species[a.SpeciesID], e.Data.Species[b.SpeciesID]
	if from := target.Star - 1; sa.Star != from || sb.Star != from {
		return nil, fmt.Errorf("%s cần hai linh thú %d★", target.Name, from)
	}
	if sa.Race != target.Race && sb.Race != target.Race {
		return nil, fmt.Errorf("Cần ít nhất một con cùng tộc %s với %s", raceVI[target.Race], target.Name)
	}
	su := e.Data.Rules.StarUp
	if a.Level < su.MinLevel || b.Level < su.MinLevel {
		return nil, fmt.Errorf("Cả hai linh thú cần Lv %d", su.MinLevel)
	}
	if d.Blessing < 0 || d.Blessing > 1 {
		return nil, fmt.Errorf("Lá Chúc Phúc chỉ dùng 0 hoặc 1")
	}
	gold, souls := su.Gold[target.Star-1], su.Souls[target.Star-1]
	if err := fusionCost(c, gold, souls, d.Blessing); err != nil {
		return nil, err
	}
	child := e.Inherit(c, a, b, target.ID, d.Blessing)
	child.Refinement = 0 // P10-D08: nâng sao luôn về +00
	return e.finishFusion(c, a, b, child, "star_up:"+target.ID, true, gold, souls, d.Blessing)
}

// fusionCost kiểm đủ vàng và nguyên liệu, chưa trừ.
func fusionCost(c *Character, gold, souls, blessing int) error {
	if c.Gold >= gold && c.Inventory["synthesis_soul"] >= souls && c.Inventory["blessing_leaf"] >= blessing {
		return nil
	}
	leaf := ""
	if blessing > 0 {
		leaf = ", 1 Lá Chúc Phúc"
	}
	return fmt.Errorf("Thiếu vàng hoặc nguyên liệu: cần %d vàng, %d Hồn Hợp Thành%s", gold, souls, leaf)
}

// finishFusion tiêu bố mẹ và chi phí, đưa con vào kho; dùng chung cho công thức cũ và nâng sao.
func (e *Engine) finishFusion(c *Character, a, b, child *pet.Pet, ref string, consume bool, gold, souls, blessing int) ([]Event, error) {
	var gearEv []Event
	if consume {
		a.Retired = true
		b.Retired = true
		// P14-R02: dung hợp tự tháo đồ của bố mẹ về túi, phần thiếu chỗ vào hòm thư.
		var err error
		if gearEv, err = e.stripGear(c, []*pet.Pet{a, b}, "breed:"+a.ID+":"+b.ID); err != nil {
			return nil, err
		}
	}
	c.Gold -= gold
	c.Inventory["synthesis_soul"] -= souls
	c.Inventory["blessing_leaf"] -= blessing
	c.Pets = append(c.Pets, child)
	if c.ActivePetID == a.ID || c.ActivePetID == b.ID || c.ActivePetID == "" {
		c.ActivePetID = child.ID
	}
	e.progress(c, "pet_breed", child.SpeciesID)
	return append([]Event{event("pet_breed", fmt.Sprintf("%s thế hệ %d ra đời; bố mẹ được lưu trong phả hệ", child.Name, child.Generation)), currencyEvent("gold", -gold, "breeding", ref, c.Gold, fmt.Sprintf("Trả %d vàng phí dung hợp", gold)), event("item_spend", "Đã dùng nguyên liệu dung hợp")}, gearEv...), nil
}
