package character

import (
	"maps"
	"bytes"
	"encoding/json"
	"strings"
	"testing"
	"time"

	"phimond/server/internal/content"
	"phimond/server/internal/mail"
	"phimond/server/internal/pet"
)

// P16-S02/S03/S04 — ghép (nâng sao, cường hoá, thần thú), độ cộng, vật phẩm trứng, kho lưu.

func fusionCase(t *testing.T, a, b string, level int, known ...string) (*Engine, *Character, *pet.Pet, *pet.Pet) {
	t.Helper()
	e := engine(t)
	c := veteran(e, "su", "Su", 9)
	standNear(t, e, c, "pet_master")
	pa, pb := e.newPet(c, a, level, uniformGrades("S")), e.newPet(c, b, level, uniformGrades("S"))
	c.Pets = append(c.Pets, pa, pb)
	c.Blueprints = known
	c.Gold = 100_000
	for id, it := range e.Data.Items {
		if it.Kind == "breeding" || it.Kind == "blessing" || it.Kind == "special_material" {
			c.Inventory[id] = 5
		}
	}
	return e, c, pa, pb
}

func fuse(e *Engine, c *Character, a, b *pet.Pet, target string) error {
	return applyErr(e, c, "breeding.synthesize", map[string]any{"parent_a": a.ID, "parent_b": b.ID, "target_species": target})
}

func reinforce(e *Engine, c *Character, a, b *pet.Pet) error {
	return applyErr(e, c, "breeding.reinforce", map[string]any{"parent_a": a.ID, "parent_b": b.ID})
}

func lastEgg(c *Character) *pet.Pet { return c.Eggs[len(c.Eggs)-1].Pet }

// speciesWith trả một loài theo sao và loại.
func speciesWith(e *Engine, star int, class string) string {
	for _, id := range sortedKeys(e.Data.Species) {
		if s := e.Data.Species[id]; s.Star == star && s.Class == class {
			return id
		}
	}
	return ""
}

// Bảng thưởng của thiết kế §2 (owner duyệt): hai con cùng cấp, và một con max + một con Lv20.
func TestPlusBonusTable(t *testing.T) {
	e := engine(t)
	bonus := func(star, la, lb int) int {
		return e.plusBonus(&pet.Pet{Star: star, Level: la}, &pet.Pet{Star: star, Level: lb})
	}
	for star, row := range map[int][]int{
		1: {1, 3, 6, 10, 17}, 2: {1, 2, 4, 7, 12, 18}, 3: {1, 1, 3, 6, 9, 14, 20}, 4: {1, 1, 2, 5, 7, 11, 16, 22}, 5: {1, 1, 2, 4, 6, 10, 14, 19, 25},
	} {
		cap := e.Data.Rules.LevelCap(star)
		for i, want := range row {
			if lv := 20 + 10*i; bonus(star, lv, lv) != want {
				t.Errorf("%d★ Lv%d: thưởng %d, muốn %d", star, lv, bonus(star, lv, lv), want)
			}
		}
		if want := []int{9, 9, 10, 11, 12}[star-1]; bonus(star, cap, 20) != want || bonus(star, 20, cap) != want {
			t.Errorf("%d★ max + Lv20: %d, muốn %d và đổi chỗ như nhau", star, bonus(star, cap, 20), want)
		}
		if bonus(star, cap+60, cap+60) != row[len(row)-1] {
			t.Errorf("%d★: cấp vượt trần gốc không được góp thêm", star)
		}
	}
}

func TestPlusSameFormulaForStarUpAndReinforce(t *testing.T) {
	for _, tc := range []struct {
		a, b, target         string
		plusA, plusB, lv, ok int
	}{
		{"species_0029", "species_0029", "species_0034", 3, 3, 20, 7},
		{"species_0029", "species_0029", "species_0034", 3, 3, 70, 24},
		{"species_0021", "species_0021", "species_0029", 0, 0, 60, 17},
		{"species_0021", "species_0021", "species_0029", 17, 17, 60, 51},
		{"species_0021", "species_0021", "species_0029", 60, 50, 60, 99},
		{"species_0021", "species_0021", "species_0029", 0, 9, 20, 10},
	} {
		for _, mode := range []string{"star", "reinforce"} {
			e, c, a, b := fusionCase(t, tc.a, tc.b, tc.lv, tc.target, tc.a)
			a.Plus, b.Plus = tc.plusA, tc.plusB
			err, star := error(nil), a.Star
			if mode == "star" {
				err, star = fuse(e, c, a, b, tc.target), star+1
			} else {
				err = reinforce(e, c, a, b)
			}
			if err != nil {
				t.Fatal(mode, err)
			}
			ch := lastEgg(c)
			if ch.Plus != tc.ok || ch.Star != star || ch.Level != 1 || ch.Generation != 2 {
				t.Fatalf("%s +%d/+%d Lv%d: ra %d★+%d, muốn %d★+%d", mode, tc.plusA, tc.plusB, tc.lv, ch.Star, ch.Plus, star, tc.ok)
			}
			if e.levelCap(ch) != e.Data.Rules.LevelCap(ch.Star)+ch.Plus {
				t.Fatal("độ cộng phải nâng trần cấp")
			}
		}
	}
}

func TestPlusRaisesLevelCapOnly(t *testing.T) {
	e := engine(t)
	c := veteran(e, "cap", "Cap", 1)
	p, q := e.newPet(c, "species_0021", 60, uniformGrades("B")), e.newPet(c, "species_0021", 60, uniformGrades("B"))
	p.Plus = 5
	e.Recalculate(p)
	if p.Attack != q.Attack || p.MaxHP != q.MaxHP {
		t.Fatal("độ cộng không được cộng chỉ số")
	}
	e.petXP(p, 1<<30)
	e.petXP(q, 1<<30)
	if p.Level != 65 || q.Level != 60 || p.MaxHP <= q.MaxHP {
		t.Fatalf("trần cấp: +5 tới Lv%d, +0 tới Lv%d", p.Level, q.Level)
	}
}

func TestStarUpEggCostAndArchive(t *testing.T) {
	// Tiên Chưởng (thực vật) + Lam Lang (thú) → Trúc Linh 2★: chỉ một con cùng tộc là đủ.
	e, c, a, b := fusionCase(t, "species_0021", "species_0074", 20, "species_0029")
	gold := c.Gold
	if err := fuse(e, c, a, b, "species_0029"); err != nil {
		t.Fatal(err)
	}
	if c.Gold != gold-200 || c.Inventory["synthesis_soul_2"] != 4 || c.Inventory["blessing_leaf_2"] != 5 || !c.KnowsBlueprint("species_0029") {
		t.Fatalf("chi phí sai: vàng %d, túi %v", c.Gold, c.Inventory)
	}
	if len(c.Eggs) != 1 || c.Eggs[0].Source != EggFusion || lastEgg(c).SpeciesID != "species_0029" || len(c.Pets) != 1 {
		t.Fatalf("phải ra trứng và tiêu bố mẹ: %d trứng, %d linh thú", len(c.Eggs), len(c.Pets))
	}
	for _, id := range []string{a.ID, b.ID} {
		if _, err := findPet(c, id); err == nil || c.archived(id) == nil {
			t.Fatal("bố mẹ phải vào kho lưu")
		}
	}
	snap := e.Snapshot(c)
	if _, ok := snap["archive"]; ok || len(snap["ancestors"].(map[string]Ancestor)) != 2 {
		t.Fatal("client chỉ nhận phả hệ rút gọn, không nhận kho lưu")
	}
}

func TestFusionRejectsWithoutCost(t *testing.T) {
	reject := func(name, a, b, target, want string, level int, known []string, prep func(*Engine, *Character, *pet.Pet, *pet.Pet)) {
		t.Helper()
		e, c, pa, pb := fusionCase(t, a, b, level, known...)
		if prep != nil {
			prep(e, c, pa, pb)
		}
		before, _ := json.Marshal(c)
		var err error
		if target == "" {
			err = reinforce(e, c, pa, pb)
		} else {
			err = fuse(e, c, pa, pb, target)
		}
		if err == nil || !strings.Contains(err.Error(), want) {
			t.Fatalf("%s: muốn lỗi chứa %q, được %v", name, want, err)
		}
		if after, _ := json.Marshal(c); !bytes.Equal(before, after) {
			t.Fatalf("%s: bị từ chối thì không được mất gì", name)
		}
	}
	k := func(s ...string) []string { return s }
	reject("chưa học", "species_0021", "species_0074", "species_0029", "chưa học", 20, nil, nil)
	reject("không con nào cùng tộc", "species_0074", "species_0111", "species_0029", "cùng tộc", 20, k("species_0029"), nil)
	reject("thiếu cấp", "species_0021", "species_0074", "species_0029", "Lv 20", 19, k("species_0029"), nil)
	reject("sai sao", "species_0021", "species_0029", "species_0029", "1★", 20, k("species_0029"), nil)
	reject("đích cách hai sao", "species_0021", "species_0074", "species_0032", "2★", 20, k("species_0032"), nil)
	reject("đích 1★", "species_0021", "species_0022", "species_0021", "cường hoá", 20, k("species_0021"), nil)
	reject("sai cặp thần thú", "species_0035", "species_0036", "species_0144", "cặp ghép", 20, k("species_0144"), nil)
	reject("loài lạ", "species_0021", "species_0022", "nope", "chưa học", 20, nil, nil)
	reject("cường hoá chưa học", "species_0021", "species_0074", "", "học bản vẽ", 20, nil, nil)
	reject("cường hoá khác sao", "species_0021", "species_0029", "", "cùng 1★", 20, k("species_0021"), nil)
	reject("cường hoá thiếu cấp", "species_0021", "species_0074", "", "Lv 20", 19, k("species_0021"), nil)
	reject("thiếu nguyên liệu đúng bậc", "species_0021", "species_0074", "species_0029", "2★", 20, k("species_0029"), func(_ *Engine, c *Character, _, _ *pet.Pet) {
		delete(c.Inventory, "synthesis_soul_2") // bậc 1★ còn nhưng không thay được
	})
	reject("thiếu vàng", "species_0021", "species_0074", "species_0029", "200 vàng", 20, k("species_0029"), func(_ *Engine, c *Character, _, _ *pet.Pet) { c.Gold = 199 })
	reject("chờ trong thư", "species_0021", "species_0074", "species_0029", "hòm thư", 20, k("species_0029"), func(_ *Engine, _ *Character, a, _ *pet.Pet) { a.HeldByMail = "m1" })
	reject("túi đầy", "species_0021", "species_0074", "species_0029", "Túi đầy", 20, k("species_0029"), func(e *Engine, c *Character, _, _ *pet.Pet) {
		for e.bagUsed(c) < e.bagCapacity(c) {
			e.addEgg(c, e.newPet(c, "species_0021", 1, uniformGrades("B")), EggCapture)
		}
	})
	reject("đứng xa", "species_0021", "species_0074", "species_0029", "Haru", 20, k("species_0029"), func(e *Engine, c *Character, _, _ *pet.Pet) { standNear(t, e, c, "pet_shop") })
	reject("đang trong trận", "species_0021", "species_0074", "species_0029", "trận đang đánh", 20, k("species_0029"), func(_ *Engine, c *Character, _, _ *pet.Pet) { c.Battle = &Battle{ID: "b"} })

	e, c, a, _ := fusionCase(t, "species_0021", "species_0074", 20, "species_0029")
	if fuse(e, c, a, a, "species_0029") == nil || reinforce(e, c, a, a) == nil {
		t.Fatal("cần hai con khác nhau")
	}
}

// Mỗi loài thường 2★–5★ có bố mẹ N−1★ cùng tộc; cả 28 cặp thần thú ghép được theo hai thứ tự, tính đúng phí.
func TestEveryTargetReachable(t *testing.T) {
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
	if n != 91 || len(e.Data.SpecialRecipes) != 28 {
		t.Fatalf("91 loài thường 2★–5★ và 28 cặp thần thú, được %d và %d", n, len(e.Data.SpecialRecipes))
	}
	for i, r := range e.Data.SpecialRecipes {
		e, c, a, b := fusionCase(t, r.Parents[i%2], r.Parents[1-i%2], 20, r.Target)
		gold := c.Gold
		if err := fuse(e, c, a, b, r.Target); err != nil {
			t.Fatal(r, err)
		}
		ch := lastEgg(c)
		cost := map[int]int{4: 5000, 5: 10000}[ch.Star]
		if ch.SpeciesID != r.Target || ch.Star != a.Star || ch.Plus != 1 || c.Gold != gold-cost || c.Inventory["synthesis_soul_myth"+string(rune('0'+ch.Star))] != 4 {
			t.Fatalf("%v: %+v, vàng %d", r, ch, gold-c.Gold)
		}
	}
}

// Thần thú làm con chính: con phụ là bất kỳ con cùng sao, dùng nguyên liệu thần thú.
func TestReinforceSpecialUsesMythMaterials(t *testing.T) {
	e := engine(t)
	sp, nm := speciesWith(e, 4, "special"), speciesWith(e, 4, "normal")
	e, c, a, b := fusionCase(t, sp, nm, 90, sp)
	if err := reinforce(e, c, a, b); err != nil {
		t.Fatal(err)
	}
	if ch := lastEgg(c); ch.SpeciesID != sp || ch.Plus != 22 || c.Inventory["synthesis_soul_myth4"] != 4 || c.Inventory["synthesis_soul_4"] != 5 {
		t.Fatalf("%+v %v", ch, c.Inventory)
	}
}

func TestBlessingLeafFloorsGrades(t *testing.T) {
	low := func(p *pet.Pet) bool {
		for _, g := range p.Grades {
			if g == "D" || g == "C" {
				return true
			}
		}
		return false
	}
	sawLow := false
	for seed := uint64(1); seed <= 40; seed++ {
		for _, leaf := range []int{0, 1} {
			e, c, a, b := fusionCase(t, "species_0021", "species_0074", 20, "species_0029")
			c.RNG = RNG{seed}
			command(t, e, c, "breeding.synthesize", map[string]any{"parent_a": a.ID, "parent_b": b.ID, "target_species": "species_0029", "blessing": leaf})
			if c.Inventory["blessing_leaf_2"] != 5-leaf {
				t.Fatal("Lá phải bị trừ đúng số đã dùng")
			}
			if leaf == 1 && low(lastEgg(c)) {
				t.Fatalf("có Lá mà vẫn ra %v", lastEgg(c).Grades)
			}
			sawLow = sawLow || (leaf == 0 && low(lastEgg(c)))
		}
	}
	if !sawLow {
		t.Fatal("không Lá phải có lúc ra D/C, nếu không test này vô nghĩa")
	}
}

func TestChildInheritsOnlyCurrentSkills(t *testing.T) {
	e, c, a, b := fusionCase(t, "species_0021", "species_0022", 30, "species_0029")
	a.Skills, b.InheritedPool = []string{"strike"}, []string{"heal"}
	if err := fuse(e, c, a, b, "species_0029"); err != nil {
		t.Fatal(err)
	}
	if ch := lastEgg(c); len(ch.Skills) != 0 || len(ch.InheritedPool) != 1 || ch.InheritedPool[0] != "strike" {
		t.Fatalf("chỉ truyền kỹ năng đang có: %v / %v", ch.Skills, ch.InheritedPool)
	}
}

// Ghép hai con cuối cùng: còn trứng để ấp, không được chọn pet khởi đầu lần nữa, không bỏ được trứng đó.
func TestFusingLastTwoPetsIsNotADeadEnd(t *testing.T) {
	e, c, a, b := fusionCase(t, "species_0021", "species_0074", 20, "species_0029")
	c.Pets, c.Party, c.ActivePetID = []*pet.Pet{a, b}, []string{a.ID, b.ID}, a.ID
	if err := fuse(e, c, a, b, "species_0029"); err != nil {
		t.Fatal(err)
	}
	if len(c.Pets) != 0 || c.ActivePetID != "" || !c.started() {
		t.Fatalf("đội phải trống: %v", c.ActivePetID)
	}
	mustRefuse(t, e, c, "egg.discard", map[string]any{"egg_id": c.Eggs[0].ID}, "cuối cùng")
	if err := applyErr(e, c, "starter.choose", map[string]any{"pedestal": 0}); err != errHasStarter {
		t.Fatalf("không được nhận pet khởi đầu lần hai: %v", err)
	}
	standNear(t, e, c, "pet_hatch")
	command(t, e, c, "egg.hatch", map[string]any{"egg_id": c.Eggs[0].ID})
	if len(c.Pets) != 1 || c.ActivePetID != c.Pets[0].ID {
		t.Fatal("con nở ra phải thành con chính")
	}
}

func hatchery(t *testing.T) (*Engine, *Character, *pet.Pet, *pet.Pet) {
	e, c, a, b := fusionCase(t, "species_0021", "species_0074", 35, "species_0029")
	a.Skills, a.Plus, a.XP, a.Appraised = []string{"strike"}, 4, 17, true
	e.setParty(c, []string{c.Pets[0].ID})
	for _, id := range []string{itemReroll, itemRerollOne, itemReturn, itemSplit} {
		c.Inventory[id] = 3
	}
	return e, c, a, b
}

func TestSplitReturnsExactParents(t *testing.T) {
	e, c, a, b := hatchery(t)
	wantA, _ := json.Marshal(a)
	wantB, _ := json.Marshal(b)
	main := c.ActivePetID
	for i := 0; i < 2; i++ { // ghép rồi tách lặp lại được
		standNear(t, e, c, "pet_master")
		if err := fuse(e, c, a, b, "species_0029"); err != nil {
			t.Fatal(err)
		}
		standNear(t, e, c, "pet_hatch")
		gold := c.Gold
		command(t, e, c, "egg.split", map[string]any{"egg_id": c.Eggs[0].ID})
		if len(c.Eggs) != 0 || len(c.Pets) != 3 || len(c.Archive) != 0 || c.Gold != gold || c.ActivePetID != main || c.Inventory[itemSplit] != 2-i {
			t.Fatalf("tách sai: %d trứng, %d linh thú, %d lưu", len(c.Eggs), len(c.Pets), len(c.Archive))
		}
		for id, want := range map[string][]byte{a.ID: wantA, b.ID: wantB} {
			p, err := findPet(c, id)
			if err != nil {
				t.Fatal(err)
			}
			if got, _ := json.Marshal(p); !bytes.Equal(got, want) {
				t.Fatalf("bố mẹ phải y như trước khi ghép:\n%s\n%s", got, want)
			}
			if id == a.ID {
				a = p
			} else {
				b = p
			}
		}
	}
	// Trứng không có bố mẹ thì không tách được, không mất phù.
	g := e.addEgg(c, e.newPet(c, "species_0021", 1, uniformGrades("B")), EggCapture)
	mustRefuse(t, e, c, "egg.split", map[string]any{"egg_id": g.ID}, "dung hợp")
}

func TestSplitOverflowGoesToMail(t *testing.T) {
	e, c, a, b := hatchery(t)
	if err := fuse(e, c, a, b, "species_0029"); err != nil {
		t.Fatal(err)
	}
	standNear(t, e, c, "pet_hatch")
	for petsStored(c) < e.petCapacity(c)-1 {
		c.Pets = append(c.Pets, e.newPet(c, "species_0021", 1, uniformGrades("B")))
	}
	m := mail.NewMemory()
	if _, err := applyBox(e, m, c, "egg.split", map[string]any{"egg_id": c.Eggs[0].ID}); err != nil {
		t.Fatal(err)
	}
	held := 0
	for _, p := range c.Pets {
		if p.HeldByMail != "" {
			held++
		}
	}
	if held != 1 || petsStored(c) != e.petCapacity(c) || len(m.List(c.ID, 0)) != 1 {
		t.Fatalf("một con về kho, một con chờ thư: held=%d thư=%d", held, len(m.List(c.ID, 0)))
	}
}

func TestReturnToEggKeepsEverythingButLevel(t *testing.T) {
	e, c, a, b := hatchery(t)
	standNear(t, e, c, "pet_hatch")
	mustRefuse(t, e, c, "pet.to_egg", map[string]any{"pet_id": c.ActivePetID}, "duy nhất")
	command(t, e, c, "pet.to_egg", map[string]any{"pet_id": a.ID})
	p := lastEgg(c)
	if p.ID != a.ID || p.Level != 1 || p.XP != 0 || p.Plus != 4 || len(p.Skills) != 1 || p.Grades["hp"] != "S" || !p.Appraised || p.HP != p.MaxHP || c.Eggs[0].Source != EggReturn || c.Inventory[itemReturn] != 2 {
		t.Fatalf("%+v", p)
	}
	command(t, e, c, "egg.hatch", map[string]any{"egg_id": c.Eggs[0].ID})
	// Con dung hợp trở về trứng vẫn tách được.
	standNear(t, e, c, "pet_master")
	c.Pets[len(c.Pets)-1].Level = 35
	if err := fuse(e, c, c.Pets[len(c.Pets)-1], b, "species_0029"); err != nil {
		t.Fatal(err)
	}
	standNear(t, e, c, "pet_hatch")
	command(t, e, c, "egg.hatch", map[string]any{"egg_id": c.Eggs[0].ID})
	command(t, e, c, "pet.to_egg", map[string]any{"pet_id": c.Pets[len(c.Pets)-1].ID})
	command(t, e, c, "egg.split", map[string]any{"egg_id": c.Eggs[0].ID})
	if _, err := findPet(c, b.ID); err != nil {
		t.Fatal("phải lấy lại được bố mẹ")
	}
}

func TestRerollEgg(t *testing.T) {
	e, c, _, _ := hatchery(t)
	standNear(t, e, c, "pet_hatch")
	g := e.addEgg(c, e.newPet(c, "species_0021", 1, uniformGrades("D")), EggCapture)
	id := g.ID
	mustRefuse(t, e, c, "egg.reroll", map[string]any{"egg_id": id}, "Giám định")
	c.Eggs[0].Pet.Appraised = true
	mustRefuse(t, e, c, "egg.reroll", map[string]any{"egg_id": id, "stat": "luck"}, "chỉ số")
	command(t, e, c, "egg.reroll", map[string]any{"egg_id": id, "stat": "atk"})
	for k, v := range c.Eggs[0].Pet.Grades {
		if k != "atk" && v != "D" {
			t.Fatalf("Đá Tẩy Đơn chỉ được đổi atk: %v", c.Eggs[0].Pet.Grades)
		}
	}
	command(t, e, c, "egg.reroll", map[string]any{"egg_id": id})
	if c.Eggs[0].pending() {
		command(t, e, c, "egg.reroll_pick", map[string]any{"egg_id": id, "fresh": true})
	}
	same := 0
	for _, v := range c.Eggs[0].Pet.Grades {
		if v == "D" {
			same++
		}
	}
	if same == 6 || c.Inventory[itemReroll] != 2 || c.Inventory[itemRerollOne] != 2 {
		t.Fatalf("tẩy cả sáu phải rút lại: %v %v", c.Eggs[0].Pet.Grades, c.Inventory)
	}
}

// Chủ dự án chốt 24/12: tẩy xong được giữ kết quả cũ. Không lần tẩy nào kéo tư chất xuống nếu người chơi không chọn.
func TestRerollNeverLosesGrades(t *testing.T) {
	e, c, _, _ := hatchery(t)
	standNear(t, e, c, "pet_hatch")
	e.addEgg(c, e.newPet(c, "species_0021", 1, uniformGrades("B")), EggCapture)
	id := c.Eggs[0].ID
	c.Eggs[0].Pet.Appraised = true
	mustRefuse(t, e, c, "egg.reroll_pick", map[string]any{"egg_id": id, "fresh": true}, "đang chờ chọn")
	c.Inventory[itemReroll], c.Inventory[itemRerollOne] = 99, 99
	kept, taken, up, down := 0, 0, 0, 0
	for n := range 80 {
		old := maps.Clone(c.Eggs[0].Pet.Grades)
		if n%2 == 0 {
			stat := StatKeys[n/2%6]
			command(t, e, c, "egg.reroll", map[string]any{"egg_id": id, "stat": stat})
			g := c.Eggs[0]
			if g.pending() || gradeRank(g.Pet.Grades[stat]) != max(gradeRank(old[stat]), gradeRank(g.Roll.New[stat])) {
				t.Fatalf("Đá Tẩy Đơn phải giữ bậc cao hơn: %v → %v", old, g.Pet.Grades)
			}
			continue
		}
		command(t, e, c, "egg.reroll", map[string]any{"egg_id": id})
		g := c.Eggs[0]
		if !g.pending() {
			for _, k := range StatKeys {
				if gradeRank(g.Pet.Grades[k]) < gradeRank(old[k]) {
					t.Fatalf("tự lấy bộ có chỗ xuống: %v → %v", old, g.Pet.Grades)
				}
			}
			if maps.Equal(old, g.Pet.Grades) {
				down++
			} else {
				up++
			}
			continue
		}
		if !maps.Equal(old, g.Pet.Grades) {
			t.Fatal("chưa chọn mà tư chất đã đổi")
		}
		have := c.Inventory[itemReroll]
		mustRefuse(t, e, c, "egg.reroll", map[string]any{"egg_id": id}, "Chọn giữ")
		mustRefuse(t, e, c, "egg.reroll", map[string]any{"egg_id": id, "stat": "atk"}, "Chọn giữ")
		mustRefuse(t, e, c, "egg.hatch", map[string]any{"egg_id": id}, "Chọn giữ")
		if c.Inventory[itemReroll] != have {
			t.Fatal("bị từ chối thì không được mất đá")
		}
		fresh, want := n%4 == 1, old
		if fresh {
			want, taken = maps.Clone(g.Roll.New), taken+1
		} else {
			kept++
		}
		command(t, e, c, "egg.reroll_pick", map[string]any{"egg_id": id, "fresh": fresh})
		if g = c.Eggs[0]; g.Roll != nil || !maps.Equal(g.Pet.Grades, want) {
			t.Fatalf("chọn mới=%v phải ra %v, đang là %v", fresh, want, g.Pet.Grades)
		}
	}
	if kept == 0 || taken == 0 {
		t.Fatalf("chưa thử đủ hai lựa chọn: giữ %d, lấy %d, lên %d, không hơn %d", kept, taken, up, down)
	}
}

func TestOldSaveMigration(t *testing.T) {
	e, c, a, b := fusionCase(t, "species_0021", "species_0074", 20)
	a.Strengthening, b.Retired = 7, true
	c.Battle = &Battle{ID: "b"}
	if !e.MigrateLegacy(c) || a.Plus != 7 || a.Strengthening != 0 || c.archived(b.ID) == nil || len(c.Pets) != 2 || c.Battle == nil {
		t.Fatalf("chuyển save cũ: +%d, %d linh thú", a.Plus, len(c.Pets))
	}
	if e.MigrateLegacy(c) {
		t.Fatal("chạy lần hai không được đổi gì")
	}
	if err := applyErr(e, c, "pet.strengthen", map[string]any{"pet_id": a.ID}); err == nil {
		t.Fatal("lệnh cường hoá cũ phải bị bỏ")
	}
}

// Dòng họ sâu: đo kích thước save và thời gian một lệnh khi kho lưu có 200 và 1.000 bản ghi.
func TestArchiveStaysCheap(t *testing.T) {
	e, c, a, _ := fusionCase(t, "species_0021", "species_0074", 60)
	b := e.Inherit(c, a, a, "species_0029", 0) // có đủ tín dụng dòng dõi như con dung hợp thật
	b.Skills = []string{"strike", "heal", "strike", "heal", "strike", "heal"}
	for _, n := range []int{0, 200, 1000} {
		if c.Archive == nil { // omitempty: kho rỗng không được lưu
			c.Archive = map[string]json.RawMessage{}
		}
		for len(c.Archive) < n {
			p := *b
			p.ID = c.id("pet")
			raw, _ := json.Marshal(p)
			c.Archive[p.ID] = raw
		}
		raw, _ := json.Marshal(c)
		snap, _ := json.Marshal(e.Snapshot(c))
		start := time.Now()
		for i := 0; i < 20; i++ {
			command(t, e, c, "pet.party_set", map[string]any{"pet_ids": []string{a.ID}})
		}
		t.Logf("%d bản ghi: save %d KB, gửi client %d KB, mỗi lệnh %v", n, len(raw)/1024, len(snap)/1024, time.Since(start)/20)
	}
}

func TestFusionRulesValidated(t *testing.T) {
	for name, mutate := range map[string]func(*content.Catalog){
		"thiếu công thức thần thú": func(c *content.Catalog) { c.SpecialRecipes = c.SpecialRecipes[1:2] },
		"cặp sai sao":              func(c *content.Catalog) { c.SpecialRecipes[0].Parents[0] = "species_0021" },
		"vật phẩm không có":        func(c *content.Catalog) { c.Rules.Fusion.Soul[1] = "nope" },
		"bậc sàn lạ":               func(c *content.Catalog) { c.Rules.Fusion.LeafMinGrade = "Z" },
	} {
		data := engine(t).Data
		mutate(data)
		if data.Validate() == nil {
			t.Fatalf("%s phải bị chặn lúc nạp", name)
		}
	}
}
