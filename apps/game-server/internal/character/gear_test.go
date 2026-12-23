package character

import (
	"encoding/json"
	"math/big"
	"strings"
	"testing"

	"phimond/server/internal/content"
	"phimond/server/internal/mail"

	"phimond/server/internal/pet"
)

// P14 — trang bị pet: rèn, mặc/tháo theo sao, chỉ số vào trận, cường hoá tụt cấp, phân giải, kế thừa cấp khi
// rèn lên sao, tháo đồ khi pet rời đội (túi/thư), tính lại khi nạp.

// atSmith đặt nhân vật đứng ngay dưới Thợ Rèn Gorun ở Thương Phố, có sẵn vàng.
func atSmith(t *testing.T, e *Engine, id string, seed uint64) *Character {
	t.Helper()
	c := veteran(e, id, id, seed)
	n, ok := e.Data.NPCs["mk_smith"]
	if !ok || n.MapID != "city_market" || !has(n.Roles, "forge") || !has(n.Roles, "shop") {
		t.Fatalf("Thợ Rèn Gorun chưa được đặt ở Thương Phố: %+v", n)
	}
	c.MapID, c.X, c.Y = n.MapID, n.X, n.Y+1
	c.Gold = 1_000_000
	return c
}

func giveForge(e *Engine, c *Character, star, sets int) {
	st, _ := e.Data.Gear.Star(star)
	for id, n := range st.Forge.Materials {
		c.Inventory[id] += n * sets
	}
}

func forge(t *testing.T, e *Engine, c *Character, slot string, star int) *GearItem {
	t.Helper()
	giveForge(e, c, star, 1)
	command(t, e, c, "gear.forge", map[string]any{"gear_slot": slot, "star": star})
	return c.Gear[len(c.Gear)-1]
}

func gearByID(c *Character, id string) *GearItem {
	for _, g := range c.Gear {
		if g.ID == id {
			return g
		}
	}
	return nil
}

func TestGearCatalogShipsSixSlotsAndSmith(t *testing.T) {
	e := engine(t)
	g := e.Data.Gear
	if g == nil || len(g.Slots) != 6 || g.MaxPlus != 10 {
		t.Fatalf("catalog trang bị: %+v", g)
	}
	want := []string{"weapon", "armor", "boots", "ring", "necklace", "amulet"}
	for i, s := range g.Slots {
		if s.ID != want[i] {
			t.Fatalf("ô %d = %s, muốn %s (D36-6)", i, s.ID, want[i])
		}
	}
	shop, ok := e.Data.ShopFor("mk_smith")
	if !ok || shop.Currency != "gold" {
		t.Fatal("Thợ Rèn phải có quầy vàng")
	}
	for _, en := range shop.Stock {
		if it := e.Data.Items[en.Item]; it.Ref == nil || it.Ref.Star > 3 {
			t.Fatalf("Thợ Rèn chỉ bán bậc 1–3, có %s", en.Item)
		}
	}
	cry, _ := e.Data.ShopFor(content.CrystalShopID)
	for _, id := range []string{"ore_4", "hide_5", "essence_4", "enh_4", "enh_5", "enhance_guard"} {
		if _, ok := stockEntry(cry, id); !ok {
			t.Fatalf("quầy Tinh Thạch thiếu %s (D36-2/5)", id)
		}
	}
	// Ngân sách: 5★ +10 dòng chính ≈ 27% (D36-6), 1★ +0 = 5%.
	w, _ := g.Slot("weapon")
	if v := g.MainValue(5, w.Main[0], 10); v != 2700 {
		t.Fatalf("vũ khí 5★ +10 = %d bp, muốn 2700", v)
	}
	if v := g.MainValue(1, w.Main[0], 0); v != 500 {
		t.Fatalf("vũ khí 1★ +0 = %d bp, muốn 500", v)
	}
}

func TestForgeNeedsSmithMaterialsGoldAndBagSlot(t *testing.T) {
	e := engine(t)
	c := veteran(e, "far", "Far", 1)
	c.Gold = 10_000
	giveForge(e, c, 1, 1)
	mustRefuse(t, e, c, "gear.forge", map[string]any{"gear_slot": "weapon", "star": 1}, "Thợ Rèn")

	c = atSmith(t, e, "fg", 2)
	mustRefuse(t, e, c, "gear.forge", map[string]any{"gear_slot": "weapon", "star": 1}, "Thiếu nguyên liệu")
	mustRefuse(t, e, c, "gear.forge", map[string]any{"gear_slot": "hat", "star": 1}, "Ô trang bị")
	mustRefuse(t, e, c, "gear.forge", map[string]any{"gear_slot": "weapon", "star": 6}, "Sao")
	giveForge(e, c, 1, 1)
	c.Gold = 10
	mustRefuse(t, e, c, "gear.forge", map[string]any{"gear_slot": "weapon", "star": 1}, "Không đủ vàng")
	c.Gold = 1000
	used := e.bagUsed(c)
	ev := command(t, e, c, "gear.forge", map[string]any{"gear_slot": "weapon", "star": 1})
	if len(c.Gear) != 1 || c.Gold != 930 || c.Inventory["ore_1"] != 0 || c.Inventory["essence_1"] != 0 {
		t.Fatalf("rèn 1★: gear %d, vàng %d, inv %v", len(c.Gear), c.Gold, c.Inventory)
	}
	g := c.Gear[0]
	if g.Slot != "weapon" || g.Star != 1 || g.Plus != 0 || len(g.Subs) != 0 || g.PetID != "" {
		t.Fatalf("món rèn: %+v", g)
	}
	if !strings.Contains(ev[0].Message, "Vuốt Đồng") {
		t.Fatalf("thông báo: %v", ev[0].Message)
	}
	// Nguyên liệu 1★ hết sạch (giải phóng 3 ô) và món mới chiếm 1 ô.
	if got := e.bagUsed(c); got != used-3+1 {
		t.Fatalf("ô túi %d, muốn %d", got, used-3+1)
	}
	c.Gold = 1_000_000
	// Đồ 4★/5★ có 2 dòng phụ, không trùng nhau và không trùng dòng chính.
	g5 := forge(t, e, c, "weapon", 5)
	if len(g5.Subs) != 2 || g5.Subs[0].Stat == g5.Subs[1].Stat {
		t.Fatalf("5★ cần 2 dòng phụ khác nhau: %+v", g5.Subs)
	}
	for _, s := range g5.Subs {
		if s.Stat == "atk" || s.Stat == "mag" || s.RollPM < 0 || s.RollPM > 1000 {
			t.Fatalf("dòng phụ sai: %+v", s)
		}
	}
	// Túi đầy: không rèn được, không mất nguyên liệu.
	c.BagSlots = 0
	for i := 0; e.bagUsed(c) < e.bagCapacity(c); i++ {
		c.Gear = append(c.Gear, &GearItem{ID: c.id("gear"), Slot: "armor", Star: 1})
	}
	giveForge(e, c, 1, 1)
	mustRefuse(t, e, c, "gear.forge", map[string]any{"gear_slot": "ring", "star": 1}, "Túi đầy")
}

func TestEquipExactStarSwapAndStats(t *testing.T) {
	e := engine(t)
	c := atSmith(t, e, "eq", 3)
	p := c.Pets[0] // 1★
	baseHP, baseAtk := p.MaxHP, e.permanentMilli(p, "atk")
	neck := forge(t, e, c, "necklace", 1)
	w2 := forge(t, e, c, "weapon", 2)
	mustRefuse(t, e, c, "gear.equip", map[string]any{"gear_id": w2.ID, "pet_id": p.ID}, "chỉ linh thú 2★")
	command(t, e, c, "gear.equip", map[string]any{"gear_id": neck.ID, "pet_id": p.ID})
	p = c.Pets[0]
	if gearByID(c, neck.ID).PetID != p.ID || p.Gear == nil || p.Gear.PctBP["hp"] != 500 {
		t.Fatalf("mặc Dây chuyền: %+v", p.Gear)
	}
	// Owner 2026-12-15: dòng chính % kèm phần cộng thẳng (1★: main_add 2 × hp mult 8 = +16), cộng trước khi nhân % (P11 F04).
	if p.Gear.FlatMilli["hp"] != 16000 {
		t.Fatalf("phần cộng thẳng HP 1★: %v", p.Gear.FlatMilli)
	}
	if want := int(((baseHP + 16) * 1000) * 10500 / 10000 / 1000); p.MaxHP < want-1 || p.MaxHP > want+1 || p.MaxHP <= baseHP {
		t.Fatalf("HP tối đa %d → %d, muốn ≈ %d", baseHP, p.MaxHP, want)
	}
	if p.HP > p.MaxHP || p.Gear.Stats["hp"] != p.MaxHP {
		t.Fatalf("HP hiển thị: %d/%d stats %v", p.HP, p.MaxHP, p.Gear.Stats)
	}
	// Vũ khí 1★: +2 công/phép rồi +5% vào chỉ số trận (P11 F04: (P + flat) × (1 + %)), không đổi chỉ số vĩnh viễn.
	w1 := forge(t, e, c, "weapon", 1)
	command(t, e, c, "gear.equip", map[string]any{"gear_id": w1.ID, "pet_id": p.ID})
	p = c.Pets[0]
	if e.permanentMilli(p, "atk") != baseAtk {
		t.Fatal("trang bị không được đổi chỉ số vĩnh viễn (kế thừa)")
	}
	u := unit(p, "player")
	got := e.eff(u, "atk")
	want := big.NewRat((baseAtk+2000)*10500, 10_000_000)
	if got.Cmp(want) != 0 {
		t.Fatalf("ATK trận %s, muốn %s", got.FloatString(3), want.FloatString(3))
	}
	// Đổi món cùng ô: món cũ về túi, số ô túi không đổi.
	w1b := forge(t, e, c, "weapon", 1)
	used := e.bagUsed(c)
	command(t, e, c, "gear.equip", map[string]any{"gear_id": w1b.ID, "pet_id": p.ID})
	if gearByID(c, w1.ID).PetID != "" || gearByID(c, w1b.ID).PetID != c.Pets[0].ID || e.bagUsed(c) != used {
		t.Fatalf("đổi món: cũ %q mới %q ô %d→%d", gearByID(c, w1.ID).PetID, gearByID(c, w1b.ID).PetID, used, e.bagUsed(c))
	}
	// Tháo: về túi, chỉ số về như cũ.
	command(t, e, c, "gear.unequip", map[string]any{"gear_id": neck.ID})
	if c.Pets[0].MaxHP != baseHP {
		t.Fatalf("tháo Dây chuyền: HP tối đa %d, muốn %d", c.Pets[0].MaxHP, baseHP)
	}
	mustRefuse(t, e, c, "gear.unequip", map[string]any{"gear_id": neck.ID}, "trong túi")
	// Nhẫn cộng bạo kích.
	ring := forge(t, e, c, "ring", 1)
	command(t, e, c, "gear.equip", map[string]any{"gear_id": ring.ID, "pet_id": c.Pets[0].ID})
	if critBonus(unit(c.Pets[0], "player")) != 10 {
		t.Fatalf("Nhẫn 1★ +0: bạo kích +%d‰, muốn +10", critBonus(unit(c.Pets[0], "player")))
	}
	// Pet 2★ mặc được đồ 2★.
	p2 := e.NewPet(c, "species_0008", 5)
	c.Pets = append(c.Pets, p2)
	command(t, e, c, "gear.equip", map[string]any{"gear_id": w2.ID, "pet_id": p2.ID})
	// Chuyển món đang mặc sang pet khác cùng sao.
	p1b := e.NewPet(c, "species_0001", 5)
	c.Pets = append(c.Pets, p1b)
	command(t, e, c, "gear.equip", map[string]any{"gear_id": ring.ID, "pet_id": p1b.ID})
	if c.Pets[0].Gear.CritPM != 0 || gearByID(c, ring.ID).PetID != p1b.ID {
		t.Fatal("chuyển Nhẫn sang pet khác")
	}
}

func TestGearAppliesInBattleSnapshotAndBlocksDuringBattle(t *testing.T) {
	e := engine(t)
	c := atSmith(t, e, "bt", 4)
	w := forge(t, e, c, "weapon", 1)
	command(t, e, c, "gear.equip", map[string]any{"gear_id": w.ID, "pet_id": c.Pets[0].ID})
	m := e.Data.Maps["emerald_forest_main_woods"]
	c.MapID, c.X, c.Y = m.ID, m.SpawnDefault.X, m.SpawnDefault.Y
	command(t, e, c, "world.encounter", nil)
	me := sideUnits(c.Battle, "player")[0]
	if me.Pet.Gear == nil || me.Pet.Gear.PctBP["atk"] != 500 {
		t.Fatalf("đơn vị trong trận phải mang ảnh chụp trang bị: %+v", me.Pet.Gear)
	}
	mustRefuse(t, e, c, "gear.unequip", map[string]any{"gear_id": w.ID}, "finish your battle")
	snap := e.Snapshot(c)
	b, _ := json.Marshal(snap["battle"])
	if strings.Contains(string(b), "pct_bp") {
		t.Fatal("snapshot trận không lộ dữ liệu pet")
	}
}

func TestEnhanceSuccessFailDropGuardAndCap(t *testing.T) {
	e := engine(t)
	c := atSmith(t, e, "en", 5)
	g := forge(t, e, c, "armor", 1)
	mustRefuse(t, e, c, "gear.enhance", map[string]any{"gear_id": g.ID}, "Thiếu nguyên liệu")
	c.Inventory["enh_1"] = 500
	c.Inventory["enhance_guard"] = 50
	// +1..+3 luôn thành công; giá tăng theo cấp.
	for want := 1; want <= 3; want++ {
		gold := c.Gold
		command(t, e, c, "gear.enhance", map[string]any{"gear_id": g.ID})
		if gearByID(c, g.ID).Plus != want || gold-c.Gold != 15*want {
			t.Fatalf("+%d: được +%d, vàng −%d", want, gearByID(c, g.ID).Plus, gold-c.Gold)
		}
	}
	mustRefuse(t, e, c, "gear.enhance", map[string]any{"gear_id": g.ID, "guard": true}, "Chỉ cần Bùa Bảo Hộ")
	// Ép lên +7 rồi thử nhiều lần: trượt từ +7 tụt về +6, không bao giờ dưới +5, không mất món.
	gg := gearByID(c, g.ID)
	gg.Plus = 7
	sawDrop, sawGuard, sawSuccess := false, false, false
	for i := 0; i < 400 && !(sawDrop && sawGuard && sawSuccess); i++ {
		gg = gearByID(c, g.ID)
		if gg == nil {
			t.Fatal("cường hoá làm mất món")
		}
		if gg.Plus >= 9 || gg.Plus < 6 {
			gg.Plus = 7
		}
		before, streak := gg.Plus, gg.FailStreak
		guard := i%2 == 1
		guards := c.Inventory["enhance_guard"]
		ev := command(t, e, c, "gear.enhance", map[string]any{"gear_id": g.ID, "guard": guard})
		gg = gearByID(c, g.ID)
		switch ev[0].Detail {
		case "success":
			sawSuccess = true
			if gg.Plus != before+1 || gg.FailStreak != 0 {
				t.Fatalf("thành công: +%d → +%d, streak %d", before, gg.Plus, gg.FailStreak)
			}
		case "drop":
			sawDrop = true
			if guard || gg.Plus != max(5, before-1) || gg.FailStreak != streak+1 {
				t.Fatalf("tụt: +%d → +%d (guard %v)", before, gg.Plus, guard)
			}
		case "guarded":
			sawGuard = true
			if !guard || gg.Plus != before {
				t.Fatalf("bùa bảo hộ: +%d → +%d", before, gg.Plus)
			}
		default:
			t.Fatalf("kết quả lạ %q", ev[0].Detail)
		}
		if guard && c.Inventory["enhance_guard"] != guards-1 {
			t.Fatal("Bùa Bảo Hộ phải mất sau lần thử")
		}
		if c.Inventory["enh_1"] < 10 {
			c.Inventory["enh_1"] = 500
		}
		if c.Inventory["enhance_guard"] < 2 {
			c.Inventory["enhance_guard"] = 50
		}
	}
	if !sawDrop || !sawGuard || !sawSuccess {
		t.Fatalf("không gặp đủ kết quả: tụt %v, bảo hộ %v, thành công %v", sawDrop, sawGuard, sawSuccess)
	}
	// Ở +5..+6 trượt không tụt dưới +5 (sàn an toàn); tỉ lệ cộng dồn sau mỗi lần trượt.
	gg.Plus, gg.FailStreak = 5, 3
	_, stones, _, rate, _ := e.enhanceCost(gg)
	if rate != 6500+3*500 || stones != 2 {
		t.Fatalf("+5→+6: tỉ lệ %d, đá %d", rate, stones)
	}
	gg.Plus = 10
	mustRefuse(t, e, c, "gear.enhance", map[string]any{"gear_id": g.ID}, "tối đa")
}

func TestSalvageAndCarryForge(t *testing.T) {
	e := engine(t)
	c := atSmith(t, e, "sv", 6)
	g := forge(t, e, c, "boots", 2)
	command(t, e, c, "gear.equip", map[string]any{"gear_id": g.ID, "pet_id": func() string {
		p := e.NewPet(c, "species_0008", 5)
		c.Pets = append(c.Pets, p)
		return p.ID
	}()})
	mustRefuse(t, e, c, "gear.salvage", map[string]any{"gear_id": g.ID}, "tháo")
	command(t, e, c, "gear.unequip", map[string]any{"gear_id": g.ID})
	command(t, e, c, "gear.salvage", map[string]any{"gear_id": g.ID})
	// 2★ cần 3 mỗi loại → trả 60% = 1 mỗi loại.
	if len(c.Gear) != 0 || c.Inventory["ore_2"] != 1 || c.Inventory["hide_2"] != 1 || c.Inventory["essence_2"] != 1 {
		t.Fatalf("phân giải: gear %d inv %v", len(c.Gear), c.Inventory)
	}
	// Kế thừa cấp: phôi 1★ +5 → món 2★ +2 (50%, làm tròn xuống); phôi sai sao/ô bị từ chối.
	old := forge(t, e, c, "ring", 1)
	old.Plus = 5
	wrong := forge(t, e, c, "armor", 1)
	giveForge(e, c, 2, 1)
	mustRefuse(t, e, c, "gear.forge", map[string]any{"gear_slot": "ring", "star": 2, "gear_id": wrong.ID}, "Phôi")
	mustRefuse(t, e, c, "gear.forge", map[string]any{"gear_slot": "ring", "star": 3, "gear_id": old.ID}, "Phôi")
	command(t, e, c, "gear.forge", map[string]any{"gear_slot": "ring", "star": 2, "gear_id": old.ID})
	if gearByID(c, old.ID) != nil {
		t.Fatal("phôi phải mất")
	}
	nw := c.Gear[len(c.Gear)-1]
	if nw.Star != 2 || nw.Slot != "ring" || nw.Plus != 2 {
		t.Fatalf("món mới %+v", nw)
	}
	command(t, e, c, "gear.discard", map[string]any{"gear_id": wrong.ID})
	if gearByID(c, wrong.ID) != nil {
		t.Fatal("bỏ món")
	}
}

func TestReleaseStripsGearToBagOrMail(t *testing.T) {
	e := engine(t)
	m := mail.NewMemory()
	c := atSmith(t, e, "rl", 7)
	extra := e.NewPet(c, "species_0001", 5)
	c.Pets = append(c.Pets, extra)
	a := forge(t, e, c, "weapon", 1)
	b := forge(t, e, c, "armor", 1)
	for _, g := range []*GearItem{a, b} {
		command(t, e, c, "gear.equip", map[string]any{"gear_id": g.ID, "pet_id": extra.ID})
	}
	// Túi chỉ còn 1 ô: 1 món về túi, 1 món vào thư equipment_return.
	c.BagSlots = 0
	for e.bagCapacity(c)-e.bagUsed(c) > 1 {
		c.Gear = append(c.Gear, &GearItem{ID: c.id("gear"), Slot: "boots", Star: 1})
	}
	// Không có hòm thư: từ chối cả lệnh, không mất đồ.
	if err := applyErr(e, c, "pet.release", map[string]any{"pet_id": extra.ID}); err == nil || !strings.Contains(err.Error(), "Túi đầy") {
		t.Fatalf("thả pet khi túi đầy không có thư: %v", err)
	}
	if _, err := applyBox(e, m, c, "pet.release", map[string]any{"pet_id": extra.ID}); err != nil {
		t.Fatal(err)
	}
	rows := open(m, c.ID)
	if len(rows) != 1 || rows[0].Kind != mail.KindEquipmentReturn || len(rows[0].Attach.EquipmentIDs) != 1 {
		t.Fatalf("thư trả đồ: %+v", rows)
	}
	held := gearByID(c, rows[0].Attach.EquipmentIDs[0])
	if held == nil || held.HeldByMail != rows[0].ID || held.PetID != "" {
		t.Fatalf("món chờ thư: %+v", held)
	}
	for _, g := range c.Gear {
		if g.PetID == extra.ID {
			t.Fatal("pet đã thả vẫn mặc đồ")
		}
	}
	mustRefuse(t, e, c, "gear.discard", map[string]any{"gear_id": held.ID}, "hòm thư")
	// Nhận thư khi túi đầy → từ chối; dọn 1 ô → nhận được.
	if _, err := applyBox(e, m, c, "mail.claim", map[string]any{"mail_id": rows[0].ID}); err == nil {
		t.Fatal("nhận thư trang bị khi túi đầy phải bị từ chối")
	}
	c.Gear = c.Gear[:len(c.Gear)-1]
	for _, g := range c.Gear {
		if g.PetID == "" && g.HeldByMail == "" && g.Slot == "boots" {
			c.Gear = removeGear(c.Gear, g)
			break
		}
	}
	if _, err := applyBox(e, m, c, "mail.claim", map[string]any{"mail_id": rows[0].ID}); err != nil {
		t.Fatal(err)
	}
	if gearByID(c, held.ID).HeldByMail != "" {
		t.Fatal("nhận thư phải gỡ cờ chờ thư")
	}
}

func TestStrengthenDonorGearReturns(t *testing.T) {
	e := engine(t)
	c := atSmith(t, e, "st", 8)
	atService(e, c)
	donor := e.NewPet(c, "species_0001", 5)
	c.Pets = append(c.Pets, donor)
	g := forge(t, e, c, "amulet", 1)
	command(t, e, c, "gear.equip", map[string]any{"gear_id": g.ID, "pet_id": donor.ID})
	command(t, e, c, "pet.strengthen", map[string]any{"pet_id": c.Pets[0].ID, "donor_id": donor.ID})
	if gearByID(c, g.ID).PetID != "" {
		t.Fatal("đồ của pet làm nguyên liệu phải về túi")
	}
}

func TestLoadRefreshesGearFromCatalog(t *testing.T) {
	e := engine(t)
	c := atSmith(t, e, "ld", 9)
	g := forge(t, e, c, "armor", 1)
	command(t, e, c, "gear.equip", map[string]any{"gear_id": g.ID, "pet_id": c.Pets[0].ID})
	e.MigrateLegacy(c) // lần đầu có thể chuẩn hóa dữ liệu pet cũ (ngoài P14)
	if e.MigrateLegacy(c) {
		t.Fatal("nạp lại không đổi gì thì không được báo thay đổi")
	}
	// Chỉnh ngân sách trong catalog: lần nạp sau áp cho đồ đã rèn.
	e.Data.Gear.Stars[0].Main.PctBP = 700
	if !e.MigrateLegacy(c) || c.Pets[0].Gear.PctBP["def"] != 700 {
		t.Fatalf("tính lại khi nạp: %+v", c.Pets[0].Gear)
	}
	// Pet đổi sao (P16 nâng sao): đồ khác sao tự về túi.
	c.Pets[0].Star = 2
	e.refreshGear(c)
	if gearByID(c, g.ID).PetID != "" {
		t.Fatal("pet đổi sao: đồ 1★ phải về túi")
	}
	c.Pets[0].Star = 1
	command(t, e, c, "gear.equip", map[string]any{"gear_id": g.ID, "pet_id": c.Pets[0].ID})
	// Món trỏ tới pet đã thả (dữ liệu hỏng) được trả về túi.
	c.Pets[0].Retired = true
	e.MigrateLegacy(c)
	if gearByID(c, g.ID).PetID != "" || c.Pets[0].Gear != nil {
		t.Fatal("món của pet không dùng được phải về túi")
	}
	// Snapshot gửi trang bị đã tính dòng chỉ số.
	snap := e.Snapshot(c)
	b, _ := json.Marshal(snap["gear"])
	if !strings.Contains(string(b), `"name":"Giáp Da Thô"`) || !strings.Contains(string(b), `"main":[{"stat":"def","kind":"pct","value":700},{"stat":"def","kind":"flat","value":2}]`) {
		t.Fatalf("snapshot gear: %s", b)
	}
	if bag := snap["bag"].(map[string]int); bag["used"] != e.bagUsed(c) {
		t.Fatal("snapshot ô túi")
	}
}

func TestNoGearCatalogMeansClosed(t *testing.T) {
	e := engine(t)
	c := atSmith(t, e, "nc", 10)
	e.Data.Gear = nil
	mustRefuse(t, e, c, "gear.forge", map[string]any{"gear_slot": "weapon", "star": 1}, "chưa mở")
}

func TestBreedingStripsParentsGear(t *testing.T) {
	e := engine(t)
	c := atSmith(t, e, "br", 44)
	atService(e, c)
	a := e.newPet(c, "species_0111", 30, uniformGrades("S"))
	a.Gender = "female"
	b := e.newPet(c, "species_0022", 30, uniformGrades("S"))
	b.Gender = "male"
	c.Pets = append(c.Pets, a, b)
	c.Level = 30
	c.Blueprints = []string{"species_0029"}
	c.Inventory["synthesis_soul"] = 3
	ga := forge(t, e, c, "weapon", e.petStar(a))
	gb := forge(t, e, c, "armor", e.petStar(b))
	command(t, e, c, "gear.equip", map[string]any{"gear_id": ga.ID, "pet_id": a.ID})
	command(t, e, c, "gear.equip", map[string]any{"gear_id": gb.ID, "pet_id": b.ID})
	command(t, e, c, "breeding.synthesize", map[string]any{"parent_a": a.ID, "parent_b": b.ID, "target_species": "species_0029"})
	if gearByID(c, ga.ID).PetID != "" || gearByID(c, gb.ID).PetID != "" {
		t.Fatal("dung hợp phải tháo đồ của bố mẹ về túi (P14-R02)")
	}
	child := c.Pets[len(c.Pets)-1]
	if child.Gear != nil {
		t.Fatal("con không kế thừa trang bị")
	}
}

// Phần cộng thẳng MP của dây chuyền phải vào MP tối đa (trước 2026-12-22 chỉ phần % được tính, thẻ đồ vẫn ghi "MP +4").
func TestNecklaceFlatMPCounts(t *testing.T) {
	e := engine(t)
	c := veteran(e, "mp", "Dây", 9)
	p := c.Pets[0]
	base := p.MaxMP
	p.Gear = &pet.GearBonus{FlatMilli: map[string]int{"mp": 4000}, PctBP: map[string]int{"mp": 250}}
	e.Recalculate(p)
	if want := (base + 4) * 10250 / 10000; p.MaxMP != want {
		t.Fatalf("MP tối đa %d, muốn %d (gốc %d)", p.MaxMP, want, base)
	}
}
