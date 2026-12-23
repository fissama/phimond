package character

import (
	"fmt"

	"phimond/server/internal/content"
	"phimond/server/internal/inventory"
)

// P20 — học công thức từ bản vẽ. Quyền ghi theo loài đích và thuộc nhân vật (P20-D01); bản vẽ chỉ mất khi học thành công.

// KnowsBlueprint báo nhân vật đã học công thức của loài đích chưa.
func (c *Character) KnowsBlueprint(species string) bool { return has(c.Blueprints, species) }

// learnBlueprint tiêu một bản vẽ và ghi quyền trong cùng một lệnh. Đã biết rồi thì từ chối, không mất bản vẽ (P20-D02).
func (e *Engine) learnBlueprint(c *Character, it content.Item) ([]Event, error) {
	if it.Ref == nil {
		return nil, fmt.Errorf("Bản vẽ này không đọc được")
	}
	sp, ok := e.Data.Species[it.Ref.SpeciesID]
	if !ok {
		return nil, fmt.Errorf("Bản vẽ này không đọc được")
	}
	if c.KnowsBlueprint(sp.ID) {
		return nil, fmt.Errorf("Bạn đã biết công thức %s, bản vẽ vẫn còn trong túi", sp.Name)
	}
	if err := inventory.Remove(c.Inventory, it.ID, 1); err != nil {
		return nil, err
	}
	c.Blueprints = append(c.Blueprints, sp.ID)
	return []Event{event("recipe_learn", "Đã học công thức "+sp.Name)}, nil
}

// giftBlueprint chọn bản vẽ nhiệm vụ tặng (P20-D06/D07). Theo nhánh khởi đầu trước; đã học rồi (hoặc by = random) thì
// rút trong các loài thường đúng sao chưa học, nhánh khởi đầu ưu tiên cùng tộc. Đã học hết thì vẫn tặng một bản để bán.
func (e *Engine) giftBlueprint(c *Character, g content.BlueprintGift) string {
	race := ""
	if g.By == "starter" {
		id := e.Data.Rules.StarterBranches[c.Starter][g.Star]
		if id != "" && !c.KnowsBlueprint(id) {
			return "bp_" + id
		}
		race = e.Data.Species[c.Starter].Race
	}
	all := e.Data.Blueprints(g.Star)
	var fresh, kin []string
	for _, id := range all {
		sp := e.Data.Items[id].Ref.SpeciesID
		if c.KnowsBlueprint(sp) {
			continue
		}
		fresh = append(fresh, id)
		if e.Data.Species[sp].Race == race {
			kin = append(kin, id)
		}
	}
	for _, pool := range [][]string{kin, fresh, all} {
		if len(pool) > 0 {
			return pool[c.RNG.Int(len(pool))]
		}
	}
	return ""
}

// legacyRecipes: 6 công thức trước P20 → loài đích, để người chơi cũ không mất quyền.
var legacyRecipes = map[string]string{
	"snail_refinement": "species_0111", "grove_guardian": "species_0028", "guardian_refinement": "species_0028",
	"tide_sentinel": "species_0134", "moon_warden": "species_0015", "dawn_sovereign": "species_0106",
}

// migrateRecipes đổi công thức cũ sang Blueprints và suy ra pet khởi đầu của nhân vật có trước P20 (pet đầu tiên trong
// danh sách, kể cả đã thả hay đã dung hợp). Pet đầu không thuộc ba nhánh thì để trống: nhiệm vụ tặng loài ngẫu nhiên.
func (e *Engine) migrateRecipes(c *Character) bool {
	changed := len(c.Recipes) > 0
	for _, r := range c.Recipes {
		if sp := legacyRecipes[r]; sp != "" && !c.KnowsBlueprint(sp) {
			c.Blueprints = append(c.Blueprints, sp)
		}
	}
	c.Recipes = nil
	if c.Starter == "" && len(c.Pets) > 0 {
		if _, ok := e.Data.Rules.StarterBranches[c.Pets[0].SpeciesID]; ok {
			c.Starter = c.Pets[0].SpeciesID
			changed = true
		}
	}
	return changed
}
