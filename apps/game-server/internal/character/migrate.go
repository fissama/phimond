package character

import "phimond/server/internal/pet"

// MigrateLegacy chuyển nhân vật lưu trước P11/P13 sang mô hình mới. Trả true nếu có thay đổi.
// Quy tắc: id loài cũ → id chuẩn (data/pets/legacy_species.json); pet thiếu bậc nhận toàn bộ bậc B (không tín dụng
// dòng dõi); kỹ năng cũ bị bỏ vì id không còn trong catalog (người chơi học lại, P13 §1); chỉ số tính lại nhưng giữ cấp
// và tỉ lệ HP/MP; trận đang dở bị hủy. Idempotent: chạy lần hai không đổi gì.
func (e *Engine) MigrateLegacy(c *Character) bool {
	changed := false
	for _, p := range c.Pets {
		if e.migratePet(p) {
			changed = true
		}
	}
	if c.Battle != nil {
		legacy := changed // pet vừa đổi mô hình: ảnh chụp đơn vị trong trận đã lỗi thời
		for _, u := range c.Battle.Units {
			if u.Pet == nil || u.Pet.Grades == nil {
				legacy = true
			}
			if _, ok := e.Data.Species[u.SpeciesID]; !ok {
				legacy = true
			}
		}
		if legacy {
			c.Battle = nil
			changed = true
		}
	}
	for _, g := range c.Eggs {
		if e.migratePet(g.Pet) {
			changed = true
		}
	}
	for _, p := range c.Pets {
		// P16: mỗi lần cường hoá kiểu cũ đã tiêu một con, bằng thưởng thấp nhất của luật mới. Không hủy trận đang dở.
		if p.Strengthening > 0 {
			p.Plus = min(e.Data.Rules.Fusion.PlusMax, p.Plus+p.Strengthening)
			p.Strengthening = 0
			changed = true
		}
	}
	if e.migrateXPCurve(c) {
		changed = true
	}
	if e.migrateRecipes(c) {
		changed = true
	}
	if e.migrateArchive(c) { // sau migrateRecipes: pet khởi đầu có thể đã rời tay
		changed = true
	}
	// P14: phần cộng trang bị trên pet là dữ liệu suy ra; tính lại theo catalog hiện hành khi nạp (sau phần trận:
	// đổi số trang bị không hủy trận đang dở — ảnh chụp đơn vị trong trận giữ số lúc vào trận).
	if len(c.Gear) > 0 || e.anyGearBonus(c) {
		if e.refreshGear(c) {
			changed = true
		}
	}
	return changed
}

func (e *Engine) migratePet(p *pet.Pet) bool {
	changed := false
	if to, ok := e.Data.LegacySpecies[p.SpeciesID]; ok {
		if _, exists := e.Data.Species[p.SpeciesID]; !exists {
			p.SpeciesID = to
			changed = true
		}
	}
	s, ok := e.Data.Species[p.SpeciesID]
	if !ok {
		return changed
	}
	// Credit/Bonus rỗng bị lược khi lưu (omitempty): nil là bình thường, không phải hồ sơ cũ. Coi là "có đổi" thì mỗi lần
	// nạp lại hồ sơ đều hủy trận đang đánh.
	if p.Credit == nil {
		p.Credit = map[string]pet.Credit{}
	}
	if p.Bonus == nil {
		p.Bonus = map[string]int{}
	}
	if p.Grades == nil {
		p.Grades = uniformGrades("B")
		changed = true
	}
	keep := p.Skills[:0:0]
	for _, id := range p.Skills {
		if _, ok := e.Data.Skills[id]; ok {
			keep = append(keep, id)
		}
	}
	if len(keep) != len(p.Skills) || p.Skills == nil {
		p.Skills = keep
		changed = true
	}
	if p.Star != s.Star || p.MaxHP == 0 || p.Attack == 0 {
		p.Star = s.Star
		changed = true
	}
	if changed {
		ratioHP, ratioMP := 1.0, 1.0
		if p.MaxHP > 0 {
			ratioHP = float64(p.HP) / float64(p.MaxHP)
		}
		if p.MaxMP > 0 {
			ratioMP = float64(p.MP) / float64(p.MaxMP)
		}
		lc := e.levelCap(p)
		if p.Level > lc {
			p.Level = lc
		}
		p.MaxHP, p.MaxMP = 0, 0
		e.Recalculate(p)
		p.HP = max(1, int(ratioHP*float64(p.MaxHP)))
		if ratioHP <= 0 {
			p.HP = 0
		}
		p.MP = int(ratioMP * float64(p.MaxMP))
	}
	return changed
}

// XPCurveVersion: phiên bản đường cong EXP hiện hành (P15-D01). Tăng khi đổi tham số xp_curve theo cách cần quy đổi.
const XPCurveVersion = 1

// migrateXPCurve (P15-D06): nhân vật lưu theo công thức cũ (25 × cấp) giữ nguyên cấp; EXP dư trong cấp quy đổi
// theo tỉ lệ sang đường cong mới (không ai tụt cấp, không ai được lên cấp nhờ quy đổi). Idempotent nhờ XPCurve.
func (e *Engine) migrateXPCurve(c *Character) bool {
	r := e.Data.Rules
	if len(r.XPCurve) == 0 || c.XPCurve >= XPCurveVersion {
		return false
	}
	old := func(level int) int { return max(1, level*r.XPPerLevel) }
	conv := func(xp, level, newNeed int) int {
		if xp <= 0 {
			return 0
		}
		f := min(1, float64(xp)/float64(old(level)))
		return min(newNeed-1, int(f*float64(newNeed)))
	}
	c.XP = conv(c.XP, c.Level, r.TrainerXPNeed(c.Level))
	for _, p := range c.Pets {
		p.XP = conv(p.XP, p.Level, r.XPNeed(e.xpTier(p), p.Level))
	}
	c.XPCurve = XPCurveVersion
	return true
}
