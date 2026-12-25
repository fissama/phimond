package character

import (
	"encoding/json"
	"fmt"
	"os"
	"sort"
	"strings"
	"testing"

	"phimond/server/internal/content"
	"phimond/server/internal/pet"
)

// Quái cấp cao mạnh dần, quái hơn cấp đánh đau hơn, EXP bù theo (owner 2026-12-25). Số nằm ở rules.endgame, rules.level_gap.

func TestEndgameRamp(t *testing.T) {
	r := engine(t).Data.Rules
	g := r.Endgame
	for _, lv := range []int{1, 60, g.From} {
		if g.Scale(lv, "") != 1 || g.Scale(lv, "guard") != 1 || g.XP(lv) != 100 {
			t.Fatalf("Lv%d chưa tới dải cuối mà đã đổi", lv)
		}
	}
	if g.Scale(g.To, "") != g.Wild || g.Scale(g.To, "secret") != g.Wild || g.Scale(g.To, "guard") != g.Guard || g.XP(200) != float64(g.XPPct) {
		t.Fatalf("đỉnh dốc sai: %+v", g)
	}
	for lv := 2; lv <= 200; lv++ {
		if g.Scale(lv, "") < g.Scale(lv-1, "") || r.MonsterXP(lv) < r.MonsterXP(lv-1) && lv > r.BattleXPRamp.To {
			t.Fatalf("Lv%d yếu hơn hoặc ít EXP hơn Lv%d", lv, lv-1)
		}
	}
}

// startFoe vào trận với quái cấp foe ở bãi vai role bằng linh thú cấp lv.
func startFoe(t *testing.T, e *Engine, foe, lv int, role string) (*Character, []Event) {
	t.Helper()
	e.Data.Rules.EncounterWeights = []int{1}
	c := veteran(e, "end", "End", 21)
	p := c.Pets[0]
	p.Plus, p.Level, c.Level = 99, lv, 200
	e.Recalculate(p)
	p.HP = p.MaxHP
	m := e.Data.Maps[c.MapID]
	m.SpawnZones = append(append([]content.SpawnZone(nil), m.SpawnZones...), content.SpawnZone{ID: "ez", Species: []string{"species_0022"}, Level: foe, Role: role})
	e.Data.Maps[c.MapID] = m
	evs, err := e.startBattleIn(c, false, "ez", "species_0022")
	if err != nil {
		t.Fatal(err)
	}
	return c, evs
}

func TestLevelGapHitsHarderOnly(t *testing.T) {
	e := engine(t)
	gap := e.Data.Rules.LevelGap
	near, evs := startFoe(t, e, 100, 100-gap.Free, "")
	if len(evs) != 1 {
		t.Fatalf("chênh %d cấp chưa bị phạt: %+v", gap.Free, evs)
	}
	far, evs := startFoe(t, engine(t), 100, 100-gap.Free-5, "")
	a, b := sideUnits(near.Battle, "enemy")[0], sideUnits(far.Battle, "enemy")[0]
	if b.MaxHP != a.MaxHP {
		t.Fatalf("chênh cấp không được làm quái trâu hơn: %d và %d", a.MaxHP, b.MaxHP)
	}
	want := a.Power * float64(100+5*gap.DamagePct) / 100
	if d := b.Power - want; d > 1e-9 || d < -1e-9 {
		t.Fatalf("sức đánh %.3f, cần %.3f", b.Power, want)
	}
	if len(evs) != 2 || evs[1].Type != "level_gap" || !strings.Contains(evs[1].Message, fmt.Sprintf("%d%%", 5*gap.DamagePct)) {
		t.Fatalf("thiếu dòng báo chênh cấp: %+v", evs)
	}
}

// Map ẩn sau tầng cuối U Linh Cổ Thành và Thế Thụ khó hơn mật tầng; mật tầng khó hơn tầng thường.
func TestHiddenRoomsHarderThanSecretFloors(t *testing.T) {
	e := engine(t)
	zr := e.Data.Rules.ZoneRoles
	if !(zr["hidden"].Scale > zr["secret"].Scale && zr["secret"].Scale > e.Data.Rules.WildScale) {
		t.Fatalf("thứ tự độ khó sai: %+v", zr)
	}
	for id, want := range map[string]string{"ghost_castle_ancient_city_secret_chamber": "hidden", "world_tree_secret_chamber": "hidden", "tower_region_secret_floor_f40": "secret", "immortal_maze_secret_floor_f40": "secret"} {
		m, ok := e.Data.Maps[id]
		if !ok || len(m.SpawnZones) == 0 {
			t.Fatalf("thiếu map %s", id)
		}
		for _, z := range m.SpawnZones {
			if z.Role != want {
				t.Fatalf("%s bãi %s: vai %q, cần %q", id, z.ID, z.Role, want)
			}
		}
	}
}

// Bài đo, không chặn: linh thú theo sao với kế thừa vừa đủ (mỗi đời luyện tới trần gốc, con phụ +0), đồ +5, đánh tự động.
// ENDGAME_OLD=1 tắt dốc và phạt chênh cấp để so trước/sau.
//
//	ENDGAME_SIM=1 go test ./internal/character -run TestEndgameSim -count=1 -v
func TestEndgameSim(t *testing.T) {
	if os.Getenv("ENDGAME_SIM") == "" {
		t.Skip("đặt ENDGAME_SIM=1 để đo")
	}
	e := engine(t)
	withClock(e)
	if os.Getenv("ENDGAME_OLD") != "" {
		e.Data.Rules.Endgame, e.Data.Rules.LevelGap = content.EndgameRamp{}, content.LevelGap{}
		z := e.Data.Rules.ZoneRoles["hidden"]
		z.Scale = e.Data.Rules.ZoneRoles["secret"].Scale
		e.Data.Rules.ZoneRoles["hidden"] = z
	}
	by := map[string][]string{}
	for id, s := range e.Data.Species {
		k := fmt.Sprint(s.Star, s.Class)
		by[k] = append(by[k], id)
	}
	for k := range by {
		sort.Strings(by[k])
	}
	raw := func(c *Character, sp string, lv int) *pet.Pet {
		g := rollGrades(&c.RNG)
		raiseGrades(g, "B")
		return e.newPetCap(c, sp, lv, g, 200)
	}
	base := e.Data.Rules.LevelCap
	pick := func(c *Character, star int) string {
		l := by[fmt.Sprint(star, "normal")]
		return l[c.RNG.Int(len(l))]
	}
	raise := func(c *Character, star, plus int, sp string) *pet.Pet {
		p := raw(c, pick(c, 1), base(1))
		for s := 1; s < star; s++ {
			to := sp
			if s+1 < star {
				to = pick(c, s+1)
			}
			p.Level = base(s)
			p = e.Inherit(c, p, raw(c, pick(c, s), base(s)), to, 1)
		}
		for p.Plus < plus {
			p.Level = base(star)
			p = e.Inherit(c, p, raw(c, pick(c, star), base(star)), sp, 1)
		}
		return p
	}
	type zone struct {
		m string
		z content.SpawnZone
	}
	cfg := []struct {
		name, class string
		star, plus  int
		inherit     bool
	}{{"3★ ghép ít (+55)", "normal", 3, 55, true}, {"3★ +99", "normal", 3, 99, true}, {"4★ không kế thừa", "normal", 4, 99, false}, {"4★ kế thừa vừa đủ", "normal", 4, 99, true}, {"5★", "normal", 5, 99, true}, {"thần thú 4★", "special", 4, 99, true}, {"thần thú 5★", "special", 5, 99, true}}
	seed := uint64(1)
	for _, k := range cfg {
		for _, role := range []string{"", "guard", "secret", "hidden"} {
			line := ""
			for _, L := range []int{129, 139, 149, 159, 169, 179, 189, 200} {
				var zs []zone
				for id, m := range e.Data.Maps {
					for _, z := range m.SpawnZones {
						want := L
						if role == "guard" {
							want = min(200, L+2)
						}
						if z.Role == role && (z.Level == want || role != "guard" && role != "" && z.Level == L+1) {
							zs = append(zs, zone{id, z})
						}
					}
				}
				if len(zs) == 0 {
					line += "        -       "
					continue
				}
				sort.Slice(zs, func(i, j int) bool { return zs[i].m+zs[i].z.ID < zs[j].m+zs[j].z.ID })
				const n = 60
				win, turns, lost, xp := 0, 0, 0.0, 0
				for i := 0; i < n; i++ {
					seed++
					c := e.NewCharacter("p", "P", seed)
					c.Quests["first_battle"] = &QuestState{Progress: 1, Claimed: true}
					pool := by[fmt.Sprint(k.star, k.class)]
					sp := pool[i%len(pool)]
					p := raw(c, sp, 1)
					p.Plus = k.plus
					if k.inherit {
						p = raise(c, k.star, k.plus, sp)
					}
					p.Level = min(L, e.levelCap(p))
					for _, id := range e.Data.Species[sp].Skills {
						if s, ok := e.Data.Skills[id]; ok && s.LearnLevel <= p.Level && len(p.Skills) < e.Data.Rules.SkillSlots {
							p.Skills = append(p.Skills, id)
						}
					}
					c.Pets, c.Party, c.ActivePetID, c.Level = []*pet.Pet{p}, []string{p.ID}, p.ID, L
					for gi, s := range e.Data.Gear.Slots {
						c.Gear = append(c.Gear, &GearItem{ID: fmt.Sprint("g", gi), Slot: s.ID, Star: k.star, Plus: 5, PetID: p.ID})
					}
					e.refreshGear(c)
					e.Recalculate(p)
					p.HP, p.MP = p.MaxHP, p.MaxMP
					z := zs[i%len(zs)]
					c.MapID = z.m
					if _, err := e.startBattleIn(c, false, z.z.ID, z.z.Species[0]); err != nil {
						t.Fatal(err)
					}
					foes := sideUnits(c.Battle, "enemy")
					lv := foes[0].Pet.Level
					for c.Battle != nil {
						b, _ := json.Marshal(map[string]any{"battle_id": c.Battle.ID, "turn": c.Battle.Turn, "choice": "auto"})
						if _, err := e.Apply(c, "battle.action", b); err != nil {
							t.Fatal(err)
						}
						turns++
					}
					if c.History[len(c.History)-1].Result == "win" {
						win++
						q, _ := findPet(c, p.ID)
						lost += float64(q.MaxHP-q.HP) / float64(q.MaxHP)
						xp += int(float64(e.Data.Rules.MonsterXP(lv)) * e.Data.Rules.PackReward[len(foes)-1] * float64(e.Data.Rules.XPDiffPct(lv-p.Level)) / 100)
					}
				}
				sec := float64(turns)*3.5 + 12*n
				line += fmt.Sprintf(" %3d%%/-%2.0f%%/%2dl/%3.0fk", win*100/n, 100*lost/float64(max(1, win)), turns/n, float64(xp)/sec*3600/1000)
			}
			fmt.Printf("%-20s %-7s%s\n", k.name, role, line)
		}
	}
}
