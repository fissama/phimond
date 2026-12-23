package character

import (
	"testing"

	"phimond/server/internal/battle"
	"phimond/server/internal/content"
)

// EXP quái (owner 2026-12-23): đủ tới Lv5, giảm đều, từ Lv10 còn 40%; không bao giờ giảm khi cấp quái tăng.
func TestMonsterXPRamp(t *testing.T) {
	r := engine(t).Data.Rules
	for lv, want := range map[int]int{1: 20, 5: 100, 8: 102, 10: 80, 20: 160, 100: 800} {
		if got := r.MonsterXP(lv); got != want {
			t.Errorf("Lv%d: %d EXP, cần %d", lv, got, want)
		}
	}
	if (content.Rules{BattleXP: 20}).MonsterXP(30) != 600 {
		t.Error("không cấu hình ramp thì phải giữ công thức cũ")
	}
}

// Thuẫn kích: sát thương theo Thủ, không theo Công; chỉ tay người chơi có, quái thủ không dùng.
func TestShieldBashScalesWithDefense(t *testing.T) {
	e := engine(t)
	dmg := func(stat string) int {
		c := e.NewCharacter("b", "B", 5)
		p := e.GiveStarter(c, "species_0021", 10)
		p.Skills = []string{"shield_bash"}
		c.MapID = "emerald_forest_deep_woods"
		if _, err := e.startBattle(c, false); err != nil {
			t.Fatal(err)
		}
		u := c.Battle.Units[0]
		if stat != "" {
			forceStat(e, u, stat, 5000)
		}
		foe := sideUnits(c.Battle, "enemy")[0]
		foe.HP, foe.MaxHP = 1<<20, 1<<20
		f := &fight{e: e, b: c.Battle, round: 1, emit: func(Event) {}}
		for i := 0; i < 20; i++ {
			f.cast(u, e.Data.Skills["shield_bash"], 1, []*battle.Unit{foe})
			u.MP = u.MaxMP
		}
		return 1<<20 - foe.HP
	}
	base, atk, def := dmg(""), dmg("atk"), dmg("def")
	if atk != base || def < base*10 {
		t.Fatalf("sát thương gốc %d, tăng Công %d, tăng Thủ %d", base, atk, def)
	}
	for id, sp := range e.Data.Species {
		if has(e.aiSkills(sp, 200), "shield_bash") {
			t.Fatalf("quái %s không được dùng Thuẫn kích", id)
		}
	}
}

// Thắng trận hồi 10% MP tối đa, không vượt trần; bỏ chạy không hồi.
func TestWinRestoresMP(t *testing.T) {
	e := engine(t)
	for _, choice := range []string{"attack", "flee"} {
		c := veteran(e, "m", "M", 3)
		p := findPetT(t, c, c.ActivePetID)
		p.MP = 5
		if _, err := e.startBattle(c, false); err != nil {
			t.Fatal(err)
		}
		forceStat(e, c.Battle.Units[0], "atk", 99999)
		for i := 0; c.Battle != nil && i < 40; i++ {
			var foe string
			for _, u := range sideUnits(c.Battle, "enemy") {
				if u.HP > 0 {
					foe = u.ID
				}
			}
			command(t, e, c, "battle.action", map[string]any{"battle_id": c.Battle.ID, "turn": c.Battle.Turn, "choice": choice, "target_id": foe})
		}
		p = findPetT(t, c, c.ActivePetID)
		want := 5
		if choice == "attack" {
			want += (p.MaxMP*1000 + 9999) / 10000
		}
		if p.MP != want && p.Level == 3 {
			t.Fatalf("%s: MP %d, cần %d", choice, p.MP, want)
		}
	}
}
