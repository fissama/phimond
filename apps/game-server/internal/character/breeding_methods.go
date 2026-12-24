package character

import (
	"math"
	"phimond/server/internal/battle"
	"phimond/server/internal/content"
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

// captureOdds: tỉ lệ bắt thật của một lần ném phù vào quái đang đứng trong trận. Lệnh bắt và số % hiện cho người chơi
// (Snapshot) dùng chung hàm này nên không bao giờ lệch nhau.
func (e *Engine) captureOdds(c *Character, foe *battle.Unit, seal content.Item) float64 {
	chance := e.CaptureChanceWith(foe.Pet, foe.HP, foe.MaxHP, c.Level, sealMultiplier(seal))
	if chance > 0 && len(foe.Statuses) > 0 {
		chance = math.Min(e.Data.Rules.CaptureCap, chance+e.Data.Rules.CaptureStatusBonus)
	}
	return chance
}

// captureView: % bắt (làm tròn xuống) của từng quái còn sống theo từng loại phù đang có và dùng được cho nó.
func (e *Engine) captureView(c *Character) map[string]map[string]int {
	out := map[string]map[string]int{}
	if c.Battle == nil || c.Battle.Arena {
		return out
	}
	for _, u := range sideUnits(c.Battle, "enemy") {
		if u.HP <= 0 || u.Pet == nil || !e.Data.Species[u.SpeciesID].Catchable {
			continue
		}
		for id, n := range c.Inventory {
			if n < 1 || e.Data.Items[id].Kind != "capture" {
				continue
			}
			it, err := e.captureSeal(c, id, u.Pet)
			if err != nil {
				continue
			}
			if out[u.ID] == nil {
				out[u.ID] = map[string]int{}
			}
			out[u.ID][id] = int(100 * e.captureOdds(c, u, it))
		}
	}
	return out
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
