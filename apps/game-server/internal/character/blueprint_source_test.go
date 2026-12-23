package character

import (
	"strings"
	"testing"

	"phimond/server/internal/battle"
	"phimond/server/internal/content"
)

// P20-S03: bản vẽ rơi ngẫu nhiên theo sao của map, không theo loài quái.
func TestBlueprintDropIsRandomWithinMapStar(t *testing.T) {
	e := engine(t)
	c := veteran(e, "drop", "Drop", 11)
	c.MapID = "desert_entrance"
	b := &Battle{RNG: RNG{77}}
	foe := &battle.Unit{HP: 0, SpeciesID: "species_0002", Pet: e.newPet(c, "species_0002", 15, uniformGrades("B"))}
	seen, total, n := map[string]int{}, 0, 200_000
	for i := 0; i < n; i++ {
		got, _ := e.rollDrops(c, b, []*battle.Unit{foe})
		for id, k := range got {
			if strings.HasPrefix(id, "bp_") {
				seen[id] += k
				total += k
				if it := e.Data.Items[id]; it.Ref.Star != 1 {
					t.Fatalf("map cơ bản rơi %s %d★", id, it.Ref.Star)
				}
			}
		}
	}
	if len(seen) != 50 {
		t.Fatalf("phải ra đủ 50 loài 1★, được %d", len(seen))
	}
	if rate := float64(total) / float64(n); rate < 0.014 || rate > 0.016 {
		t.Fatalf("tỉ lệ %.4f, muốn ~0,015", rate)
	}
	for id, k := range seen {
		if k < 25 || k > 105 { // trung bình 60
			t.Fatalf("%s lệch phân bố đều: %d", id, k)
		}
	}
	foe.HP = 1 // quái bị bắt hoặc còn sống không rơi
	for i := 0; i < 2000; i++ {
		if got, _ := e.rollDrops(c, b, []*battle.Unit{foe}); got != nil {
			t.Fatal("quái chưa bị hạ không được rơi")
		}
	}
}

// P20-S05: chơi trọn chuỗi Lv20 cho cả ba nhánh khởi đầu: Aven → Haru → học → dung hợp ra 2★ của nhánh.
func TestHaruQuestGivesBranchBlueprintAndFirstStarUp(t *testing.T) {
	for starter, want := range map[string]string{"species_0021": "species_0029", "species_0109": "species_0117", "species_0071": "species_0080"} {
		e := engine(t)
		c := e.NewCharacter("q", "Quest", 5)
		first := e.GiveStarter(c, starter, 20)
		mate := e.newPet(c, "species_0074", 20, uniformGrades("B"))
		c.Pets = append(c.Pets, mate)
		c.Quests["report_tessa"] = &QuestState{Progress: 1, Claimed: true}
		standNear(t, e, c, "desert_aven")
		c.Level = 19
		if err := applyErr(e, c, "quest.accept", map[string]any{"quest_id": "haru_blueprint"}); err == nil || !strings.Contains(err.Error(), "cấp 20") {
			t.Fatalf("cấp 19 chưa được nhận: %v", err)
		}
		c.Level = 20
		command(t, e, c, "quest.accept", map[string]any{"quest_id": "haru_blueprint"})
		standNear(t, e, c, "pet_master")
		if err := applyErr(e, c, "quest.accept", map[string]any{"quest_id": "next_generation"}); err == nil {
			t.Fatal("Rễ và cành phải chờ xong nhiệm vụ bản vẽ")
		}
		command(t, e, c, "npc.interact", map[string]any{"npc_id": "pet_master"})
		command(t, e, c, "quest.claim", map[string]any{"quest_id": "haru_blueprint"})
		if c.Inventory["bp_"+want] != 1 {
			t.Fatalf("%s phải nhận bp_%s, túi: %v", starter, want, c.Inventory)
		}
		if err := applyErr(e, c, "quest.claim", map[string]any{"quest_id": "haru_blueprint"}); err == nil {
			t.Fatal("chỉ nhận thưởng một lần")
		}
		command(t, e, c, "quest.accept", map[string]any{"quest_id": "next_generation"})
		command(t, e, c, "item.use", map[string]any{"item_id": "bp_" + want})
		command(t, e, c, "breeding.synthesize", map[string]any{"parent_a": first.ID, "parent_b": mate.ID, "target_species": want})
		if q := c.Quests["next_generation"]; q.Progress != 1 {
			t.Fatal("dung hợp ra 2★ phải xong Rễ và cành")
		}
		command(t, e, c, "quest.claim", map[string]any{"quest_id": "next_generation"})
		// "Cành Non": ấp trước hay sau khi nhận nhiệm vụ đều xong.
		hatchFirst := starter == "species_0021"
		if !hatchFirst {
			command(t, e, c, "quest.accept", map[string]any{"quest_id": "second_generation"})
		}
		standNear(t, e, c, "pet_hatch")
		command(t, e, c, "egg.hatch", map[string]any{"egg_id": c.Eggs[len(c.Eggs)-1].ID})
		standNear(t, e, c, "pet_master")
		if hatchFirst {
			command(t, e, c, "quest.accept", map[string]any{"quest_id": "second_generation"})
		}
		command(t, e, c, "quest.claim", map[string]any{"quest_id": "second_generation"})
	}
}

func TestGiftBlueprintPrefersUnlearned(t *testing.T) {
	e := engine(t)
	c := e.NewCharacter("g", "Gift", 3)
	e.GiveStarter(c, "species_0021", 1)
	star := func(id string) content.Species { return e.Data.Species[e.Data.Items[id].Ref.SpeciesID] }
	// Đã học loài của nhánh: đổi sang loài cùng tộc chưa học.
	c.Blueprints = []string{"species_0029"}
	for i := 0; i < 50; i++ {
		id := e.giftBlueprint(c, content.BlueprintGift{Star: 2, By: "starter"})
		if s := star(id); s.ID == "species_0029" || s.Race != "plant" || s.Star != 2 {
			t.Fatalf("muốn thực vật 2★ chưa học, được %s", s.Name)
		}
	}
	// Ngẫu nhiên: không bao giờ ra loài đã học khi vẫn còn loài chưa học.
	c.Blueprints = nil
	for _, id := range e.Data.Blueprints(3)[1:] {
		c.Blueprints = append(c.Blueprints, e.Data.Items[id].Ref.SpeciesID)
	}
	if got, want := e.giftBlueprint(c, content.BlueprintGift{Star: 3, By: "random"}), e.Data.Blueprints(3)[0]; got != want {
		t.Fatalf("chỉ còn %s chưa học, được %s", want, got)
	}
	// Không rõ nhánh (nhân vật rất cũ): vẫn có bản vẽ 2★.
	c.Starter = ""
	if s := star(e.giftBlueprint(c, content.BlueprintGift{Star: 2, By: "starter"})); s.Star != 2 {
		t.Fatal("không rõ nhánh vẫn phải tặng 2★")
	}
}

func TestMigrateRecipesKeepsRightsAndFindsStarter(t *testing.T) {
	e := engine(t)
	c := veteran(e, "old", "Old", 8)
	c.Starter, c.Recipes = "", []string{"snail_refinement", "grove_guardian", "guardian_refinement"}
	c.Pets[0].Retired = true // đã thả hoặc đã dung hợp vẫn suy ra được
	if !e.MigrateLegacy(c) || c.Starter != "species_0071" || len(c.Recipes) != 0 {
		t.Fatalf("migrate: starter %q, recipes %v", c.Starter, c.Recipes)
	}
	if len(c.Blueprints) != 2 || !c.KnowsBlueprint("species_0111") || !c.KnowsBlueprint("species_0028") {
		t.Fatalf("quyền cũ: %v", c.Blueprints)
	}
	if e.MigrateLegacy(c) {
		t.Fatal("migrate phải idempotent")
	}
}
