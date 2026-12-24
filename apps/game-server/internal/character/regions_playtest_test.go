package character

import (
	"fmt"
	"os"
	"testing"
	"time"

	"phimond/server/internal/content"
	"phimond/server/internal/world"
)

// Chơi thử Bãi biển + Sa Mạc + Mỏm Đá Gió trên engine thật (luật, quái, EXP, hồi điểm quái đều thật): một người chơi Lv10 với một pet
// Lv10 đi săn lần lượt từng map tới Lv26, chỉ đi bộ tới con quái đang hiện gần nhất. Đo: phải đứng chờ quái bao lâu,
// thắng/thua, mấy trận phải về hồi, bao nhiêu trận một cấp, và khóa cấp người chơi có làm kẹt đường không.
//
//	REGION_PLAYTEST=1 go test ./internal/character -run TestRegionPlaytest -v
func TestRegionPlaytest(t *testing.T) {
	if os.Getenv("REGION_PLAYTEST") == "" {
		t.Skip("đặt REGION_PLAYTEST=1 để chơi thử")
	}
	for _, starter := range []string{"species_0021", "species_0071", "species_0109"} {
		for _, turnSec := range []float64{3.5} {
			playRegion(t, starter, turnSec, 10, 26, []string{"treasure_beach_east_beach", "treasure_beach_west_beach", "treasure_beach_deep_sea", "treasure_beach_prosperity_island",
				"desert_entrance", "desert_sealed_land", "desert_hulu_tribe", "desert_barren_sands", "desert_disaster_sands",
				"windrock_mountain_stone_bridge", "windrock_mountain_howling_canyon", "windrock_mountain_mountain_range", "windrock_mountain_mountain_path", "windrock_mountain_summit"})
		}
	}
}

// Như trên cho Lv25–60 (pet 1★ khởi đầu và một pet 2★) và mười tầng đầu Lâu Đài Ma (pet 3★): chỉ kiểm đường lên cấp không kẹt và
// không thua hàng loạt.
func TestHighRegionPlaytest(t *testing.T) {
	if os.Getenv("REGION_PLAYTEST") == "" {
		t.Skip("đặt REGION_PLAYTEST=1 để chơi thử")
	}
	e := engine(t)
	var order []string
	for _, f := range e.Data.World.Fields { // đã xếp theo dải cấp; hai map cùng cấp thì chơi map đầu
		if f.Band[0] >= 25 && (len(order) == 0 || e.Data.Maps[order[len(order)-1]].MinLevel < f.Band[0]) {
			order = append(order, f.Map)
		}
	}
	playRegion(t, "species_0071", 3.5, 25, 60, order)
	playRegion(t, "species_0117", 3.5, 25, 60, order)
	var floors []string
	for f := 1; f <= 9; f++ {
		floors = append(floors, fmt.Sprintf("ghost_castle_deep_woods_f%02d", f))
	}
	playRegion(t, e.Data.World.Towers[0].FloorList[0].Zones[0].Species, 3.5, 61, 70, floors)
}

func playRegion(t *testing.T, starter string, turnSec float64, from, last int, order []string) {
	e := engine(t)
	k := withClock(e)
	c := e.NewCharacter("p", "P", 7)
	c.Quests["first_battle"] = &QuestState{Progress: 1, Claimed: true}
	pt := e.GiveStarter(c, starter, from)
	e.giftStarterAttack(c)
	c.Party, c.ActivePetID, c.Level = []string{pt.ID}, pt.ID, from
	t.Logf("== pet khởi đầu %s, %.1f giây/lượt", e.Data.Species[starter].Name, turnSec)
	for i, id := range order {
		m := e.Data.Maps[id]
		if c.Level < m.MinLevel {
			t.Fatalf("KẸT: tới %s cần người chơi Lv%d nhưng mới Lv%d (pet Lv%d)", m.Name, m.MinLevel, c.Level, findPetT(t, c, pt.ID).Level)
		}
		goal := last
		if i+1 < len(order) {
			goal = e.Data.Maps[order[i+1]].MinLevel
		}
		at := m.SpawnDefault
		var wins, losses, heals, turns, battles int
		var wait, walk, maxWait time.Duration
		start := e.nowMS()
		for c.Level < goal || battles < 6 {
			p := findPetT(t, c, pt.ID)
			if p.HP*2 < p.MaxHP || p.MP*4 < p.MaxMP {
				p.HP, p.MP = p.MaxHP, p.MaxMP // thuốc hoặc về NPC; chỉ đếm số lần
				heals++
			}
			var best *content.WildSpawn
			bestScore := 1 << 30
			for i := range m.WildSpawns {
				w := &m.WildSpawns[i]
				if c.SpawnHidden[w.ID] > e.nowMS() {
					continue
				}
				if w.Zone == "guard" {
					continue
				}
				gap := m.Zone(w.Zone).Level - p.Level
				if gap < 0 {
					gap = -gap
				}
				if s := world.Chebyshev(at.X, at.Y, w.X, w.Y) + 8*max(0, gap-1); s < bestScore {
					best, bestScore = w, s
				}
			}
			if best == nil {
				k.add(time.Second)
				wait += time.Second
				continue
			}
			d := time.Duration(world.Chebyshev(at.X, at.Y, best.X, best.Y)) * 250 * time.Millisecond
			k.add(d)
			walk += d
			maxWait = max(maxWait, d)
			at = world.Point{X: best.X, Y: best.Y}
			c.MapID, c.X, c.Y = id, best.X, best.Y
			command(t, e, c, "world.encounter", map[string]any{"spawn_id": best.ID})
			for c.Battle != nil {
				command(t, e, c, "battle.action", map[string]any{"battle_id": c.Battle.ID, "turn": c.Battle.Turn, "choice": "auto"})
				turns++
				k.add(time.Duration(turnSec * float64(time.Second)))
			}
			battles++
			if r := c.History[len(c.History)-1].Result; r == "loss" {
				losses++
				at = m.SpawnDefault
			} else {
				wins++
			}
			if battles > 400 {
				t.Fatalf("%s: 400 trận chưa lên cấp", m.Name)
			}
		}
		min := float64(e.nowMS()-start) / 60000
		t.Logf("%-20s Lv%d→%d (pet %d)  %3d trận %4.0f phút  thua %2d  hồi %3d (%.1f trận/lần)  %.1f lượt/trận  đi bộ TB %.1fs  chờ quái %v", m.Name, m.MinLevel, c.Level,
			findPetT(t, c, pt.ID).Level, battles, min, losses, heals, float64(battles)/float64(max(1, heals)), float64(turns)/float64(battles), walk.Seconds()/float64(battles), wait)
	}
	fmt.Println()
}
