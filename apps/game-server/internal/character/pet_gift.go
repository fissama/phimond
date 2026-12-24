package character

import (
	"fmt"
	"slices"

	"phimond/server/internal/content"
)

// giftPartner tặng bạn ghép đầu tiên cho pet khởi đầu (P04, owner 2026-12-24): đã giám định, biết sẵn vài kỹ năng, vào đội
// nếu còn chỗ, không thì nằm trong kho. Nhân vật cũ không rõ pet khởi đầu thì lấy theo tộc của bản vẽ 2★ đã học, cuối cùng
// là một nhánh cố định.
func (e *Engine) giftPartner(c *Character, g content.PetGift) ([]Event, error) {
	if err := e.petRoom(c, 1); err != nil {
		return nil, err
	}
	partner, ok := e.Data.Rules.StarterPartners[c.Starter]
	if !ok {
		partner = e.partnerFor(c)
	}
	p := e.NewPet(c, partner.Species, g.Level)
	p.Appraised = true
	p.Skills = slices.Clone(partner.Skills)
	p.Learned = slices.Clone(partner.Skills)
	where := "vào đội"
	party := c.EffectiveParty()
	c.Pets = append(c.Pets, p)
	if len(party) < MaxParty {
		c.Party = append(party, p.ID)
		c.ActivePetID = c.Party[0]
	} else {
		c.Party = party
		where = "vào kho linh thú"
	}
	return []Event{{Type: "pet_gift", ActorID: p.ID, Message: fmt.Sprintf("Nhận %s Lv %d, %s", p.Name, p.Level, where)}}, nil
}

func (e *Engine) partnerFor(c *Character) content.StarterPartner {
	partners := e.Data.Rules.StarterPartners
	starters := make([]string, 0, len(partners))
	for id := range partners {
		starters = append(starters, id)
	}
	slices.Sort(starters)
	for _, bp := range c.Blueprints {
		for _, id := range starters {
			if sp := e.Data.Species[bp]; sp.Star == 2 && sp.Race == e.Data.Species[partners[id].Species].Race {
				return partners[id]
			}
		}
	}
	return partners[starters[0]]
}
