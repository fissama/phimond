package content

import (
	"fmt"
	"sort"
)

// P19c — bảng rơi (thiết kế §5.3, §8). Không gửi cho client (tỉ lệ là dữ liệu server).
// Quái chỉ rơi: bản vẽ 1★–4★ thường, đồ vườn (P16), cường hoá trang bị (P14). Thuốc/seal/nguyên liệu chỉ mua (D31).

// DropEntry: một khả năng rơi. ChancePPM: phần triệu (số nguyên). Qty: [min, max].
type DropEntry struct {
	// Item: vật phẩm rơi vào túi. Để trống khi là entry hạt vườn (GardenSeed).
	Item string `json:"item,omitempty"`
	// GardenSeed: entry hạt giống Căn Mạch Linh Viên (G27): chọn đều một cây có unlock_level trong
	// [cấp quái − Window, cấp quái]; hạt vào thẳng kho hạt của vườn, không chiếm túi.
	GardenSeed *GardenSeedDrop `json:"garden_seed,omitempty"`
	// BlueprintStar: entry bản vẽ ngẫu nhiên (P20-D04): trúng thì ra đều một loài thường đúng sao, không theo quái.
	BlueprintStar int      `json:"blueprint_star,omitempty"`
	ChancePPM     int      `json:"chance_ppm"`
	Qty           [2]int   `json:"qty"`
	FoeSpecies    []string `json:"foe_species,omitempty"`
	FoeLevelMin   int      `json:"foe_level_min,omitempty"`
	FoeLevelMax   int      `json:"foe_level_max,omitempty"`
}

// GardenSeedDrop: tham số entry hạt vườn. Window ≥ 0 là số cấp thấp hơn cấp quái vẫn được rơi.
type GardenSeedDrop struct {
	Window int `json:"window"`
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
	// GardenSeedMax: trần số hạt vườn rơi trong một trận (bắt buộc ≥ 1 khi có entry garden_seed).
	GardenSeedMax int `json:"garden_seed_max_per_battle,omitempty"`
}

// Kind không bao giờ được rơi từ quái.
var undroppableKinds = []string{"heal", "mp", "capture", "breeding", "blessing", "exp_share", "exp_boost", "expansion", "special_material", "reroll", "utility", "quest"}

func (c *Catalog) validateDrops() error {
	for tid, t := range c.Drops.Tables {
		for i, en := range t.Entries {
			where := fmt.Sprintf("bảng rơi %s[%d]", tid, i)
			if en.ChancePPM < 0 || en.ChancePPM > 1_000_000 || en.Qty[0] < 1 || en.Qty[1] < en.Qty[0] {
				return fmt.Errorf("%s: tỉ lệ/số lượng không hợp lệ", where)
			}
			if en.BlueprintStar != 0 {
				if en.Item != "" || en.GardenSeed != nil || en.BlueprintStar < 1 || en.BlueprintStar > 4 {
					return fmt.Errorf("%s: blueprint_star phải 1–4 và không kèm item/garden_seed", where)
				}
				if len(c.Blueprints(en.BlueprintStar)) == 0 {
					return fmt.Errorf("%s: không có bản vẽ %d★ nào để rơi", where, en.BlueprintStar)
				}
			} else if en.GardenSeed != nil {
				if err := c.validateSeedDrop(where, en); err != nil {
					return err
				}
			} else {
				it, ok := c.Items[en.Item]
				if !ok {
					return fmt.Errorf("%s: vật phẩm %q không có", where, en.Item)
				}
				if !it.HasSource("drop") || contains(undroppableKinds, it.Kind) {
					return fmt.Errorf("%s: %s không được rơi từ quái", where, en.Item)
				}
				if it.IsHighBlueprint() {
					return fmt.Errorf("%s: bản vẽ 5★/thần thú không được rơi từ quái (D23/D30)", where)
				}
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
			for _, en := range c.Drops.Tables[id].Entries {
				if want := c.mapBlueprintStar(m); en.BlueprintStar != 0 && en.BlueprintStar != want {
					return fmt.Errorf("bảng rơi %s: map %s chỉ rơi bản vẽ %d★ (P20-D05)", id, m, want)
				}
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

// validateSeedDrop kiểm entry hạt vườn: window, khoảng cấp quái hữu hạn, mọi cấp trong khoảng đều có cây, có trần mỗi trận.
func (c *Catalog) validateSeedDrop(where string, en DropEntry) error {
	if en.Item != "" {
		return fmt.Errorf("%s: entry garden_seed không được kèm item", where)
	}
	if c.Garden == nil {
		return fmt.Errorf("%s: có hạt vườn nhưng data/garden chưa có", where)
	}
	if en.GardenSeed.Window < 0 || en.GardenSeed.Window > 100 {
		return fmt.Errorf("%s: garden_seed.window phải trong 0–100", where)
	}
	if en.FoeLevelMin < 1 || en.FoeLevelMax < en.FoeLevelMin {
		return fmt.Errorf("%s: garden_seed cần foe_level_min ≥ 1 và foe_level_max ≥ foe_level_min", where)
	}
	if c.Drops.GardenSeedMax < 1 {
		return fmt.Errorf("%s: thiếu garden_seed_max_per_battle (≥ 1)", where)
	}
	for l := en.FoeLevelMin; l <= en.FoeLevelMax; l++ {
		if len(c.Garden.SeedCrops(l, en.GardenSeed.Window)) == 0 {
			return fmt.Errorf("%s: quái cấp %d không có cây vườn nào để rơi", where, l)
		}
	}
	return nil
}

// Blueprints: id bản vẽ của mọi loài thường đúng sao, theo thứ tự id (để RNG của trận chọn đều và lặp lại được).
func (c *Catalog) Blueprints(star int) []string {
	var out []string
	for id, it := range c.Items {
		if it.Kind == "blueprint" && it.Ref != nil && it.Ref.Star == star && c.Species[it.Ref.SpeciesID].Class == "normal" {
			out = append(out, id)
		}
	}
	sort.Strings(out)
	return out
}

// mapBlueprintStar: sao bản vẽ mà map được rơi (P20-D05) theo dải cấp thế giới; 0 = map không rơi bản vẽ.
// Tầng tháp theo TowerInfo.star (3★; Mê Thành và mật tầng 4★), hai mật thất cố định 4★.
func (c *Catalog) mapBlueprintStar(mapID string) int {
	if c.World == nil {
		return 0
	}
	for _, f := range c.World.Fields {
		if f.Map == mapID && len(f.Band) == 2 {
			if f.Band[0] <= 40 {
				return 1
			}
			return 2
		}
	}
	if base, _, ok := c.SplitFloor(mapID); ok {
		return c.Towers[base].star
	}
	for _, s := range c.World.Secrets {
		if s.Map == mapID {
			return 4
		}
	}
	return 0
}

// blueprintMaps gom map đang rơi bản vẽ theo sao, xếp theo cấp quái, cho danh mục công thức của client.
func (c *Catalog) blueprintMaps() map[int][]string {
	out := map[int][]string{}
	for m, ids := range c.Drops.Maps {
		if base, _, ok := c.SplitFloor(m); ok {
			m = base // cả tháp là một nơi trong danh mục
		}
		for _, id := range ids {
			for _, en := range c.Drops.Tables[id].Entries {
				if en.BlueprintStar != 0 && en.ChancePPM > 0 && !contains(out[en.BlueprintStar], m) {
					out[en.BlueprintStar] = append(out[en.BlueprintStar], m)
				}
			}
		}
	}
	low := map[string]int{}
	if c.World != nil {
		for _, f := range c.World.Fields {
			if len(f.Band) > 0 {
				low[f.Map] = f.Band[0]
			}
		}
	}
	for id, t := range c.Towers {
		low[id] = t.LevelFirst
	}
	if c.World != nil {
		for _, s := range c.World.Secrets {
			if len(s.Band) > 0 {
				low[s.Map] = s.Band[0]
			}
		}
	}
	for _, ms := range out {
		sort.Slice(ms, func(i, j int) bool {
			if low[ms[i]] != low[ms[j]] {
				return low[ms[i]] < low[ms[j]]
			}
			return ms[i] < ms[j]
		})
	}
	return out
}
