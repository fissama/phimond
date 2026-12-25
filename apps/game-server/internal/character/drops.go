package character

import (
	"fmt"

	"phimond/server/internal/battle"
)

// rollDrops quay bảng rơi cho mỗi quái bị hạ (HP ≤ 0) bằng RNG của trận (đã lưu, không lộ ra client),
// nên gửi lại lượt cuối hay ngắt mạng không quay lại được. Đấu trường và quái bị bắt không rơi.
// Trả đồ vào túi (item → số lượng) và hạt vườn (crop → số lượng, đã tính trần mỗi trận; xem applySeedDrops).
func (e *Engine) rollDrops(c *Character, b *Battle, foes []*battle.Unit) (map[string]int, map[string]int) {
	return e.rollDropsBoost(c, b, foes, 100)
}

// rollDropsBoost: như rollDrops, tỉ lệ đồ rơi (trừ hạt vườn) nhân dropPct/100 (Phúc Duyên Phù), trần 100%.
func (e *Engine) rollDropsBoost(c *Character, b *Battle, foes []*battle.Unit, dropPct int) (map[string]int, map[string]int) {
	if b.Arena || b.Story != "" {
		return nil, nil
	}
	d := e.Data.Drops
	out := map[string]int{}
	seeds := map[string]int{}
	seedTotal := 0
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
				if en.GardenSeed != nil && b.Result == "capture" {
					continue
				}
				chance := en.ChancePPM
				if en.GardenSeed == nil && dropPct > 100 {
					chance = min(1_000_000, chance*dropPct/100)
				}
				if b.RNG.Int(1_000_000) >= chance {
					continue
				}
				n := en.Qty[0]
				if en.Qty[1] > en.Qty[0] {
					n += b.RNG.Int(en.Qty[1] - en.Qty[0] + 1)
				}
				if en.BlueprintStar > 0 {
					pool := e.Data.Blueprints(en.BlueprintStar)
					out[pool[b.RNG.Int(len(pool))]] += n
					continue
				}
				if en.GardenSeed == nil {
					out[en.Item] += n
					continue
				}
				// Hạt vườn: luôn quay đủ RNG để dòng RNG của trận không phụ thuộc vào việc đã có vườn hay chưa.
				crops := e.Data.Garden.SeedCrops(level, en.GardenSeed.Window)
				if len(crops) == 0 {
					continue
				}
				crop := crops[b.RNG.Int(len(crops))]
				if c.Garden == nil || seedTotal >= d.GardenSeedMax {
					continue
				}
				n = min(n, d.GardenSeedMax-seedTotal)
				seeds[crop] += n
				seedTotal += n
			}
		}
	}
	if len(out) == 0 {
		out = nil
	}
	if len(seeds) == 0 {
		seeds = nil
	}
	return out, seeds
}

// applySeedDrops cộng hạt rơi thẳng vào kho hạt của vườn (không qua túi, không gửi thư); kho đầy thì cắt ở stack_max.
func (e *Engine) applySeedDrops(c *Character, seeds map[string]int) []Event {
	g := e.Data.Garden
	if c.Garden == nil || g == nil || len(seeds) == 0 {
		return nil
	}
	c.Garden.normalize()
	var ev []Event
	for _, id := range sortedKeys(seeds) {
		cr, ok := g.Crops[id]
		if !ok {
			continue
		}
		n := min(seeds[id], g.Rules.StackMax-c.Garden.Seeds[id])
		if n < 1 {
			continue
		}
		c.Garden.Seeds[id] += n
		ev = append(ev, event("item_gain", fmt.Sprintf("Hạt %s ×%d", cr.Name, n)))
	}
	return ev
}
