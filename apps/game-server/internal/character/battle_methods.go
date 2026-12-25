package character

import (
	"fmt"
	"math"
	"phimond/server/internal/battle"
	"phimond/server/internal/content"
	"phimond/server/internal/pet"
)

// unit constructs a battle Unit from the given pet and side. Moved verbatim
// from internal/game/battle.go. It is kept in this package so the lowercase
// helper stays in scope of the test package without exporting it.
func unit(p *pet.Pet, side string) *battle.Unit {
	return &battle.Unit{ID: p.ID, Name: p.Name, Side: side, SpeciesID: p.SpeciesID, Level: p.Level, HP: p.HP, MP: p.MP, MaxHP: p.MaxHP, MaxMP: p.MaxMP, Statuses: []battle.ActiveStatus{}, Buffs: []battle.Buff{}, Pet: p}
}

// arenaSpecies là đối thủ cố định của Đấu trường I.
const arenaSpecies = "species_0074"

// startBattle rolls a wild pet (or a fixed arena opponent) and returns the
// first battle events. Moved verbatim from internal/game/battle.go.
func (e *Engine) startBattle(c *Character, arena bool, contactSpecies ...string) ([]Event, error) {
	return e.startBattleIn(c, arena, "", contactSpecies...)
}

// startBattleIn: như startBattle, contactZone là bãi quái của điểm vừa chạm ("" = gặp ngẫu nhiên kiểu cũ).
func (e *Engine) startBattleIn(c *Character, arena bool, contactZone string, contactSpecies ...string) ([]Event, error) {
	p, err := findPet(c, c.ActivePetID)
	if err != nil {
		return nil, err
	}
	if p.HP <= 0 {
		return nil, fmt.Errorf("heal your active beast before battle")
	}
	pool := e.Data.Maps[c.MapID].Spawns
	if !arena && len(pool) == 0 {
		return nil, fmt.Errorf("no wild encounters here")
	}
	species := arenaSpecies
	level := 10
	role := ""
	if !arena {
		species = pool[c.RNG.Int(len(pool))]
		if len(contactSpecies) > 0 {
			species = contactSpecies[0]
		}
		m := e.Data.Maps[c.MapID]
		lo, hi := m.LevelRange()
		level = max(lo, min(hi, c.Level+1-c.RNG.Int(3)))
		// P15-D02: bãi quái có cấp cố định → quái cấp Level…Level+Spread, không bám trainer hay pet.
		if z := e.zoneOf(c, contactZone); z != nil && z.Level > 0 {
			level = z.Level + c.RNG.Int(z.Spread+1)
			role = z.Role
		}
	}
	// Encounter hoang dã: 1 pet của người chơi đấu 1–3 quái CÙNG LOÀI (trọng số trong rules.encounter_weights, mặc
	// định 40% hai quái / 60% ba quái); đấu trường luôn 1 đối thủ.
	count := 1
	zr, hasRole := e.Data.Rules.ZoneRoles[role]
	if !arena {
		count = e.encounterSize(c)
		if hasRole && zr.Pack > 0 {
			count = zr.Pack // quái gác: luôn đánh một mình
		}
		if n := e.tutorialPack(c); n > 0 {
			count = min(count, n)
		}
	}
	units := []*battle.Unit{unit(p, "player")}
	units[0].Rank = c.RNG.Next()
	var first *pet.Pet
	gapPct, gapLevels := 0, 0
	for i := 0; i < count; i++ {
		enemy := e.newWild(c, species, level)
		if first == nil {
			first = enemy
		}
		u := unit(enemy, "enemy")
		u.AISkills = e.aiSkills(e.Data.Species[species], enemy.Level)
		// Quái hoang yếu hơn pet nuôi cùng cấp (rules.wild_scale), đàn quái yếu thêm theo rules.pack_scale
		// để 1 pet vẫn thắng được 2–3 quái cùng cấp. Chỉ áp lên đơn vị trong trận; pet bắt được giữ chỉ số gốc.
		if !arena {
			scale := 1.0
			if hasRole && zr.Scale > 0 {
				scale *= zr.Scale // quái gác/mật thất mạnh hơn quái thường (P15-D08)
			} else if w := e.Data.Rules.WildScale; w > 0 {
				scale *= w
			}
			if ps := e.Data.Rules.PackScale; count > 1 && count <= len(ps) && ps[count-1] > 0 {
				scale *= ps[count-1]
			}
			scale *= e.Data.Rules.Endgame.Scale(enemy.Level, role)
			if scale != 1 {
				u.MaxHP = max(1, int(math.Round(float64(u.MaxHP)*scale)))
				u.HP = u.MaxHP
				u.Power = scale
			}
			// Quái hơn linh thú quá nhiều cấp: chỉ đánh đau hơn, không trâu hơn.
			if pct := e.Data.Rules.LevelGap.Pct(enemy.Level, p.Level); pct > 0 {
				u.Power = scale * float64(100+pct) / 100
				gapPct, gapLevels = max(gapPct, pct), max(gapLevels, enemy.Level-p.Level)
			}
		}
		u.Rank = c.RNG.Next()
		units = append(units, u)
	}
	seed := c.RNG.Next()
	b := &Battle{ID: c.id("battle"), Turn: 1, Phase: "WAIT_COMMAND", Units: units, Seed: seed, RNG: RNG{seed}, Arena: arena, ZoneRole: role, Commands: []Intent{}, Events: []Event{}, StartedMS: e.nowMS()}
	b.Order = (&fight{e: e, b: b, round: b.Turn}).orderIDs()
	b.SaveMP = c.AutoCare != nil && c.AutoCare.SaveMP
	c.Battle = b
	evs := []Event{event("battle_start", "Encountered "+first.Name)}
	if gapPct > 0 {
		evs = append(evs, event("level_gap", fmt.Sprintf("%s hơn %s %d cấp: đánh đau hơn %d%%", first.Name, p.Name, gapLevels, gapPct)))
	}
	return evs, nil
}

// tutorialPack: số quái tối đa do nhiệm vụ dạy đánh đặt ra (quest.wild_pack), 0 = không giới hạn.
// Hết hiệu lực ngay khi đạt mục tiêu; nhiệm vụ còn khoá (chưa xong nhiệm vụ trước) thì chưa áp.
func (e *Engine) tutorialPack(c *Character) int {
	n := 0
	for id, q := range e.Data.Quests {
		if q.WildPack <= 0 {
			continue
		}
		if st := c.Quests[id]; st != nil && (st.Claimed || st.Progress >= q.Count) {
			continue
		}
		if q.Requires != "" {
			if r := c.Quests[q.Requires]; r == nil || !r.Claimed {
				continue
			}
		}
		if n == 0 || q.WildPack < n {
			n = q.WildPack
		}
	}
	return n
}

// encounterSize rolls how many wild monsters join the encounter: trọng số của map nếu có, không thì rules.encounter_weights.
func (e *Engine) encounterSize(c *Character) int {
	w := e.Data.Maps[c.MapID].EncounterWeights
	if len(w) == 0 {
		w = e.Data.Rules.EncounterWeights
	}
	total := 0
	for _, v := range w {
		total += max(0, v)
	}
	if total <= 0 {
		return 1
	}
	r := c.RNG.Int(total)
	for i, v := range w {
		if r < max(0, v) {
			return i + 1
		}
		r -= max(0, v)
	}
	return 1
}

// sideUnits returns the units on one side (stable battle order).
func sideUnits(b *Battle, side string) []*battle.Unit {
	out := []*battle.Unit{}
	for _, u := range b.Units {
		if u.Side == side {
			out = append(out, u)
		}
	}
	return out
}

// firstAlive returns the first living unit among us, or nil.
func firstAlive(us []*battle.Unit) *battle.Unit {
	for _, u := range us {
		if u.HP > 0 {
			return u
		}
	}
	return nil
}

func anyAlive(us []*battle.Unit) bool { return firstAlive(us) != nil }

// zoneOf: bãi quái theo id trên map hiện tại.
func (e *Engine) zoneOf(c *Character, id string) *content.SpawnZone {
	if id == "" {
		return nil
	}
	return e.Data.Maps[c.MapID].Zone(id)
}
