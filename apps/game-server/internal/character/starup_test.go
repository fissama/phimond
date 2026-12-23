package character

import (
	"strings"
	"testing"

	"phimond/server/internal/pet"
)

// P20-S02 (P10-D26): nâng sao theo loài đích đã học. Hai bố mẹ cùng N★, ra N+1★; ít nhất một con cùng tộc với đích.

func starUpCase(t *testing.T, a, b string, level int, known ...string) (*Engine, *Character, *pet.Pet, *pet.Pet) {
	t.Helper()
	e := engine(t)
	c := veteran(e, "su", "Su", 9)
	atService(e, c)
	pa, pb := e.newPet(c, a, level, uniformGrades("S")), e.newPet(c, b, level, uniformGrades("S"))
	c.Pets = append(c.Pets, pa, pb)
	c.Blueprints = known
	c.Gold = 1000
	c.Inventory["synthesis_soul"] = 5
	return e, c, pa, pb
}

func fuse(e *Engine, c *Character, a, b *pet.Pet, target string) error {
	return applyErr(e, c, "breeding.synthesize", map[string]any{"parent_a": a.ID, "parent_b": b.ID, "target_species": target})
}

func TestStarUpMakesTargetAndRecipeIsReusable(t *testing.T) {
	// Tiên Chưởng (thực vật) + Lam Lang (thú) → Trúc Linh 2★: chỉ một con cùng tộc là đủ.
	e, c, a, b := starUpCase(t, "species_0021", "species_0074", 20, "species_0029")
	a.Refinement = 7
	gold, soul := c.Gold, c.Inventory["synthesis_soul"]
	for i := 0; i < 2; i++ { // công thức học một lần, dùng nhiều lần
		if i == 1 {
			a, b = e.newPet(c, "species_0074", 20, uniformGrades("S")), e.newPet(c, "species_0021", 20, uniformGrades("S"))
			c.Pets = append(c.Pets, a, b)
		}
		if err := fuse(e, c, a, b, "species_0029"); err != nil {
			t.Fatal(err)
		}
		child := c.Pets[len(c.Pets)-1]
		if child.SpeciesID != "species_0029" || child.Star != 2 || child.Level != 1 || child.Refinement != 0 || child.Generation != 2 {
			t.Fatalf("con sai: %+v", child)
		}
		for _, id := range []string{a.ID, b.ID} {
			if _, err := findPet(c, id); err == nil {
				t.Fatal("bố mẹ phải bị tiêu")
			}
		}
	}
	su := e.Data.Rules.StarUp
	if c.Gold != gold-2*su.Gold[1] || c.Inventory["synthesis_soul"] != soul-2*su.Souls[1] || !c.KnowsBlueprint("species_0029") {
		t.Fatalf("chi phí sai: vàng %d, hồn %d", c.Gold, c.Inventory["synthesis_soul"])
	}
}

func TestStarUpRejectsWithoutCost(t *testing.T) {
	for name, tc := range map[string]struct {
		a, b, target, want string
		level              int
		known              []string
	}{
		"chưa học":               {"species_0021", "species_0074", "species_0029", "chưa học", 20, nil},
		"không con nào cùng tộc": {"species_0074", "species_0111", "species_0029", "cùng tộc", 20, []string{"species_0029"}},
		"thiếu cấp":              {"species_0021", "species_0074", "species_0029", "Lv 20", 19, []string{"species_0029"}},
		"sai sao":                {"species_0021", "species_0029", "species_0029", "1★", 20, []string{"species_0029"}},
		"đích cách hai sao":      {"species_0021", "species_0074", "species_0032", "2★", 20, []string{"species_0032"}},
		"đích 1★":                {"species_0021", "species_0022", "species_0021", "cường hoá", 20, []string{"species_0021"}},
		"thần thú":               {"species_0035", "species_0036", "species_0144", "thần thú", 20, []string{"species_0144"}},
		"loài lạ":                {"species_0021", "species_0022", "nope", "chưa học", 20, nil},
	} {
		e, c, a, b := starUpCase(t, tc.a, tc.b, tc.level, tc.known...)
		n := len(c.Pets)
		err := fuse(e, c, a, b, tc.target)
		if err == nil || !strings.Contains(err.Error(), tc.want) {
			t.Fatalf("%s: muốn lỗi chứa %q, được %v", name, tc.want, err)
		}
		if a.Retired || b.Retired || c.Gold != 1000 || c.Inventory["synthesis_soul"] != 5 || len(c.Pets) != n {
			t.Fatalf("%s: bị từ chối thì không được mất gì", name)
		}
	}
}

func TestStarUpNeedsMaterialsAndTwoPets(t *testing.T) {
	e, c, a, b := starUpCase(t, "species_0021", "species_0074", 20, "species_0029")
	if err := fuse(e, c, a, a, "species_0029"); err == nil {
		t.Fatal("cần hai con khác nhau")
	}
	c.Inventory["synthesis_soul"] = 0
	if err := fuse(e, c, a, b, "species_0029"); err == nil || a.Retired {
		t.Fatal("thiếu nguyên liệu phải bị từ chối")
	}
}

// Mỗi loài thường 2★–5★ đều có thể ra từ hai bố mẹ N−1★ hợp lệ (không nhánh nào mồ côi).
func TestEveryNormalTargetReachable(t *testing.T) {
	e := engine(t)
	n := 0
	for id, sp := range e.Data.Species {
		if sp.Class != "normal" || sp.Star < 2 {
			continue
		}
		n++
		ok := false
		for _, p := range e.Data.Species {
			ok = ok || (p.Star == sp.Star-1 && p.Race == sp.Race)
		}
		if !ok {
			t.Fatalf("%s %s không có bố mẹ cùng tộc %d★", id, sp.Name, sp.Star-1)
		}
	}
	if n != 91 {
		t.Fatalf("phải có 91 loài thường 2★–5★, được %d", n)
	}
}
