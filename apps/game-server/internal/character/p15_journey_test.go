package character

import (
	"encoding/json"
	"fmt"
	"os"
	"testing"
	"time"

	"phimond/server/internal/content"
)

// P15 S04 — hành trình thật trên engine, từ account sạch tới lần dung hợp đầu, chỉ dùng hai map đang chạy (Lv1–10):
// chọn pet khởi đầu → bắt Hoa Tinh (species_0022) ở Bìa Rừng và Hoa Loa (species_0111) khác giới ở Rừng Sâu → luyện
// cả hai tới Lv20 → học công thức → dung hợp. Mọi trận đánh bằng engine thật (lệnh auto), quái theo bãi cấp cố định,
// EXP theo chênh cấp từng pet. Hai kịch bản: không EXP share (pet cần luyện tự ra trận) và có EXP share (pet khởi
// đầu ra trận, hai bố mẹ nhận EXP theo cấp của chính mình). ~400 trận thật (~35 giây, chậm hơn nhiều với -race) nên
// chỉ chạy khi đặt P15_JOURNEY=1 hoặc P15_JOURNEY_OUT=<file.json> (ghi số liệu):
//
//	P15_JOURNEY_OUT=/tmp/p15journey.json go test ./internal/character -run TestP15Journey -count=1 -v
type journey struct {
	Scenario                       string
	Battles, Wins, Losses, Heals   int
	Captures, SealsUsed, ShareUsed int
	GoldStart, GoldEnd             int
	TrainerLevel                   int
	ParentLevels                   [2]int
	MinutesAt50s                   float64
	ByLevel                        map[string]int // số trận tích luỹ khi bố mẹ thấp hơn đạt mốc
}

func TestP15JourneyCleanAccountToFirstFusion(t *testing.T) {
	if os.Getenv("P15_JOURNEY") == "" && os.Getenv("P15_JOURNEY_OUT") == "" {
		t.Skip("đặt P15_JOURNEY=1 để chạy hành trình P15")
	}
	var all []journey
	for _, share := range []bool{false, true} {
		all = append(all, runJourney(t, share))
	}
	for _, j := range all {
		t.Logf("%s: %d trận (%.0f phút ở 50 giây/trận), thua %d, hồi %d, bắt %d (%d phù), vàng %d→%d, trainer Lv%d",
			j.Scenario, j.Battles, j.MinutesAt50s, j.Losses, j.Heals, j.Captures, j.SealsUsed, j.GoldStart, j.GoldEnd, j.TrainerLevel)
	}
	if all[1].Battles >= all[0].Battles {
		t.Fatalf("EXP share phải rút ngắn hành trình (%d ≥ %d trận)", all[1].Battles, all[0].Battles)
	}
	if out := os.Getenv("P15_JOURNEY_OUT"); out != "" {
		b, _ := json.MarshalIndent(all, "", " ")
		if err := os.WriteFile(out, b, 0o644); err != nil {
			t.Fatal(err)
		}
	}
}

func runJourney(t *testing.T, share bool) journey {
	t.Helper()
	data, err := content.Load("../../../../data")
	if err != nil {
		t.Fatal(err)
	}
	e := NewEngine(data)
	k := withClock(e)
	j := journey{Scenario: map[bool]string{false: "không share", true: "có share"}[share], ByLevel: map[string]int{}}
	c := e.NewCharacter("journey", "Journey", 2026)
	c.Quests["first_battle"] = &QuestState{Progress: 1, Claimed: true} // qua bài dạy đánh (luôn 1 quái)
	j.GoldStart = c.Gold
	starter := e.GiveStarter(c, "species_0021", 1) // bệ đá duy nhất ở Triệu Linh Điện
	e.giftStarterAttack(c)
	c.Party = []string{starter.ID}
	// P20: Hoa Loa + Hoa Tinh → Trúc Linh 2★ (bản vẽ nhiệm vụ Lv20 của nhánh Tiên Chưởng).
	recipe := struct {
		ParentA, ParentB, Result string
		MinLevel                 int
	}{"species_0111", "species_0022", "species_0029", e.Data.Rules.Fusion.MinLevel}

	type spot struct{ m, zone string }
	spawnsOf := func(s spot) []content.WildSpawn {
		var out []content.WildSpawn
		for _, w := range e.Data.Maps[s.m].WildSpawns {
			if w.Zone == s.zone {
				out = append(out, w)
			}
		}
		return out
	}
	// Bãi cho nhiều EXP nhất với cấp pet (đúng như mô phỏng).
	bestSpot := func(level int) spot {
		best, bestXP := spot{}, -1.0
		for _, id := range []string{"emerald_forest_main_woods", "emerald_forest_deep_woods"} {
			for _, z := range e.Data.Maps[id].SpawnZones {
				xp := 0.0
				for v := z.Level; v <= z.Level+z.Spread; v++ {
					xp += float64(v*e.Data.Rules.XPDiffPct(v-level)) / float64(z.Spread+1)
				}
				if xp > bestXP {
					best, bestXP = spot{id, z.ID}, xp
				}
			}
		}
		return best
	}
	heal := func() {
		atService(e, c)
		command(t, e, c, "pet.heal", nil)
		j.Heals++
	}
	var parents [2]string                                    // [Hoa Loa (chính), Hoa Tinh (phụ)]
	wantSpecies := [2]string{recipe.ParentA, recipe.ParentB} // species_0111, species_0022
	where := [2]spot{{"emerald_forest_deep_woods", "z2"}, {"emerald_forest_main_woods", "z1"}}
	gender := ""
	fight := func(s spot, captureIdx int) {
		var b *Battle
		for tries := 0; tries < 50 && c.Battle == nil; tries++ {
			for _, w := range spawnsOf(s) {
				if c.SpawnHidden[w.ID] > e.nowMS() {
					continue
				}
				c.MapID, c.X, c.Y = s.m, w.X, w.Y
				if _, err := e.Apply(c, "world.encounter", mustJSON(map[string]any{"spawn_id": w.ID})); err == nil {
					break
				}
			}
			if c.Battle == nil {
				k.add(5 * time.Second)
			}
		}
		if c.Battle == nil {
			t.Fatalf("không gặp được quái ở %v", s)
		}
		for turn := 0; c.Battle != nil && turn < 80; turn++ {
			b = c.Battle
			d := map[string]any{"battle_id": b.ID, "turn": b.Turn, "choice": "auto"}
			if captureIdx >= 0 && parents[captureIdx] == "" {
				for _, u := range sideUnits(b, "enemy") {
					if u.HP > 0 && u.SpeciesID == wantSpecies[captureIdx] && (gender == "" || u.Pet.Gender != gender) && u.HP*2 <= u.MaxHP {
						if c.Inventory["capture_seal"] == 0 {
							c.Inventory["capture_seal"] += 5 // mua ở quầy Bìa Rừng (8 vàng/phù)
							c.Gold -= 5 * 8
						}
						d = map[string]any{"battle_id": b.ID, "turn": b.Turn, "choice": "capture", "item_id": "capture_seal", "target_id": u.ID}
						j.SealsUsed++
						break
					}
				}
			}
			n := len(c.Eggs)
			if _, err := e.Apply(c, "battle.action", mustJSON(d)); err != nil {
				t.Fatalf("trận %d: %v", j.Battles, err)
			}
			if len(c.Eggs) > n && captureIdx >= 0 {
				p := c.Eggs[len(c.Eggs)-1].Pet
				parents[captureIdx] = p.ID
				gender = p.Gender
				j.Captures++
			}
		}
		res := c.History[len(c.History)-1].Result
		j.Battles++
		if res == "win" || res == "capture" {
			j.Wins++
		} else if res == "loss" {
			j.Losses++
		}
		k.add(50 * time.Second)
		// Hồi ở NPC khi pet ra trận dưới nửa máu hoặc hết MP cho kỹ năng.
		if p, err := findPet(c, c.ActivePetID); err == nil && (p.HP*2 < p.MaxHP || p.MP*4 < p.MaxMP) {
			heal()
		}
	}
	// 1) Bắt hai bố mẹ (Hoa Tinh trước ở Bìa Rừng, rồi Hoa Loa khác giới ở Rừng Sâu).
	for _, idx := range []int{1, 0} {
		for guard := 0; parents[idx] == "" && guard < 400; guard++ {
			lv := findPetT(t, c, starter.ID).Level
			s := where[idx]
			if idx == 0 && lv < 6 {
				s = bestSpot(lv) // luyện pet khởi đầu đủ sức vào Rừng Sâu
			}
			fight(s, idx)
		}
		if parents[idx] == "" {
			t.Fatalf("%s: không bắt được %s sau 400 trận", j.Scenario, wantSpecies[idx])
		}
	}
	// P16: bắt ra trứng; mang cả hai tới Ấp Sư Nimu rồi mới luyện (Lv1).
	atHatcher(t, e, c)
	c.Party, c.ActivePetID = []string{starter.ID}, starter.ID
	for len(c.Eggs) > 0 {
		command(t, e, c, "egg.hatch", map[string]any{"egg_id": c.Eggs[0].ID})
	}
	// 2) Luyện hai bố mẹ tới cấp công thức.
	low := func() (*petRef, int) {
		a, b := findPetT(t, c, parents[0]), findPetT(t, c, parents[1])
		if a.Level <= b.Level {
			return &petRef{a.ID}, min(a.Level, b.Level)
		}
		return &petRef{b.ID}, min(a.Level, b.Level)
	}
	if share {
		c.Party = []string{starter.ID, parents[0], parents[1]}
		c.ActivePetID = starter.ID
	}
	for guard := 0; guard < 5000; guard++ {
		p, lvl := low()
		for _, m := range []int{10, 15, 20} {
			if lvl >= m && j.ByLevel[fmt.Sprint(m)] == 0 {
				j.ByLevel[fmt.Sprint(m)] = j.Battles
			}
		}
		if lvl >= recipe.MinLevel {
			break
		}
		if share {
			if !shareActive(e, c) {
				c.Inventory["exp_share_30"]++ // mua bằng Tinh Thạch (8 Tinh Thạch/30 phút)
				command(t, e, c, "item.use", map[string]any{"item_id": "exp_share_30"})
				j.ShareUsed++
			}
			fight(bestSpot(lvl), -1)
		} else {
			c.ActivePetID = p.id
			c.Party = []string{p.id}
			fight(bestSpot(lvl), -1)
		}
	}
	a, b := findPetT(t, c, parents[0]), findPetT(t, c, parents[1])
	j.ParentLevels = [2]int{a.Level, b.Level}
	if a.Level < recipe.MinLevel || b.Level < recipe.MinLevel {
		t.Fatalf("%s: bố mẹ chưa đạt Lv%d sau %d trận (%d, %d)", j.Scenario, recipe.MinLevel, j.Battles, a.Level, b.Level)
	}
	// 3) Có công thức (P20: không còn học bằng vàng) và dung hợp.
	atService(e, c)
	c.Blueprints = append(c.Blueprints, recipe.Result)
	c.Inventory["synthesis_soul_2"]++ // quà "Dấu Khắc Trên Cát"
	n := len(c.Eggs)
	command(t, e, c, "breeding.synthesize", map[string]any{"parent_a": a.ID, "parent_b": b.ID, "target_species": recipe.Result})
	child := c.Eggs[len(c.Eggs)-1].Pet
	if len(c.Eggs) != n+1 || child.SpeciesID != recipe.Result || child.Generation < 2 {
		t.Fatalf("%s: dung hợp không ra con %s", j.Scenario, recipe.Result)
	}
	j.GoldEnd = c.Gold
	j.TrainerLevel = c.Level
	j.MinutesAt50s = float64(j.Battles) * 50 / 60
	return j
}

type petRef struct{ id string }

func shareActive(e *Engine, c *Character) bool {
	for _, x := range c.Effects {
		if x.Kind == EffectExpShare && x.RunningSinceMS != 0 && x.remainingAt(e.nowMS()) > 0 {
			return true
		}
	}
	return false
}
