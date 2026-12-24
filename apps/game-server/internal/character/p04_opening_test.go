package character

import (
	"encoding/json"
	"slices"
	"strings"
	"testing"

	"phimond/server/internal/battle"
	"phimond/server/internal/content"
)

// Nhận "Rễ và cành" với từng linh thú khởi đầu: có ngay một con 1★ Lv 20 và ghép được liền với con khởi đầu.
func TestFirstFusionPartnerWorksForEveryStarter(t *testing.T) {
	for _, starter := range []string{"species_0021", "species_0109", "species_0071"} {
		e := engine(t)
		c := e.NewCharacter("a", "Doi", 7)
		c.Level = 20
		first := e.GiveStarter(c, starter, 20)
		c.Party = []string{first.ID}
		c.Quests["haru_blueprint"] = &QuestState{Progress: 1, Claimed: true}
		target := e.Data.Rules.StarterBranches[starter][2]
		c.Blueprints = []string{target}
		cost := e.Data.Rules.Fusion.Cost(2, false)
		c.Gold, c.Inventory[cost.Soul] = cost.Gold, 1
		h := e.Data.NPCs["pet_master"]
		c.MapID, c.X, c.Y = h.MapID, h.X, h.Y+1
		command(t, e, c, "quest.accept", map[string]any{"quest_id": "next_generation"})
		if len(c.Pets) != 2 {
			t.Fatalf("%s: có %d linh thú, cần 2", starter, len(c.Pets))
		}
		gift := c.Pets[1]
		if gift.Level != 20 || gift.Star != 1 || !gift.Appraised || len(gift.Skills) == 0 || gift.HP != gift.MaxHP {
			t.Fatalf("%s: linh thú tặng sai: %+v", starter, gift)
		}
		if c.ActivePetID != first.ID || !slices.Contains(c.Party, gift.ID) {
			t.Fatalf("%s: con khởi đầu phải vẫn ra trận, con tặng vào đội", starter)
		}
		command(t, e, c, "breeding.synthesize", map[string]any{"parent_a": first.ID, "parent_b": gift.ID, "target_species": target})
		if q := c.Quests["next_generation"]; q.Progress != 1 || len(c.Eggs) != 1 || c.Eggs[0].Pet.SpeciesID != target {
			t.Fatalf("%s: ghép xong phải có trứng %s và xong nhiệm vụ", starter, target)
		}
		if _, err := e.Apply(c, "quest.accept", mustJSON(map[string]any{"quest_id": "next_generation"})); err == nil {
			t.Fatal("nhận lại nhiệm vụ để lấy thêm linh thú")
		}
	}
}

func TestFirstFusionPartnerStorageAndLegacy(t *testing.T) {
	e := engine(t)
	c := e.NewCharacter("a", "Doi", 7)
	c.Level = 20
	e.GiveStarter(c, "species_0071", 20)
	c.Quests["haru_blueprint"] = &QuestState{Progress: 1, Claimed: true}
	h := e.Data.NPCs["pet_master"]
	c.MapID, c.X, c.Y = h.MapID, h.X, h.Y+1
	for petsStored(c) < e.petCapacity(c) {
		c.Pets = append(c.Pets, e.NewPet(c, "species_0022", 1))
	}
	n := len(c.Pets)
	if _, err := e.Apply(c, "quest.accept", mustJSON(map[string]any{"quest_id": "next_generation"})); err == nil {
		t.Fatal("kho đầy phải từ chối, không làm mất linh thú tặng")
	}
	if c.Quests["next_generation"] != nil || len(c.Pets) != n {
		t.Fatal("bị từ chối thì chưa được nhận nhiệm vụ")
	}
	// Nhân vật cũ không rõ pet khởi đầu: theo tộc của bản vẽ 2★ đã học.
	c.Pets, c.Starter, c.Blueprints = c.Pets[:1], "", []string{"species_0117"}
	command(t, e, c, "quest.accept", map[string]any{"quest_id": "next_generation"})
	if got := c.Pets[len(c.Pets)-1].SpeciesID; got != "species_0110" {
		t.Fatalf("tặng %s, cần bạn ghép tộc Côn trùng", got)
	}
}

func TestPetGiftDataValidated(t *testing.T) {
	for name, breakIt := range map[string]func(*content.Catalog){
		"thiếu nhánh": func(c *content.Catalog) { delete(c.Rules.StarterPartners, "species_0021") },
		"sai tộc": func(c *content.Catalog) {
			c.Rules.StarterPartners["species_0021"] = content.StarterPartner{Species: "species_0110"}
		},
		"kỹ năng lạ": func(c *content.Catalog) {
			c.Rules.StarterPartners["species_0021"] = content.StarterPartner{Species: "species_0022", Skills: []string{"pierce"}}
		},
		"cấp thấp": func(c *content.Catalog) {
			q := c.Quests["next_generation"]
			q.GiftPet = &content.PetGift{Level: 5}
			c.Quests["next_generation"] = q
		},
	} {
		e := engine(t)
		breakIt(e.Data)
		if e.Data.Validate() == nil {
			t.Errorf("%s: phải bị từ chối", name)
		}
	}
}

// Hồi máu và khiên của quái đi đàn giảm cùng tỉ lệ HP; linh thú người chơi và quái gác giữ nguyên.
func TestWildSupportScalesWithPack(t *testing.T) {
	for _, tc := range []struct {
		power float64
		raw   int
		want  int
	}{{0, 58, 58}, {0.33, 58, 19}, {0.6, 58, 35}, {1, 58, 58}, {1.3, 58, 58}, {0.01, 5, 1}, {0.33, 0, 0}} {
		if got := supportScale(&battle.Unit{Power: tc.power}, tc.raw); got != tc.want {
			t.Errorf("power %v: %d, cần %d", tc.power, got, tc.want)
		}
	}
	if supportScale(nil, 7) != 7 {
		t.Error("hồi theo nhịp không có nguồn phải giữ nguyên (đã giảm lúc đặt)")
	}
}

// % hiện cho người chơi phải đúng bằng tỉ lệ lệnh bắt dùng, và đổi theo máu.
func TestCaptureOddsShownMatchRule(t *testing.T) {
	e := engine(t)
	c := e.NewCharacter("a", "Bat", 3)
	c.Quests["first_battle"] = &QuestState{Progress: 1, Claimed: true}
	e.GiveStarter(c, "species_0071", 1)
	for _, w := range e.Data.Maps["emerald_forest_main_woods"].WildSpawns {
		c.MapID, c.X, c.Y = "emerald_forest_main_woods", w.X, w.Y
		if _, err := e.Apply(c, "world.encounter", mustJSON(map[string]any{"spawn_id": w.ID})); err == nil && c.Battle != nil {
			break
		}
	}
	if c.Battle == nil {
		t.Fatal("không gặp quái")
	}
	c.Inventory["capture_seal"] = 1
	foe := sideUnits(c.Battle, "enemy")[0]
	read := func() int {
		var v struct {
			Battle struct {
				Odds map[string]map[string]int `json:"capture_odds"`
			} `json:"battle"`
		}
		b, _ := json.Marshal(e.Snapshot(c))
		if err := json.Unmarshal(b, &v); err != nil {
			t.Fatal(err)
		}
		return v.Battle.Odds[foe.ID]["capture_seal"]
	}
	seal := e.Data.Items["capture_seal"]
	full := read()
	if want := int(100 * e.captureOdds(c, foe, seal)); full != want || full <= 0 {
		t.Fatalf("hiện %d%%, luật %d%%", full, want)
	}
	foe.HP = foe.MaxHP / 5
	if low := read(); low <= full {
		t.Fatalf("yếu đi mà tỉ lệ không tăng: %d → %d", full, low)
	}
	c.Inventory["capture_seal"] = 0
	if read() != 0 {
		t.Fatal("hết phù thì không hiện tỉ lệ")
	}
}

// NPC nói theo việc đang làm; người được nhờ gặp có câu riêng; việc xong rồi thì nhắc lại xen kẽ lời chào.
func TestNPCSpeaksAboutYourQuest(t *testing.T) {
	e := engine(t)
	c := e.NewCharacter("a", "Noi", 3)
	talk := func(id string) string {
		n := e.Data.NPCs[id]
		c.MapID, c.X, c.Y = n.MapID, n.X, n.Y+1
		return command(t, e, c, "npc.interact", map[string]any{"npc_id": id})[0].Message
	}
	has := func(got, want string) {
		t.Helper()
		if want == "" || !strings.HasSuffix(got, ": "+want) {
			t.Fatalf("nói %q, cần %q", got, want)
		}
	}
	q := e.Data.Quests
	c.Quests["first_battle"] = &QuestState{}
	has(talk("forest_guide"), q["first_battle"].Say.Active)
	c.Quests["first_battle"].Progress = 1
	has(talk("forest_guide"), q["first_battle"].Say.Done)
	c.Quests["first_battle"].Claimed = true
	c.Quests["meet_rowan"] = &QuestState{}
	has(talk("bia_skill"), q["meet_rowan"].Say.Met)
	c.Quests["meet_rowan"].Claimed = true
	seen := map[string]bool{}
	for range 4 {
		seen[talk("forest_guide")] = true
	}
	if !seen[e.Data.NPCs["forest_guide"].Name+": "+q["meet_rowan"].Say.After] || len(seen) < 2 {
		t.Fatalf("xong việc phải nhắc việc gần nhất, xen lời chào: %v", seen)
	}
	c.Quests["first_steps"] = &QuestState{Progress: 1}
	has(talk("sau_guard"), q["first_steps"].Say.Met)
}
