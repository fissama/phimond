package character

import (
	"strings"
	"testing"
	"time"

	"phimond/server/internal/content"
)

// gardenEngine: engine với đồng hồ giả (ms) để kiểm tăng trưởng.
func gardenEngine(t *testing.T) (*Engine, *int64) {
	t.Helper()
	e := engine(t)
	if e.Data.Garden == nil {
		t.Fatal("thiếu data/garden")
	}
	now := int64(1_000_000)
	e.Now = func() time.Time { return time.UnixMilli(now) }
	// Test luật lõi không phụ thuộc may rủi: tắt sâu và biến dị (test riêng ở dưới bật lại).
	e.Data.Garden.Rules.PestChancePM = 0
	e.Data.Garden.Rules.FirstPlantGrowS = 0 // móc lần gieo đầu có test riêng (TestGardenFirstPlantRipensFast)
	for i := range e.Data.Garden.Rules.Mutations {
		e.Data.Garden.Rules.Mutations[i].ChancePM = 0
	}
	// Bạc Hà cố định 120 s để các test dưới đây dùng số tròn, không đổi theo cân bằng (cây đầu game chậm hơn: G24).
	bh := e.Data.Garden.Crops["cr-bac-ha"]
	bh.GrowS = 120
	e.Data.Garden.Crops["cr-bac-ha"] = bh
	return e, &now
}

// inGarden: nhân vật có pet, đã xuống vườn bằng nút Menu.
func inGarden(t *testing.T, e *Engine) *Character {
	t.Helper()
	c := veteran(e, "g", "Vườn", 7)
	command(t, e, c, "garden.enter", map[string]any{"source": "menu"})
	return c
}

func TestGardenEnterFromWellAndLeaveToSquare(t *testing.T) {
	e, _ := gardenEngine(t)
	c := veteran(e, "w", "Giếng", 3)
	farm := e.Data.Maps["city_farm"]
	c.MapID, c.X, c.Y = farm.ID, farm.SpawnDefault.X, farm.SpawnDefault.Y
	mustFail(t, e, c, "garden.enter", map[string]any{"source": "well"}, "Giếng")
	c.X, c.Y = 20, 5 // kề giếng (21,5)
	ev := command(t, e, c, "garden.enter", map[string]any{"source": "well"})
	if c.Garden == nil || !c.Garden.Inside || c.Garden.Seeds["cr-bac-ha"] != 5 || len(c.Garden.Cells) != 10 {
		t.Fatalf("vào vườn lần đầu sai: %+v", c.Garden)
	}
	if ev[0].Type != "garden_first_visit" || ev[len(ev)-1].Type != "garden_enter" {
		t.Fatal("thiếu sự kiện lần đầu / vào vườn")
	}
	mustFail(t, e, c, "garden.enter", map[string]any{"source": "menu"}, "đang ở trong")
	mustFail(t, e, c, "world.move", map[string]any{"direction": "left"}, "rời Căn Mạch")
	mustFail(t, e, c, "world.portal", map[string]any{"portal_id": "farm_to_square"}, "rời Căn Mạch")
	command(t, e, c, "garden.leave", nil)
	sq := e.Data.Maps["city_square"]
	if c.Garden.Inside || c.MapID != "city_square" || c.X != sq.SpawnDefault.X || c.Y != sq.SpawnDefault.Y {
		t.Fatalf("rời vườn phải về Quảng Trường (%d,%d), đang ở %s (%d,%d)", sq.SpawnDefault.X, sq.SpawnDefault.Y, c.MapID, c.X, c.Y)
	}
	mustFail(t, e, c, "garden.leave", nil, "chưa ở trong")
	// Lần sau không tặng hạt nữa.
	ev = command(t, e, c, "garden.enter", map[string]any{"source": "menu"})
	if len(ev) != 1 || c.Garden.Seeds["cr-bac-ha"] != 5 {
		t.Fatal("chỉ tặng hạt lần đầu")
	}
}

func TestGardenEnterRules(t *testing.T) {
	e, _ := gardenEngine(t)
	fresh := e.NewCharacter("f", "Mới", 1)
	mustFail(t, e, fresh, "garden.enter", map[string]any{"source": "menu"}, "chọn linh thú")
	c := veteran(e, "m", "Menu", 2) // đang ở Bìa Rừng
	mustFail(t, e, c, "garden.enter", map[string]any{"source": "nowhere"}, "Nguồn")
	c.Battle = &Battle{ID: "b"}
	mustFail(t, e, c, "garden.enter", map[string]any{"source": "menu"}, "trận đang đánh")
	c.Battle = nil
	command(t, e, c, "garden.enter", map[string]any{"source": "menu"})
	if !c.Garden.Inside || c.MapID != "emerald_forest_main_woods" {
		t.Fatal("vào từ Menu: ở trong vườn, vị trí trên map giữ nguyên")
	}
	command(t, e, c, "garden.leave", nil)
	if c.MapID != "city_square" {
		t.Fatal("vào từ Menu ở Bìa Rừng, rời vườn vẫn phải về Quảng Trường")
	}
}

func TestGardenRelogLeavesToSquare(t *testing.T) {
	e, _ := gardenEngine(t)
	c := inGarden(t, e)
	if !e.NormalizeLocation(c) {
		t.Fatal("nạp lại khi đang ở vườn phải báo có thay đổi")
	}
	sq := e.Data.Maps["city_square"]
	if c.Garden.Inside || c.MapID != sq.ID || c.X != sq.SpawnDefault.X || c.Y != sq.SpawnDefault.Y {
		t.Fatal("nạp lại khi đang ở vườn phải về Quảng Trường")
	}
	if e.NormalizeLocation(c) {
		t.Fatal("lần hai không đổi gì")
	}
}

func TestGardenGrowthStagesAndThirst(t *testing.T) {
	e, now := gardenEngine(t)
	c := inGarden(t, e)
	cell := func() GardenCell { return c.Garden.Cells[0] }
	stage := func() (string, bool) { return e.GardenStage(cell(), *now) }
	mustFail(t, e, c, "garden.plant", map[string]any{"tier": 1, "slot": 1, "crop_id": "cr-rau-ma"}, "Cần cấp vườn 2")
	command(t, e, c, "garden.plant", map[string]any{"tier": 1, "slot": 1, "crop_id": "cr-bac-ha"})
	if c.Garden.Seeds["cr-bac-ha"] != 4 {
		t.Fatal("gieo phải trừ 1 hạt")
	}
	mustFail(t, e, c, "garden.plant", map[string]any{"tier": 1, "slot": 1, "crop_id": "cr-bac-ha"}, "đang có cây")
	// Bạc Hà chín sau 120 s; một lần tưới giữ ẩm max(40% × 120 s, 60 s) = 60 s.
	steps := []struct {
		at      int64
		stage   string
		thirsty bool
	}{{0, "seed", false}, {17_999, "seed", false}, {18_000, "sprout", false}, {53_999, "sprout", false},
		{54_000, "grow", false}, {59_999, "grow", false}, {60_000, "grow", true}, {100_000, "grow", true}}
	start := *now
	for _, s := range steps {
		*now = start + s.at
		if st, th := stage(); st != s.stage || th != s.thirsty {
			t.Fatalf("t=%dms: %s khát=%v, cần %s khát=%v", s.at, st, th, s.stage, s.thirsty)
		}
	}
	mustFail(t, e, c, "garden.harvest", map[string]any{"tier": 1, "slot": 1}, "chưa chín")
	// Khát 40 s không lớn: tưới lúc 100 s, tới 142 s đã tích 60+42 = 102 s = 85% → lấp lánh.
	command(t, e, c, "garden.water", map[string]any{"tier": 1, "slot": 1})
	*now = start + 142_000
	if st, th := stage(); st != "sparkle" || th {
		t.Fatalf("142 s: %s khát=%v", st, th)
	}
	*now = start + 160_000
	if st, _ := stage(); st != "ripe" {
		t.Fatalf("160 s phải chín, đang %s", st)
	}
	mustFail(t, e, c, "garden.water", map[string]any{"tier": 1, "slot": 1}, "đã chín")
	ev := command(t, e, c, "garden.harvest", map[string]any{"tier": 1, "slot": 1})
	got := c.Garden.Produce["cr-bac-ha"]
	cr := e.Data.Garden.Crops["cr-bac-ha"]
	if got < cr.YieldMin || got > cr.YieldMax || c.Garden.Book["cr-bac-ha"] != 1 || cell().Crop != "" || cell().Pot != "pot-g1-tho-dao" {
		t.Fatalf("thu hoạch sai: sản lượng %d, sổ %d, ô %+v", got, c.Garden.Book["cr-bac-ha"], cell())
	}
	if c.Garden.XP != cr.Exp && c.Garden.Level == 1 {
		t.Fatalf("EXP vườn %d, cần %d", c.Garden.XP, cr.Exp)
	}
	if ev[0].Type != "garden_harvest" || ev[0].Amount != got {
		t.Fatal("thiếu sự kiện thu hoạch")
	}
	mustFail(t, e, c, "garden.harvest", map[string]any{"tier": 1, "slot": 1}, "chưa có cây")
}

func TestGardenSeedsSellAndLevel(t *testing.T) {
	e, _ := gardenEngine(t)
	c := inGarden(t, e)
	c.Gold = 10
	mustFail(t, e, c, "garden.buy_seed", map[string]any{"crop_id": "cr-bac-ha", "quantity": 0}, "Số lượng")
	mustFail(t, e, c, "garden.buy_seed", map[string]any{"crop_id": "cr-linh-mach-mam", "quantity": 1}, "Cần cấp vườn")
	mustFail(t, e, c, "garden.buy_seed", map[string]any{"crop_id": "nope", "quantity": 1}, "Không có loại cây")
	mustFail(t, e, c, "garden.buy_seed", map[string]any{"crop_id": "cr-bac-ha", "quantity": 11}, "Không đủ vàng")
	command(t, e, c, "garden.buy_seed", map[string]any{"crop_id": "cr-bac-ha", "quantity": 3})
	if c.Gold != 7 || c.Garden.Seeds["cr-bac-ha"] != 8 {
		t.Fatalf("mua hạt: vàng %d, hạt %d", c.Gold, c.Garden.Seeds["cr-bac-ha"])
	}
	mustFail(t, e, c, "garden.sell", map[string]any{"crop_id": "cr-bac-ha", "quantity": 1}, "Không đủ nông sản")
	c.Garden.Produce["cr-bac-ha"] = 4
	command(t, e, c, "garden.sell", map[string]any{"crop_id": "cr-bac-ha", "quantity": 4})
	if _, left := c.Garden.Produce["cr-bac-ha"]; left || c.Gold != 7+4*e.Data.Garden.Crops["cr-bac-ha"].SellPrice {
		t.Fatal("bán nông sản sai")
	}
	// Lên cấp vườn: đủ EXP cho cấp 1 → 2 thì mở cây Lv2.
	ev := e.gardenXP(c.Garden, e.Data.Garden.Rules.LevelExp[1])
	if c.Garden.Level != 2 || ev[len(ev)-1].Type != "garden_level" {
		t.Fatalf("lên cấp vườn sai: cấp %d", c.Garden.Level)
	}
	command(t, e, c, "garden.buy_seed", map[string]any{"crop_id": "cr-rau-ma", "quantity": 1})
}

func TestGardenPotsAndTiers(t *testing.T) {
	e, _ := gardenEngine(t)
	c := inGarden(t, e)
	g := e.Data.Garden
	c.Gold = 100_000
	mustFail(t, e, c, "garden.upgrade_pot", map[string]any{"tier": 1, "slot": 1}, "Cần cấp vườn")
	mustFail(t, e, c, "garden.set_pot", map[string]any{"tier": 1, "slot": 1, "pot_id": "pot-g2a-gao-dua"}, "Kiểu chậu")
	command(t, e, c, "garden.set_pot", map[string]any{"tier": 1, "slot": 1, "pot_id": "pot-g1b-thung-tre"})
	c.Garden.Level = g.Pots["pot-g2a-gao-dua"].UnlockLevel
	command(t, e, c, "garden.upgrade_pot", map[string]any{"tier": 1, "slot": 1})
	if p := c.Garden.Cells[0].Pot; p != "pot-g2a-gao-dua" || c.Gold != 100_000-g.Pots[p].UpgradeCost {
		t.Fatalf("nâng chậu sai: %s, vàng %d", p, c.Gold)
	}
	// Chậu hạng 2 rút ngắn 8%: Bạc Hà 120 s → 110,4 s.
	cell := GardenCell{Pot: "pot-g2a-gao-dua", Crop: "cr-bac-ha"}
	if got := e.needMS(&cell); got != 110_400 {
		t.Fatalf("thời gian chín chậu hạng 2 = %d ms", got)
	}
	// Tầng: ô tầng 2 chưa mở.
	mustFail(t, e, c, "garden.plant", map[string]any{"tier": 2, "slot": 1, "crop_id": "cr-bac-ha"}, "Ô chậu")
	mustFail(t, e, c, "garden.plant", map[string]any{"tier": 1, "slot": 11, "crop_id": "cr-bac-ha"}, "Ô chậu")
	c.Garden.Level = 1
	mustFail(t, e, c, "garden.unlock_tier", nil, "Cần cấp vườn")
	tr, _ := g.Tier(2)
	c.Garden.Level = tr.UnlockLevel
	command(t, e, c, "garden.unlock_tier", nil)
	if c.Garden.Tiers != 2 || len(c.Garden.Cells) != 20 || c.Garden.Cells[10].Pot != g.DefaultPot {
		t.Fatal("mở tầng 2 sai")
	}
	command(t, e, c, "garden.plant", map[string]any{"tier": 2, "slot": 10, "crop_id": "cr-bac-ha"})
	if c.Garden.Cells[19].Crop != "cr-bac-ha" {
		t.Fatal("ô (2,10) phải là phần tử 19")
	}
}

func TestGardenOpsNeedInside(t *testing.T) {
	e, _ := gardenEngine(t)
	c := veteran(e, "o", "Ngoài", 4)
	for _, op := range []string{"garden.plant", "garden.water", "garden.harvest", "garden.buy_seed", "garden.sell", "garden.unlock_tier"} {
		mustFail(t, e, c, op, map[string]any{"tier": 1, "slot": 1, "crop_id": "cr-bac-ha", "quantity": 1}, "chưa ở trong")
	}
	command(t, e, c, "garden.enter", map[string]any{"source": "menu"})
	command(t, e, c, "garden.leave", nil)
	mustFail(t, e, c, "garden.plant", map[string]any{"tier": 1, "slot": 1, "crop_id": "cr-bac-ha"}, "chưa ở trong")
	mustFail(t, e, c, "garden.fly", nil, "chưa ở trong")
}

func TestGardenPestDoesNotStopGrowth(t *testing.T) {
	e, now := gardenEngine(t)
	r := &e.Data.Garden.Rules
	r.PestChancePM, r.PestAtMinPct, r.PestAtMaxPct = 1000, 50, 50
	c := inGarden(t, e)
	start := *now
	command(t, e, c, "garden.plant", map[string]any{"tier": 1, "slot": 2, "crop_id": "cr-bac-ha"})
	cell := c.Garden.Cells[1]
	if cell.Pest != "bug-sau-xanh" && cell.Pest != "bug-bo-rua" || cell.PestAtMS != 60_000 {
		t.Fatalf("tầng 1 chỉ gặp sâu xanh/bọ rùa, ở 50%% = 60 s: %+v", cell)
	}
	mustFail(t, e, c, "garden.clear_pest", map[string]any{"tier": 1, "slot": 2}, "Không có sâu")
	*now = start + 59_000
	command(t, e, c, "garden.water", map[string]any{"tier": 1, "slot": 2})
	*now = start + 110_000
	if !e.GardenPestActive(c.Garden.Cells[1], *now) {
		t.Fatal("sâu phải xuất hiện khi cây đạt 50%")
	}
	// Sâu không làm cây ngừng lớn và không chặn tưới.
	if st, _ := e.GardenStage(c.Garden.Cells[1], *now); st != "sparkle" {
		t.Fatalf("có sâu cây vẫn lớn: phải sparkle ở ~92%%, đang %s", st)
	}
	command(t, e, c, "garden.water", map[string]any{"tier": 1, "slot": 2})
	ev := command(t, e, c, "garden.clear_pest", map[string]any{"tier": 1, "slot": 2})
	p, _ := e.Data.Garden.Pest(cell.Pest)
	if c.Garden.Drops[p.Drop] != 1 || c.Garden.Cells[1].Pest != "" || ev[0].Type != "garden_pest_caught" {
		t.Fatalf("bắt sâu sai: %+v", c.Garden)
	}
	gold := c.Gold
	command(t, e, c, "garden.sell", map[string]any{"crop_id": p.Drop, "quantity": 1})
	if c.Gold != gold+p.DropPrice || c.Garden.Drops[p.Drop] != 0 {
		t.Fatal("bán vật phẩm sâu sai")
	}
}

func TestGardenHarvestWithPestLosesYield(t *testing.T) {
	e, now := gardenEngine(t)
	r := &e.Data.Garden.Rules
	r.PestChancePM, r.PestAtMinPct, r.PestAtMaxPct, r.PestYieldCutPct = 1000, 30, 30, 50
	r.Mutations[2].ChancePM = 1000 // Thần Quang ×5 để thấy rõ phần bị cắt
	c := inGarden(t, e)
	command(t, e, c, "garden.plant", map[string]any{"tier": 1, "slot": 1, "crop_id": "cr-bac-ha"})
	for i := 0; i < 2; i++ {
		*now += 48_000
		command(t, e, c, "garden.water", map[string]any{"tier": 1, "slot": 1})
	}
	*now += 48_000
	ev := command(t, e, c, "garden.harvest", map[string]any{"tier": 1, "slot": 1})
	cr := e.Data.Garden.Crops["cr-bac-ha"]
	got := c.Garden.Produce["cr-bac-ha"]
	if got < cr.YieldMin*5/2 || got > cr.YieldMax*5/2 || !strings.Contains(ev[0].Message, "sâu") || len(c.Garden.Drops) != 0 {
		t.Fatalf("thu khi còn sâu phải mất 50%% và không có vật phẩm: %d %q", got, ev[0].Message)
	}
}

func TestGardenLongCropNeedsNoRewater(t *testing.T) {
	e, now := gardenEngine(t)
	r := &e.Data.Garden.Rules
	c := inGarden(t, e)
	c.Garden.Level = 100
	long := ""
	for _, id := range e.Data.Garden.CropOrder {
		if e.Data.Garden.Crops[id].GrowS >= r.MoistFullFromS {
			long = id
			break
		}
	}
	c.Garden.Seeds[long] = 1
	command(t, e, c, "garden.plant", map[string]any{"tier": 1, "slot": 1, "crop_id": long})
	*now += int64(e.Data.Garden.Crops[long].GrowS) * 1000
	if st, thirsty := e.GardenStage(c.Garden.Cells[0], *now); st != "ripe" || thirsty {
		t.Fatalf("cây ≥1 giờ gieo một lần phải tự chín: %s khát=%v", st, thirsty)
	}
	// Cây ngắn vẫn cần tưới.
	command(t, e, c, "garden.harvest", map[string]any{"tier": 1, "slot": 1})
	command(t, e, c, "garden.plant", map[string]any{"tier": 1, "slot": 1, "crop_id": "cr-bac-ha"})
	*now += 120_000
	if _, thirsty := e.GardenStage(c.Garden.Cells[0], *now); !thirsty {
		t.Fatal("cây ngắn hết ẩm phải khát")
	}
}

func TestGardenTendWholeGarden(t *testing.T) {
	e, now := gardenEngine(t)
	r := &e.Data.Garden.Rules
	c := inGarden(t, e)
	if r.TendEnabled {
		t.Fatal("garden.tend phải tắt mặc định (G14)")
	}
	mustFail(t, e, c, "garden.tend", map[string]any{"crop_id": "cr-bac-ha"}, "Chưa có công cụ")
	r.TendEnabled = true // logic giữ lại cho pet trợ thủ sau này
	mustFail(t, e, c, "garden.tend", map[string]any{"crop_id": "cr-bac-ha"}, "Cần cấp vườn")
	c.Garden.Level = r.TendUnlockLevel
	c.Garden.Seeds["cr-bac-ha"] = 3
	ev := command(t, e, c, "garden.tend", map[string]any{"crop_id": "cr-bac-ha"})
	if c.Garden.Seeds["cr-bac-ha"] != 0 || c.Garden.Cells[2].Crop == "" || c.Garden.Cells[3].Crop != "" {
		t.Fatalf("chăm vườn phải gieo hết 3 hạt vào 3 chậu đầu: %+v", c.Garden.Cells[:4])
	}
	if ev[0].ActorID != "cell:0" || ev[len(ev)-1].Type != "garden_tend" {
		t.Fatalf("sự kiện theo ô phải gắn cell:<i>, cuối là garden_tend: %+v", ev)
	}
	*now += 60_000 // khát
	command(t, e, c, "garden.tend", map[string]any{})
	if c.Garden.Cells[0].MoistUntilMS <= *now {
		t.Fatal("chăm vườn phải tưới cây khát")
	}
	*now += 60_000 // chín
	xp := c.Garden.XP
	ev = command(t, e, c, "garden.tend", map[string]any{})
	if c.Garden.Produce["cr-bac-ha"] < 6 || c.Garden.Cells[0].Crop != "" || c.Garden.XP <= xp && c.Garden.Level == r.TendUnlockLevel {
		t.Fatalf("chăm vườn phải thu hết cây chín: %+v", c.Garden)
	}
	if tend := ev[3]; tend.Type != "garden_tend" || !strings.Contains(tend.Message, "thu 3 cây") {
		t.Fatalf("thông báo tóm tắt sai: %+v", ev)
	}
	mustFail(t, e, c, "garden.tend", map[string]any{}, "chưa có việc")
	mustFail(t, e, c, "garden.tend", map[string]any{"crop_id": "cr-khong-co"}, "Không có loại cây")
}

func TestGardenMutationMultipliesYield(t *testing.T) {
	e, now := gardenEngine(t)
	r := &e.Data.Garden.Rules
	r.Mutations[2].ChancePM = 1000 // luôn Thần Quang
	c := inGarden(t, e)
	command(t, e, c, "garden.plant", map[string]any{"tier": 1, "slot": 1, "crop_id": "cr-bac-ha"})
	if c.Garden.Cells[0].Mutation != 3 {
		t.Fatalf("biến dị phải là cấp 3, có %d", c.Garden.Cells[0].Mutation)
	}
	command(t, e, c, "garden.water", map[string]any{"tier": 1, "slot": 1})
	*now += 60_000
	command(t, e, c, "garden.water", map[string]any{"tier": 1, "slot": 1})
	*now += 60_000
	ev := command(t, e, c, "garden.harvest", map[string]any{"tier": 1, "slot": 1})
	cr := e.Data.Garden.Crops["cr-bac-ha"]
	got := c.Garden.Produce["cr-bac-ha"]
	if got < cr.YieldMin*5 || got > cr.YieldMax*5 || got%5 != 0 || ev[0].Detail != "3" {
		t.Fatalf("Thần Quang phải nhân 5 sản lượng: %d, chi tiết %q", got, ev[0].Detail)
	}
}

func TestGardenPestRarityByTier(t *testing.T) {
	e, _ := gardenEngine(t)
	r := &e.Data.Garden.Rules
	r.PestChancePM = 1000
	seen := map[string]bool{}
	for seed := uint64(1); seed < 400; seed++ {
		c := veteran(e, "p", "Sâu", seed)
		cell := GardenCell{Pot: e.Data.Garden.DefaultPot, Crop: "cr-bac-ha"}
		e.rollPlant(c, &cell, 1)
		seen[cell.Pest] = true
	}
	for id := range seen {
		p, _ := e.Data.Garden.Pest(id)
		if p.MinTier > 1 {
			t.Fatalf("tầng 1 không được gặp %s (từ tầng %d)", id, p.MinTier)
		}
	}
	if len(seen) < 2 {
		t.Fatal("tầng 1 phải gặp được cả hai loài sâu thường")
	}
}

// Chậu hạng cao tăng tỉ lệ biến dị (G25): hạng 5 gần gấp đôi hạng 1.
func TestGardenPotMutationBonus(t *testing.T) {
	e, _ := gardenEngine(t)
	for i, pm := range []int{60, 18, 4} { // gardenEngine tắt biến dị: bật lại mức thật
		e.Data.Garden.Rules.Mutations[i].ChancePM = pm
	}
	c := inGarden(t, e)
	count := func(pot string) int {
		n := 0
		for i := 0; i < 40000; i++ {
			cell := GardenCell{Pot: pot, Crop: "cr-bac-ha"}
			e.rollPlant(c, &cell, 1)
			if cell.Mutation > 0 {
				n++
			}
		}
		return n
	}
	base, top := count("pot-g1-tho-dao"), count("pot-g5a-dong-co")
	if base == 0 || float64(top) < 1.6*float64(base) || float64(top) > 2.4*float64(base) {
		t.Fatalf("hạng 5 phải gấp ~2 lần hạng 1: %d vs %d", top, base)
	}
}

// Lần gieo đầu của tài khoản chín sau first_plant_grow_s (45 s); lần sau theo bảng; đăng nhập lại không tặng lần "đầu" thứ hai.
func TestGardenFirstPlantRipensFast(t *testing.T) {
	e, now := gardenEngine(t)
	e.Data.Garden.Rules.FirstPlantGrowS = 45
	c := inGarden(t, e)
	c.Garden.Seeds["cr-bac-ha"] = 5
	command(t, e, c, "garden.plant", map[string]any{"tier": 1, "slot": 1, "crop_id": "cr-bac-ha"})
	command(t, e, c, "garden.plant", map[string]any{"tier": 1, "slot": 2, "crop_id": "cr-bac-ha"})
	if !c.Garden.FirstPlanted {
		t.Fatal("cờ FirstPlanted chưa đặt")
	}
	if got := e.needMS(&c.Garden.Cells[0]); got != 45_000 {
		t.Fatalf("lần đầu cần %d ms, muốn 45000", got)
	}
	if got := e.needMS(&c.Garden.Cells[1]); got != 120_000 {
		t.Fatalf("lần hai cần %d ms, muốn 120000 (theo bảng)", got)
	}
	*now += 46_000
	command(t, e, c, "garden.harvest", map[string]any{"tier": 1, "slot": 1})
	// Gieo lại vào chính ô đó sau khi thu vẫn theo bảng, kể cả sau khi lưu rồi nạp lại.
	command(t, e, c, "garden.plant", map[string]any{"tier": 1, "slot": 1, "crop_id": "cr-bac-ha"})
	if got := e.needMS(&c.Garden.Cells[0]); got != 120_000 {
		t.Fatalf("gieo lại cần %d ms, muốn 120000", got)
	}
}

// Task 10b: nâng chậu là mốc cho quest "garden_pot_upgrade" (quest do P17 khai báo); quest chỉ nhận được từ vườn cấp
// min_garden_level, đếm đúng một lần mỗi lần nâng, và không đổi giá hay luật nâng chậu.
func TestGardenPotUpgradeCountsForQuest(t *testing.T) {
	e, _ := gardenEngine(t)
	g := e.Data.Garden
	e.Data.Quests["t_pot"] = content.Quest{ID: "t_pot", Name: "Nâng chậu", Kind: "garden_pot_upgrade", Count: 2, MinGardenLevel: 10}
	c := inGarden(t, e)
	c.Gold = 100_000
	standNear(t, e, c, "desert_aven") // chỗ có NPC nhận quest (khi chạy thật là Quản Trang Oren, P17 chọn người giao)
	mustFail(t, e, c, "quest.accept", map[string]any{"quest_id": "t_pot"}, "vườn cấp 10")
	c.Garden.Level = 10
	command(t, e, c, "quest.accept", map[string]any{"quest_id": "t_pot"})
	// Đổi kiểu chậu và gieo cây không tính.
	command(t, e, c, "garden.set_pot", map[string]any{"tier": 1, "slot": 1, "pot_id": "pot-g1b-thung-tre"})
	if p := c.Quests["t_pot"].Progress; p != 0 {
		t.Fatalf("đổi kiểu chậu không phải nâng chậu, tiến độ %d", p)
	}
	before := c.Gold
	command(t, e, c, "garden.upgrade_pot", map[string]any{"tier": 1, "slot": 1})
	if p := c.Quests["t_pot"].Progress; p != 1 {
		t.Fatalf("sau một lần nâng, tiến độ %d, muốn 1", p)
	}
	if want := before - g.Pots[c.Garden.Cells[0].Pot].UpgradeCost; c.Gold != want {
		t.Fatalf("quest không được đổi giá nâng chậu: vàng %d, muốn %d", c.Gold, want)
	}
	command(t, e, c, "garden.upgrade_pot", map[string]any{"tier": 1, "slot": 2})
	if p := c.Quests["t_pot"].Progress; p != 2 {
		t.Fatalf("sau hai lần nâng, tiến độ %d, muốn 2", p)
	}
	// Nâng thất bại (hết hạng/hết vàng) không cộng.
	c.Gold = 0
	mustFail(t, e, c, "garden.upgrade_pot", map[string]any{"tier": 1, "slot": 3}, "vàng")
	if p := c.Quests["t_pot"].Progress; p != 2 {
		t.Fatalf("nâng thất bại vẫn cộng: %d", p)
	}
}

// Người đã nâng chậu trước khi nhận quest vẫn được tính một lần (giống "Cành Non").
func TestGardenPotUpgradeQuestCreditsEarlierUpgrade(t *testing.T) {
	e, _ := gardenEngine(t)
	e.Data.Quests["t_pot"] = content.Quest{ID: "t_pot", Name: "Nâng chậu", Kind: "garden_pot_upgrade", Count: 1}
	c := inGarden(t, e)
	c.Gold = 100_000
	c.Garden.Level = 10
	command(t, e, c, "garden.upgrade_pot", map[string]any{"tier": 1, "slot": 1})
	standNear(t, e, c, "desert_aven")
	command(t, e, c, "quest.accept", map[string]any{"quest_id": "t_pot"})
	if p := c.Quests["t_pot"].Progress; p != 1 {
		t.Fatalf("nâng trước khi nhận quest phải được tính, tiến độ %d", p)
	}
}

// Task 11: Triều Mạch. Mỗi tuần (giờ VN, thứ Hai 0h) một họ cây được cộng; họ quay vòng theo thứ tự cố định trong data.
func tideEngine(t *testing.T) *Engine {
	t.Helper()
	e, _ := gardenEngine(t)
	e.Data.Garden.Rules.Tide = content.GardenTide{Cycle: []string{"H", "F", "D", "R", "N", "T"}, MutationPct: 50, ExpPct: 20}
	return e
}

// vnMS: mili giây UTC của thời điểm theo giờ VN (UTC+7).
func vnMS(y int, m time.Month, d, h, min, s int) int64 {
	return time.Date(y, m, d, h, min, s, 0, time.FixedZone("VN", 7*3600)).UnixMilli()
}

func TestGardenTideFamilyByWeek(t *testing.T) {
	e := tideEngine(t)
	// Thứ Hai 2026-12-28 là tuần số 2974: 2974 % 6 = 4 → họ Nấm (N).
	mon := vnMS(2026, 12, 28, 0, 0, 0)
	if got := e.tideFamily(mon); got != "N" {
		t.Fatalf("thứ Hai 0h tuần 2974 phải là N, được %q", got)
	}
	// Cả tuần giữ nguyên, kể cả Chủ nhật 23:59:59 giờ VN.
	for _, at := range []int64{vnMS(2026, 12, 28, 0, 0, 1), vnMS(2026, 12, 30, 12, 0, 0), vnMS(2027, 1, 3, 23, 59, 59)} {
		if got := e.tideFamily(at); got != "N" {
			t.Fatalf("giữa tuần phải vẫn N, được %q lúc %d", got, at)
		}
	}
	// Qua thứ Hai kế tiếp 0h giờ VN thì sang họ kế trong data; trước đó 1 giây thì chưa.
	if got := e.tideFamily(vnMS(2027, 1, 4, 0, 0, 0) - 1); got != "N" {
		t.Fatalf("còn 1 giây trước thứ Hai phải vẫn N, được %q", got)
	}
	want := []string{"T", "H", "F", "D", "R", "N"}
	for i, w := range want {
		if got := e.tideFamily(mon + int64(i+1)*7*86_400_000); got != w {
			t.Fatalf("sau %d tuần phải là %s, được %s", i+1, w, got)
		}
	}
	// Tắt (không có chu kỳ) thì không có họ nào được cộng.
	e.Data.Garden.Rules.Tide = content.GardenTide{}
	if got := e.tideFamily(mon); got != "" {
		t.Fatalf("không chu kỳ phải rỗng, được %q", got)
	}
}

func TestGardenTideBoostsOnlyItsFamily(t *testing.T) {
	e := tideEngine(t)
	g := e.Data.Garden
	now := vnMS(2026, 12, 29, 10, 0, 0) // tuần họ N
	var nam, thao string
	for id, cr := range g.Crops {
		switch cr.Family {
		case "N":
			if nam == "" || id < nam {
				nam = id
			}
		case "H":
			if thao == "" || id < thao {
				thao = id
			}
		}
	}
	if nam == "" || thao == "" {
		t.Skip("data chưa có đủ cây họ Nấm và Thảo")
	}
	cell := &GardenCell{Pot: g.DefaultPot, Crop: nam}
	if got := e.mutationBonusPct(cell, now); got != 50 {
		t.Fatalf("họ được cộng: bonus %d, muốn 50 (chậu mặc định không cộng)", got)
	}
	cell.Crop = thao
	if got := e.mutationBonusPct(cell, now); got != 0 {
		t.Fatalf("họ khác không được cộng, bonus %d", got)
	}
	if got, base := e.harvestExp(g.Crops[nam], now), g.Crops[nam].Exp; got != max(base+1, base*120/100) {
		t.Fatalf("EXP họ được cộng = %d, gốc %d, muốn +20%% (ít nhất +1)", got, base)
	}
	if got := e.harvestExp(g.Crops[thao], now); got != g.Crops[thao].Exp {
		t.Fatalf("EXP họ khác phải giữ nguyên, được %d", got)
	}
	// Tuần họ khác thì họ Nấm trở lại bình thường.
	if got := e.harvestExp(g.Crops[nam], now+7*86_400_000); got != g.Crops[nam].Exp {
		t.Fatalf("hết tuần phải về EXP gốc, được %d", got)
	}
}

// Thu hoạch thật trong tuần Triều Mạch của họ đó trả EXP cộng thêm; vàng và sản lượng không đổi.
func TestGardenTideHarvestExp(t *testing.T) {
	e := tideEngine(t)
	g := e.Data.Garden
	c := inGarden(t, e)
	e.Now = func() time.Time { return time.UnixMilli(vnMS(2026, 12, 29, 10, 0, 0)) }
	bh := g.Crops["cr-bac-ha"] // Thảo (H)
	e.Data.Garden.Rules.Tide.Cycle = []string{"H"}
	c.Garden.Seeds["cr-bac-ha"] = 1
	command(t, e, c, "garden.plant", map[string]any{"tier": 1, "slot": 1, "crop_id": "cr-bac-ha"})
	c.Garden.Cells[0].GrownMS = e.needMS(&c.Garden.Cells[0]) // đã chín (bỏ qua chuyện tưới)
	got := 0
	for _, ev := range command(t, e, c, "garden.harvest", map[string]any{"tier": 1, "slot": 1}) {
		if ev.Type == "garden_exp" {
			got = ev.Amount
		}
	}
	if want := max(bh.Exp+1, bh.Exp*120/100); got != want {
		t.Fatalf("thu Bạc Hà tuần Thảo được %d EXP vườn, muốn %d", got, want)
	}
}
