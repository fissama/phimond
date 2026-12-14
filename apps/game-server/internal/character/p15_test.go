package character

import (
	"testing"

	"phimond/server/internal/content"
	"phimond/server/internal/pet"
)

// engineP15: catalog thật với luật P15 (đường cong theo bậc, chênh cấp); encounter 1 quái để dễ đếm.
func engineP15(t *testing.T) *Engine {
	t.Helper()
	c, err := content.Load("../../../../data")
	if err != nil {
		t.Fatal(err)
	}
	c.Rules.EncounterWeights = []int{1}
	return NewEngine(c)
}

func TestP15XPCurveHarderForHigherStar(t *testing.T) {
	r := engineP15(t).Data.Rules
	if len(r.XPCurve) != 6 {
		t.Fatal("rules.xp_curve phải có 6 bậc")
	}
	for _, L := range []int{2, 20, 60, 100} {
		for tier := 1; tier < 6; tier++ {
			if r.XPNeed(tier, L) <= r.XPNeed(tier-1, L) && L > 2 {
				t.Fatalf("lv%d: bậc %d phải khó hơn bậc %d (%d ≤ %d)", L, tier, tier-1, r.XPNeed(tier, L), r.XPNeed(tier-1, L))
			}
		}
	}
	if content.XPTierOf(1, "normal") != 0 || content.XPTierOf(5, "normal") != 4 || content.XPTierOf(5, "special") != 5 || content.XPTierOf(4, "special") != 3 {
		t.Fatal("ánh xạ bậc theo sao/loại sai")
	}
	// Công thức cũ khi chưa cấu hình.
	legacy := r
	legacy.XPCurve = nil
	if legacy.XPNeed(3, 10) != 250 {
		t.Fatalf("thiếu xp_curve phải dùng 25×L, có %d", legacy.XPNeed(3, 10))
	}
	if r.TrainerCap() != 200 {
		t.Fatalf("trainer cap = %d", r.TrainerCap())
	}
}

func TestP15LevelDiffTable(t *testing.T) {
	r := engineP15(t).Data.Rules
	for d, want := range map[int]int{0: 100, 1: 100, -1: 100, 2: 95, -2: 95, 10: 55, 20: 5, -20: 5, 21: 0, -21: 0, 130: 0} {
		if got := r.XPDiffPct(d); got != want {
			t.Fatalf("chênh %d: %d%%, cần %d%%", d, got, want)
		}
	}
}

// Ví dụ của owner: pet chính cấp cao đánh quái cấp thấp không có EXP; 2 pet phụ đúng cấp quái hưởng đủ qua chia EXP.
func TestP15ShareCarriesLowPetsButNotOverLevelLead(t *testing.T) {
	e := engineP15(t)
	withClock(e)
	c := veteran(e, "p15", "P15", 7)
	lead := c.Pets[0]
	lead.Level = 45 // dưới trần sao, lệch 35 cấp với quái lv10
	b := e.NewPet(c, "species_0022", 1)
	d := e.NewPet(c, "species_0023", 1)
	c.Pets = append(c.Pets, b, d)
	c.Party = []string{lead.ID, b.ID, d.ID}
	b.Level, d.Level = 10, 10
	c.Inventory["exp_share_30"] = 1
	command(t, e, c, "item.use", map[string]any{"item_id": "exp_share_30"})
	leadXP, leadLv := lead.XP, lead.Level
	winOne(t, e, c, 10)
	lead = findPetT(t, c, lead.ID)
	if lead.XP != leadXP || lead.Level != leadLv {
		t.Fatalf("pet chính lệch 35 cấp không được nhận EXP (xp %d→%d)", leadXP, lead.XP)
	}
	full := e.Data.Rules.BattleXP * 10
	for _, id := range []string{b.ID, d.ID} {
		p := findPetT(t, c, id)
		if p.Level == 10 && p.XP != full {
			t.Fatalf("pet phụ đúng cấp quái phải nhận đủ %d EXP, có %d", full, p.XP)
		}
		if p.Level == 10 && p.XP == 0 {
			t.Fatal("pet phụ phải nhận EXP")
		}
	}
	if c.XP == 0 && c.Level == 1 {
		t.Fatal("trainer vẫn nhận EXP gốc")
	}
}

func TestP15NoShareMeansOnlyLead(t *testing.T) {
	e := engineP15(t)
	withClock(e)
	c := veteran(e, "p15b", "P15", 8)
	c, party := partyOf3(e, c)
	before := findPetT(t, c, party[1]).XP
	winOne(t, e, c, 1)
	if findPetT(t, c, party[1]).XP != before {
		t.Fatal("không có chia EXP thì pet phụ không nhận EXP (luật P19/D33 giữ nguyên)")
	}
}

func TestP15ZoneFixesMonsterLevelAndSpecies(t *testing.T) {
	e := engineP15(t)
	m := e.Data.Maps["emerald_forest_deep_woods"]
	z := m.Zone("z2")
	if z == nil || z.Level == 0 || len(z.Species) != 1 {
		t.Fatal("Rừng Sâu z2 phải là bãi một loài, có cấp")
	}
	var spawn content.WildSpawn
	for _, s := range m.WildSpawns {
		if s.Zone == "z2" {
			spawn = s
			break
		}
	}
	seen := map[int]bool{}
	for seed := uint64(1); seed <= 40; seed++ {
		c := veteran(e, "z", "Z", seed)
		c.Pets[0].Level = 55 // cấp pet/trainer không được kéo cấp quái
		c.Level = 55
		c.MapID, c.X, c.Y = m.ID, spawn.X, spawn.Y
		command(t, e, c, "world.encounter", map[string]any{"spawn_id": spawn.ID})
		for _, u := range sideUnits(c.Battle, "enemy") {
			if u.SpeciesID != z.Species[0] {
				t.Fatalf("bãi %s chỉ có %s, gặp %s", z.ID, z.Species[0], u.SpeciesID)
			}
			if u.Pet.Level < z.Level || u.Pet.Level > z.Level+z.Spread {
				t.Fatalf("cấp quái %d ngoài bãi %d–%d", u.Pet.Level, z.Level, z.Level+z.Spread)
			}
			seen[u.Pet.Level] = true
		}
	}
	if len(seen) != z.Spread+1 {
		t.Fatalf("sau 40 trận phải gặp đủ các cấp của bãi, gặp %v", seen)
	}
}

func TestP15ZoneValidator(t *testing.T) {
	c, err := content.Load("../../../../data")
	if err != nil {
		t.Fatal(err)
	}
	base := c.Maps["emerald_forest_main_woods"]
	bad := func(edit func(*content.SpawnZone)) error {
		m := base
		m.SpawnZones = append([]content.SpawnZone(nil), base.SpawnZones...)
		edit(&m.SpawnZones[0])
		return m.ValidateZones()
	}
	if bad(func(z *content.SpawnZone) {}) != nil {
		t.Fatal("bãi hiện tại phải hợp lệ")
	}
	if bad(func(z *content.SpawnZone) { z.Species = []string{"species_0022", "species_0023"} }) == nil {
		t.Fatal("bãi có cấp mà nhiều loài phải bị chặn")
	}
	if bad(func(z *content.SpawnZone) { z.Spread = 3 }) == nil {
		t.Fatal("chênh cấp trong bãi > 2 phải bị chặn")
	}
	if bad(func(z *content.SpawnZone) { z.Level = 9 }) == nil {
		t.Fatal("cấp bãi ngoài dải map phải bị chặn")
	}
}

func TestP15MigrationKeepsLevelsScalesXP(t *testing.T) {
	e := engineP15(t)
	c := veteran(e, "mig", "Mig", 9)
	c.XPCurve = 0 // nhân vật lưu trước P15
	c.Level, c.XP = 10, 125
	p := c.Pets[0]
	p.Level, p.XP = 12, 299 // gần đủ cấp theo công thức cũ (25×12 = 300)
	if !e.MigrateLegacy(c) {
		t.Fatal("phải quy đổi EXP")
	}
	r := e.Data.Rules
	if c.Level != 10 || c.XP != r.TrainerXPNeed(10)/2 {
		t.Fatalf("trainer: cấp %d xp %d, cần cấp 10 xp %d", c.Level, c.XP, r.TrainerXPNeed(10)/2)
	}
	need := r.XPNeed(e.xpTier(p), 12)
	if p.Level != 12 || p.XP >= need || p.XP < need*99/100-1 {
		t.Fatalf("pet: cấp %d xp %d/%d", p.Level, p.XP, need)
	}
	xp := p.XP
	e.MigrateLegacy(c)
	if p.XP != xp || c.XPCurve != XPCurveVersion {
		t.Fatal("quy đổi phải idempotent")
	}
	if n := e.NewCharacter("n", "N", 1); n.XPCurve != XPCurveVersion {
		t.Fatal("nhân vật mới phải đánh dấu đường cong hiện hành")
	}
}

func findPetT(t *testing.T, c *Character, id string) *pet.Pet {
	t.Helper()
	p, err := findPet(c, id)
	if err != nil {
		t.Fatal(err)
	}
	return p
}
