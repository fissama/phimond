package character

import (
	"strings"
	"testing"

	"phimond/server/internal/battle"
	"phimond/server/internal/content"
	"phimond/server/internal/mail"
	"phimond/server/internal/pet"
)

// G27 — hạt giống Căn Mạch Linh Viên rơi từ quái.

func seedTable(window, ppm, lo, hi int) content.Drops {
	return content.Drops{
		Tables:        map[string]content.DropTable{"s": {Entries: []content.DropEntry{{GardenSeed: &content.GardenSeedDrop{Window: window}, ChancePPM: ppm, Qty: [2]int{1, 1}, FoeLevelMin: lo, FoeLevelMax: hi}}}},
		Maps:          map[string][]string{"emerald_forest_main_woods": {"s"}},
		GardenSeedMax: 2,
	}
}

// deadFoes tạo n quái đã gục ở cấp level (rollDrops chỉ quay cho quái HP ≤ 0).
func deadFoes(n, level int) []*battle.Unit {
	var out []*battle.Unit
	for i := 0; i < n; i++ {
		out = append(out, &battle.Unit{ID: "f", SpeciesID: "species_0111", Side: "enemy", HP: 0, Level: level, Pet: &pet.Pet{Level: level}})
	}
	return out
}

func withGarden(e *Engine, c *Character) {
	c.Garden = &Garden{Level: 1, Tiers: 1, Seeds: map[string]int{}, Produce: map[string]int{}, Book: map[string]int{}, Drops: map[string]int{}}
}

func total(m map[string]int) (n int) {
	for _, v := range m {
		n += v
	}
	return
}

func TestSeedDropRateMatchesChance(t *testing.T) {
	e := engine(t)
	e.Data.Drops = seedTable(3, 20_000, 1, 10)
	c := veteran(e, "rate", "Rate", 1)
	withGarden(e, c)
	b := &Battle{RNG: RNG{State: 12345}, Result: "win"}
	const n = 200_000
	got := 0
	for i := 0; i < n; i++ {
		_, seeds := e.rollDrops(c, b, deadFoes(1, 5))
		got += total(seeds)
	}
	// kỳ vọng 4000, độ lệch chuẩn ≈ 63: biên ±6σ
	if got < 3600 || got > 4400 {
		t.Fatalf("2%% của %d lượt quay phải ≈ 4000, được %d", n, got)
	}
}

func TestSeedDropLevelWindowNeverAboveFoe(t *testing.T) {
	e := engine(t)
	e.Data.Drops = seedTable(3, 1_000_000, 1, 100)
	c := veteran(e, "win", "Win", 2)
	withGarden(e, c)
	b := &Battle{RNG: RNG{State: 99}, Result: "win"}
	for lv := 1; lv <= 100; lv++ {
		for i := 0; i < 40; i++ {
			_, seeds := e.rollDrops(c, b, deadFoes(1, lv))
			if total(seeds) != 1 {
				t.Fatalf("cấp %d: 100%% phải rơi đúng 1 hạt, được %v", lv, seeds)
			}
			for id := range seeds {
				u := e.Data.Garden.Crops[id].UnlockLevel
				if u > lv {
					t.Fatalf("quái cấp %d rơi cây cấp %d (vượt cấp quái)", lv, u)
				}
				if u < lv-3 {
					t.Fatalf("quái cấp %d rơi cây cấp %d (dưới cửa sổ 3)", lv, u)
				}
			}
		}
	}
	// cửa sổ 0: đúng cấp quái hoặc cây gần nhất bên dưới
	if got := e.Data.Garden.SeedCrops(21, 0); len(got) != 1 || e.Data.Garden.Crops[got[0]].UnlockLevel != 20 {
		t.Fatalf("cấp 21 không có cây đúng cấp: phải dùng cây gần nhất bên dưới (20), được %v", got)
	}
	if got := e.Data.Garden.SeedCrops(150, 3); len(got) != 1 || e.Data.Garden.Crops[got[0]].UnlockLevel != 100 {
		t.Fatalf("quái cấp 150: cây gần nhất bên dưới là cấp 100, được %v", got)
	}
}

func TestSeedDropCapPerBattleAndStack(t *testing.T) {
	e := engine(t)
	e.Data.Drops = seedTable(3, 1_000_000, 1, 10)
	c := veteran(e, "cap", "Cap", 3)
	withGarden(e, c)
	b := &Battle{RNG: RNG{State: 7}, Result: "win"}
	_, seeds := e.rollDrops(c, b, deadFoes(3, 5))
	if total(seeds) != 2 {
		t.Fatalf("3 quái 100%%: trần 2 hạt/trận, được %v", seeds)
	}
	// kho đầy: cắt ở stack_max, không đổi kho khác
	var id string
	for k := range seeds {
		id = k
		break
	}
	max := e.Data.Garden.Rules.StackMax
	c.Garden.Seeds[id] = max - 1
	ev := e.applySeedDrops(c, map[string]int{id: 2})
	if c.Garden.Seeds[id] != max || len(ev) != 1 {
		t.Fatalf("kho gần đầy phải cắt ở %d: %d (%d event)", max, c.Garden.Seeds[id], len(ev))
	}
	if ev = e.applySeedDrops(c, map[string]int{id: 1}); len(ev) != 0 || c.Garden.Seeds[id] != max {
		t.Fatal("kho đầy: không thêm, không báo nhận")
	}
}

func TestSeedDropGardenNilAndCaptureAndArena(t *testing.T) {
	e := engine(t)
	e.Data.Drops = seedTable(3, 1_000_000, 1, 10)
	c := veteran(e, "nil", "Nil", 4)
	// Garden == nil: không rơi, không tạo vườn, nhưng dòng RNG của trận giống hệt người đã có vườn.
	b1 := &Battle{RNG: RNG{State: 55}, Result: "win"}
	_, s := e.rollDrops(c, b1, deadFoes(1, 5))
	if s != nil || c.Garden != nil {
		t.Fatalf("chưa có vườn: không rơi, không tạo vườn (%v)", s)
	}
	c2 := veteran(e, "has", "Has", 5)
	withGarden(e, c2)
	b2 := &Battle{RNG: RNG{State: 55}, Result: "win"}
	e.rollDrops(c2, b2, deadFoes(1, 5))
	if b1.RNG != b2.RNG {
		t.Fatal("có/không có vườn phải tiêu RNG như nhau")
	}
	// bắt: không rơi hạt
	withGarden(e, c)
	bc := &Battle{RNG: RNG{State: 1}, Result: "capture"}
	if _, s := e.rollDrops(c, bc, deadFoes(2, 5)); s != nil {
		t.Fatal("trận bắt không rơi hạt")
	}
	// đấu trường: không rơi
	ba := &Battle{RNG: RNG{State: 1}, Result: "win", Arena: true}
	if it, s := e.rollDrops(c, ba, deadFoes(2, 5)); s != nil || it != nil {
		t.Fatal("đấu trường không rơi")
	}
	// ngoài khoảng cấp của entry: không rơi
	bl := &Battle{RNG: RNG{State: 1}, Result: "win"}
	if _, s := e.rollDrops(c, bl, deadFoes(2, 11)); s != nil {
		t.Fatal("quái ngoài foe_level_max không rơi")
	}
}

// Trận thật qua battle.action: hạt vào kho vườn, không vào túi/thư, đồ rơi khác giữ nguyên hành vi.
func TestSeedDropEndToEndAlongsideItems(t *testing.T) {
	e := engine(t)
	withClock(e)
	e.Data.Items["bp_test"] = content.Item{ID: "bp_test", Name: "Blueprint", Kind: "blueprint", StackLimit: 99, Rarity: 1, Binding: content.BindingTradable, Sources: []string{"drop"}}
	d := seedTable(3, 1_000_000, 1, 10)
	d.Tables["bp"] = content.DropTable{Entries: []content.DropEntry{{Item: "bp_test", ChancePPM: 1_000_000, Qty: [2]int{1, 1}}}}
	d.Maps["emerald_forest_main_woods"] = []string{"s", "bp"}
	e.Data.Drops = d
	m := mail.NewMemory()
	c := veteran(e, "e2e", "E2E", 45)
	withGarden(e, c)
	c.MapID = "emerald_forest_main_woods"
	applyBox(e, m, c, "world.encounter", nil)
	forceStat(e, c.Battle.Units[0], "atk", 99999)
	foeCount := len(sideUnits(c.Battle, "enemy"))
	var all []Event
	for i := 0; c.Battle != nil && i < 40; i++ {
		var target string
		for _, u := range sideUnits(c.Battle, "enemy") {
			if u.HP > 0 {
				target = u.ID
				break
			}
		}
		ev, err := applyBox(e, m, c, "battle.action", map[string]any{"battle_id": c.Battle.ID, "turn": c.Battle.Turn, "choice": "attack", "target_id": target})
		if err != nil {
			t.Fatal(err)
		}
		all = append(all, ev...)
	}
	if c.Battle != nil {
		t.Fatal("trận chưa kết thúc")
	}
	if got := total(c.Garden.Seeds); got != min(foeCount, 2) {
		t.Fatalf("%d quái, 100%%: đúng min(số quái, trần 2) hạt, được %d %v", foeCount, got, c.Garden.Seeds)
	}
	for id := range c.Garden.Seeds {
		if strings.HasPrefix(id, "cr-") && c.Inventory[id] != 0 {
			t.Fatal("hạt không được vào túi")
		}
	}
	if c.Inventory["bp_test"] < 1 {
		t.Fatal("đồ rơi cũ phải giữ nguyên hành vi")
	}
	if len(open(m, c.ID)) != 0 {
		t.Fatal("hạt vườn không gửi thư")
	}
	seen := false
	for _, ev := range all {
		if ev.Type == "item_gain" && strings.HasPrefix(ev.Message, "Hạt ") {
			seen = true
		}
	}
	if !seen {
		t.Fatal("kết quả trận phải có dòng Hạt <tên cây>")
	}
}

func TestSeedDropValidator(t *testing.T) {
	bad := map[string]func(c *content.Catalog){
		"window âm":                func(c *content.Catalog) { c.Drops = seedTable(-1, 20_000, 1, 5) },
		"window quá lớn":           func(c *content.Catalog) { c.Drops = seedTable(101, 20_000, 1, 5) },
		"thiếu foe_level":          func(c *content.Catalog) { c.Drops = seedTable(3, 20_000, 0, 0) },
		"cận trên < cận dưới":      func(c *content.Catalog) { c.Drops = seedTable(3, 20_000, 5, 1) },
		"ppm vượt":                 func(c *content.Catalog) { c.Drops = seedTable(3, 1_000_001, 1, 5) },
		"thiếu trần mỗi trận":      func(c *content.Catalog) { c.Drops = seedTable(3, 20_000, 1, 5); c.Drops.GardenSeedMax = 0 },
		"vừa item vừa garden_seed": func(c *content.Catalog) { c.Drops = seedTable(3, 20_000, 1, 5); e := c.Drops.Tables["s"].Entries; e[0].Item = "potion" },
		"cấp quái không có cây": func(c *content.Catalog) {
			c.Drops = seedTable(3, 20_000, 1, 5)
			for id, cr := range c.Garden.Crops {
				if cr.UnlockLevel <= 3 {
					cr.UnlockLevel = 50
					c.Garden.Crops[id] = cr
				}
			}
		},
		"không có vườn": func(c *content.Catalog) { c.Drops = seedTable(3, 20_000, 1, 5); c.Garden = nil },
	}
	for name, mut := range bad {
		c, err := content.Load("../../../../data")
		if err != nil {
			t.Fatal(err)
		}
		mut(c)
		if c.Validate() == nil {
			t.Fatalf("%s: server phải từ chối khởi động", name)
		}
	}
	c, err := content.Load("../../../../data")
	if err != nil {
		t.Fatal(err)
	}
	c.Drops = seedTable(3, 20_000, 1, 100)
	if err := c.Validate(); err != nil {
		t.Fatalf("bảng hợp lệ bị từ chối: %v", err)
	}
}

// Dữ liệu thật: hai map có quái đều gắn hạt vườn 2%, cửa sổ 3, đúng khoảng cấp quái của map.
func TestShippedSeedDropsCoverCombatMaps(t *testing.T) {
	e := engine(t)
	for mapID, want := range map[string][2]int{"emerald_forest_main_woods": {1, 5}, "emerald_forest_deep_woods": {5, 10}} {
		lo, hi := e.Data.Maps[mapID].LevelRange()
		if [2]int{lo, hi} != want {
			t.Fatalf("%s: khoảng cấp map đổi thành %d–%d, cập nhật data/drops", mapID, lo, hi)
		}
		found := false
		for _, tid := range e.Data.Drops.Maps[mapID] {
			for _, en := range e.Data.Drops.Tables[tid].Entries {
				if en.GardenSeed != nil && en.ChancePPM == 20_000 && en.GardenSeed.Window == 3 && en.FoeLevelMin <= lo && en.FoeLevelMax >= hi {
					found = true
				}
			}
		}
		if !found {
			t.Fatalf("%s thiếu bảng hạt vườn phủ cấp %d–%d", mapID, lo, hi)
		}
	}
	if e.Data.Drops.GardenSeedMax != 2 {
		t.Fatal("trần hạt vườn mỗi trận phải là 2")
	}
}
