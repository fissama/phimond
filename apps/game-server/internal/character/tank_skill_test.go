package character

import (
	"testing"

	"phimond/server/internal/battle"
	"phimond/server/internal/content"
)

// Dòng Địa chấn (owner 2026-12-25): đúng các loài có Thuẫn kích được học, sát thương theo Thủ, đánh mọi địch, quái không dùng.
func TestQuakeLine(t *testing.T) {
	e := engine(t)
	line := []string{"quake", "quake_advanced", "quake_super"}
	n := 0
	for id, sp := range e.Data.Species {
		tank := has(sp.Skills, "shield_bash")
		if tank {
			n++
		}
		for _, q := range line {
			if has(sp.Skills, q) != tank {
				t.Fatalf("%s: %s phải đi cùng Thuẫn kích", id, q)
			}
			if has(e.aiSkills(sp, 200), q) {
				t.Fatalf("quái %s không được dùng %s", id, q)
			}
		}
	}
	if n != 22 {
		t.Fatalf("%d loài thủ", n)
	}
	_, f, a, b := combatFixture(t)
	total := func(stat string) int {
		saved := *a
		if stat != "" {
			forceStat(e, a, stat, 5000)
		}
		b.HP, b.MaxHP = 1<<20, 1<<20
		for i := 0; i < 20; i++ {
			a.MP = a.MaxMP
			f.cast(a, e.Data.Skills["quake"], 1, []*battle.Unit{b})
		}
		*a = saved
		return 1<<20 - b.HP
	}
	base := total("")
	if atk := total("atk"); base <= 0 || atk > base*3 {
		t.Fatalf("Địa chấn không được theo Công: %d → %d", base, atk)
	}
	if def := total("def"); def < base*10 {
		t.Fatalf("Địa chấn phải theo Thủ: %d → %d", base, def)
	}
}

// Phản kích của pet người chơi theo số cao hơn giữa Công và Thủ; quái vẫn theo Công.
func TestCounterUsesHigherStat(t *testing.T) {
	hit := func(side, stat string) int {
		e, f, a, b := combatFixture(t)
		a.Side, b.Side = side, map[string]string{"player": "enemy", "enemy": "player"}[side]
		a.HP, a.MaxHP, b.HP, b.MaxHP = 1<<20, 1<<20, 1<<20, 1<<20
		if stat != "" {
			forceStat(e, a, stat, 5000)
		}
		for i := 0; i < 30; i++ {
			a.CounterUntil, a.CounterUsed = f.round, 0
			f.strike(b, a, f.e.eff(b, "atk"), 100, 100, "neutral", 0, true)
		}
		return 1<<20 - b.HP
	}
	base := hit("player", "")
	if d, k := hit("player", "def"), hit("player", "atk"); d < base*10 || k < base*10 {
		t.Fatalf("pet người chơi: gốc %d, Thủ cao %d, Công cao %d", base, d, k)
	}
	if q, d := hit("enemy", ""), hit("enemy", "def"); d > q*2 {
		t.Fatalf("quái giữ phản kích theo Công: %d → %d", q, d)
	}
}

// Đòn thường của pet người chơi theo số cao nhất trong Công, Phép, Thủ; quái theo Công.
func TestBasicUsesHighestStatForPlayer(t *testing.T) {
	dealt := func(side, stat string) int {
		e, f, a, b := combatFixture(t)
		a.Side, b.Side = side, map[string]string{"player": "enemy", "enemy": "player"}[side]
		b.HP, b.MaxHP = 1<<20, 1<<20
		if stat != "" {
			forceStat(e, a, stat, 5000)
		}
		for i := 0; i < 30; i++ {
			f.basic(a, b)
		}
		return 1<<20 - b.HP
	}
	base := dealt("player", "")
	for _, k := range []string{"atk", "mag", "def"} {
		if got := dealt("player", k); got < base*10 {
			t.Errorf("pet người chơi, %s cao: %d → %d", k, base, got)
		}
	}
	q := dealt("enemy", "")
	for _, k := range []string{"mag", "def"} {
		if got := dealt("enemy", k); got > q*2 {
			t.Errorf("quái phải giữ theo Công, %s cao: %d → %d", k, q, got)
		}
	}
}

// Tự động không tốn MP cho chiêu yếu hơn đòn thường: pet thủ mang Cường kích (theo Công) thì đánh thường.
func TestAutoSkipsSkillWeakerThanBasic(t *testing.T) {
	e, f, a, _ := combatFixture(t)
	a.MP = a.MaxMP
	forceStat(e, a, "atk", 20)
	forceStat(e, a, "def", 100)
	a.Pet.Skills = []string{"strike"}
	if s, _, _ := f.policy(a, true); s != nil {
		t.Fatalf("chọn %s thay vì đòn thường", s.ID)
	}
	a.Pet.Skills = []string{"strike", "shield_bash"}
	if s, _, _ := f.policy(a, true); s == nil || s.ID != "shield_bash" {
		t.Fatalf("phải chọn Thuẫn kích: %v", s)
	}
}

// Đánh liền 8 trận không hồi MP: cạn MP rồi trận vẫn ngắn với cả ba pet khởi đầu.
func TestLongFarmStaysShortWithoutMP(t *testing.T) {
	e := engine(t)
	m := e.Data.Maps["emerald_forest_deep_woods"]
	m.EncounterWeights = []int{0, 1}
	m.SpawnZones = []content.SpawnZone{{ID: "z", Species: []string{"species_0074"}, Level: 3}}
	e.Data.Maps[m.ID] = m
	for sp, skill := range starterSkill {
		turns := 0
		const runs = 60
		for i := 0; i < runs; i++ {
			c := e.NewCharacter("z", "Z", uint64(i*31+1))
			for id := range e.Data.Quests {
				c.Quests[id] = &QuestState{Claimed: true, Progress: 99}
			}
			id := e.GiveStarter(c, sp, 3).ID
			findPetT(t, c, id).Skills = []string{skill}
			c.MapID = m.ID
			for k := 0; k < 8; k++ {
				p := findPetT(t, c, id)
				p.HP = p.MaxHP
				if _, err := e.startBattleIn(c, false, "z", "species_0074"); err != nil {
					t.Fatal(err)
				}
				for c.Battle != nil {
					if k >= 5 {
						turns++
					}
					command(t, e, c, "battle.action", map[string]any{"battle_id": c.Battle.ID, "turn": c.Battle.Turn, "choice": "auto"})
				}
			}
		}
		if avg := float64(turns) / (runs * 3); avg > 8 {
			t.Errorf("%s: %.1f lượt mỗi trận khi cạn MP, muốn ≤ 8", e.Data.Species[sp].Name, avg)
		} else {
			t.Logf("%s: %.1f lượt mỗi trận khi cạn MP", e.Data.Species[sp].Name, avg)
		}
	}
}
