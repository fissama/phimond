package content

import (
	"fmt"
	"strings"
	"testing"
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

func TestE2E3DropTablesShipAtZero(t *testing.T) {
	c := shipped(t)
	for mapID, tids := range c.Drops.Maps {
		for _, tid := range tids {
			for _, en := range c.Drops.Tables[tid].Entries {
				if en.GardenSeed != nil {
					continue
				}
				it := c.Items[en.Item]
				// Bản vẽ chưa có công dụng tới P20. Nguyên liệu rèn có công dụng từ P14 (cần catalog trang bị).
				if (it.Kind == "blueprint" || (it.Kind == "forge_material" && c.Gear == nil)) && en.ChancePPM != 0 {
					t.Fatalf("%s/%s: %s chưa có công dụng, tỉ lệ phải 0 tới khi P20/P14 mở", mapID, tid, en.Item)
				}
				if it.Kind == "forge_material" && it.Ref != nil && it.Ref.Star >= 4 && en.ChancePPM != 0 && !strings.HasPrefix(mapID, "secret_") {
					t.Fatalf("%s/%s: nguyên liệu %d★ chỉ rơi ở mật thất/bí cảnh", mapID, tid, it.Ref.Star)
				}
				if it.IsHighBlueprint() {
					t.Fatalf("%s: bản vẽ 5★/thần thú trong bảng rơi", en.Item)
				}
			}
		}
	}
	for _, m := range []string{"emerald_forest_main_woods", "emerald_forest_deep_woods"} {
		found := false
		for _, tid := range c.Drops.Maps[m] {
			if tid == "bp_"+m {
				found = len(c.Drops.Tables[tid].Entries) > 0
			}
		}
		if !found {
			t.Fatalf("%s thiếu bảng bản vẽ", m)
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
