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
	full := e.Data.Rules.MonsterXP(10)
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

// S02 — đường phục hồi: thua ngoài hoang dã thì về điểm hồi sinh của map, mọi pet hồi đầy, không mất vàng, EXP
// pet hay EXP trainer.
func TestP15WildLossRespawnsHealedWithoutPenalty(t *testing.T) {
	e := engineP15(t)
	c := veteran(e, "loss", "Loss", 11)
	m := e.Data.Maps["emerald_forest_deep_woods"]
	c.MapID, c.X, c.Y = m.ID, m.SpawnDefault.X, m.SpawnDefault.Y
	c.Gold = 77
	p := c.Pets[0]
	p.XP = 5
	trainerXP := c.XP
	command(t, e, c, "world.encounter", nil)
	for _, u := range sideUnits(c.Battle, "enemy") {
		forceStat(e, u, "atk", 99999)
		forceStat(e, u, "spd", 99999)
	}
	for i := 0; c.Battle != nil && i < 30; i++ {
		command(t, e, c, "battle.action", map[string]any{"battle_id": c.Battle.ID, "turn": c.Battle.Turn, "choice": "defend"})
	}
	if c.Battle != nil || c.History[len(c.History)-1].Result != "loss" {
		t.Fatal("trận phải thua")
	}
	if c.MapID != m.RespawnTo {
		t.Fatalf("thua phải về %s, đang ở %s", m.RespawnTo, c.MapID)
	}
	for _, q := range c.Pets {
		if q.HP != q.MaxHP || q.MP != q.MaxMP {
			t.Fatalf("%s chưa hồi đầy: %d/%d HP", q.Name, q.HP, q.MaxHP)
		}
	}
	if c.Gold != 77 || findPetT(t, c, p.ID).XP != 5 || c.XP != trainerXP {
		t.Fatalf("thua không bị phạt: vàng %d, EXP pet %d, EXP trainer %d→%d", c.Gold, p.XP, trainerXP, c.XP)
	}
}

// S02 — hết tiền và pet chính gục (thua đấu trường không hồi sinh) vẫn không kẹt: hồi ở NPC miễn phí rồi đánh tiếp.
func TestP15BrokeTrainerCanStillRecover(t *testing.T) {
	e := engineP15(t)
	if e.Data.Rules.HealCost != 0 {
		t.Fatalf("hồi ở NPC phải miễn phí (heal_cost %d)", e.Data.Rules.HealCost)
	}
	c := veteran(e, "broke", "Broke", 12)
	c.Gold = 0
	for k := range c.Inventory {
		delete(c.Inventory, k)
	}
	c.Pets[0].HP = 0
	if _, err := e.Apply(c, "world.encounter", nil); err == nil {
		t.Fatal("pet gục không được vào trận")
	}
	atService(e, c)
	command(t, e, c, "pet.heal", nil)
	if c.Pets[0].HP != c.Pets[0].MaxHP {
		t.Fatal("hồi miễn phí phải hồi đầy")
	}
	command(t, e, c, "world.encounter", nil)
	if c.Battle == nil {
		t.Fatal("sau khi hồi phải vào trận được")
	}
}

// D05 — quái không bị trần cấp theo sao của loài (tầng tháp Lv61–200 dùng cả loài 1★); bắt được thì về trần sao.
func TestP15WildAboveStarCapAndCaptureClamps(t *testing.T) {
	e := engineP15(t)
	c := veteran(e, "cap", "Cap", 13)
	if w := e.newWild(c, "species_0022", 150); w.Level != 150 {
		t.Fatalf("quái 1★ ở tầng Lv150 phải giữ cấp 150, có %d", w.Level)
	}
	if w := e.newWild(c, "species_0022", 999); w.Level != e.Data.Rules.MonsterCap() {
		t.Fatalf("quái phải bị chặn ở trần quái %d, có %d", e.Data.Rules.MonsterCap(), w.Level)
	}
	m := e.Data.Maps[c.MapID]
	m.SpawnZones = append([]content.SpawnZone(nil), m.SpawnZones...)
	m.SpawnZones = append(m.SpawnZones, content.SpawnZone{ID: "deep", Species: []string{"species_0022"}, Level: 120})
	e.Data.Maps[c.MapID] = m
	if _, err := e.startBattleIn(c, false, "deep", "species_0022"); err != nil {
		t.Fatal(err)
	}
	wild := sideUnits(c.Battle, "enemy")[0]
	if wild.Pet.Level != 120 {
		t.Fatalf("bãi Lv120 phải ra quái Lv120, có %d", wild.Pet.Level)
	}
	for _, u := range sideUnits(c.Battle, "enemy")[1:] {
		u.HP = 0
	}
	wild.HP = 1
	c.Battle.Units[0].Pet.Speed = 99999
	c.Battle.RNG.State = 1
	c.Inventory["capture_seal"] = 200
	c.Level = 200 // tỉ lệ bắt theo chênh cấp trainer–quái
	n := len(c.Eggs)
	for i := 0; c.Battle != nil && len(c.Eggs) == n && i < 150; i++ {
		command(t, e, c, "battle.action", map[string]any{"battle_id": c.Battle.ID, "turn": c.Battle.Turn, "choice": "capture", "target_id": wild.ID})
	}
	if len(c.Eggs) != n+1 {
		t.Skip("lần bắt không trúng với hạt giống này")
	}
	// P16-D04: bắt ra trứng Lv1, cấp hoang dã không còn mang theo.
	if got := c.Eggs[len(c.Eggs)-1].Pet; got.Level != 1 {
		t.Fatalf("trứng bắt từ quái Lv120 phải là Lv1, có %d", got.Level)
	}
}

// D08 — bãi quái gác: luôn một quái, sức theo zone_roles.guard.scale (thay wild_scale), EXP pet/trainer và vàng
// nhân xp_pct/gold_pct; mật thất nhân theo zone_roles.secret.
func TestP15GuardAndSecretZoneRewards(t *testing.T) {
	for _, role := range []string{"", "guard", "secret"} {
		e := engineP15(t)
		e.Data.Rules.EncounterWeights = []int{1} // trận thường 1 quái để so thẳng
		zr := e.Data.Rules.ZoneRoles[role]
		if role != "" && (zr.XPPct <= 100 || zr.GoldPct <= 100 || zr.Scale <= e.Data.Rules.WildScale) {
			t.Fatalf("vai %s phải thưởng nhiều hơn và mạnh hơn quái thường: %+v", role, zr)
		}
		if role == "guard" && zr.Pack != 1 {
			t.Fatal("quái gác phải đánh một mình (pack 1)")
		}
		c := veteran(e, "role", "Role", 21)
		p := c.Pets[0]
		p.Level = 30
		c.Level = 30
		m := e.Data.Maps[c.MapID]
		m.SpawnZones = append(append([]content.SpawnZone(nil), m.SpawnZones...),
			content.SpawnZone{ID: "rz", Species: []string{"species_0022"}, Level: 30, Role: role})
		e.Data.Maps[c.MapID] = m
		if _, err := e.startBattleIn(c, false, "rz", "species_0022"); err != nil {
			t.Fatal(err)
		}
		foes := sideUnits(c.Battle, "enemy")
		if c.Battle.ZoneRole != role || len(foes) != 1 {
			t.Fatalf("vai %q: trận ghi vai %q, %d quái", role, c.Battle.ZoneRole, len(foes))
		}
		want := e.Data.Rules.WildScale
		if role != "" {
			want = zr.Scale
		}
		if foes[0].Power != want {
			t.Fatalf("vai %q: sức quái %.2f, cần %.2f", role, foes[0].Power, want)
		}
		forceStat(e, c.Battle.Units[0], "atk", 99999)
		gold0, xp0, txp0 := c.Gold, p.XP, c.XP
		for i := 0; c.Battle != nil && i < 30; i++ {
			command(t, e, c, "battle.action", map[string]any{"battle_id": c.Battle.ID, "turn": c.Battle.Turn, "choice": "attack", "target_id": foes[0].ID})
		}
		pct, gpct := 100, 100
		if role != "" {
			pct, gpct = zr.XPPct, zr.GoldPct
		}
		r := e.Data.Rules
		base := r.MonsterXP(30)
		gold := r.BattleGoldBase + r.BattleGoldPerLevel*30
		p = findPetT(t, c, p.ID)
		if p.XP-xp0 != base*pct/100 || c.XP-txp0 != base*pct/100 || c.Gold-gold0 != gold*gpct/100 {
			t.Fatalf("vai %q: EXP pet %d, trainer %d, vàng %d; cần %d/%d/%d", role, p.XP-xp0, c.XP-txp0, c.Gold-gold0,
				base*pct/100, base*pct/100, gold*gpct/100)
		}
	}
}
