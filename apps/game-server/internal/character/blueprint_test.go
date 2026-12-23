package character

import (
	"encoding/json"
	"strings"
	"testing"

	"phimond/server/internal/content"
)

// P20-S01: học bản vẽ. D01: quyền thuộc nhân vật; D02: học trùng bị từ chối, không mất bản vẽ.

func TestLearnBlueprintConsumesOneAndPersists(t *testing.T) {
	e := engine(t)
	c := veteran(e, "bp", "Bp", 1)
	c.Inventory["bp_species_0029"] = 2
	ev := command(t, e, c, "item.use", map[string]any{"item_id": "bp_species_0029"})
	if c.Inventory["bp_species_0029"] != 1 || !c.KnowsBlueprint("species_0029") {
		t.Fatalf("học xong phải mất đúng một bản và có quyền: còn %d, %v", c.Inventory["bp_species_0029"], c.Blueprints)
	}
	learned := false
	for _, x := range ev {
		learned = learned || (x.Type == "recipe_learn" && strings.Contains(x.Message, "Trúc Linh"))
	}
	if !learned {
		t.Fatalf("thiếu sự kiện recipe_learn có tên loài: %+v", ev)
	}
	// Lưu rồi nạp lại: quyền còn nguyên, và client thấy được trong snapshot.
	b, err := json.Marshal(c)
	if err != nil {
		t.Fatal(err)
	}
	var back Character
	if err := json.Unmarshal(b, &back); err != nil || !back.KnowsBlueprint("species_0029") {
		t.Fatalf("mất quyền sau khi nạp lại: %v", err)
	}
	if got, _ := e.Snapshot(c)["blueprints"].([]any); len(got) != 1 || got[0] != "species_0029" {
		t.Fatalf("snapshot thiếu blueprints: %v", got)
	}
}

func TestLearnBlueprintDuplicateKeepsItem(t *testing.T) {
	e := engine(t)
	c := veteran(e, "bp", "Bp", 2)
	c.Inventory["bp_species_0029"] = 2
	command(t, e, c, "item.use", map[string]any{"item_id": "bp_species_0029"})
	err := applyErr(e, c, "item.use", map[string]any{"item_id": "bp_species_0029"})
	if err == nil || !strings.Contains(err.Error(), "đã biết") {
		t.Fatalf("học trùng phải báo đã biết, được %v", err)
	}
	if c.Inventory["bp_species_0029"] != 1 || len(c.Blueprints) != 1 {
		t.Fatalf("học trùng không được mất bản vẽ: còn %d, %v", c.Inventory["bp_species_0029"], c.Blueprints)
	}
}

func TestLearnBlueprintNeedsItemAndIsPerCharacter(t *testing.T) {
	e := engine(t)
	a, b := veteran(e, "slot-a", "A", 3), veteran(e, "slot-b", "B", 4)
	if err := applyErr(e, a, "item.use", map[string]any{"item_id": "bp_species_0029"}); err == nil || a.KnowsBlueprint("species_0029") {
		t.Fatal("không có bản vẽ thì không học được")
	}
	a.Inventory["bp_species_0029"] = 1
	command(t, e, a, "item.use", map[string]any{"item_id": "bp_species_0029"})
	if b.KnowsBlueprint("species_0029") {
		t.Fatal("quyền công thức là của từng nhân vật")
	}
	if _, left := a.Inventory["bp_species_0029"]; left {
		t.Fatal("dùng bản cuối phải trống ô túi")
	}
}

func TestEveryBlueprintIsLearnable(t *testing.T) {
	e := engine(t)
	c := veteran(e, "bp", "Bp", 5)
	n := 0
	for id, it := range e.Data.Items {
		if it.Kind != "blueprint" {
			continue
		}
		c.Inventory[id] = 1
		command(t, e, c, "item.use", map[string]any{"item_id": id})
		if !c.KnowsBlueprint(it.Ref.SpeciesID) {
			t.Fatalf("%s: học không ghi quyền", id)
		}
		n++
	}
	if n != 160 {
		t.Fatalf("phải học được 160 bản vẽ, được %d", n)
	}
}

func TestLearnBlueprintUnknownSpeciesKeepsItem(t *testing.T) {
	e := engine(t)
	c := veteran(e, "bp", "Bp", 6)
	e.Data.Items["bp_ghost"] = content.Item{ID: "bp_ghost", Name: "Ghost", Kind: "blueprint", Use: &content.ItemUse{Contexts: []string{"field"}, Effect: content.ItemEffect{Type: "learn_blueprint"}}}
	c.Inventory["bp_ghost"] = 1
	if err := applyErr(e, c, "item.use", map[string]any{"item_id": "bp_ghost"}); err == nil || c.Inventory["bp_ghost"] != 1 || len(c.Blueprints) != 0 {
		t.Fatal("bản vẽ hỏng phải bị từ chối và không mất")
	}
}

// D35: cách học 30 vàng cũ tắt khi có bản vẽ.
func TestGoldRecipeLearningRemoved(t *testing.T) {
	e := engine(t)
	c := veteran(e, "bp", "Bp", 7)
	c.Gold = 500
	atService(e, c)
	if err := applyErr(e, c, "recipe.learn", map[string]any{"recipe_id": "grove_guardian"}); err == nil || c.Gold != 500 || len(c.Recipes) != 0 {
		t.Fatal("recipe.learn phải tắt")
	}
}
