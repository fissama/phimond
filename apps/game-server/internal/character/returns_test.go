package character

import (
	"phimond/server/internal/mail"
	"phimond/server/internal/pet"
	"testing"
)

// R03b: pet bố mẹ chờ thư — không nhân bản, không dùng được, nhận lần lượt, giữ nguyên level.
func TestHoldPetsInMailKeepsIdentity(t *testing.T) {
	e := engine(t)
	m := mail.NewMemory()
	c := veteran(e, "split", "Split", 41)
	a, b := e.NewPet(c, "species_0022", 20), e.NewPet(c, "species_0023", 25)
	c.Pets = append(c.Pets, a, b)
	c.box = m.Begin(c.ID)
	if _, err := e.holdPetsInMail(c, []*pet.Pet{a, b}, "split:req1", "Bố mẹ trở về"); err != nil {
		t.Fatal(err)
	}
	if _, err := e.holdPetsInMail(c, []*pet.Pet{a}, "split:req1", "x"); err == nil {
		t.Fatal("pet đã chờ thư không được giữ lần hai")
	}
	c.box.(*mail.MemTx).Commit()
	c.box = nil
	rows := open(m, c.ID)
	if len(rows) != 2 || rows[0].Attach.PetIDs[0] == rows[1].Attach.PetIDs[0] {
		t.Fatalf("mỗi pet một thư: %+v", rows)
	}
	for _, id := range c.EffectiveParty() {
		if id == a.ID || id == b.ID {
			t.Fatal("pet chờ thư không vào đội")
		}
	}
	if _, err := applyBox(e, m, c, "mail.claim", map[string]any{"mail_id": a.HeldByMail}); err != nil {
		t.Fatal(err)
	}
	seen := map[string]int{}
	for _, p := range c.Pets {
		seen[p.ID]++
		if p.ID == a.ID && (p.HeldByMail != "" || p.Level != 20) {
			t.Fatal("nhận thư: gỡ cờ, giữ level")
		}
		if p.ID == b.ID && p.HeldByMail == "" {
			t.Fatal("pet còn lại vẫn chờ thư")
		}
	}
	for id, n := range seen {
		if n != 1 {
			t.Fatalf("pet %s xuất hiện %d lần", id, n)
		}
	}
}
