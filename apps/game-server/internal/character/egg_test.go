package character

import (
	"encoding/json"
	"strings"
	"testing"

	"phimond/server/internal/mail"
)

// P16-S01 — trứng: bắt thú ra trứng Lv1, mỗi trứng 1 ô túi, chỉ ấp ở Ấp Sư Nimu, đội đủ 3 thì không ấp được.

func atHatcher(t *testing.T, e *Engine, c *Character) {
	t.Helper()
	n := e.Data.NPCs["pet_hatch"]
	if n.MapID != "city_pet_room" {
		t.Fatalf("Ấp Sư Nimu phải ở Phòng thú cưng, đang ở %q", n.MapID)
	}
	c.MapID, c.X, c.Y = n.MapID, n.X, n.Y+1
}

func giveEgg(e *Engine, c *Character, species string) *Egg {
	return e.addEgg(c, e.NewPet(c, species, 1), EggCapture)
}

func fillBag(e *Engine, c *Character, free int) {
	for id := range c.Inventory {
		if id != "capture_seal" {
			delete(c.Inventory, id)
		}
	}
	for e.bagUsed(c) > e.bagCapacity(c)-free {
		c.Eggs = c.Eggs[1:]
	}
	for e.bagUsed(c) < e.bagCapacity(c)-free {
		giveEgg(e, c, "species_0001")
	}
}

// captureSure dựng trận mà lần bắt tới chắc trúng con được chọn.
func captureSure(t *testing.T, e *Engine, c *Character) *Battle {
	t.Helper()
	e.Data.Rules.CaptureCap = 1
	c.MapID = "emerald_forest_main_woods"
	c.X, c.Y = e.Data.Maps[c.MapID].SpawnDefault.X, e.Data.Maps[c.MapID].SpawnDefault.Y
	command(t, e, c, "world.encounter", nil)
	for id, s := range e.Data.Species {
		s.CaptureRate = 1
		e.Data.Species[id] = s
	}
	c.Level = 60
	c.Battle.Units[0].Pet.Speed = 99999
	for _, u := range sideUnits(c.Battle, "enemy") {
		u.HP = 1
	}
	return c.Battle
}

func capture(t *testing.T, e *Engine, c *Character) []Event {
	t.Helper()
	return command(t, e, c, "battle.action", map[string]any{"battle_id": c.Battle.ID, "turn": c.Battle.Turn, "choice": "capture"})
}

func TestCaptureGivesLevelOneEggInBag(t *testing.T) {
	e := engine(t)
	c := veteran(e, "eg", "Trứng", 3)
	b := captureSure(t, e, c)
	wild := sideUnits(b, "enemy")[0]
	wild.Pet.Level = 9
	species, gender, name := wild.SpeciesID, wild.Pet.Gender, wild.Pet.Name
	pets, used, gold := len(c.Pets), e.bagUsed(c), c.Gold
	c.Quests["first_capture"] = &QuestState{}
	ev := capture(t, e, c)
	if len(c.Pets) != pets || len(c.Eggs) != 1 {
		t.Fatalf("bắt phải ra trứng: %d linh thú, %d trứng", len(c.Pets), len(c.Eggs))
	}
	g := c.Eggs[0]
	if g.Source != EggCapture || g.Pet.SpeciesID != species || g.Pet.Gender != gender || g.Pet.Name != name {
		t.Fatalf("trứng sai loài/giới tính: %+v %+v", g, g.Pet)
	}
	if g.Pet.Level != 1 || g.Pet.XP != 0 || g.Pet.Appraised || len(g.Pet.Skills) != 0 || len(g.Pet.Grades) != 6 || g.Pet.HP != g.Pet.MaxHP {
		t.Fatalf("trứng phải là Lv1 mới tinh: %+v", g.Pet)
	}
	if got := e.bagUsed(c); got != used+1 {
		t.Fatalf("trứng chiếm 1 ô: %d → %d", used, got)
	}
	if c.Quests["first_capture"].Progress != 1 {
		t.Fatal("bắt ra trứng vẫn tính nhiệm vụ bắt")
	}
	if c.Gold <= gold {
		t.Fatal("thưởng trận vẫn theo cấp quái lúc đánh")
	}
	found := false
	for _, x := range ev {
		found = found || x.Type == "pet_capture"
	}
	if !found {
		t.Fatal("thiếu sự kiện pet_capture")
	}
}

func TestCaptureRewardUsesWildLevelNotEgg(t *testing.T) {
	gain := func(captureIt bool) int {
		e := engine(t)
		c := veteran(e, "rw", "Thưởng", 3)
		b := captureSure(t, e, c)
		sideUnits(b, "enemy")[0].Pet.Level = 30
		g := c.Gold
		if captureIt {
			capture(t, e, c)
		} else {
			command(t, e, c, "battle.action", map[string]any{"battle_id": b.ID, "turn": b.Turn, "choice": "attack"})
		}
		return c.Gold - g
	}
	if a, b := gain(true), gain(false); a != b {
		t.Fatalf("vàng khi bắt %d khác khi hạ %d", a, b)
	}
}

func TestCaptureRefusedWhenBagFull(t *testing.T) {
	e := engine(t)
	c := veteran(e, "bf", "Đầy", 3)
	fillBag(e, c, 0)
	b := captureSure(t, e, c)
	turn, eggs := b.Turn, len(c.Eggs)
	mustRefuse(t, e, c, "battle.action", map[string]any{"battle_id": b.ID, "turn": turn, "choice": "capture"}, "Túi đầy")
	if c.Battle.Turn != turn || len(c.Eggs) != eggs {
		t.Fatal("túi đầy: không mất lượt, không thêm trứng")
	}
	// Kho linh thú đầy không liên quan tới việc bắt nữa.
	c2 := veteran(e, "kf", "Kho", 4)
	fillStorage(e, c2)
	captureSure(t, e, c2)
	capture(t, e, c2)
	if len(c2.Eggs) != 1 {
		t.Fatal("kho đầy vẫn bắt được trứng")
	}
}

func TestCaptureSeveralStopsAtLastSlot(t *testing.T) {
	e := engine(t)
	e.Data.Rules.EncounterWeights = []int{0, 0, 1}
	c := veteran(e, "sv", "Nhiều", 3)
	fillBag(e, c, 1)
	b := captureSure(t, e, c)
	if len(sideUnits(b, "enemy")) != 3 {
		t.Fatal("cần trận 3 quái")
	}
	c.Battle.Units[0].HP, c.Battle.Units[0].MaxHP = 1_000_000, 1_000_000
	n := len(c.Eggs)
	capture(t, e, c)
	if len(c.Eggs) != n+1 {
		t.Fatalf("còn 1 ô: bắt được đúng 1, có %d", len(c.Eggs)-n)
	}
	mustRefuse(t, e, c, "battle.action", map[string]any{"battle_id": c.Battle.ID, "turn": c.Battle.Turn, "choice": "capture"}, "Túi đầy")
}

func TestHatchRules(t *testing.T) {
	e := engine(t)
	c := veteran(e, "ha", "Ấp", 5)
	g := giveEgg(e, c, "species_0022")
	want := *g.Pet
	arg := map[string]any{"egg_id": g.ID}
	mustRefuse(t, e, c, "egg.hatch", arg, "Ấp Sư Nimu")
	atHatcher(t, e, c)
	mustRefuse(t, e, c, "egg.hatch", map[string]any{"egg_id": "nope"}, "Không tìm thấy trứng")
	c.Quests["first_hatch"] = &QuestState{}
	used := e.bagUsed(c)
	command(t, e, c, "egg.hatch", arg)
	if len(c.Eggs) != 0 || len(c.Pets) != 2 || e.bagUsed(c) != used-1 {
		t.Fatalf("ấp: %d trứng, %d linh thú", len(c.Eggs), len(c.Pets))
	}
	p := c.Pets[1]
	if p.ID != want.ID || p.Level != 1 || p.HP != p.MaxHP || p.MP != p.MaxMP {
		t.Fatalf("nở sai: %+v", p)
	}
	for k, v := range want.Grades {
		if p.Grades[k] != v {
			t.Fatal("nở không được rút lại tư chất")
		}
	}
	if got := c.EffectiveParty(); len(got) != 2 || got[1] != p.ID {
		t.Fatalf("con mới nở phải vào đội: %v", got)
	}
	if c.Quests["first_hatch"].Progress != 1 {
		t.Fatal("nhiệm vụ ấp trứng phải tính")
	}
	mustRefuse(t, e, c, "egg.hatch", arg, "Không tìm thấy trứng") // gửi lại lệnh: không nhân đôi
}

// Quà người mới (owner 2026-12-24): nở trứng đầu tiên được bùa Chia EXP và thuốc nhân 2, ít mà đủ hai loại; dùng được ngay.
func TestFirstHatchGift(t *testing.T) {
	e := engine(t)
	c := veteran(e, "gift", "Quà", 5)
	c.Quests["first_hatch"] = &QuestState{Progress: 1}
	standNear(t, e, c, "sq_board")
	share, boost := c.Inventory["exp_share_120"], c.Inventory["exp_boost_x2_60"]
	claim := map[string]any{"quest_id": "first_hatch"}
	command(t, e, c, "quest.claim", claim)
	if c.Inventory["exp_share_120"] != share+2 || c.Inventory["exp_boost_x2_60"] != boost+1 {
		t.Fatalf("thiếu quà: %v", c.Inventory)
	}
	mustRefuse(t, e, c, "quest.claim", claim, "")
	for _, id := range []string{"exp_share_120", "exp_share_120", "exp_boost_x2_60"} {
		command(t, e, c, "item.use", map[string]any{"item_id": id})
	}
	v := e.effectsView(c)
	if len(v) != 2 {
		t.Fatalf("hai loại phải chạy cùng lúc: %v", v)
	}
	for _, f := range v {
		want := int64(4 * 3_600_000)
		if f["kind"] == EffectExpBoost {
			want = 3_600_000
		}
		if got := f["remaining_ms"].(int64); got > want || got < want-5000 {
			t.Fatalf("sai thời lượng: %v", f)
		}
	}
}

func TestHatchNeedsTeamSlot(t *testing.T) {
	e := engine(t)
	c := veteran(e, "tm", "Đội", 5)
	c.Pets = append(c.Pets, e.NewPet(c, "species_0001", 1), e.NewPet(c, "species_0022", 1), e.NewPet(c, "species_0023", 1))
	g := giveEgg(e, c, "species_0022")
	atHatcher(t, e, c)
	if len(c.Party) != 0 || len(c.EffectiveParty()) != 3 {
		t.Fatal("cần tài khoản cũ chưa xếp đội, đội tự lấp đủ 3")
	}
	mustRefuse(t, e, c, "egg.hatch", map[string]any{"egg_id": g.ID}, "Đội đã đủ 3")
	if len(c.Eggs) != 1 {
		t.Fatal("trứng phải còn")
	}
	// Nút Cất bớt = đặt lại đội còn 2 con; đội không được tự đầy lại.
	ids := c.EffectiveParty()
	command(t, e, c, "pet.party_set", map[string]any{"pet_ids": ids[:2]})
	command(t, e, c, "egg.hatch", map[string]any{"egg_id": g.ID})
	if got := c.EffectiveParty(); len(got) != 3 || got[0] != ids[0] || got[1] != ids[1] || got[2] != g.Pet.ID {
		t.Fatalf("đội sau khi ấp: %v", got)
	}
}

func TestHatchNeedsStorage(t *testing.T) {
	e := engine(t)
	c := veteran(e, "st", "Kho", 5)
	fillStorage(e, c)
	c.Party = []string{c.Pets[0].ID}
	g := giveEgg(e, c, "species_0022")
	atHatcher(t, e, c)
	mustRefuse(t, e, c, "egg.hatch", map[string]any{"egg_id": g.ID}, "Kho linh thú đầy (30/30)")
}

func TestEggAppraiseDiscardAndSnapshot(t *testing.T) {
	e := engine(t)
	c := veteran(e, "ap2", "Soi", 5)
	g := giveEgg(e, c, "species_0022")
	view := func() map[string]any {
		b, _ := json.Marshal(e.Snapshot(c))
		var out map[string]any
		json.Unmarshal(b, &out)
		return out["eggs"].([]any)[0].(map[string]any)["pet"].(map[string]any)
	}
	if _, ok := view()["grades"]; ok {
		t.Fatal("chưa giám định: không được lộ tư chất")
	}
	arg := map[string]any{"egg_id": g.ID}
	mustRefuse(t, e, c, "egg.appraise", arg, "Ấp Sư Nimu")
	atHatcher(t, e, c)
	c.Gold = 0
	mustRefuse(t, e, c, "egg.appraise", arg, "Không đủ vàng")
	c.Gold = 100
	command(t, e, c, "egg.appraise", arg)
	if c.Gold != 100-e.Data.Rules.AppraisalCost || !c.Eggs[0].Pet.Appraised {
		t.Fatal("giám định trứng: trừ vàng một lần")
	}
	if _, ok := view()["grades"]; !ok {
		t.Fatal("giám định rồi thì thấy tư chất")
	}
	mustRefuse(t, e, c, "egg.appraise", arg, "đã được giám định")
	command(t, e, c, "egg.discard", arg)
	if len(c.Eggs) != 0 {
		t.Fatal("bỏ trứng")
	}
}

func TestEggsBlockOnlyWhenBagTooFull(t *testing.T) {
	e := engine(t)
	c := veteran(e, "ov", "Tràn", 5)
	fillBag(e, c, 0)
	giveEgg(e, c, "species_0022") // save vượt sức chứa: không mất trứng
	n := len(c.Eggs)
	e.MigrateLegacy(c)
	if len(c.Eggs) != n || e.bagUsed(c) <= e.bagCapacity(c) {
		t.Fatal("túi quá đầy vẫn giữ đủ trứng")
	}
	atHatcher(t, e, c)
	command(t, e, c, "egg.hatch", map[string]any{"egg_id": c.Eggs[0].ID})
	// Đồ thưởng khi túi đầy trứng vào hòm thư, không mất.
	m := mail.NewMemory()
	c.box = m.Begin(c.ID)
	if _, err := e.deliverItems(c, map[string]int{"potion": 1}, mail.KindOverflow, "k", "x"); err != nil {
		t.Fatal(err)
	}
	c.box = nil
	if c.Inventory["potion"] != 0 {
		t.Fatal("túi đầy trứng: đồ phải vào thư")
	}
}

func TestPetChestGivesEgg(t *testing.T) {
	e := engine(t)
	c := veteran(e, "ch", "Rương", 5)
	fillBag(e, c, 1)
	c.Inventory["pet_chest_2"] = 1 // túi vừa khít: mở rương cuối trả lại đúng ô của nó
	if e.bagUsed(c) != e.bagCapacity(c) {
		t.Fatal("cần túi đầy")
	}
	command(t, e, c, "item.use", map[string]any{"item_id": "pet_chest_2"})
	last := c.Eggs[len(c.Eggs)-1]
	if last.Source != EggChest || last.Pet.Star != 2 || last.Pet.Level != 1 || c.Inventory["pet_chest_2"] != 0 {
		t.Fatalf("rương ra trứng 2★: %+v", last)
	}
	c.Eggs = c.Eggs[1:]
	c.Inventory["pet_chest_2"] = 2 // còn rương thứ hai giữ ô: không đủ chỗ cho trứng
	if _, err := e.Apply(c, "item.use", json.RawMessage(`{"item_id":"pet_chest_2"}`)); err == nil || !strings.Contains(err.Error(), "Túi đầy") {
		t.Fatalf("túi đầy: %v", err)
	}
	if c.Inventory["pet_chest_2"] != 2 {
		t.Fatal("không mất rương")
	}
}

func TestEggPetIsNotUsableAsPet(t *testing.T) {
	e := engine(t)
	c := veteran(e, "nu", "Chưa nở", 5)
	g := giveEgg(e, c, "species_0022")
	for _, op := range []string{"pet.activate", "pet.release"} {
		if err := applyErr(e, c, op, map[string]any{"pet_id": g.Pet.ID}); err == nil {
			t.Fatalf("%s không được nhận trứng", op)
		}
	}
	if err := applyErr(e, c, "pet.party_set", map[string]any{"pet_ids": []string{c.Pets[0].ID, g.Pet.ID}}); err == nil {
		t.Fatal("trứng không vào đội được")
	}
	var back Character
	b, _ := json.Marshal(c)
	if err := json.Unmarshal(b, &back); err != nil || len(back.Eggs) != 1 || back.Eggs[0].Pet.ID != g.Pet.ID {
		t.Fatalf("lưu/nạp trứng: %v", err)
	}
}
