package content

import (
	"strings"
	"testing"
)

func TestGardenCatalogLoads(t *testing.T) {
	c, err := Load("../../../../data")
	if err != nil {
		t.Fatal(err)
	}
	g := c.Garden
	if g == nil {
		t.Fatal("thiếu data/garden")
	}
	if len(g.Crops) != 60 || len(g.CropOrder) != 60 || len(g.Pots) != 10 {
		t.Fatalf("cần 60 cây và 10 chậu, có %d/%d", len(g.Crops), len(g.Pots))
	}
	if g.DefaultPot != "pot-g1-tho-dao" || g.MaxGrade() != 5 {
		t.Fatalf("chậu mặc định %s, hạng tối đa %d", g.DefaultPot, g.MaxGrade())
	}
	for grade := 1; grade <= 5; grade++ {
		if n := len(g.PotOfGrade(grade)); n != 2 {
			t.Fatalf("hạng %d có %d kiểu chậu, cần 2", grade, n)
		}
	}
	if g.Rules.Entrance.Map != "city_farm" || g.Rules.ExitMap != "city_square" {
		t.Fatal("lối vào phải ở Điền Trang, lối ra ở Quảng Trường")
	}
	if tr, ok := g.Tier(len(g.Rules.Tiers)); !ok || !tr.Sealed {
		t.Fatal("tầng cuối phải có cổng phong ấn")
	}
}

func TestGardenValidateRejectsBadData(t *testing.T) {
	c, err := Load("../../../../data")
	if err != nil {
		t.Fatal(err)
	}
	g := c.Garden
	cases := []struct {
		name string
		mut  func()
		want string
	}{
		{"giếng đi xuyên được", func() { g.Rules.Entrance.X, g.Rules.Entrance.Y = 4, 7 }, "giếng"},
		{"map ra lạ", func() { g.Rules.ExitMap = "nowhere" }, "map ra"},
		{"cây sai cấp", func() {
			cr := g.Crops["cr-rau-ma"]
			cr.UnlockLevel = 0
			g.Crops["cr-rau-ma"] = cr
		}, "cr-rau-ma"},
		{"tầng 1 khóa", func() { g.Rules.Tiers[0].UnlockCost = 5 }, "tầng 1"},
	}
	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			c2, _ := Load("../../../../data")
			g = c2.Garden
			tc.mut()
			if err := c2.validateGarden(); err == nil || !strings.Contains(err.Error(), tc.want) {
				t.Fatalf("lỗi = %v, cần chứa %q", err, tc.want)
			}
		})
	}
}
