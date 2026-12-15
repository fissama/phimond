package character

import (
	"encoding/json"
	"os"
	"sort"
	"testing"

	"phimond/server/internal/content"
)

// P15 S02/S04 — đo chiến đấu bằng engine thật (không phải test chặn): chỉ chạy khi đặt P15_SIM_OUT=<file.json>.
// Mỗi mẫu: pet chính sao S, cấp L (bậc tăng trưởng ngẫu nhiên, kỹ năng gốc đã học tới cấp L, chưa trang bị) đánh
// bãi quái cấp L+Δ theo encounter thật (1–3 quái), toàn bộ trận dùng lệnh "auto". Sau mỗi trận ghi máu/MP mất,
// vàng, EXP pet nhận rồi hồi đầy để mẫu sau độc lập. Kết quả đọc bằng tools/p15/economy_report.py.
//
//	P15_SIM_OUT=/tmp/p15sim.json go test ./internal/character -run TestP15CombatSample -count=1
type simRow struct {
	Role                         string `json:",omitempty"`
	Star, Level, Delta, Battles  int
	Wins, Losses, Draws          int
	Turns, HPLost, MPLost, MaxHP float64 // trung bình mỗi trận
	MaxMP, Gold, XP              float64
}

func TestP15CombatSample(t *testing.T) {
	out := os.Getenv("P15_SIM_OUT")
	if out == "" {
		t.Skip("đặt P15_SIM_OUT để chạy đo P15")
	}
	data, err := content.Load("../../../../data")
	if err != nil {
		t.Fatal(err)
	}
	e := NewEngine(data)
	withClock(e)
	byStar := map[int][]string{}
	var wild []string
	for id, s := range data.Species {
		if s.Class != "normal" {
			continue
		}
		byStar[s.Star] = append(byStar[s.Star], id)
		if s.Star == 1 {
			wild = append(wild, id)
		}
	}
	for k := range byStar {
		sort.Strings(byStar[k])
	}
	sort.Strings(wild)
	levels := []int{1, 3, 5, 8, 10, 15, 20, 25, 30, 40, 50, 60, 70, 80, 90, 100}
	n := 24
	var rows []simRow
	seed := uint64(1)
	guards := map[int][]string{}
	for id, s := range data.Species {
		if s.Class == "normal" && s.Star >= 4 {
			guards[s.Star] = append(guards[s.Star], id)
		}
	}
	for k := range guards {
		sort.Strings(guards[k])
	}
	type job struct {
		star, L, delta int
		role           string
	}
	var jobs []job
	for star := 1; star <= 5; star++ {
		for _, L := range levels {
			if L <= data.Rules.LevelCap(star) {
				jobs = append(jobs, job{star, L, 0, ""}, job{star, L, 2, ""})
			}
		}
	}
	// Quái gác (D08): pet ở cấp tầng gác đánh quái gác 4★/5★ cấp tầng +2, một mình, sức theo rules.zone_roles.guard.
	for star := 3; star <= 5; star++ {
		for _, L := range []int{69, 79, 89, 99} {
			if L <= data.Rules.LevelCap(star) {
				jobs = append(jobs, job{star, L, 2, "guard"}, job{star, L, 0, "secret"})
			}
		}
	}
	for _, jb := range jobs {
		star, L, delta := jb.star, jb.L, jb.delta
		{
			{
				r := simRow{Role: jb.role, Star: star, Level: L, Delta: delta}
				xpN := 0
				for i := 0; i < n; i++ {
					seed++
					c := e.NewCharacter("sim", "Sim", seed)
					m := data.Maps["emerald_forest_main_woods"]
					c.MapID, c.X, c.Y = m.ID, m.SpawnDefault.X, m.SpawnDefault.Y
					c.Level = L
					pool := byStar[star]
					p := e.NewPet(c, pool[int(seed)%len(pool)], L)
					for _, sk := range e.Data.Species[p.SpeciesID].Skills {
						if s, ok := e.Data.Skills[sk]; ok && s.LearnLevel <= L && len(p.Skills) < e.Data.Rules.SkillSlots {
							p.Skills = append(p.Skills, sk)
						}
					}
					e.Recalculate(p)
					p.HP, p.MP = p.MaxHP, p.MaxMP
					c.Pets = append(c.Pets, p)
					c.ActivePetID = p.ID
					c.Party = []string{p.ID}
					sp := wild[int(seed*7)%len(wild)]
					if jb.role == "guard" {
						g := guards[4+int(seed%2)]
						sp = g[int(seed*7)%len(g)]
					}
					mm := e.Data.Maps[c.MapID]
					zone := content.SpawnZone{ID: "simz", Species: []string{sp}, Level: L + delta, Spread: 0, Role: jb.role}
					mm.SpawnZones = []content.SpawnZone{zone}
					e.Data.Maps[c.MapID] = mm
					gold0, xp0, lv0 := c.Gold, p.XP, p.Level
					if _, err := e.startBattleIn(c, false, "simz", sp); err != nil {
						t.Fatal(err)
					}
					turns := 0
					for c.Battle != nil && turns < 80 {
						b, _ := json.Marshal(map[string]any{"battle_id": c.Battle.ID, "turn": c.Battle.Turn, "choice": "auto"})
						if _, err := e.Apply(c, "battle.action", b); err != nil {
							t.Fatal(err)
						}
						turns++
					}
					res := c.History[len(c.History)-1].Result
					switch res {
					case "win":
						r.Wins++
					case "loss":
						r.Losses++
					default:
						r.Draws++
					}
					q, _ := findPet(c, p.ID)
					gained := q.XP - xp0
					if q.Level != lv0 {
						gained = -1 // lên cấp trong trận: bỏ qua EXP mẫu này
					}
					r.Battles++
					r.Turns += float64(turns)
					if res != "loss" {
						r.HPLost += float64(q.MaxHP - q.HP)
						r.MPLost += float64(q.MaxMP - q.MP)
					} else {
						r.HPLost += float64(q.MaxHP)
						r.MPLost += float64(q.MaxMP)
					}
					r.MaxHP += float64(q.MaxHP)
					r.MaxMP += float64(q.MaxMP)
					r.Gold += float64(c.Gold - gold0)
					if res == "win" && gained >= 0 {
						r.XP += float64(gained)
						xpN++
					}
				}
				k := float64(r.Battles)
				r.Turns, r.HPLost, r.MPLost, r.MaxHP, r.MaxMP, r.Gold, r.XP = r.Turns/k, r.HPLost/k, r.MPLost/k, r.MaxHP/k, r.MaxMP/k, r.Gold/k, r.XP/float64(max(1, xpN))
				rows = append(rows, r)
			}
		}
	}
	b, _ := json.MarshalIndent(map[string]any{"samples_per_row": n, "rows": rows}, "", " ")
	if err := os.WriteFile(out, b, 0o644); err != nil {
		t.Fatal(err)
	}
}
