package character

import (
	"fmt"
	"slices"

	"phimond/server/internal/content"
	"phimond/server/internal/inventory"
	"phimond/server/internal/pet"
)

// P16 — ba kiểu ghép (thiết kế .ai/plan/phases/P16-breeding/P16-design.md §2–§4): nâng sao, cường hoá, thần thú.
// Cả ba tiêu hai bố mẹ, luôn thành công, ra một trứng và dùng chung một công thức độ cộng.

// EggFusion: trứng từ một lần ghép (có đủ bố mẹ trong kho lưu nên tách lại được).
const EggFusion = "fusion"

// plusBonus: thưởng độ cộng theo mức luyện của hai bố mẹ. Bảng 1/1000 tính sẵn lúc nạp dữ liệu nên ở đây chỉ có số
// nguyên: tối thiểu 1, đổi chỗ bố mẹ không đổi kết quả.
func (e *Engine) plusBonus(a, b *pet.Pet) int {
	f := e.Data.Rules.Fusion
	return max(1, (f.Contribution(a.Star, a.Level)+f.Contribution(b.Star, b.Level))/2000)
}

// childPlus: độ cộng bố + độ cộng mẹ + thưởng, chặn ở trần (phần vượt mất, màn ghép báo trước).
func (e *Engine) childPlus(a, b *pet.Pet) int {
	return min(e.Data.Rules.Fusion.PlusMax, a.Plus+b.Plus+e.plusBonus(a, b))
}

// fusionParents tìm hai con khác nhau, đủ cấp tối thiểu.
func (e *Engine) fusionParents(c *Character, d Intent) (a, b *pet.Pet, err error) {
	if err = e.near(c, "breed"); err != nil {
		return nil, nil, fmt.Errorf("Hãy tới gặp Lão Sư Haru ở Phòng thú cưng")
	}
	if a, err = findPet(c, d.ParentA); err != nil {
		return nil, nil, err
	}
	if b, err = findPet(c, d.ParentB); err != nil {
		return nil, nil, err
	}
	if a.ID == b.ID {
		return nil, nil, fmt.Errorf("Cần hai linh thú khác nhau")
	}
	if d.Blessing < 0 || d.Blessing > 1 {
		return nil, nil, fmt.Errorf("Lá Chúc Phúc chỉ dùng 0 hoặc 1")
	}
	return a, b, nil
}

func (e *Engine) fusionLevels(a, b *pet.Pet) error {
	if lv := e.Data.Rules.Fusion.MinLevel; a.Level < lv || b.Level < lv {
		return fmt.Errorf("Cả hai linh thú cần Lv %d", lv)
	}
	return nil
}

// synthesize: nâng sao (đích thường (N+1)★) hoặc ghép thần thú (đúng cặp trong công thức, cùng sao).
func (e *Engine) synthesize(c *Character, d Intent) ([]Event, error) {
	target, ok := e.Data.Species[d.TargetSpecies]
	if !ok || !c.KnowsBlueprint(target.ID) {
		return nil, fmt.Errorf("Bạn chưa học công thức này")
	}
	special := target.Class == "special"
	if !special && target.Star < 2 {
		return nil, fmt.Errorf("Công thức 1★ dùng để cường hoá %s", target.Name)
	}
	a, b, err := e.fusionParents(c, d)
	if err != nil {
		return nil, err
	}
	sa, sb := e.Data.Species[a.SpeciesID], e.Data.Species[b.SpeciesID]
	if special {
		if !e.Data.SpecialPair(target.ID, sa.ID, sb.ID) {
			return nil, fmt.Errorf("Hai linh thú này không phải cặp ghép ra %s", target.Name)
		}
	} else {
		if from := target.Star - 1; sa.Star != from || sb.Star != from {
			return nil, fmt.Errorf("%s cần hai linh thú %d★", target.Name, from)
		}
		if sa.Race != target.Race && sb.Race != target.Race {
			return nil, fmt.Errorf("Cần ít nhất một con cùng tộc %s với %s", raceVI[target.Race], target.Name)
		}
	}
	if err := e.fusionLevels(a, b); err != nil {
		return nil, err
	}
	ref := "star_up:"
	if special {
		ref = "special:"
	}
	return e.fuse(c, a, b, target, d.Blessing, ref+target.ID)
}

// reinforce: cường hoá. Con chính quyết định loài; con phụ là bất kỳ con nào cùng sao.
func (e *Engine) reinforce(c *Character, d Intent) ([]Event, error) {
	a, b, err := e.fusionParents(c, d)
	if err != nil {
		return nil, err
	}
	target := e.Data.Species[a.SpeciesID]
	if !c.KnowsBlueprint(target.ID) {
		return nil, fmt.Errorf("Cường hoá %s cần học bản vẽ của loài này", target.Name)
	}
	if e.Data.Species[b.SpeciesID].Star != target.Star {
		return nil, fmt.Errorf("Con phụ phải cùng %d★ với con chính", target.Star)
	}
	if err := e.fusionLevels(a, b); err != nil {
		return nil, err
	}
	return e.fuse(c, a, b, target, d.Blessing, "reinforce:"+target.ID)
}

// fuse kiểm chi phí và ô túi rồi mới tiêu bố mẹ, trả về một trứng. Mọi lỗi đều trước khi có gì bị trừ (và Apply là
// copy-on-success nên lỗi ở bước tháo đồ cũng không mất gì).
func (e *Engine) fuse(c *Character, a, b *pet.Pet, target content.Species, blessing int, ref string) ([]Event, error) {
	cost := e.Data.Rules.Fusion.Cost(target.Star, target.Class == "special")
	if c.Gold < cost.Gold || c.Inventory[cost.Soul] < 1 || c.Inventory[cost.Leaf] < blessing {
		leaf := ""
		if blessing > 0 {
			leaf = ", 1 " + e.Data.Items[cost.Leaf].Name
		}
		return nil, fmt.Errorf("Thiếu vàng hoặc nguyên liệu: cần %d vàng, 1 %s%s", cost.Gold, e.Data.Items[cost.Soul].Name, leaf)
	}
	if err := inventory.Remove(c.Inventory, cost.Soul, 1); err != nil {
		return nil, err
	}
	if blessing > 0 {
		if err := inventory.Remove(c.Inventory, cost.Leaf, blessing); err != nil {
			return nil, err
		}
	}
	// Ô của trứng được giữ trước đồ tháo ra; đồ không vừa thì vào hòm thư.
	if err := e.eggRoom(c); err != nil {
		return nil, err
	}
	child := e.Inherit(c, a, b, target.ID, blessing)
	e.addEgg(c, child, EggFusion)
	gearEv, err := e.stripGear(c, []*pet.Pet{a, b}, "breed:"+a.ID+":"+b.ID)
	if err != nil {
		return nil, err
	}
	if err := c.archivePets(a, b); err != nil {
		return nil, err
	}
	c.Gold -= cost.Gold
	e.progress(c, "pet_breed", child.SpeciesID)
	name := child.Name
	if child.Plus > 0 {
		name = fmt.Sprintf("%s +%d", name, child.Plus)
	}
	return append([]Event{
		event("pet_breed", fmt.Sprintf("Nhận trứng %s (%d★). Mang tới Ấp Sư Nimu để ấp", name, child.Star)),
		currencyEvent("gold", -cost.Gold, "breeding", ref, c.Gold, fmt.Sprintf("Trả %d vàng phí dung hợp", cost.Gold)),
		event("item_spend", "Đã dùng nguyên liệu dung hợp"),
	}, gearEv...), nil
}

// removePet lấy p ra khỏi danh sách đang sở hữu và sửa lại đội.
func (c *Character) removePet(p *pet.Pet) {
	party := c.EffectiveParty()
	c.Pets = slices.DeleteFunc(c.Pets, func(q *pet.Pet) bool { return q.ID == p.ID })
	party = slices.DeleteFunc(party, func(id string) bool { return id == p.ID })
	c.Party = party
	c.ActivePetID = ""
	c.ensureMain()
}

// ensureMain: chưa có con chính thì lấy con đầu của đội (đội trống thì con còn lại trong kho lên thay). Người chơi có
// thể tạm không còn linh thú nào nếu ghép hai con cuối; con đầu tiên nở ra hoặc nhận về sẽ thành con chính.
func (c *Character) ensureMain() {
	if c.ActivePetID != "" {
		return
	}
	if party := c.EffectiveParty(); len(party) > 0 {
		c.ActivePetID = party[0]
	}
}
