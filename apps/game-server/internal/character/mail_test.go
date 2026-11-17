package character

import (
	"encoding/json"
	"phimond/server/internal/content"
	"phimond/server/internal/mail"
	"strings"
	"testing"
)

// applyBox mô phỏng một lệnh bền: hòm thư chỉ ghi khi lệnh thành công (như persistence.MutateMail).
func applyBox(e *Engine, m *mail.Memory, c *Character, op string, d map[string]any) ([]Event, error) {
	b, _ := json.Marshal(d)
	tx := m.Begin(c.ID)
	ev, err := e.ApplyTx(c, op, b, tx)
	if err != nil {
		return nil, err
	}
	return ev, tx.Commit()
}

func open(m *mail.Memory, id string) []mail.Row {
	var out []mail.Row
	for _, r := range m.List(id, 0) {
		if r.ClaimedAt == nil {
			out = append(out, r)
		}
	}
	return out
}

func TestQuestOverflowGoesToMailAndClaimsOnce(t *testing.T) {
	e := engine(t)
	m := mail.NewMemory()
	c := veteran(e, "mailer", "Mailer", 5)
	atService(e, c)
	c.Quests["first_battle"] = &QuestState{Progress: 1}
	c.BagSlots = 1
	c.Inventory = map[string]int{"ether": 1}
	ev, err := applyBox(e, m, c, "quest.claim", map[string]any{"quest_id": "first_battle"})
	if err != nil {
		t.Fatal(err)
	}
	if !c.Quests["first_battle"].Claimed {
		t.Fatal("quest phải hoàn thành dù túi đầy")
	}
	rows := open(m, c.ID)
	if len(rows) != 1 || rows[0].Kind != mail.KindQuestOverflow || rows[0].Attach.Items["potion"] != 3 || !rows[0].MustDeliver {
		t.Fatalf("thư quest sai: %+v", rows)
	}
	gotNotice := false
	for _, x := range ev {
		gotNotice = gotNotice || x.Type == "mail_new"
	}
	if !gotNotice {
		t.Fatal("phải báo đồ vào hòm thư")
	}
	// Nhận khi túi còn đầy → từ chối, không đổi gì.
	before := c.Inventory["potion"]
	if _, err := applyBox(e, m, c, "mail.claim", map[string]any{"mail_id": rows[0].ID}); err == nil || !strings.Contains(err.Error(), "Túi đầy") {
		t.Fatalf("thiếu ô phải từ chối: %v", err)
	}
	if c.Inventory["potion"] != before || len(open(m, c.ID)) != 1 {
		t.Fatal("nhận thất bại không được đổi state/thư")
	}
	c.BagSlots = 10
	if _, err := applyBox(e, m, c, "mail.claim", map[string]any{"mail_id": rows[0].ID}); err != nil {
		t.Fatal(err)
	}
	if c.Inventory["potion"] != 3 || len(open(m, c.ID)) != 0 {
		t.Fatalf("nhận thư sai: potion=%d", c.Inventory["potion"])
	}
	if _, err := applyBox(e, m, c, "mail.claim", map[string]any{"mail_id": rows[0].ID}); err == nil {
		t.Fatal("nhận lại thư đã nhận phải bị từ chối")
	}
	if c.Inventory["potion"] != 3 {
		t.Fatal("không được nhân đôi")
	}
}

func TestClaimGrantCurrencyAndPet(t *testing.T) {
	e := engine(t)
	m := mail.NewMemory()
	c := veteran(e, "granted", "Granted", 6)
	if err := m.Insert(mail.Draft{ID: "grant_x", CharacterID: c.ID, Kind: mail.KindAdmin, SourceKey: "admin:x", Title: "Quà", MustDeliver: true,
		Attach: mail.Attachments{Crystals: 20, Gold: 50, Items: map[string]int{"potion": 2}, GrantPets: []mail.GrantPet{{SpeciesID: "species_0022", Level: 3}}}}); err != nil {
		t.Fatal(err)
	}
	if err := m.Insert(mail.Draft{ID: "grant_y", CharacterID: c.ID, Kind: mail.KindAdmin, SourceKey: "admin:x", Title: "trùng"}); err == nil {
		t.Fatal("cùng source_key phải bị chặn")
	}
	gold, pets := c.Gold, len(c.Pets)
	ev, err := applyBox(e, m, c, "mail.claim_all", nil)
	if err != nil {
		t.Fatal(err)
	}
	if c.Crystals != 20 || c.Gold != gold+50 || len(c.Pets) != pets+1 || c.Inventory["potion"] < 2 {
		t.Fatalf("nhận quà sai: crystals=%d gold=%d pets=%d", c.Crystals, c.Gold, len(c.Pets))
	}
	ledger := 0
	for _, x := range ev {
		if x.Ledger != nil {
			ledger++
		}
	}
	if ledger != 2 {
		t.Fatalf("cần sổ ghi cho vàng và Tinh Thạch, có %d", ledger)
	}
	if _, err := applyBox(e, m, c, "mail.claim_all", nil); err == nil {
		t.Fatal("không còn thư để nhận")
	}
}

func TestMailOpsWithoutBoxNeverLoseItems(t *testing.T) {
	e := engine(t)
	c := veteran(e, "nobox", "NoBox", 7)
	if err := applyErr(e, c, "mail.claim_all", nil); err == nil {
		t.Fatal("không có hòm thư thì từ chối")
	}
}

func TestHeldPetIsUnusable(t *testing.T) {
	e := engine(t)
	m := mail.NewMemory()
	c := veteran(e, "held", "Held", 8)
	b := e.NewPet(c, "species_0022", 5)
	b.HeldByMail = "m1"
	c.Pets = append(c.Pets, b)
	if err := applyErr(e, c, "pet.activate", map[string]any{"pet_id": b.ID}); err == nil {
		t.Fatal("pet đang chờ thư không được ra trận")
	}
	for _, id := range c.EffectiveParty() {
		if id == b.ID {
			t.Fatal("pet đang chờ thư không vào đội")
		}
	}
	if err := m.Insert(mail.Draft{ID: "m1", CharacterID: c.ID, Kind: mail.KindPetReturn, SourceKey: "split:r:1", Title: "Bố mẹ", MustDeliver: true, Attach: mail.Attachments{PetIDs: []string{b.ID}}}); err != nil {
		t.Fatal(err)
	}
	if _, err := applyBox(e, m, c, "mail.claim", map[string]any{"mail_id": "m1"}); err != nil {
		t.Fatal(err)
	}
	n := 0
	for _, p := range c.Pets {
		if p.ID == b.ID {
			n++
			if p.HeldByMail != "" || p.Level != 5 {
				t.Fatal("nhận thư chỉ gỡ cờ, giữ nguyên level")
			}
		}
	}
	if n != 1 {
		t.Fatal("mỗi pet id đúng một lần")
	}
}

func TestMilestoneOnce(t *testing.T) {
	e := engine(t)
	e.Data.Milestones = map[string]content.Milestone{"lv2": {Kind: "trainer_level", Value: 2, Title: "Cấp 2", Crystals: 5}}
	m := mail.NewMemory()
	c := veteran(e, "mile", "Mile", 9)
	atService(e, c)
	c.Level = 2
	for i := 0; i < 2; i++ {
		if _, err := applyBox(e, m, c, "pet.heal", nil); err != nil {
			t.Fatal(err)
		}
	}
	rows := open(m, c.ID)
	if len(rows) != 1 || rows[0].Attach.Crystals != 5 || !c.Milestones["lv2"] {
		t.Fatalf("mốc phải gửi đúng một thư: %+v", rows)
	}
}

func TestOverflowSoftCap(t *testing.T) {
	e := engine(t)
	e.Data.Rules.MailboxSoftCap = 1
	m := mail.NewMemory()
	c := veteran(e, "cap", "Cap", 10)
	m.Insert(mail.Draft{ID: "x", CharacterID: c.ID, Kind: mail.KindAdmin, SourceKey: "admin:x", Title: "x", MustDeliver: true})
	c.BagSlots = 1
	c.Inventory = map[string]int{"ether": 1}
	c.box = m.Begin(c.ID)
	ev, err := e.deliverItems(c, map[string]int{"potion": 1}, mail.KindOverflow, "", "")
	if err != nil || len(ev) != 1 || ev[0].Type != "item_lost" {
		t.Fatalf("vượt trần mềm: đồ rơi bị bỏ và báo, được %+v %v", ev, err)
	}
	ev, err = e.deliverItems(c, map[string]int{"potion": 1}, mail.KindQuestOverflow, "quest:q", "q")
	if err != nil || ev[0].Type != "mail_new" {
		t.Fatal("thư bắt buộc vẫn tạo khi vượt trần")
	}
}
