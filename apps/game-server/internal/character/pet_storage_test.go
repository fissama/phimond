package character

import (
	"strings"
	"testing"

	"phimond/server/internal/mail"
)

// P03 — kho linh thú 30 chỗ (+10 mỗi Chuồng Mở Rộng, tối đa 100), chặn nhận thêm khi đầy; đổi tên bằng Thẻ Đặt Tên.

func fillStorage(e *Engine, c *Character) {
	for petsStored(c) < e.petCapacity(c) {
		c.Pets = append(c.Pets, e.NewPet(c, "species_0001", 1))
	}
}

func TestPetStorageCapBlocksNewPets(t *testing.T) {
	e := engine(t)
	c := veteran(e, "ps", "Kho", 3)
	if e.petCapacity(c) != 30 {
		t.Fatalf("kho mặc định %d, muốn 30", e.petCapacity(c))
	}
	snap := e.Snapshot(c)["pet_storage"].(map[string]int)
	if snap["used"] != petsStored(c) || snap["max"] != 30 {
		t.Fatalf("snapshot kho: %v", snap)
	}
	fillStorage(e, c)
	// Rương Linh Thú: kho đầy thì không mở, không mất rương.
	c.Inventory["pet_chest_1"] = 1
	mustRefuse(t, e, c, "item.use", map[string]any{"item_id": "pet_chest_1"}, "Kho linh thú đầy (30/30)")
	if c.Inventory["pet_chest_1"] != 1 {
		t.Fatal("không được mất rương")
	}
	// Bắt: chặn trước khi tốn phù.
	c.MapID = "emerald_forest_main_woods"
	command(t, e, c, "world.encounter", nil)
	seal := c.Inventory["capture_seal"]
	mustRefuse(t, e, c, "battle.action", map[string]any{"battle_id": c.Battle.ID, "turn": 1, "choice": "capture"}, "Kho linh thú đầy")
	if c.Inventory["capture_seal"] != seal {
		t.Fatal("kho đầy: không được tốn phù")
	}
	c.Battle = nil
	// Thư tặng linh thú: chờ tới khi có chỗ, nhận trọn hoặc không.
	m := mail.NewMemory()
	if err := m.Insert(mail.Draft{ID: "gp", CharacterID: c.ID, Kind: mail.KindAdmin, SourceKey: "admin:gp", Title: "Quà", MustDeliver: true,
		Attach: mail.Attachments{Gold: 10, GrantPets: []mail.GrantPet{{SpeciesID: "species_0022", Level: 3}}}}); err != nil {
		t.Fatal(err)
	}
	gold := c.Gold
	if _, err := applyBox(e, m, c, "mail.claim", map[string]any{"mail_id": "gp"}); err == nil || !strings.Contains(err.Error(), "Kho linh thú đầy") {
		t.Fatalf("nhận thư tặng pet khi kho đầy: %v", err)
	}
	if c.Gold != gold {
		t.Fatal("thư nhận dở: không được cộng vàng")
	}
	// Thả một con → nhận được.
	command(t, e, c, "pet.release", map[string]any{"pet_id": c.Pets[len(c.Pets)-1].ID})
	if _, err := applyBox(e, m, c, "mail.claim", map[string]any{"mail_id": "gp"}); err != nil {
		t.Fatal(err)
	}
	// Chuồng Mở Rộng: +10, tối đa 100.
	c.Inventory["pet_storage_10"] = 9
	for want := 40; want <= 100; want += 10 {
		command(t, e, c, "item.use", map[string]any{"item_id": "pet_storage_10"})
		if e.petCapacity(c) != want {
			t.Fatalf("kho sau mở rộng %d, muốn %d", e.petCapacity(c), want)
		}
	}
	mustRefuse(t, e, c, "item.use", map[string]any{"item_id": "pet_storage_10"}, "tối đa (100")
	if c.Inventory["pet_storage_10"] != 2 {
		t.Fatalf("mở rộng tối đa rồi thì không tốn thêm: còn %d", c.Inventory["pet_storage_10"])
	}
}

func TestPetStorageOverCapKeepsExistingPets(t *testing.T) {
	e := engine(t)
	c := veteran(e, "po", "Cũ", 4)
	for i := 0; i < 40; i++ {
		c.Pets = append(c.Pets, e.NewPet(c, "species_0001", 1))
	}
	e.MigrateLegacy(c)
	if petsStored(c) != 41 {
		t.Fatalf("save cũ vượt kho phải giữ nguyên: %d", petsStored(c))
	}
	// Vẫn chơi bình thường (đặt đội, xem), chỉ không nhận thêm.
	command(t, e, c, "pet.party_set", map[string]any{"pet_ids": []string{c.Pets[0].ID, c.Pets[1].ID}})
	c.Inventory["pet_chest_1"] = 1
	mustRefuse(t, e, c, "item.use", map[string]any{"item_id": "pet_chest_1"}, "Kho linh thú đầy (41/30)")
}

func TestRenamePetNeedsCardAndValidName(t *testing.T) {
	e := engine(t)
	c := veteran(e, "rn", "Đặt", 5)
	p := c.Pets[0]
	mustRefuse(t, e, c, "pet.rename", map[string]any{"pet_id": p.ID, "name": "Bé Bọ"}, "Thẻ Đặt Tên")
	c.Inventory["rename_pet"] = 1
	mustRefuse(t, e, c, "pet.rename", map[string]any{"pet_id": p.ID, "name": "x"}, "2–16")
	mustRefuse(t, e, c, "pet.rename", map[string]any{"pet_id": p.ID, "name": "<script>"}, "2–16")
	command(t, e, c, "pet.rename", map[string]any{"pet_id": p.ID, "name": "  Bé   Bọ  "})
	if c.Pets[0].Name != "Bé Bọ" || c.Inventory["rename_pet"] != 0 {
		t.Fatalf("đổi tên: %q, thẻ còn %d", c.Pets[0].Name, c.Inventory["rename_pet"])
	}
	// Bán ở Chủ Tiệm Linh Thú Pomi.
	shop, _ := e.Data.ShopFor("pet_shop")
	if _, ok := stockEntry(shop, "rename_pet"); !ok {
		t.Fatal("Pomi phải bán Thẻ Đặt Tên")
	}
}

func TestAppraiseAtHaru(t *testing.T) {
	e := engine(t)
	c := veteran(e, "ap", "Giám", 6)
	h := e.Data.NPCs["pet_master"]
	if h.MapID == "" {
		t.Fatal("Lão Sư Haru phải có vị trí")
	}
	p := c.Pets[0]
	p.Appraised = false
	mustRefuse(t, e, c, "pet.appraise", map[string]any{"pet_id": p.ID}, "appraise")
	c.MapID, c.X, c.Y = h.MapID, h.X, h.Y+1
	gold := c.Gold
	command(t, e, c, "pet.appraise", map[string]any{"pet_id": p.ID})
	if !c.Pets[0].Appraised || c.Gold != gold-e.Data.Rules.AppraisalCost {
		t.Fatalf("giám định ở Haru: appraised=%v vàng %d→%d", c.Pets[0].Appraised, gold, c.Gold)
	}
	mustRefuse(t, e, c, "pet.appraise", map[string]any{"pet_id": p.ID}, "đã được giám định")
}

// P03-R04: dung hợp ở Lão Sư Haru; lỗi nói rõ điều kiện thiếu.
func TestBreedAtHaruExplainsMissingConditions(t *testing.T) {
	e := engine(t)
	c := veteran(e, "br", "Lai", 30)
	h := e.Data.NPCs["pet_master"]
	c.MapID, c.X, c.Y = h.MapID, h.X, h.Y+1
	a := e.newPet(c, "species_0111", 30, uniformGrades("B"))
	b := e.newPet(c, "species_0022", 10, uniformGrades("B"))
	a.Gender, b.Gender = "female", "female"
	c.Pets = append(c.Pets, a, b)
	c.Level = 30
	args := map[string]any{"parent_a": a.ID, "parent_b": b.ID, "recipe_id": "snail_refinement"}
	mustRefuse(t, e, c, "breeding.synthesize", args, "Chưa mở bản vẽ")
	c.Recipes = []string{"snail_refinement"}
	mustRefuse(t, e, c, "breeding.synthesize", map[string]any{"parent_a": b.ID, "parent_b": a.ID, "recipe_id": "snail_refinement"}, "con chính Hoa Loa")
	mustRefuse(t, e, c, "breeding.synthesize", args, "Lv 20")
	c.Pets[len(c.Pets)-1].Level = 25
	// Owner 2026-12-15: dung hợp chỉ cần bản vẽ đã mở, đủ cấp và đủ vật phẩm — không xét giới tính (hai con cùng là cái ở đây).
	c.Gold = 0
	mustRefuse(t, e, c, "breeding.synthesize", args, "Thiếu vàng hoặc nguyên liệu")
	c.Gold, c.Inventory["synthesis_soul"] = 100, 1
	command(t, e, c, "breeding.synthesize", args)
	child := c.Pets[len(c.Pets)-1]
	if child.Generation != 2 || child.SpeciesID != "species_0111" {
		t.Fatalf("con lai: %+v", child)
	}
}
