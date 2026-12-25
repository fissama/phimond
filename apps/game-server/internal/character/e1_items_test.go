package character

import (
	"fmt"
	"strings"
	"testing"
	"time"

	"phimond/server/internal/battle"
	"phimond/server/internal/content"
	"phimond/server/internal/mail"
	"phimond/server/internal/pet"
)

// P19e đợt E1 (D36): thuốc theo bậc, hồi sinh, thuốc giải, phù bắt theo sao/tộc, Phù Hồi Thành/Truyền Tống,
// Hộp Quà, Rương Linh Thú, Kim Tiền Phù, Phúc Duyên Phù, giới hạn mua theo ngày.

func e1Char(t *testing.T, e *Engine, id string, seed uint64) *Character {
	t.Helper()
	c := veteran(e, id, id, seed)
	c.Visited = append(c.Visited, "city_square", "emerald_forest_main_woods")
	return c
}

func mustRefuse(t *testing.T, e *Engine, c *Character, op string, d map[string]any, want string) {
	t.Helper()
	before := snapshotInv(c)
	err := applyErr(e, c, op, d)
	if err == nil || !strings.Contains(err.Error(), want) {
		t.Fatalf("%s %v: muốn lỗi chứa %q, được %v", op, d, want, err)
	}
	if snapshotInv(c) != before {
		t.Fatalf("%s bị từ chối nhưng túi đổi", op)
	}
}

func snapshotInv(c *Character) string {
	s := ""
	for _, k := range sortedKeys(c.Inventory) {
		s += k + ":" + fmt.Sprint(c.Inventory[k]) + ","
	}
	return s
}

func TestE1FieldPotionsTiersPercentAndRevive(t *testing.T) {
	e := engine(t)
	c := e1Char(t, e, "pot", 1)
	pp := func() *pet.Pet { p, _ := findPet(c, c.ActivePetID); return p }
	c.Inventory["potion_mid"], c.Inventory["potion_pct"], c.Inventory["revive"], c.Inventory["ether_high"] = 2, 1, 1, 1
	mustRefuse(t, e, c, "item.use", map[string]any{"item_id": "potion_mid"}, "đang đầy")
	pp().HP = 1
	command(t, e, c, "item.use", map[string]any{"item_id": "potion_mid"})
	if pp().HP != min(pp().MaxHP, 351) || c.Inventory["potion_mid"] != 1 {
		t.Fatalf("Cao Linh Chi +350: HP %d/%d, còn %d", pp().HP, pp().MaxHP, c.Inventory["potion_mid"])
	}
	pp().HP = 1
	command(t, e, c, "item.use", map[string]any{"item_id": "potion_pct"})
	if pp().HP != 1+pp().MaxHP/2 {
		t.Fatalf("Tuyết Liên Đan 50%%: HP %d, max %d", pp().HP, pp().MaxHP)
	}
	mustRefuse(t, e, c, "item.use", map[string]any{"item_id": "revive"}, "chưa gục")
	pp().HP = 0
	command(t, e, c, "item.use", map[string]any{"item_id": "revive"})
	if pp().HP != pp().MaxHP*30/100 || c.Inventory["revive"] != 0 {
		t.Fatalf("Hoàn Hồn Hương: HP %d (muốn %d)", pp().HP, pp().MaxHP*30/100)
	}
	pp().MP = 0
	command(t, e, c, "item.use", map[string]any{"item_id": "ether_high"})
	if pp().MP != pp().MaxMP/2 {
		t.Fatalf("Nguyệt Hoa Lộ 50%%: MP %d/%d", pp().MP, pp().MaxMP)
	}
	c.Inventory["cure_dot"] = 1
	mustRefuse(t, e, c, "item.use", map[string]any{"item_id": "cure_dot"}, "chỉ dùng trong trận")
}

// startFight vào trận ở Bìa Rừng; ép quái đầu tiên thành loài sp.
func startFight(t *testing.T, e *Engine, c *Character, sp string) *battle.Unit {
	t.Helper()
	command(t, e, c, "world.encounter", nil)
	foe := sideUnits(c.Battle, "enemy")[0]
	foe.SpeciesID, foe.Pet.SpeciesID = sp, sp
	return foe
}

func act(e *Engine, c *Character, choice string, extra map[string]any) error {
	d := map[string]any{"battle_id": c.Battle.ID, "turn": c.Battle.Turn, "choice": choice}
	for k, v := range extra {
		d[k] = v
	}
	return applyErr(e, c, "battle.action", d)
}

func speciesOf(e *Engine, star int, race string) string {
	for _, id := range sortedKeys(e.Data.Species) {
		s := e.Data.Species[id]
		if s.Star == star && s.Catchable && (race == "" || s.Race == race) {
			return id
		}
	}
	return ""
}

func TestE1SealsRespectStarAndRaceAndDoNotLeakOnRefusal(t *testing.T) {
	e := engine(t)
	e.Data.Rules.CaptureMaxStar = 0 // chỉ kiểm luật của từng loại phù; trần 1★ có test riêng
	c := e1Char(t, e, "seal", 2)
	c.Inventory["seal_one_star"], c.Inventory["seal_spirit"], c.Inventory["seal_race_beast"] = 1, 1, 1
	two := speciesOf(e, 2, "")
	foe := startFight(t, e, c, two)
	for _, tc := range []struct{ seal, want string }{
		{"seal_one_star", "chỉ dùng cho quái 1★"},
		{"potion", "Không có loại phù"},
		{"seal_two_star", "Hết"},
	} {
		before := snapshotInv(c)
		if err := act(e, c, "capture", map[string]any{"item_id": tc.seal, "target_id": foe.ID}); err == nil || !strings.Contains(err.Error(), tc.want) {
			t.Fatalf("%s với quái 2★: muốn lỗi %q, được %v", tc.seal, tc.want, err)
		}
		if snapshotInv(c) != before {
			t.Fatalf("%s bị từ chối nhưng mất đồ", tc.seal)
		}
	}
	// Phù Tộc Thú với quái không phải tộc Thú
	if e.Data.Species[two].Race != "beast" {
		if err := act(e, c, "capture", map[string]any{"item_id": "seal_race_beast", "target_id": foe.ID}); err == nil || !strings.Contains(err.Error(), "tộc Thú") {
			t.Fatalf("Phù Tộc Thú sai tộc phải bị từ chối: %v", err)
		}
	}
	// Phù Linh Ấn với quái 4★
	four := speciesOf(e, 4, "")
	foe.SpeciesID, foe.Pet.SpeciesID = four, four
	if err := act(e, c, "capture", map[string]any{"item_id": "seal_spirit", "target_id": foe.ID}); err == nil || !strings.Contains(err.Error(), "tối đa 3★") {
		t.Fatalf("Phù Linh Ấn với 4★ phải bị từ chối: %v", err)
	}
	// Phù hợp lệ: tiêu đúng 1 phù đã chọn, không đụng Phù Phong Ấn
	one := speciesOf(e, 1, "")
	foe.SpeciesID, foe.Pet.SpeciesID = one, one
	seals := c.Inventory["capture_seal"]
	if err := act(e, c, "capture", map[string]any{"item_id": "seal_one_star", "target_id": foe.ID}); err != nil {
		t.Fatal(err)
	}
	if c.Inventory["seal_one_star"] != 0 || c.Inventory["capture_seal"] != seals {
		t.Fatalf("phải tiêu Phù Nhất Tinh, giữ Phù Phong Ấn: %d / %d", c.Inventory["seal_one_star"], c.Inventory["capture_seal"])
	}
}

func TestE1SealMultiplierMath(t *testing.T) {
	e := engine(t)
	c := e1Char(t, e, "mul", 3)
	p := e.newPet(c, speciesOf(e, 1, ""), 1, uniformGrades("B"))
	base := e.CaptureChance(p, p.MaxHP, p.MaxHP, 1)
	if got := e.CaptureChanceWith(p, p.MaxHP, p.MaxHP, 1, 2.5); got < base*2.49 || got > base*2.51 {
		t.Fatalf("×2,5 ở máu đầy: %v so với %v", got, base)
	}
	if got := e.CaptureChanceWith(p, 1, p.MaxHP, 1, 2.5); got != e.Data.Rules.CaptureCap {
		t.Fatalf("trần bắt vẫn giữ: %v", got)
	}
	// Không phù nào tăng tỉ lệ bắt 5★: validator chặn cứng.
	d, err := content.Load("../../../../data")
	if err != nil {
		t.Fatal(err)
	}
	bad := d.Items["seal_two_star"]
	bad.Capture = &content.CaptureSpec{MultiplierPct: 200}
	d.Items["seal_two_star"] = bad
	if d.Validate() == nil {
		t.Fatal("phù ×2 không giới hạn sao phải làm server từ chối khởi động")
	}
}

func TestE1BattleCureAndFullPotion(t *testing.T) {
	e := engine(t)
	c := e1Char(t, e, "cure", 4)
	c.Inventory["cure_dot"], c.Inventory["potion_full"] = 1, 1
	startFight(t, e, c, speciesOf(e, 1, ""))
	me := c.Battle.Units[0]
	before := snapshotInv(c)
	if err := act(e, c, "item", map[string]any{"item_id": "cure_dot"}); err == nil || !strings.Contains(err.Error(), "không có trạng thái") {
		t.Fatalf("không có độc thì không dùng Giải Độc Thảo: %v", err)
	}
	if snapshotInv(c) != before {
		t.Fatal("từ chối nhưng mất đồ")
	}
	me.Statuses = []battle.ActiveStatus{{ID: "poison", Remaining: 3}, {ID: "slow", Remaining: 3}}
	e.applyBattleItem(e.Data.Items["cure_dot"], me)
	if len(me.Statuses) != 1 || me.Statuses[0].ID != "slow" {
		t.Fatalf("Giải Độc Thảo chỉ gỡ độc/bỏng: %v", me.Statuses)
	}
	me.HP = 1
	me.Statuses = append(me.Statuses, battle.ActiveStatus{ID: "sleep", Remaining: 2})
	e.applyBattleItem(e.Data.Items["potion_full"], me)
	if me.HP != me.MaxHP || len(me.Statuses) != 0 {
		t.Fatalf("Hoàn Nguyên Đan: đầy máu và gỡ hết: HP %d/%d, %v", me.HP, me.MaxHP, me.Statuses)
	}
	if err := act(e, c, "item", map[string]any{"item_id": "revive"}); err == nil {
		t.Fatal("Hoàn Hồn Hương không dùng trong trận")
	}
}

func TestE1TownAndTeleportScrolls(t *testing.T) {
	e := engine(t)
	c := e1Char(t, e, "tp", 5)
	c.Inventory["town_scroll"], c.Inventory["teleport_scroll"] = 1, 2
	mustRefuse(t, e, c, "item.use", map[string]any{"item_id": "teleport_scroll", "map_id": "emerald_forest_deep_woods"}, "nơi đã từng đến")
	mustRefuse(t, e, c, "item.use", map[string]any{"item_id": "teleport_scroll", "map_id": "emerald_forest_main_woods"}, "đang ở đây")
	mustRefuse(t, e, c, "item.use", map[string]any{"item_id": "teleport_scroll", "map_id": StartMap}, "nơi đã từng đến")
	command(t, e, c, "item.use", map[string]any{"item_id": "town_scroll"})
	if c.MapID != "city_square" || c.Inventory["town_scroll"] != 0 {
		t.Fatalf("Phù Hồi Thành: đang ở %s", c.MapID)
	}
	command(t, e, c, "item.use", map[string]any{"item_id": "teleport_scroll", "map_id": "emerald_forest_main_woods"})
	m := e.Data.Maps["emerald_forest_main_woods"]
	if c.MapID != m.ID || c.X != m.SpawnDefault.X || c.Y != m.SpawnDefault.Y || c.Inventory["teleport_scroll"] != 1 {
		t.Fatalf("Phù Truyền Tống: %s (%d,%d)", c.MapID, c.X, c.Y)
	}
	fresh := e.NewCharacter("new", "New", 9)
	e.GiveStarter(fresh, "species_0071", 1)
	fresh.Inventory["town_scroll"] = 1
	mustRefuse(t, e, fresh, "item.use", map[string]any{"item_id": "town_scroll"}, "chưa tới Quảng Trường")
}

func TestE1GiftBoxAndPetChest(t *testing.T) {
	e := engine(t)
	m := mail.NewMemory()
	c := e1Char(t, e, "box", 6)
	c.Inventory["gift_box"] = 1
	gold := c.Gold
	if _, err := applyBox(e, m, c, "item.use", map[string]any{"item_id": "gift_box"}); err != nil {
		t.Fatal(err)
	}
	if c.Inventory["gift_box"] != 0 || c.Inventory["potion_mid"] != 3 || c.Inventory["ether_mid"] != 2 || c.Inventory["seal_one_star"] != 3 || c.Gold != gold+200 {
		t.Fatalf("Hộp Quà: %v vàng %d", c.Inventory, c.Gold)
	}
	// Túi đầy: phần dư vào thư, không mất
	c2 := e1Char(t, e, "box2", 7)
	c2.BagSlots = 1
	c2.Inventory = map[string]int{"gift_box": 1}
	if _, err := applyBox(e, m, c2, "item.use", map[string]any{"item_id": "gift_box"}); err != nil {
		t.Fatal(err)
	}
	if len(open(m, c2.ID)) != 1 {
		t.Fatal("túi đầy: đồ trong hộp phải vào thư")
	}
	for star := 1; star <= 4; star++ {
		id := fmt.Sprintf("pet_chest_%d", star)
		c.Inventory[id] = 1
		n := len(c.Eggs)
		command(t, e, c, "item.use", map[string]any{"item_id": id})
		p := c.Eggs[len(c.Eggs)-1].Pet // P16: rương ra trứng
		sp := e.Data.Species[p.SpeciesID]
		if len(c.Eggs) != n+1 || sp.Star != star || sp.Class == "special" || !sp.Catchable || p.Level != 1 || c.Inventory[id] != 0 {
			t.Fatalf("Rương %d★ mở ra %s (%d★ %s) Lv%d", star, p.SpeciesID, sp.Star, sp.Class, p.Level)
		}
	}
}

func TestE1DailyLimitResetsNextDay(t *testing.T) {
	e := engine(t)
	k := withClock(e)
	c := e1Char(t, e, "daily", 8)
	c.Crystals = 500
	buy := map[string]any{"npc_id": "crystal", "item_id": "pet_chest_4", "quantity": 1}
	mustRefuse(t, e, c, "shop.buy", map[string]any{"npc_id": "crystal", "item_id": "pet_chest_4", "quantity": 2}, "chỉ còn mua được 1")
	command(t, e, c, "shop.buy", buy)
	mustRefuse(t, e, c, "shop.buy", buy, "đã mua đủ")
	if c.Crystals != 450 {
		t.Fatalf("Tinh Thạch: %d", c.Crystals)
	}
	k.t = k.t.Add(24 * time.Hour)
	command(t, e, c, "shop.buy", buy)
	if c.Inventory["pet_chest_4"] != 2 || c.Crystals != 400 {
		t.Fatalf("ngày mới mua lại được: %d rương, %d Tinh Thạch", c.Inventory["pet_chest_4"], c.Crystals)
	}
}

// Kim Tiền Phù: cùng trận, có bùa nhận đúng 150% vàng; chạy song song với Nhân EXP (không bị dừng).
func TestE1GoldCharmBoostsBattleGold(t *testing.T) {
	gain := func(charm bool) (int, *Character) {
		e := engine(t)
		withClock(e)
		c := e1Char(t, e, "gold", 11)
		if charm {
			c.Inventory["gold_charm"], c.Inventory["exp_boost_x2_60"] = 1, 1
			command(t, e, c, "item.use", map[string]any{"item_id": "exp_boost_x2_60"})
			command(t, e, c, "item.use", map[string]any{"item_id": "gold_charm"})
		}
		before := c.Gold
		command(t, e, c, "world.encounter", nil)
		forceStat(e, c.Battle.Units[0], "atk", 99999)
		for i := 0; c.Battle != nil && i < 30; i++ {
			if err := act(e, c, "attack", map[string]any{"target_id": sideUnits(c.Battle, "enemy")[0].ID}); err != nil {
				var live string
				for _, u := range sideUnits(c.Battle, "enemy") {
					if u.HP > 0 {
						live = u.ID
					}
				}
				if err := act(e, c, "attack", map[string]any{"target_id": live}); err != nil {
					t.Fatal(err)
				}
			}
		}
		return c.Gold - before, c
	}
	plain, _ := gain(false)
	boosted, c := gain(true)
	if plain <= 0 || boosted != plain*150/100 {
		t.Fatalf("vàng thường %d, có Kim Tiền Phù %d (muốn %d)", plain, boosted, plain*150/100)
	}
	for _, fx := range c.Effects {
		if fx.RunningSinceMS == 0 {
			t.Fatalf("hiệu ứng %s bị dừng nhầm", fx.Kind)
		}
	}
}

func TestE1LuckCharmRaisesItemDropsNotSeeds(t *testing.T) {
	e := engine(t)
	e.Data.Items["bp_test"] = content.Item{ID: "bp_test", Name: "Blueprint", Kind: "blueprint", StackLimit: 99, Rarity: 1, Binding: content.BindingTradable, Sources: []string{"drop"}}
	d := seedTable(3, 400_000, 1, 10)
	d.Tables["bp"] = content.DropTable{Entries: []content.DropEntry{{Item: "bp_test", ChancePPM: 400_000, Qty: [2]int{1, 1}}}}
	d.Maps["emerald_forest_main_woods"] = []string{"s", "bp"}
	d.GardenSeedMax = 99
	e.Data.Drops = d
	c := e1Char(t, e, "luck", 12)
	withGarden(e, c)
	count := func(pct int) (items, seeds int) {
		b := &Battle{RNG: RNG{State: 77}, Result: "win"}
		for i := 0; i < 20_000; i++ {
			it, s := e.rollDropsBoost(c, b, deadFoes(1, 5), pct)
			items += total(it)
			seeds += total(s)
		}
		return
	}
	i1, s1 := count(100)
	i2, s2 := count(150)
	if i1 < 7600 || i1 > 8400 || i2 < 11500 || i2 > 12500 {
		t.Fatalf("40%% → 60%%: %d → %d trên 20000", i1, i2)
	}
	if s2 < s1*9/10 || s2 > s1*11/10 {
		t.Fatalf("hạt vườn không được tăng: %d → %d", s1, s2)
	}
}

func TestE1ShippedShops(t *testing.T) {
	e := engine(t)
	mk, _ := e.Data.ShopFor("mk_general")
	for _, id := range []string{"potion_mid", "potion_high", "potion_pct", "potion_full", "ether_mid", "ether_high", "revive", "cure_dot", "cure_control", "cure_all", "seal_one_star", "town_scroll"} {
		if _, ok := stockPrice(mk, id); !ok {
			t.Fatalf("Thương Phố phải bán %s", id)
		}
	}
	cr, _ := e.Data.ShopFor(content.CrystalShopID)
	for _, id := range []string{"teleport_scroll", "pet_chest_1", "pet_chest_4", "gold_charm", "luck_charm"} {
		if _, ok := stockPrice(cr, id); !ok || !e.Data.Items[id].Bound() {
			t.Fatalf("Tiệm Tinh Thạch phải bán %s và là đồ khóa", id)
		}
	}
	if en, _ := stockEntry(cr, "pet_chest_4"); en.DailyLimit != 1 {
		t.Fatal("Rương Linh Thú 4★ giới hạn 1/ngày")
	}
	for _, s := range []content.Shop{mk, cr} {
		for _, en := range s.Stock {
			if strings.HasPrefix(en.Item, "seal_") && en.Item != "capture_seal" {
				cs := e.Data.Items[en.Item].Capture
				if cs == nil || (cs.MaxStar == 0 && cs.OnlyStar == 0) || cs.MaxStar > 3 {
					t.Fatalf("%s: phù tăng tỉ lệ chỉ cho quái ≤ 3★", en.Item)
				}
			}
		}
	}
}
