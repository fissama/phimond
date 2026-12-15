package character

import (
	"fmt"
	"math"
	"phimond/server/internal/pet"
)

// Inherit tạo con theo P11 (tín dụng dòng dõi Q, thưởng kế thừa) và P13 (chỉ truyền id kỹ năng hiện tại của bố mẹ,
// lọc theo danh sách Race của từng kỹ năng, không ngẫu nhiên). Con mới sinh chưa biết kỹ năng nào; bậc tăng trưởng
// rút mới theo bảng xác suất, không sao chép từ bố mẹ.
func (e *Engine) Inherit(c *Character, a, b *pet.Pet, species string, blessing int) *pet.Pet {
	child := e.newPet(c, species, 1, rollGrades(&c.RNG))
	child.Generation = max(a.Generation, b.Generation) + 1
	child.Parents = []string{a.ID, b.ID}
	child.Refinement = a.Refinement + min(5, max(1, (a.Level+b.Level-40)/20))
	child.Blessing = blessing
	e.applyLineage(child, a, b)
	race := e.Data.Species[species].Race
	pool := map[string]bool{}
	for _, p := range []*pet.Pet{a, b} {
		for _, id := range append(append([]string{}, p.Skills...), p.InheritedPool...) {
			s, ok := e.Data.Skills[id]
			if ok && s.ExclusiveSpecies == "" && has(s.Inheritance, race) {
				pool[id] = true
			}
		}
	}
	child.InheritedPool = sortedKeys(pool)
	e.Recalculate(child)
	child.HP = child.MaxHP
	child.MP = child.MaxMP
	return child
}

// breed is the breeding.synthesize intent handler. Validates the recipe,
// parents, materials and player level before rolling a child. Moved
// verbatim from internal/game/breeding.go.
func (e *Engine) breed(c *Character, d Intent) ([]Event, error) {
	if err := e.near(c, "breed"); err != nil {
		return nil, err
	}
	r, ok := e.Data.Recipes[d.RecipeID]
	if !ok || !has(c.Recipes, r.ID) {
		return nil, fmt.Errorf("Chưa mở bản vẽ dung hợp này")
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
	if a.SpeciesID != r.ParentA || b.SpeciesID != r.ParentB {
		return nil, fmt.Errorf("Bản vẽ cần con chính %s và con phụ %s", e.Data.Species[r.ParentA].Name, e.Data.Species[r.ParentB].Name)
	}
	if a.Level < r.MinLevel || b.Level < r.MinLevel || c.Level < r.MinPlayerLevel {
		return nil, fmt.Errorf("Cả hai linh thú cần Lv %d, nhân vật cần cấp %d", r.MinLevel, r.MinPlayerLevel)
	}
	if r.OppositeGender && a.Gender == b.Gender {
		return nil, fmt.Errorf("Cần một đực, một cái")
	}
	if r.SameStar && a.Star != b.Star {
		return nil, fmt.Errorf("Hai linh thú cần cùng số sao")
	}
	if r.CrossRace && e.Data.Species[a.SpeciesID].Race == e.Data.Species[b.SpeciesID].Race {
		return nil, fmt.Errorf("Hai linh thú cần khác tộc")
	}
	if d.Blessing < 0 || d.Blessing > 1 {
		return nil, fmt.Errorf("Lá Chúc Phúc chỉ dùng 0 hoặc 1")
	}
	if c.Gold < r.GoldCost || c.Inventory["synthesis_soul"] < r.SoulCost || c.Inventory["blessing_leaf"] < d.Blessing {
		return nil, fmt.Errorf("Thiếu vàng hoặc nguyên liệu: cần %d vàng, %d Hồn Hợp Thành%s", r.GoldCost, r.SoulCost, map[bool]string{true: ", 1 Lá Chúc Phúc", false: ""}[d.Blessing > 0])
	}
	child := e.Inherit(c, a, b, r.Result, d.Blessing)
	var gearEv []Event
	if r.ConsumeParents {
		a.Retired = true
		b.Retired = true
		// P14-R02: dung hợp tự tháo đồ của bố mẹ về túi, phần thiếu chỗ vào hòm thư.
		var err error
		if gearEv, err = e.stripGear(c, []*pet.Pet{a, b}, "breed:"+a.ID+":"+b.ID); err != nil {
			return nil, err
		}
	}
	c.Gold -= r.GoldCost
	c.Inventory["synthesis_soul"] -= r.SoulCost
	c.Inventory["blessing_leaf"] -= d.Blessing
	c.Pets = append(c.Pets, child)
	if c.ActivePetID == a.ID || c.ActivePetID == b.ID || c.ActivePetID == "" {
		c.ActivePetID = child.ID
	}
	e.progress(c, "pet_breed", child.SpeciesID)
	return append([]Event{event("pet_breed", fmt.Sprintf("%s thế hệ %d ra đời; bố mẹ được lưu trong phả hệ.", child.Name, child.Generation)), currencyEvent("gold", -r.GoldCost, "breeding", r.ID, c.Gold, fmt.Sprintf("Trả %d vàng phí dung hợp", r.GoldCost)), event("item_spend", "Đã dùng nguyên liệu dung hợp")}, gearEv...), nil
}

// CaptureChance returns the capture success probability for the wild pet at
// the given HP / trainer level, factoring in status bonus and star penalty.
// Moved verbatim from internal/game/breeding.go.
func (e *Engine) CaptureChance(p *pet.Pet, hp, maxHP, trainerLevel int) float64 {
	return e.CaptureChanceWith(p, hp, maxHP, trainerLevel, 1)
}

// CaptureChanceWith: như CaptureChance, nhân thêm hệ số của phù (P19e) trước khi áp trần.
func (e *Engine) CaptureChanceWith(p *pet.Pet, hp, maxHP, trainerLevel int, mult float64) float64 {
	if hp <= 0 || maxHP <= 0 || !e.Data.Species[p.SpeciesID].Catchable {
		return 0
	}
	r := e.Data.Rules
	base := e.Data.Species[p.SpeciesID].CaptureRate
	level := math.Min(1.2, math.Max(.4, 1+float64(trainerLevel-p.Level)*.02))
	return math.Min(r.CaptureCap, base*(1+(1-float64(hp)/float64(maxHP))*r.CaptureHPScale)*level/float64(p.Star)*mult)
}
