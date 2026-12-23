package character

import (
	"fmt"
	"phimond/server/internal/content"
	"phimond/server/internal/pet"
)

// NewPet tạo một linh thú đủ máu/MP với bậc tăng trưởng rút theo bảng P11 (F01); thưởng kế thừa bằng 0.
// Không có kỹ năng nào được tặng (P13: pet mới 0/6 kỹ năng, chỉ có đòn thường).
func (e *Engine) NewPet(c *Character, species string, level int) *pet.Pet {
	p := e.newPet(c, species, level, rollGrades(&c.RNG))
	return p
}

// newWild tạo quái hoang: cùng công thức, toàn bộ bậc B, Q=0 (P11 §7). P15-D05: quái không bị trần cấp theo sao
// của loài (tầng tháp tới Lv200 dùng cả loài 1★); trần là rules.monster_level_cap. Bắt được thì cấp bị kẹp về trần sao.
func (e *Engine) newWild(c *Character, species string, level int) *pet.Pet {
	return e.newPetCap(c, species, level, uniformGrades("B"), e.Data.Rules.MonsterCap())
}

func (e *Engine) newPet(c *Character, species string, level int, grades map[string]string) *pet.Pet {
	return e.newPetCap(c, species, level, grades, e.Data.Rules.LevelCap(e.Data.Species[species].Star))
}

func (e *Engine) newPetCap(c *Character, species string, level int, grades map[string]string, cap int) *pet.Pet {
	s := e.Data.Species[species]
	level = max(1, min(level, cap))
	p := &pet.Pet{ID: c.id("pet"), SpeciesID: species, Name: s.Name, Level: level, Gender: []string{"female", "male"}[c.RNG.Int(2)], Star: s.Star, Generation: 1, Grades: grades, Credit: map[string]pet.Credit{}, Bonus: map[string]int{}, Skills: []string{}, Parents: []string{}}
	e.Recalculate(p)
	p.HP = p.MaxHP
	p.MP = p.MaxMP
	return p
}

// xpTier: bậc đường cong EXP của pet theo Sao và loại loài (P15-D01).
func (e *Engine) xpTier(p *pet.Pet) int {
	s := e.Data.Species[p.SpeciesID]
	return content.XPTierOf(s.Star, s.Class)
}

// petXP cộng XP trận cho pet và lên cấp theo luật catalog, tới cấp tối đa của Sao. Lên cấp không hồi HP/MP
// (P11 §5): máu hiện tại giữ nguyên rồi bị chặn theo mức tối đa mới.
func (e *Engine) petXP(p *pet.Pet, xp int) {
	cap := e.levelCap(p)
	if p.Level >= cap {
		return
	}
	p.XP += xp
	level := p.Level
	tier := e.xpTier(p)
	for p.Level < cap && p.XP >= e.Data.Rules.XPNeed(tier, p.Level) {
		p.XP -= e.Data.Rules.XPNeed(tier, p.Level)
		p.Level++
	}
	if p.Level >= cap {
		p.XP = 0
	}
	if p.Level != level {
		e.Recalculate(p)
	}
}

// appraise: trả phí và lộ bậc tăng trưởng của p (linh thú hoặc trứng). Chỗ gọi đã kiểm NPC.
func (e *Engine) appraise(c *Character, p *pet.Pet) ([]Event, error) {
	if p.Appraised {
		return nil, fmt.Errorf("%s đã được giám định", p.Name)
	}
	cost := e.Data.Rules.AppraisalCost
	if c.Gold < cost {
		return nil, fmt.Errorf("Không đủ vàng: giám định cần %d vàng", cost)
	}
	c.Gold -= cost
	p.Appraised = true
	return []Event{event("pet_appraise", p.Name+": đã lộ bậc tăng trưởng"), currencyEvent("gold", -cost, "pet.appraise", p.ID, c.Gold, fmt.Sprintf("Trả %d vàng phí giám định", cost))}, nil
}
