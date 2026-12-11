package character

import (
	"fmt"

	"phimond/server/internal/inventory"
)

// P03 — kho linh thú và đổi tên (owner 2026-12-04: 30 chỗ, Chuồng Mở Rộng +10, tối đa 100; save cũ vượt kho vẫn giữ
// nguyên, chỉ chặn nhận thêm; Thẻ Đặt Tên 200 vàng, tên 2–16 ký tự như tên nhân vật).

// petCapacity: số chỗ kho linh thú; 0 = không giới hạn (catalog chưa khai báo).
func (e *Engine) petCapacity(c *Character) int {
	r := e.Data.Rules
	if r.PetStorageBase == 0 {
		return 0
	}
	return min(r.PetStorageMax, r.PetStorageBase+max(0, c.PetSlots))
}

// petsStored: linh thú chiếm chỗ kho (chưa thả, không chờ trong hòm thư).
func petsStored(c *Character) int {
	n := 0
	for _, p := range c.Pets {
		if !p.Retired && p.HeldByMail == "" {
			n++
		}
	}
	return n
}

// petRoom kiểm kho còn đủ chỗ cho n linh thú mới.
func (e *Engine) petRoom(c *Character, n int) error {
	cap := e.petCapacity(c)
	if cap == 0 || petsStored(c)+n <= cap {
		return nil
	}
	return fmt.Errorf("Kho linh thú đầy (%d/%d). Thả bớt linh thú hoặc dùng Chuồng Mở Rộng", petsStored(c), cap)
}

// renamePet: đổi tên linh thú bằng một Thẻ Đặt Tên (ở đâu cũng dùng được, ngoài trận).
func (e *Engine) renamePet(c *Character, d Intent) ([]Event, error) {
	p, err := findPet(c, d.PetID)
	if err != nil {
		return nil, err
	}
	name, ok := ValidName(d.Name)
	if !ok {
		return nil, fmt.Errorf("Tên 2–16 ký tự: chữ, số, khoảng trắng, gạch nối hoặc gạch dưới")
	}
	if name == p.Name {
		return nil, fmt.Errorf("Tên mới trùng tên hiện tại")
	}
	const card = "rename_pet"
	if c.Inventory[card] < 1 {
		return nil, fmt.Errorf("Cần một %s (bán ở Chủ Tiệm Linh Thú Pomi, Phòng thú cưng)", e.Data.Items[card].Name)
	}
	if err := inventory.Remove(c.Inventory, card, 1); err != nil {
		return nil, err
	}
	old := p.Name
	p.Name = name
	return []Event{event("item_spend", "Used "+e.Data.Items[card].Name), event("pet_rename", fmt.Sprintf("%s đổi tên thành %s", old, name))}, nil
}
