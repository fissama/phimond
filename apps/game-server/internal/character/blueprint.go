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
