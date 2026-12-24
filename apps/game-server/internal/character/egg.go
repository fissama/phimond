package character

import (
	"fmt"
	"slices"

	"phimond/server/internal/pet"
)

// P16-S01 — trứng (thiết kế .ai/plan/phases/P16-breeding/P16-design.md §5).
//
// Trứng giữ sẵn một linh thú Lv1 đã chốt tư chất; nở là chuyển nguyên bản ghi đó ra c.Pets, không rút ngẫu nhiên lại.
// Mỗi trứng chiếm 1 ô túi như trang bị chưa mặc.

// Nguồn trứng.
const (
	EggCapture = "capture"
	EggChest   = "chest"
)

// Egg là một quả trứng trong túi.
type Egg struct {
	ID     string `json:"id"`
	Source string `json:"source"`
	// Pet: linh thú bên trong (Lv1). Tư chất ẩn tới khi giám định, như linh thú đã nở.
	Pet *pet.Pet `json:"pet"`
	// Roll: lần tẩy gần nhất, để người chơi thấy vừa ra gì; Pending = chờ chọn bộ cũ hay bộ mới.
	Roll *EggRoll `json:"roll,omitempty"`
}

// EggRoll là kết quả một lần tẩy tư chất.
type EggRoll struct {
	Stat    string            `json:"stat,omitempty"`
	Old     map[string]string `json:"old"`
	New     map[string]string `json:"new"`
	Pending bool              `json:"pending,omitempty"`
}

// bagInstanceSlots: số ô túi do món không xếp chồng chiếm (trang bị chưa mặc và trứng).
func bagInstanceSlots(c *Character) int { return gearBagSlots(c) + len(c.Eggs) }

// withEggs: mọi linh thú đang giữ, kể cả còn trong trứng (mốc theo sao và thế hệ tính ngay khi có trứng).
func (c *Character) withEggs() []*pet.Pet {
	out := slices.Clone(c.Pets)
	for _, g := range c.Eggs {
		out = append(out, g.Pet)
	}
	return out
}

// eggRoom kiểm túi còn ô cho một trứng nữa.
func (e *Engine) eggRoom(c *Character) error {
	if e.bagUsed(c)+1 <= e.bagCapacity(c) {
		return nil
	}
	return fmt.Errorf("Túi đầy (%d/%d): cần 1 ô trống để giữ trứng", e.bagUsed(c), e.bagCapacity(c))
}

func (e *Engine) addEgg(c *Character, p *pet.Pet, source string) *Egg {
	g := &Egg{ID: c.id("egg"), Source: source, Pet: p}
	c.Eggs = append(c.Eggs, g)
	return g
}

// captureEgg: trứng của con thú hoang vừa bắt. Tạo linh thú mới Lv1 (tư chất rút theo P11, kế thừa 0, chưa có kỹ năng),
// không sửa con trong trận: thưởng cuối trận vẫn tính theo cấp quái lúc đánh.
func (e *Engine) captureEgg(c *Character, wild *pet.Pet) *Egg {
	p := e.newPet(c, wild.SpeciesID, 1, rollGrades(&c.RNG))
	p.Gender = wild.Gender
	return e.addEgg(c, p, EggCapture)
}

// eggAt tìm trứng và kiểm đang đứng cạnh người ấp.
func (e *Engine) eggAt(c *Character, id string) (int, error) {
	if e.near(c, "hatch") != nil {
		return 0, fmt.Errorf("Hãy tới gặp Ấp Sư Nimu ở Phòng thú cưng")
	}
	return findEgg(c, id)
}

func findEgg(c *Character, id string) (int, error) {
	if i := slices.IndexFunc(c.Eggs, func(g *Egg) bool { return g.ID == id }); i >= 0 {
		return i, nil
	}
	return 0, fmt.Errorf("Không tìm thấy trứng")
}

// hatchEgg: nở ngay thành Lv1 và vào thẳng đội. Đội đủ 3 (P16-D06) hoặc kho đầy thì từ chối, trứng còn nguyên.
func (e *Engine) hatchEgg(c *Character, id string) ([]Event, error) {
	i, err := e.eggAt(c, id)
	if err != nil {
		return nil, err
	}
	if c.Eggs[i].pending() {
		return nil, errPickFirst
	}
	party := c.EffectiveParty()
	if len(party) >= MaxParty {
		return nil, fmt.Errorf("Đội đã đủ %d linh thú. Cất bớt một con về kho rồi ấp", MaxParty)
	}
	if err := e.petRoom(c, 1); err != nil {
		return nil, err
	}
	p := c.Eggs[i].Pet
	c.Eggs = slices.Delete(c.Eggs, i, i+1)
	e.Recalculate(p)
	p.HP, p.MP = p.MaxHP, p.MaxMP
	c.Pets = append(c.Pets, p)
	c.Party = append(party, p.ID)
	c.ActivePetID = c.Party[0]
	e.progress(c, "pet_hatch", p.SpeciesID)
	return []Event{{Type: "pet_hatch", ActorID: p.ID, Message: p.Name + " đã nở và vào đội"}}, nil
}

// appraiseEgg: xem tư chất trước khi ấp, cùng giá giám định linh thú; nở ra vẫn là đã giám định.
func (e *Engine) appraiseEgg(c *Character, id string) ([]Event, error) {
	i, err := e.eggAt(c, id)
	if err != nil {
		return nil, err
	}
	return e.appraise(c, c.Eggs[i].Pet)
}

func (e *Engine) discardEgg(c *Character, id string) ([]Event, error) {
	i, err := findEgg(c, id)
	if err != nil {
		return nil, err
	}
	if len(c.Eggs) == 1 && petsStored(c) == 0 {
		return nil, fmt.Errorf("Đây là linh thú cuối cùng của bạn, hãy ấp nó")
	}
	name := c.Eggs[i].Pet.Name
	c.Eggs = slices.Delete(c.Eggs, i, i+1)
	return []Event{event("item_discard", "Đã bỏ trứng "+name)}, nil
}
