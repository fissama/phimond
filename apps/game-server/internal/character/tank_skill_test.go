package character

import (
	"testing"

	"phimond/server/internal/battle"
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
