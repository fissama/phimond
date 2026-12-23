package content

import (
	"fmt"
	"io/fs"
	"math"
	"slices"
)

// P16 — số của ba kiểu ghép (rules.json "fusion") và công thức thần thú (pets/special_recipes.json).

// Fusion: mảng theo sao đánh số [sao-1]. Soul/Leaf là id vật phẩm theo sao của kết quả.
type Fusion struct {
	MinLevel int `json:"min_level"`
	PlusMax  int `json:"plus_max"`
	// PlusBonusMax: thưởng độ cộng khi cả hai bố mẹ đạt trần gốc. PlusBonusExp: độ dốc theo cấp.
	PlusBonusMax []int    `json:"plus_bonus_max"`
	PlusBonusExp float64  `json:"plus_bonus_exp"`
	Gold         []int    `json:"gold"`
	Soul         []string `json:"soul"`
	Leaf         []string `json:"leaf"`
	// Special: chi phí khi kết quả là thần thú, theo sao ("4", "5").
	Special map[string]FusionCost `json:"special"`
	// LeafMinGrade: có Lá Chúc Phúc thì mỗi tư chất thấp hơn bậc này được nâng lên bậc này.
	LeafMinGrade string `json:"leaf_min_grade"`
	// PlusMilli[sao-1][cấp]: phần góp của một bố mẹ, đơn vị 1/1000. Tính lúc nạp, gửi client để hiện trước kết quả
	// đúng như server (không ai tính lại số thực).
	PlusMilli [][]int `json:"plus_milli"`
}

// FusionCost là phí của một lần ghép (1 Hồn Hợp Thành, Lá tuỳ chọn).
type FusionCost struct {
	Gold int    `json:"gold"`
	Soul string `json:"soul"`
	Leaf string `json:"leaf"`
}

// Cost trả chi phí theo sao và loại của kết quả.
func (f Fusion) Cost(star int, special bool) FusionCost {
	if special {
		return f.Special[fmt.Sprint(star)]
	}
	i := min(max(star, 1), len(f.Gold)) - 1
	return FusionCost{f.Gold[i], f.Soul[i], f.Leaf[i]}
}

// Contribution: phần góp thưởng của một bố mẹ. Cấp vượt trần gốc (nhờ độ cộng) không góp thêm.
func (f Fusion) Contribution(star, level int) int {
	if star < 1 || star > len(f.PlusMilli) {
		return 0
	}
	row := f.PlusMilli[star-1]
	return row[min(max(level, 0), len(row)-1)]
}

func (r *Rules) buildFusion() error {
	f := &r.Fusion
	if f.MinLevel < 1 || f.PlusMax < 1 || f.PlusBonusExp <= 0 || len(f.PlusBonusMax) != 5 || len(f.Gold) != 5 || len(f.Soul) != 5 || len(f.Leaf) != 5 || len(r.LevelCaps) != 5 || slices.Min(f.PlusBonusMax) < 1 || slices.Min(f.Gold) < 0 {
		return fmt.Errorf("rules.fusion cần min_level, plus_max, plus_bonus_exp dương và đủ 5 bậc sao cho thưởng, vàng, nguyên liệu")
	}
	f.PlusMilli = make([][]int, 5)
	for i, cap := range r.LevelCaps {
		row := make([]int, cap+1)
		for lv := range row {
			// +1e-6 để mức đúng nguyên (ví dụ trần) không bị sai số thực kéo xuống.
			row[lv] = int(1000*float64(f.PlusBonusMax[i])*math.Pow(float64(lv)/float64(cap), f.PlusBonusExp) + 1e-6)
		}
		f.PlusMilli[i] = row
	}
	return nil
}

func (c *Catalog) validateFusion() error {
	f := c.Rules.Fusion
	if !contains([]string{"C", "B", "A", "S", "SS", "Perfect"}, f.LeafMinGrade) {
		return fmt.Errorf("rules.fusion.leaf_min_grade %q lạ", f.LeafMinGrade)
	}
	costs := []FusionCost{}
	for s := 1; s <= 5; s++ {
		costs = append(costs, f.Cost(s, false))
	}
	stars := map[int]bool{}
	for _, sp := range c.Species {
		if sp.Class == "special" {
			stars[sp.Star] = true
		}
	}
	for s := range stars {
		costs = append(costs, f.Cost(s, true))
	}
	for _, k := range costs {
		if k.Gold < 0 || c.Items[k.Soul].ID == "" || c.Items[k.Leaf].ID == "" {
			return fmt.Errorf("rules.fusion: chi phí %+v trỏ vật phẩm không có", k)
		}
	}
	covered := map[string]bool{}
	seen := map[string]bool{}
	for _, r := range c.SpecialRecipes {
		t := c.Species[r.Target]
		a, b := c.Species[r.Parents[0]], c.Species[r.Parents[1]]
		if t.Class != "special" || a.Class != "normal" || b.Class != "normal" || a.ID == b.ID || a.Star != t.Star || b.Star != t.Star {
			return fmt.Errorf("công thức thần thú %s ← %v không hợp lệ (cần hai loài thường khác nhau, cùng sao với đích)", r.Target, r.Parents)
		}
		key := r.Target + min(a.ID, b.ID) + max(a.ID, b.ID)
		if seen[key] {
			return fmt.Errorf("công thức thần thú %s bị trùng cặp", r.Target)
		}
		seen[key], covered[r.Target] = true, true
	}
	for id, sp := range c.Species {
		if sp.Class == "special" && !covered[id] {
			return fmt.Errorf("thần thú %s chưa có công thức", id)
		}
	}
	return nil
}

// SpecialRecipe: một cặp bố mẹ ghép ra thần thú; thứ tự không quan trọng.
type SpecialRecipe struct {
	Target  string    `json:"target"`
	Parents [2]string `json:"parents"`
}

// SpecialPair báo a + b (thứ tự nào cũng được) có ghép ra target không.
func (c *Catalog) SpecialPair(target, a, b string) bool {
	return slices.ContainsFunc(c.SpecialRecipes, func(r SpecialRecipe) bool {
		return r.Target == target && (r.Parents == [2]string{a, b} || r.Parents == [2]string{b, a})
	})
}

func (c *Catalog) loadSpecialRecipes(root fs.FS) error {
	return read(root, "pets/special_recipes.json", &c.SpecialRecipes)
}
