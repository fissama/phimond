package character

import "testing"

func careHero(t *testing.T, e *Engine, set map[string]any) *Character {
	t.Helper()
	c := veteran(e, "care", "C", 20)
	c.Inventory = map[string]int{"potion": 5, "ether": 5}
	command(t, e, c, "settings.auto_care", set)
	return c
}

func TestAutoCareUsesPotionsUpToThreshold(t *testing.T) {
	e := engine(t)
	c := careHero(t, e, map[string]any{"hp_pct": 50, "mp_pct": 40})
	p := findPetT(t, c, c.ActivePetID)
	p.HP, p.MP = 1, 0
	var ev []Event
	e.autoCare(c, func(x Event) { ev = append(ev, x) })
	if p.HP*100 < 50*p.MaxHP || p.MP*100 < 40*p.MaxMP {
		t.Fatalf("chưa tới ngưỡng: HP %d/%d MP %d/%d", p.HP, p.MaxHP, p.MP, p.MaxMP)
	}
	if p.HP >= p.MaxHP && p.MaxHP > 240 || len(ev) != 1 || ev[0].Type != "auto_care" || ev[0].Detail == "" {
		t.Fatalf("dùng thừa hoặc báo sai: %+v", ev)
	}
	// Đủ ngưỡng rồi thì không tốn thêm thuốc.
	n, m := c.Inventory["potion"], c.Inventory["ether"]
	e.autoCare(c, func(Event) { t.Fatal("không được làm gì khi đã đủ") })
	if c.Inventory["potion"] != n || c.Inventory["ether"] != m {
		t.Fatal("tốn thuốc khi không cần")
	}
}

func TestAutoCareRespectsChoiceAndPrice(t *testing.T) {
	e := engine(t)
	c := careHero(t, e, map[string]any{"hp_pct": 70})
	p := findPetT(t, c, c.ActivePetID)
	c.Inventory = map[string]int{"potion_full": 3}
	p.HP = 1
	var last string
	e.autoCare(c, func(x Event) { last = x.Type })
	if p.HP != 1 || c.Inventory["potion_full"] != 3 || last != "auto_care_empty" {
		t.Fatalf("không được tự dùng thuốc đắt: HP %d, còn %d, %s", p.HP, c.Inventory["potion_full"], last)
	}
	command(t, e, c, "settings.auto_care", map[string]any{"hp_pct": 70, "hp_item": "potion_full"})
	e.autoCare(c, func(Event) {})
	if p = findPetT(t, c, c.ActivePetID); p.HP != p.MaxHP || c.Inventory["potion_full"] != 2 {
		t.Fatalf("chọn đích danh thì phải dùng: HP %d/%d còn %d", p.HP, p.MaxHP, c.Inventory["potion_full"])
	}
}

func TestAutoCareSettingValidation(t *testing.T) {
	e := engine(t)
	c := careHero(t, e, map[string]any{"hp_pct": 50, "save_mp": true})
	for _, bad := range []string{`{"hp_pct":91}`, `{"mp_pct":-1}`, `{"hp_item":"ether"}`, `{"mp_item":"khong-co"}`, `{"hp_item":"capture_seal"}`} {
		if _, err := e.Apply(c, "settings.auto_care", []byte(bad)); err == nil {
			t.Errorf("phải từ chối %s", bad)
		}
	}
	if c.AutoCare == nil || c.AutoCare.HP != 50 || !c.AutoCare.SaveMP {
		t.Fatalf("lệnh sai không được đổi thiết lập cũ: %+v", c.AutoCare)
	}
	command(t, e, c, "settings.auto_care", map[string]any{})
	if c.AutoCare != nil {
		t.Fatal("tắt hết thì về nil")
	}
}

// Tiết kiệm MP: đánh tự động không bao giờ dùng chiêu trên 12 MP, và cả trận tốn ít MP hơn.
func TestSaveMPAutoBattle(t *testing.T) {
	spent := func(save bool) int {
		e := engine(t)
		c := veteran(e, "s", "S", 30)
		p := findPetT(t, c, c.ActivePetID)
		p.Skills = []string{"strike", "sweep_light", "sweep_super", "attack_up"}
		if save {
			command(t, e, c, "settings.auto_care", map[string]any{"save_mp": true})
		}
		if _, err := e.startBattle(c, false); err != nil {
			t.Fatal(err)
		}
		if c.Battle.SaveMP != save {
			t.Fatal("trận không nhận thiết lập")
		}
		u := c.Battle.Units[0]
		u.MP, u.MaxMP = 500, 500
		f := &fight{e: e, b: c.Battle, round: 1, emit: func(Event) {}}
		for _, x := range sideUnits(c.Battle, "enemy") {
			x.HP, x.MaxHP = 1<<20, 1<<20
		}
		for i := 0; i < 5; i++ {
			before := u.MP
			f.autoTurn(u, true)
			if save && before-u.MP > lightSkillMP {
				t.Fatalf("dùng chiêu %d MP khi đang tiết kiệm", before-u.MP)
			}
			f.round++
		}
		return 500 - u.MP
	}
	if a, b := spent(false), spent(true); b*2 > a {
		t.Fatalf("tiết kiệm phải tốn dưới một nửa: %d so với %d", b, a)
	}
}
