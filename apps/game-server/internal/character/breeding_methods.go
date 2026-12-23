package character

import (
	"math"
	"phimond/server/internal/pet"
)

// Inherit tạo con theo P11 (tín dụng dòng dõi Q, thưởng kế thừa) và P13 (chỉ truyền id kỹ năng hiện tại của bố mẹ,
// lọc theo danh sách Race của từng kỹ năng, không ngẫu nhiên). Con mới sinh chưa biết kỹ năng nào; bậc tăng trưởng
// rút mới theo bảng xác suất, không sao chép từ bố mẹ; Lá Chúc Phúc nâng bậc quá thấp lên bậc sàn (P16-D08).
func (e *Engine) Inherit(c *Character, a, b *pet.Pet, species string, blessing int) *pet.Pet {
	child := e.newPet(c, species, 1, rollGrades(&c.RNG))
	child.Generation = max(a.Generation, b.Generation) + 1
	child.Parents = []string{a.ID, b.ID}
	child.Plus = e.childPlus(a, b)
	child.Blessing = blessing
	if blessing > 0 {
		raiseGrades(child.Grades, e.Data.Rules.Fusion.LeafMinGrade)
	}
	e.applyLineage(child, a, b)
	race := e.Data.Species[species].Race
	pool := map[string]bool{}
	for _, p := range []*pet.Pet{a, b} {
		for _, id := range p.Skills {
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
