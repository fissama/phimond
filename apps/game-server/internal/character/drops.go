package character

import "phimond/server/internal/battle"

// rollDrops quay bảng rơi cho mỗi quái bị hạ (HP ≤ 0) bằng RNG của trận (đã lưu, không lộ ra client),
// nên gửi lại lượt cuối hay ngắt mạng không quay lại được. Đấu trường và quái bị bắt không rơi.
func (e *Engine) rollDrops(c *Character, b *Battle, foes []*battle.Unit) map[string]int {
	if b.Arena {
		return nil
	}
	d := e.Data.Drops
	out := map[string]int{}
	for _, u := range foes {
		if u.HP > 0 {
			continue
		}
		level := 1
		if u.Pet != nil {
			level = u.Pet.Level
		}
		tables := append(append([]string{}, d.Maps[c.MapID]...), d.Species[u.SpeciesID]...)
		for _, tid := range tables {
			for _, en := range d.Tables[tid].Entries {
				if en.ChancePPM <= 0 || (len(en.FoeSpecies) > 0 && !has(en.FoeSpecies, u.SpeciesID)) ||
					(en.FoeLevelMin > 0 && level < en.FoeLevelMin) || (en.FoeLevelMax > 0 && level > en.FoeLevelMax) {
					continue
				}
				if b.RNG.Int(1_000_000) >= en.ChancePPM {
					continue
				}
				n := en.Qty[0]
				if en.Qty[1] > en.Qty[0] {
					n += b.RNG.Int(en.Qty[1] - en.Qty[0] + 1)
				}
				out[en.Item] += n
			}
		}
	}
	if len(out) == 0 {
		return nil
	}
	return out
}
