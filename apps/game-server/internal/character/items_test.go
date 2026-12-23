package character

import (
	"encoding/json"
	"os"
	"phimond/server/internal/inventory"
	"reflect"
	"strings"
	"testing"
)

// standNear đặt nhân vật lên một ô đi được kề NPC thật.
func standNear(t *testing.T, e *Engine, c *Character, npcID string) {
	t.Helper()
	n := e.Data.NPCs[npcID]
	g := e.Data.Maps[n.MapID].Grid()
	for _, d := range [][2]int{{1, 0}, {-1, 0}, {0, 1}, {0, -1}, {1, 1}, {-1, 1}, {1, -1}, {-1, -1}} {
		if x, y := n.X+d[0], n.Y+d[1]; g.Walkable(x, y) {
			c.MapID, c.X, c.Y = n.MapID, x, y
			return
		}
	}
	t.Fatalf("không có ô đứng cạnh %s", npcID)
}

func applyErr(e *Engine, c *Character, op string, d map[string]any) error {
	b, _ := json.Marshal(d)
	_, err := e.Apply(c, op, b)
	return err
}

func TestShopStockIsPerNPC(t *testing.T) {
	e := engine(t)
	c := veteran(e, "shopper", "Shopper", 1)
	c.Gold = 1000
	standNear(t, e, c, "bia_shop")
	command(t, e, c, "shop.buy", map[string]any{"item_id": "potion", "quantity": 2})
	if err := applyErr(e, c, "shop.buy", map[string]any{"item_id": "synthesis_soul", "quantity": 1}); err == nil {
		t.Fatal("Bìa Rừng không được bán hồn dung hợp")
	}
	standNear(t, e, c, "pet_shop")
	before := c.Gold
	command(t, e, c, "shop.buy", map[string]any{"npc_id": "pet_shop", "item_id": "synthesis_soul", "quantity": 1})
	if c.Gold != before-30 {
		t.Fatalf("giá quầy sai: %d", before-c.Gold)
	}
	if err := applyErr(e, c, "shop.buy", map[string]any{"npc_id": "bia_shop", "item_id": "potion", "quantity": 1}); err == nil {
		t.Fatal("mua từ NPC ở map khác phải bị từ chối")
	}
}

func TestBuyRejectedWhenBagFullKeepsGoldAndRNG(t *testing.T) {
	e := engine(t)
	c := veteran(e, "full", "Full", 2)
	c.Gold = 1000
	c.BagSlots = 1
	c.Inventory = map[string]int{"potion": 99}
	standNear(t, e, c, "bia_shop")
	rng, gold := c.RNG, c.Gold
	err := applyErr(e, c, "shop.buy", map[string]any{"item_id": "capture_seal", "quantity": 1})
	if err == nil || !strings.Contains(err.Error(), "Túi đầy") {
		t.Fatalf("phải báo túi đầy: %v", err)
	}
	if c.Gold != gold || c.RNG != rng || c.Inventory["capture_seal"] != 0 {
		t.Fatal("lệnh bị từ chối không được đổi state")
	}
	// Chồng potion đã đầy 99 nên mua thêm 1 cũng cần ô mới.
	if err := applyErr(e, c, "shop.buy", map[string]any{"item_id": "potion", "quantity": 1}); err == nil {
		t.Fatal("chồng đầy cần ô mới")
	}
}

func TestSellAndDiscard(t *testing.T) {
	e := engine(t)
	c := veteran(e, "seller", "Seller", 3)
	standNear(t, e, c, "bia_shop")
	c.Inventory["potion"] = 4
	gold := c.Gold
	ev := command(t, e, c, "item.sell", map[string]any{"item_id": "potion", "quantity": 4})
	if c.Gold != gold+4 || c.Inventory["potion"] != 0 {
		t.Fatalf("bán 4 thuốc giá 1: gold %d → %d", gold, c.Gold)
	}
	led := false
	for _, x := range ev {
		led = led || (x.Ledger != nil && x.Ledger.Reason == "item.sell" && x.Ledger.Delta == 4 && x.Ledger.Balance == c.Gold)
	}
	if !led {
		t.Fatal("thiếu sổ ghi bán")
	}
	if _, ok := c.Inventory["potion"]; ok {
		t.Fatal("hết đồ thì xóa khóa khỏi túi")
	}
	c.Inventory["legacy_unknown_item"] = 2
	command(t, e, c, "item.discard", map[string]any{"item_id": "legacy_unknown_item", "quantity": 2})
	if err := applyErr(e, c, "item.discard", map[string]any{"item_id": "ether", "quantity": 99}); err == nil {
		t.Fatal("bỏ quá số đang có phải bị từ chối")
	}
	c.MapID, c.X, c.Y = "city_square", 1, 1
	if err := applyErr(e, c, "item.sell", map[string]any{"item_id": "ether", "quantity": 1}); err == nil {
		t.Fatal("bán phải đứng gần NPC shop")
	}
}

func TestQuestClaimRespectsBag(t *testing.T) {
	e := engine(t)
	c := veteran(e, "quester", "Quester", 4)
	atService(e, c)
	c.Quests["first_battle"] = &QuestState{Progress: 1}
	c.BagSlots = 1
	c.Inventory = map[string]int{"ether": 1}
	if err := applyErr(e, c, "quest.claim", map[string]any{"quest_id": "first_battle"}); err == nil {
		t.Fatal("túi đầy: chưa có hòm thư thì không được nhận (thưởng không được mất)")
	}
	if c.Quests["first_battle"].Claimed {
		t.Fatal("quest không được đánh dấu đã nhận")
	}
}

func TestSlotsCountLegacyOverstack(t *testing.T) {
	e := engine(t)
	inv := map[string]int{"potion": 500, "legacy_unknown_item": 2, "ether": 0}
	if got := inventory.SlotsUsed(inv, e.Data.Items, 0); got != 7 {
		t.Fatalf("500 thuốc (chồng 99) = 6 ô + 1 ô đồ cũ, được %d", got)
	}
	fits, rest := inventory.Fit(map[string]int{"potion": 98}, e.Data.Items, map[string]int{"potion": 3, "ether": 5}, 1, 0)
	if fits["potion"] != 1 || rest["potion"] != 2 || rest["ether"] != 5 {
		t.Fatalf("Fit sai: %v %v", fits, rest)
	}
}

// Save tạo bởi code v1.0.0 và v1.1.0 phải nạp được, không mất trường, và vẫn dùng được lệnh túi mới.
func TestLoadSavesFromReleasedVersions(t *testing.T) {
	e := engine(t)
	for _, v := range []string{"v1.0.0", "v1.1.0"} {
		for _, kind := range []string{"fresh", "played"} {
			raw, err := os.ReadFile("testdata/save_" + v + "_" + kind + ".json")
			if err != nil {
				t.Fatal(err)
			}
			var c Character
			if err := json.Unmarshal(raw, &c); err != nil {
				t.Fatalf("%s/%s: %v", v, kind, err)
			}
			if _, err := e.Apply(&c, "character.get", nil); err != nil {
				t.Fatalf("%s/%s: %v", v, kind, err)
			}
			again, _ := json.Marshal(&c)
			var before, after map[string]any
			json.Unmarshal(raw, &before)
			json.Unmarshal(again, &after)
			for _, p := range before["pets"].([]any) { // P16: refinement bỏ hẳn, strengthening 0 không còn ghi
				delete(p.(map[string]any), "refinement")
				delete(p.(map[string]any), "strengthening")
			}
			for k, want := range before {
				if k == "revision" || k == "last_events" || (k == "recipes" && len(want.([]any)) == 0) { // P20: recipes rỗng không còn ghi
					continue
				}
				if !reflect.DeepEqual(after[k], want) {
					t.Fatalf("%s/%s: trường %s đổi sau khi nạp", v, kind, k)
				}
			}
			// P20: công thức cũ thành bản vẽ đã học, nhánh khởi đầu suy từ pet đầu tiên.
			e.MigrateLegacy(&c)
			if kind == "played" && (!c.KnowsBlueprint("species_0111") || c.Starter != "species_0071" || len(c.Recipes) != 0) {
				t.Fatalf("%s: blueprints %v, starter %q, recipes %v", v, c.Blueprints, c.Starter, c.Recipes)
			}
			snap := e.Snapshot(&c)
			bag := snap["bag"].(map[string]int)
			if bag["max"] != 48 || bag["used"] > bag["max"] {
				t.Fatalf("%s/%s: túi %v", v, kind, bag)
			}
		}
	}
}
