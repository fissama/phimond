package character

import (
	"encoding/json"
	"fmt"
	"slices"

	"phimond/server/internal/pet"
)

// P16-S04 — kho lưu linh thú đã rời tay (bố mẹ đã ghép, linh thú đã thả). Giữ nguyên byte JSON: Apply sao chép cả nhân
// vật mỗi lệnh, nên bản ghi không dùng tới không được giải mã. Chỉ đọc khi xem phả hệ hoặc tách trứng.

// archivePets chuyển linh thú khỏi c.Pets sang kho lưu, đánh dấu Retired. Trang bị phải tháo trước.
func (c *Character) archivePets(pets ...*pet.Pet) error {
	for _, p := range pets {
		p.Retired = true
		b, err := json.Marshal(p)
		if err != nil {
			return err
		}
		if c.Archive == nil {
			c.Archive = map[string]json.RawMessage{}
		}
		c.Archive[p.ID] = b
		c.removePet(p)
	}
	return nil
}

// archived đọc một bản ghi trong kho lưu; nil nếu không có.
func (c *Character) archived(id string) *pet.Pet {
	raw, ok := c.Archive[id]
	if !ok {
		return nil
	}
	p := &pet.Pet{}
	if json.Unmarshal(raw, p) != nil {
		return nil
	}
	return p
}

// anyPet tìm một linh thú theo id ở mọi nơi: đang giữ, trong trứng, trong kho lưu.
func (c *Character) anyPet(id string) *pet.Pet {
	for _, p := range c.withEggs() {
		if p.ID == id {
			return p
		}
	}
	return c.archived(id)
}

// Ancestor: phần tối thiểu của bố mẹ/ông bà để client vẽ phả hệ và biết trứng có tách được không.
type Ancestor struct {
	SpeciesID string   `json:"species_id"`
	Name      string   `json:"name"`
	Level     int      `json:"level"`
	Star      int      `json:"star"`
	Plus      int      `json:"plus,omitempty"`
	Parents   []string `json:"parents"`
}

// ancestors: bố mẹ và ông bà của mọi linh thú/trứng đang giữ.
func (c *Character) ancestors() map[string]Ancestor {
	out := map[string]Ancestor{}
	var add func(ids []string, depth int)
	add = func(ids []string, depth int) {
		for _, id := range ids {
			p := c.archived(id)
			if p == nil {
				continue
			}
			out[id] = Ancestor{p.SpeciesID, p.Name, p.Level, p.Star, p.Plus, append([]string{}, p.Parents...)}
			if depth < 2 {
				add(p.Parents, depth+1)
			}
		}
	}
	for _, p := range c.withEggs() {
		add(p.Parents, 1)
	}
	return out
}

// started: đã từng có linh thú (kể cả đang là trứng hoặc đã rời tay) — không được chọn pet khởi đầu lần nữa.
func (c *Character) started() bool { return len(c.Pets)+len(c.Eggs)+len(c.Archive) > 0 }

// migrateArchive dọn linh thú Retired của save cũ sang kho lưu. Idempotent.
func (e *Engine) migrateArchive(c *Character) bool {
	var gone []*pet.Pet
	for _, p := range c.Pets {
		if p.Retired {
			gone = append(gone, p)
		}
	}
	if len(gone) == 0 {
		return false
	}
	if c.Archive == nil {
		c.Archive = map[string]json.RawMessage{}
	}
	for _, p := range gone {
		p.Gear = nil // phần cộng suy ra; trang bị tự về túi ở refreshGear
		b, err := json.Marshal(p)
		if err != nil {
			return false
		}
		c.Archive[p.ID] = b
	}
	c.Pets = slices.DeleteFunc(c.Pets, func(p *pet.Pet) bool { return p.Retired })
	return true
}

// splitEgg: tách trứng dung hợp, lấy lại đúng hai bố mẹ như lúc bước vào lò. Không hoàn vàng/nguyên liệu; thiếu chỗ
// thì con dư chờ trong hòm thư.
func (e *Engine) splitEgg(c *Character, id string) ([]Event, error) {
	i, err := e.eggAt(c, id)
	if err != nil {
		return nil, err
	}
	child := c.Eggs[i].Pet
	if len(child.Parents) != 2 {
		return nil, fmt.Errorf("Trứng này không sinh từ dung hợp nên không tách được")
	}
	var back []*pet.Pet
	for _, pid := range child.Parents {
		p := c.archived(pid)
		if p == nil {
			return nil, fmt.Errorf("Không còn bản ghi bố mẹ của trứng này")
		}
		p.Retired, p.HeldByMail = false, ""
		back = append(back, p)
	}
	if err := e.spend(c, itemSplit); err != nil {
		return nil, err
	}
	party := c.EffectiveParty()
	c.Eggs = slices.Delete(c.Eggs, i, i+1)
	var held []*pet.Pet
	for _, p := range back {
		full := e.petRoom(c, 1) != nil
		c.Pets = append(c.Pets, p)
		delete(c.Archive, p.ID)
		if full {
			held = append(held, p)
		}
	}
	if len(party) > 0 { // bố mẹ về kho; giữ nguyên đội đang có
		c.Party, c.ActivePetID = party, party[0]
	}
	c.ensureMain()
	// Khóa thư gồm bộ đếm: cùng một cặp có thể ghép rồi tách nhiều lần.
	mailEv, err := e.holdPetsInMail(c, held, "split:"+c.id("split"), "Linh thú trở về")
	if err != nil {
		return nil, err
	}
	return append([]Event{
		event("item_spend", "Đã dùng "+e.Data.Items[itemSplit].Name),
		event("egg_split", fmt.Sprintf("Trứng %s tách lại thành %s và %s", child.Name, back[0].Name, back[1].Name)),
	}, mailEv...), nil
}
