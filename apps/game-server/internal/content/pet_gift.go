package content

import "fmt"

// validatePetGift: mỗi nhánh khởi đầu phải có bạn ghép 1★ thường, cùng tộc với bản vẽ 2★ của nhánh, và mọi kỹ năng tặng
// kèm phải thuộc loài đó, học được ở cấp tặng.
func (c *Catalog) validatePetGift(q Quest, g *PetGift) error {
	if g.Level < c.Rules.Fusion.MinLevel || g.Level > c.Rules.LevelCap(1) {
		return fmt.Errorf("quest %s: gift_pet.level %d phải từ %d tới trần 1★", q.ID, g.Level, c.Rules.Fusion.MinLevel)
	}
	for starter, branch := range c.Rules.StarterBranches {
		p, ok := c.Rules.StarterPartners[starter]
		sp := c.Species[p.Species]
		if !ok || sp.Star != 1 || sp.Class != "normal" || p.Species == starter || sp.Race != c.Species[branch[2]].Race {
			return fmt.Errorf("rules.starter_partners[%s] = %q phải là loài 1★ thường, khác pet khởi đầu, cùng tộc với bản vẽ 2★ của nhánh", starter, p.Species)
		}
		if len(p.Skills) > c.Rules.SkillSlots {
			return fmt.Errorf("rules.starter_partners[%s]: quá nhiều kỹ năng", starter)
		}
		for _, id := range p.Skills {
			if s, ok := c.Skills[id]; !ok || !contains(sp.Skills, id) || s.LearnLevel > g.Level {
				return fmt.Errorf("rules.starter_partners[%s]: %s không học được %q ở cấp %d", starter, p.Species, id, g.Level)
			}
		}
	}
	return nil
}
