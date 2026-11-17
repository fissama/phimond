package content

import "fmt"

// P19c — bảng rơi (thiết kế §5.3, §8). Không gửi cho client (tỉ lệ là dữ liệu server).
// Quái chỉ rơi: bản vẽ 1★–4★ thường, đồ vườn (P16), cường hoá trang bị (P14). Thuốc/seal/nguyên liệu chỉ mua (D31).

// DropEntry: một khả năng rơi. ChancePPM: phần triệu (số nguyên). Qty: [min, max].
type DropEntry struct {
	Item        string   `json:"item"`
	ChancePPM   int      `json:"chance_ppm"`
	Qty         [2]int   `json:"qty"`
	FoeSpecies  []string `json:"foe_species,omitempty"`
	FoeLevelMin int      `json:"foe_level_min,omitempty"`
	FoeLevelMax int      `json:"foe_level_max,omitempty"`
}

// DropTable: các entry, quay cho mỗi quái bị hạ.
type DropTable struct {
	Entries []DropEntry `json:"entries"`
}

// Drops: bảng theo id, gắn theo map và theo loài quái.
type Drops struct {
	Tables  map[string]DropTable `json:"tables"`
	Maps    map[string][]string  `json:"maps"`
	Species map[string][]string  `json:"species"`
}

// Kind không bao giờ được rơi từ quái.
var undroppableKinds = []string{"heal", "mp", "capture", "breeding", "blessing", "exp_share", "exp_boost", "expansion", "special_material", "reroll", "utility", "quest"}

func (c *Catalog) validateDrops() error {
	for tid, t := range c.Drops.Tables {
		for i, en := range t.Entries {
			it, ok := c.Items[en.Item]
			where := fmt.Sprintf("bảng rơi %s[%d]", tid, i)
			if !ok {
				return fmt.Errorf("%s: vật phẩm %q không có", where, en.Item)
			}
			if !it.HasSource("drop") || contains(undroppableKinds, it.Kind) {
				return fmt.Errorf("%s: %s không được rơi từ quái", where, en.Item)
			}
			if it.IsHighBlueprint() {
				return fmt.Errorf("%s: bản vẽ 5★/thần thú không được rơi từ quái (D23/D30)", where)
			}
			if en.ChancePPM < 0 || en.ChancePPM > 1_000_000 || en.Qty[0] < 1 || en.Qty[1] < en.Qty[0] {
				return fmt.Errorf("%s: tỉ lệ/số lượng không hợp lệ", where)
			}
			for _, s := range en.FoeSpecies {
				if _, ok := c.Species[s]; !ok {
					return fmt.Errorf("%s: loài %q không có", where, s)
				}
			}
		}
	}
	for m, ids := range c.Drops.Maps {
		if _, ok := c.Maps[m]; !ok {
			return fmt.Errorf("bảng rơi: map %q không có", m)
		}
		for _, id := range ids {
			if _, ok := c.Drops.Tables[id]; !ok {
				return fmt.Errorf("bảng rơi: map %s trỏ bảng lạ %q", m, id)
			}
		}
	}
	for s, ids := range c.Drops.Species {
		if _, ok := c.Species[s]; !ok {
			return fmt.Errorf("bảng rơi: loài %q không có", s)
		}
		for _, id := range ids {
			if _, ok := c.Drops.Tables[id]; !ok {
				return fmt.Errorf("bảng rơi: loài %s trỏ bảng lạ %q", s, id)
			}
		}
	}
	return nil
}
