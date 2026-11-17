package character

import (
	"phimond/server/internal/content"
	"phimond/server/internal/mail"
	"testing"
	"time"
)

type clock struct{ t time.Time }

func (k *clock) now() time.Time      { return k.t }
func (k *clock) add(d time.Duration) { k.t = k.t.Add(d) }
func withClock(e *Engine) *clock {
	k := &clock{t: time.UnixMilli(1_800_000_000_000)}
	e.Now = k.now
	return k
}
func remaining(c *Character, kind string, mult int, now int64) int64 {
	for _, t := range c.Effects {
		if t.Kind == kind && t.Multiplier == mult {
			return t.remainingAt(now)
		}
	}
	return -1
}

// winOne: thắng một trận 1 quái cấp lv ở Bìa Rừng; trả XP base.
func winOne(t *testing.T, e *Engine, c *Character, lv int) int {
	t.Helper()
	c.MapID = "emerald_forest_main_woods"
	command(t, e, c, "world.encounter", nil)
	foes := sideUnits(c.Battle, "enemy")
	foes[0].Pet.Level = lv
	forceStat(e, c.Battle.Units[0], "atk", 99999)
	for i := 0; c.Battle != nil && i < 30; i++ {
		command(t, e, c, "battle.action", map[string]any{"battle_id": c.Battle.ID, "turn": c.Battle.Turn, "choice": "attack", "target_id": foes[0].ID})
	}
	if c.Battle != nil || c.History[len(c.History)-1].Result != "win" {
		t.Fatal("trận chưa thắng")
	}
	return e.Data.Rules.BattleXP * lv
}

func partyOf3(e *Engine, c *Character) (*Character, []string) {
	b := e.NewPet(c, "species_0022", 1)
	d := e.NewPet(c, "species_0023", 1)
	c.Pets = append(c.Pets, b, d)
	c.Party = []string{c.Pets[0].ID, b.ID, d.ID}
	return c, c.Party
}

func petByID(c *Character, id string) int {
	for _, p := range c.Pets {
		if p.ID == id {
			return p.Level*1000000 + p.XP
		}
	}
	return -1
}

func TestExpShareGivesBenchFullExp(t *testing.T) {
	e := engine(t)
	withClock(e)
	c := veteran(e, "share", "Share", 21)
	partyOf3(e, c)
	c.Inventory["exp_share_30"] = 1
	before := []int{petByID(c, c.Party[1]), petByID(c, c.Party[2])}
	// Không có item: dự bị không nhận EXP.
	winOne(t, e, c, 2)
	if petByID(c, c.Party[1]) != before[0] || petByID(c, c.Party[2]) != before[1] {
		t.Fatal("không có chia EXP thì dự bị không nhận EXP")
	}
	command(t, e, c, "item.use", map[string]any{"item_id": "exp_share_30"})
	if c.Inventory["exp_share_30"] != 0 || len(c.Effects) != 1 {
		t.Fatal("dùng chia EXP phải tiêu item và bật hiệu ứng")
	}
	xp := winOne(t, e, c, 2)
	for i, id := range c.Party[1:] {
		for _, p := range c.Pets {
			if p.ID == id && p.Level == 1 && p.XP != xp {
				t.Fatalf("dự bị %d phải nhận đủ %d EXP, có %d", i, xp, p.XP)
			}
		}
		if petByID(c, id) == before[i] {
			t.Fatal("dự bị phải nhận EXP")
		}
	}
}

func TestBoostDoesNotStackAndPausesLower(t *testing.T) {
	e := engine(t)
	k := withClock(e)
	c := veteran(e, "boost", "Boost", 22)
	c.Inventory["exp_boost_x2_60"] = 1
	c.Inventory["exp_boost_x3_60"] = 1
	command(t, e, c, "item.use", map[string]any{"item_id": "exp_boost_x2_60"})
	k.add(10 * time.Minute)
	command(t, e, c, "item.use", map[string]any{"item_id": "exp_boost_x3_60"})
	k.add(20 * time.Minute)
	now := k.t.UnixMilli()
	if r := remaining(c, EffectExpBoost, 2, now); r != 50*60_000 {
		t.Fatalf("nhân 2 phải đứng yên khi nhân 3 chạy: còn %d ms", r)
	}
	if r := remaining(c, EffectExpBoost, 3, now); r != 40*60_000 {
		t.Fatalf("nhân 3 còn %d ms", r)
	}
	p := c.Pets[0]
	lv, xp0 := p.Level, p.XP
	gained := winOne(t, e, c, 1)
	p = c.Pets[0]
	if p.Level == lv && p.XP-xp0 != gained*3 {
		t.Fatalf("phải nhân 3 (không phải 5/6): +%d, base %d", p.XP-xp0, gained)
	}
}

func TestEffectClockOnlyRunsOnline(t *testing.T) {
	e := engine(t)
	k := withClock(e)
	m := mail.NewMemory()
	c := veteran(e, "clock", "Clock", 23)
	c.Inventory["exp_share_30"] = 1
	applyBox(e, m, c, "item.use", map[string]any{"item_id": "exp_share_30"})
	k.add(5 * time.Minute)
	applyBox(e, m, c, "sys.effects_pause", nil)
	k.add(3 * time.Hour) // offline
	applyBox(e, m, c, "sys.effects_resume", nil)
	k.add(5 * time.Minute)
	if r := remaining(c, EffectExpShare, 0, k.t.UnixMilli()); r != 20*60_000 {
		t.Fatalf("offline không trừ giờ: còn %d phút", r/60_000)
	}
	// Server sập: không pause; lần resume sau chỉ trừ tới last_seen + 60 s.
	applyBox(e, m, c, "pet.activate", map[string]any{"pet_id": c.Pets[0].ID}) // last_seen = bây giờ
	k.add(2 * time.Hour)
	applyBox(e, m, c, "sys.effects_resume", nil)
	if r := remaining(c, EffectExpShare, 0, k.t.UnixMilli()); r != 19*60_000 {
		t.Fatalf("sập server chỉ trừ thêm 60 s: còn %d ms", r)
	}
	// Hết giờ: hiệu ứng bị xóa khi tới lúc tính.
	k.add(20 * time.Minute)
	applyBox(e, m, c, "sys.effects_pause", nil)
	if len(c.Effects) != 0 {
		t.Fatal("hiệu ứng hết giờ phải bị xóa")
	}
}

func TestEffectCapAndBattleStartLock(t *testing.T) {
	e := engine(t)
	k := withClock(e)
	c := veteran(e, "cap", "Cap", 24)
	partyOf3(e, c)
	c.Inventory["exp_share_120"] = 6
	for i := 0; i < 5; i++ {
		command(t, e, c, "item.use", map[string]any{"item_id": "exp_share_120"})
	}
	if err := applyErr(e, c, "item.use", map[string]any{"item_id": "exp_share_120"}); err == nil || c.Inventory["exp_share_120"] != 1 {
		t.Fatal("vượt trần 600 phút phải từ chối và không mất item")
	}
	c.Effects = []TimedEffect{{Kind: EffectExpShare, RemainingMS: 60_000, RunningSinceMS: k.t.UnixMilli()}}
	c.MapID = "emerald_forest_main_woods"
	command(t, e, c, "world.encounter", nil)
	k.add(2 * time.Minute) // hết giờ giữa trận
	foes := sideUnits(c.Battle, "enemy")
	forceStat(e, c.Battle.Units[0], "atk", 99999)
	bench := petByID(c, c.Party[1])
	for i := 0; c.Battle != nil && i < 30; i++ {
		command(t, e, c, "battle.action", map[string]any{"battle_id": c.Battle.ID, "turn": c.Battle.Turn, "choice": "attack", "target_id": foes[0].ID})
	}
	if petByID(c, c.Party[1]) == bench {
		t.Fatal("trận bắt đầu khi còn hiệu ứng vẫn chia EXP")
	}
	if len(c.Effects) != 0 {
		t.Fatal("sau trận, hiệu ứng hết giờ bị dọn")
	}
}

func TestCrystalShopAndBagExpansion(t *testing.T) {
	e := engine(t)
	withClock(e)
	c := veteran(e, "crys", "Crys", 25)
	if err := applyErr(e, c, "shop.buy", map[string]any{"npc_id": "crystal", "item_id": "bag_slots_8", "quantity": 1}); err == nil {
		t.Fatal("không đủ Tinh Thạch phải từ chối")
	}
	c.Crystals = 100
	command(t, e, c, "shop.buy", map[string]any{"npc_id": "crystal", "item_id": "bag_slots_8", "quantity": 2})
	if c.Crystals != 20 || c.Inventory["bag_slots_8"] != 2 {
		t.Fatalf("mua quầy Tinh Thạch sai: %d", c.Crystals)
	}
	if err := applyErr(e, c, "shop.buy", map[string]any{"npc_id": "crystal", "item_id": "potion", "quantity": 1}); err == nil {
		t.Fatal("quầy Tinh Thạch không bán thuốc")
	}
	command(t, e, c, "item.use", map[string]any{"item_id": "bag_slots_8"})
	if e.bagCapacity(c) != 56 {
		t.Fatalf("túi phải lên 56 ô: %d", e.bagCapacity(c))
	}
	c.BagSlots = 96
	if err := applyErr(e, c, "item.use", map[string]any{"item_id": "bag_slots_8"}); err == nil || c.Inventory["bag_slots_8"] != 1 {
		t.Fatal("túi tối đa: từ chối, không mất item")
	}
	standNear(t, e, c, "pet_shop")
	if err := applyErr(e, c, "item.sell", map[string]any{"item_id": "bag_slots_8", "quantity": 1}); err == nil {
		t.Fatal("đồ khóa không bán được")
	}
}

func TestDropsDeterministicAndOverflow(t *testing.T) {
	e := engine(t)
	withClock(e)
	e.Data.Items["bp_test"] = content.Item{ID: "bp_test", Name: "Blueprint", Kind: "blueprint", StackLimit: 99, Rarity: 1, Binding: content.BindingTradable, Sources: []string{"drop"}}
	e.Data.Drops = content.Drops{Tables: map[string]content.DropTable{"t": {Entries: []content.DropEntry{{Item: "bp_test", ChancePPM: 1_000_000, Qty: [2]int{1, 1}}}}},
		Maps: map[string][]string{"emerald_forest_main_woods": {"t"}}}
	m := mail.NewMemory()
	run := func(seed uint64, full bool) (*Character, []Event) {
		c := veteran(e, "drop", "Drop", seed)
		if full {
			c.BagSlots = 1
			c.Inventory = map[string]int{"potion": 99}
		}
		c.MapID = "emerald_forest_main_woods"
		applyBox(e, m, c, "world.encounter", nil)
		foes := sideUnits(c.Battle, "enemy")
		forceStat(e, c.Battle.Units[0], "atk", 99999)
		var ev []Event
		for i := 0; c.Battle != nil && i < 30; i++ {
			var err error
			if ev, err = applyBox(e, m, c, "battle.action", map[string]any{"battle_id": c.Battle.ID, "turn": c.Battle.Turn, "choice": "attack", "target_id": foes[0].ID}); err != nil {
				t.Fatal(err)
			}
		}
		return c, ev
	}
	c, _ := run(31, false)
	if c.Inventory["bp_test"] != 1 {
		t.Fatal("tỉ lệ 100% phải rơi")
	}
	c, _ = run(32, true)
	rows := open(m, c.ID)
	if c.Inventory["bp_test"] != 0 || len(rows) != 1 || rows[0].Kind != mail.KindOverflow || rows[0].Attach.Items["bp_test"] != 1 {
		t.Fatalf("túi đầy: đồ rơi vào thư overflow, được %+v", rows)
	}
	// Thua/chạy không rơi: thử bỏ chạy.
	c = veteran(e, "flee", "Flee", 33)
	c.MapID = "emerald_forest_main_woods"
	command(t, e, c, "world.encounter", nil)
	for c.Battle != nil {
		if _, err := e.Apply(c, "battle.action", mustJSON(map[string]any{"battle_id": c.Battle.ID, "turn": c.Battle.Turn, "choice": "flee"})); err != nil {
			t.Fatal(err)
		}
	}
	if c.Inventory["bp_test"] != 0 && c.History[len(c.History)-1].Result != "win" {
		t.Fatal("bỏ chạy không rơi")
	}
}

func TestDropValidatorRejectsForbidden(t *testing.T) {
	for name, it := range map[string]content.Item{
		"bản vẽ 5★": {ID: "bp5", Name: "x", Kind: "blueprint", StackLimit: 99, Rarity: 5, Binding: content.BindingBound, Sources: []string{"drop"}, Ref: &content.ItemRef{SpeciesID: "species_0071", Star: 5}},
		"thuốc":     {ID: "bp5", Name: "x", Kind: "heal", StackLimit: 99, Rarity: 1, Binding: content.BindingTradable, Sources: []string{"drop"}},
	} {
		c, err := content.Load("../../../../data")
		if err != nil {
			t.Fatal(err)
		}
		c.Items["bp5"] = it
		c.Drops = content.Drops{Tables: map[string]content.DropTable{"t": {Entries: []content.DropEntry{{Item: "bp5", ChancePPM: 1, Qty: [2]int{1, 1}}}}}}
		if c.Validate() == nil {
			t.Fatalf("%s trong bảng rơi phải bị chặn", name)
		}
	}
}
