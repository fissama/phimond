package content

import (
	"fmt"
	"strings"
	"testing"
	"time"
)

// P19e đợt E2 (160 bản vẽ) và E3 (nguyên liệu rèn, đá cường hoá): catalog, nguồn, khóa, bảng rơi.

func shipped(t *testing.T) *Catalog {
	t.Helper()
	c, err := Load("../../../../data")
	if err != nil {
		t.Fatal(err)
	}
	if err := c.Validate(); err != nil {
		t.Fatal(err)
	}
	return c
}

func TestE2BlueprintPerSpecies(t *testing.T) {
	c := shipped(t)
	n := 0
	for sid, sp := range c.Species {
		id := "bp_" + sid
		it, ok := c.Items[id]
		if !ok {
			t.Fatalf("thiếu bản vẽ cho %s", sid)
		}
		n++
		if it.Kind != "blueprint" || it.Ref == nil || it.Ref.SpeciesID != sid || it.Ref.Star != sp.Star || it.Rarity != sp.Star {
			t.Fatalf("%s: ref/sao/độ hiếm sai", id)
		}
		if it.Icon != "bp_race_"+sp.Race {
			t.Fatalf("%s: icon phải theo tộc %s, được %s", id, sp.Race, it.Icon)
		}
		high := sp.Star >= 5 || sp.Class == "special"
		if high != it.IsHighBlueprint() {
			t.Fatalf("%s: nhận diện 5★/thần thú sai", id)
		}
		if high && (it.HasSource("drop") || !it.Bound()) {
			t.Fatalf("%s: 5★/thần thú không rơi từ quái và phải khóa", id)
		}
		if !high && (!it.HasSource("drop") || it.Binding != BindingTradable) {
			t.Fatalf("%s: 1–4★ thường rơi từ quái, nhãn tradable_p08", id)
		}
	}
	if n != 160 {
		t.Fatalf("phải có 160 bản vẽ, được %d", n)
	}
}

func TestDropTablesFollowMapTier(t *testing.T) {
	c := shipped(t)
	for mapID, tids := range c.Drops.Maps {
		for _, tid := range tids {
			for _, en := range c.Drops.Tables[tid].Entries {
				if en.GardenSeed != nil || en.BlueprintStar != 0 {
					continue
				}
				it := c.Items[en.Item]
				// Bản vẽ rơi ngẫu nhiên theo sao của map (P20-D04), không gắn từng loài. Nguyên liệu rèn cần catalog trang bị (P14).
				if it.Kind == "blueprint" || (it.Kind == "forge_material" && c.Gear == nil && en.ChancePPM != 0) {
					t.Fatalf("%s/%s: %s không được nằm trong bảng rơi", mapID, tid, en.Item)
				}
				if it.Kind == "forge_material" && it.Ref != nil && it.Ref.Star >= 4 && en.ChancePPM != 0 && !strings.Contains(mapID, "secret_") {
					t.Fatalf("%s/%s: nguyên liệu %d★ chỉ rơi ở mật thất/bí cảnh", mapID, tid, it.Ref.Star)
				}
				if it.IsHighBlueprint() {
					t.Fatalf("%s: bản vẽ 5★/thần thú trong bảng rơi", en.Item)
				}
			}
		}
	}
	// Map cơ bản (Lv1–40) rơi bản vẽ 1★ 1,5% mỗi quái; map trung cấp (Lv41–60) rơi 2★ 0,6% (P20-D03/D05).
	for _, f := range c.World.Fields {
		if !f.Runtime {
			continue
		}
		star, ppm := 1, 15000
		if f.Band[0] > 40 {
			star, ppm = 2, 6000
		}
		n := 0
		for _, tid := range c.Drops.Maps[f.Map] {
			for _, en := range c.Drops.Tables[tid].Entries {
				if en.BlueprintStar != 0 {
					n++
					if en.BlueprintStar != star || en.ChancePPM != ppm {
						t.Fatalf("%s: bản vẽ %d★ %d ppm", f.Map, en.BlueprintStar, en.ChancePPM)
					}
				}
			}
		}
		if n != 1 {
			t.Fatalf("%s phải có đúng một entry bản vẽ, được %d", f.Map, n)
		}
	}
	// Danh mục công thức của client: map cấp thấp trước; cả tháp là một mục, không liệt kê từng tầng.
	bm := c.BlueprintMaps
	if len(bm) != 4 || len(bm[1]) != 35 || len(bm[2]) != 10 || bm[1][0] != "emerald_forest_main_woods" ||
		strings.Join(bm[3], " ") != "ghost_castle_deep_woods world_tree_deep_woods tower_region_deep_woods" || len(bm[4]) != 5 || bm[4][0] != "tower_region_secret_floor" {
		t.Fatalf("blueprint_maps: %v", bm)
	}
	for star, want := range map[int]int{1: 50, 2: 30, 3: 24, 4: 17} {
		if got := len(c.Blueprints(star)); got != want {
			t.Fatalf("bản vẽ thường %d★: %d, muốn %d", star, got, want)
		}
	}
}

func TestE3ForgeAndEnhanceTiers(t *testing.T) {
	c := shipped(t)
	for _, g := range []string{"ore", "hide", "essence", "enh"} {
		for i := 1; i <= 5; i++ {
			id := fmt.Sprintf("%s_%d", g, i)
			it, ok := c.Items[id]
			if !ok || it.Ref == nil || it.Ref.Star != i || it.Rarity != i {
				t.Fatalf("%s: thiếu hoặc sai bậc", id)
			}
			if i >= 4 && (it.HasSource("shop") || !it.Bound() || !it.HasSource("crystal_shop")) {
				t.Fatalf("%s: bậc 4–5 chỉ Tinh Thạch/rơi mật thất, khóa", id)
			}
			if i <= 3 && (it.HasSource("crystal_shop") || !it.HasSource("shop")) {
				t.Fatalf("%s: bậc 1–3 mua vàng, không bán Tinh Thạch", id)
			}
		}
	}
	// validator chặn cứng cấu hình sai
	bad := map[string]func(c *Catalog){
		"bậc 4 bán vàng": func(c *Catalog) {
			it := c.Items["ore_4"]
			it.Sources = append(it.Sources, "shop")
			c.Items["ore_4"] = it
		},
		"bậc 5 không khóa": func(c *Catalog) { it := c.Items["enh_5"]; it.Binding = BindingTradable; c.Items["enh_5"] = it },
		"bậc 2 bán Tinh Thạch": func(c *Catalog) {
			it := c.Items["hide_2"]
			it.Sources = append(it.Sources, "crystal_shop")
			it.Binding = BindingBound
			c.Items["hide_2"] = it
		},
		"thiếu bậc": func(c *Catalog) { it := c.Items["essence_1"]; it.Ref = nil; c.Items["essence_1"] = it },
		"bản vẽ 5★ trong bảng rơi": func(c *Catalog) {
			for sid, sp := range c.Species {
				if sp.Star == 5 {
					c.Drops.Tables["x"] = DropTable{Entries: []DropEntry{{Item: "bp_" + sid, ChancePPM: 0, Qty: [2]int{1, 1}}}}
					return
				}
			}
		},
	}
	for name, mut := range bad {
		cc := shipped(t)
		mut(cc)
		if cc.Validate() == nil {
			t.Fatalf("%s: server phải từ chối khởi động", name)
		}
	}
}

func TestBlueprintDropRejectsWrongTier(t *testing.T) {
	for name, en := range map[string]DropEntry{
		"2★ ở map cơ bản": {BlueprintStar: 2, ChancePPM: 1, Qty: [2]int{1, 1}},
		"5★":              {BlueprintStar: 5, ChancePPM: 1, Qty: [2]int{1, 1}},
		"kèm item":        {BlueprintStar: 1, Item: "ore_1", ChancePPM: 1, Qty: [2]int{1, 1}},
	} {
		c := shipped(t)
		c.Drops.Tables["blueprint_1"] = DropTable{Entries: []DropEntry{en}}
		if c.Validate() == nil {
			t.Fatalf("%s phải bị chặn", name)
		}
	}
}

// P20-D10: bản vẽ 5★/thần thú chỉ từ sự kiện và admin; quầy (kể cả Tinh Thạch), nhiệm vụ, mốc, quái đều bị chặn.
func TestHighBlueprintOnlyFromEvents(t *testing.T) {
	const five, mythic4, mythic5 = "bp_species_0017", "bp_species_0068", "bp_species_0019" // Băng Cốt Long, Thanh Long, Minh Giới Nữ Đế
	reward := func(id string) map[string]int { return map[string]int{id: 1} }
	for _, id := range []string{five, mythic4, mythic5} {
		c := shipped(t)
		if !c.Items[id].IsHighBlueprint() {
			t.Fatalf("%s không phải bản vẽ 5★/thần thú", id)
		}
		now := time.Now()
		c.Events = map[string]Event{"tet": {Start: now, End: now.Add(time.Hour), Title: "Tết", Items: reward(id)}}
		if err := c.Validate(); err != nil {
			t.Fatalf("sự kiện phải trao được %s: %v", id, err)
		}
		c.Events = map[string]Event{"cu": {Start: now, End: now.Add(time.Hour), Title: "Cũ", CreatedBefore: &now, Items: reward(id)}}
		if c.Validate() == nil {
			t.Fatal("created_before chưa hỗ trợ thì phải bị chặn, không được gửi cho mọi người")
		}
		for _, src := range []string{"crystal_shop", "shop", "quest", "milestone", "drop"} {
			c := shipped(t)
			it := c.Items[id]
			it.Sources = append(append([]string(nil), it.Sources...), src)
			c.Items[id] = it
			if c.Validate() == nil {
				t.Fatalf("%s: nguồn %s phải bị chặn", id, src)
			}
		}
		c = shipped(t)
		s := c.Shops[CrystalShopID]
		s.Stock = append(append(s.Stock[:0:0], s.Stock...), s.Stock[0])
		s.Stock[len(s.Stock)-1].Item = id
		c.Shops[CrystalShopID] = s
		if c.Validate() == nil {
			t.Fatalf("tiệm Tinh Thạch không được bán %s", id)
		}
		c = shipped(t)
		c.Milestones = map[string]Milestone{"m": {Kind: "trainer_level", Value: 1, Title: "x", Items: reward(id)}}
		if c.Validate() == nil {
			t.Fatalf("mốc không được tặng %s", id)
		}
		c = shipped(t)
		box := c.Items["potion"]
		box.ID, box.Use = "box_x", &ItemUse{Contexts: []string{"field"}, Effect: ItemEffect{Type: "open_box", Contents: reward(id)}}
		if err := c.validateUse("box_x", box); err == nil || !strings.Contains(err.Error(), "P20-D10") {
			t.Fatalf("hộp quà không được chứa %s: %v", id, err)
		}
	}
	// Bốn thần thú 4★: không lọt vào nhóm rút ngẫu nhiên (quái rơi, nhiệm vụ), không nằm trên bãi quái nào.
	c := shipped(t)
	for id, sp := range c.Species {
		if sp.Class != "special" {
			continue
		}
		if contains(c.Blueprints(sp.Star), "bp_"+id) || sp.Catchable {
			t.Fatalf("thần thú %s lọt vào nhóm rơi hoặc bắt được", sp.Name)
		}
		for mid, m := range c.Maps {
			if contains(m.Spawns, id) {
				t.Fatalf("thần thú %s nằm ở bãi quái %s", sp.Name, mid)
			}
		}
	}
	it := c.Items[mythic4]
	ref := *it.Ref
	ref.Special = false
	it.Ref = &ref
	c.Items[mythic4] = it
	if c.Validate() == nil {
		t.Fatal("thần thú 4★ thiếu ref.special phải bị chặn")
	}
}
