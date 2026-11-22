package character

import (
	"encoding/json"
	"fmt"
	"phimond/server/internal/inventory"
	"phimond/server/internal/mail"
	"reflect"
	"strings"
	"testing"
	"time"
)

// P19 — bộ kiểm "người chơi khó tính": dữ liệu độc hại, biên túi, hòm thư, hiệu ứng thời gian.
// Quy tắc chung: lệnh bị từ chối thì nhân vật phải GIỮ NGUYÊN từng byte (không mất đồ, không mất vàng, không tiêu RNG).

func snap(t *testing.T, c *Character) string {
	t.Helper()
	b, err := json.Marshal(c)
	if err != nil {
		t.Fatal(err)
	}
	return string(b)
}

func rawApply(e *Engine, c *Character, op, payload string) error {
	_, err := e.Apply(c, op, json.RawMessage(payload))
	return err
}

func TestHostilePayloadsNeverChangeState(t *testing.T) {
	e := engine(t)
	c := veteran(e, "hostile", "Hostile", 7)
	standNear(t, e, c, "bia_shop")
	c.Inventory["exp_share_120"] = 1
	cases := []struct{ op, payload string }{
		{"shop.buy", `{"item_id":"potion","quantity":0,"npc_id":"bia_shop"}`},
		{"shop.buy", `{"item_id":"potion","quantity":-1,"npc_id":"bia_shop"}`},
		{"shop.buy", `{"item_id":"potion","quantity":100,"npc_id":"bia_shop"}`},
		{"shop.buy", `{"item_id":"potion","quantity":9223372036854775807,"npc_id":"bia_shop"}`},
		{"shop.buy", `{"item_id":"potion","quantity":-9223372036854775808,"npc_id":"bia_shop"}`},
		{"shop.buy", `{"item_id":"potion","quantity":1.5,"npc_id":"bia_shop"}`},
		{"shop.buy", `{"item_id":"potion","quantity":1e30,"npc_id":"bia_shop"}`},
		{"shop.buy", `{"item_id":"potion","quantity":"5","npc_id":"bia_shop"}`},
		{"shop.buy", `{"item_id":"ether","quantity":1,"npc_id":"bia_shop"}`},          // quầy này không bán ether
		{"shop.buy", `{"item_id":"exp_share_30","quantity":1,"npc_id":"bia_shop"}`},   // bán ở quầy khác
		{"shop.buy", `{"item_id":"exp_share_120","quantity":1,"npc_id":"bia_shop"}`},  // hàng Tinh Thạch không mua bằng vàng
		{"shop.buy", `{"item_id":"exp_boost_x3_60","quantity":1,"npc_id":"crystal"}`}, // 0 Tinh Thạch
		{"shop.buy", `{"item_id":"potion","quantity":1,"npc_id":"crystal"}`},          // quầy Tinh Thạch không bán thuốc
		{"shop.buy", `{"item_id":"","quantity":1,"npc_id":"bia_shop"}`},
		{"shop.buy", `{"item_id":"__proto__","quantity":1,"npc_id":"bia_shop"}`},
		{"shop.buy", `{"item_id":"potion","quantity":1,"npc_id":"summoner_mira"}`}, // NPC không bán hàng/ở xa
		{"shop.buy", `{"item_id":"potion","quantity":1,"npc_id":"khong_ton_tai"}`},
		{"shop.buy", `{"item_id":"potion","quantity":1,"npc_id":"bia_shop","extra":1}`},
		{"item.sell", `{"item_id":"potion","quantity":0,"npc_id":"bia_shop"}`},
		{"item.sell", `{"item_id":"potion","quantity":-5,"npc_id":"bia_shop"}`},
		{"item.sell", `{"item_id":"potion","quantity":6,"npc_id":"bia_shop"}`}, // chỉ có 5
		{"item.sell", `{"item_id":"potion","quantity":999999999999,"npc_id":"bia_shop"}`},
		{"item.sell", `{"item_id":"exp_share_120","quantity":1,"npc_id":"bia_shop"}`}, // khóa
		{"item.sell", `{"item_id":"khong_co","quantity":1,"npc_id":"bia_shop"}`},
		{"item.sell", `{"item_id":"potion","quantity":1,"npc_id":"summoner_mira"}`},
		{"item.discard", `{"item_id":"potion","quantity":0}`},
		{"item.discard", `{"item_id":"potion","quantity":-1}`},
		{"item.discard", `{"item_id":"potion","quantity":6}`},
		{"item.discard", `{"item_id":"khong_co","quantity":1}`},
		{"item.use", `{"item_id":"khong_co"}`},
		{"item.use", `{"item_id":"exp_boost_x2_60"}`}, // không có trong túi
		{"item.use", `{"item_id":"potion","pet_id":"khong_co"}`},
		{"mail.claim", `{"mail_id":"khong_co"}`},
		{"mail.claim", `{}`},
		{"mail.claim_all", `{}`},
		{"sys.effects_resume", `{}`}, // vẫn là lệnh hợp lệ cho engine; transport mới là lớp chặn (có test riêng)
	}
	for _, tc := range cases {
		if strings.HasPrefix(tc.op, "sys.") {
			continue
		}
		before := snap(t, c)
		err := rawApply(e, c, tc.op, tc.payload)
		if err == nil {
			t.Errorf("%s %s: phải bị từ chối", tc.op, tc.payload)
		}
		if after := snap(t, c); after != before {
			t.Errorf("%s %s: bị từ chối nhưng nhân vật đã đổi", tc.op, tc.payload)
		}
	}
}

// Không có vòng mua-bán nào sinh vàng: giá bán < MỌI giá mua vàng; hàng Tinh Thạch/khóa không bán lấy vàng.
func TestNoGoldArbitrageAnywhere(t *testing.T) {
	e := engine(t)
	minBuy := map[string]int{}
	for npc, s := range e.Data.Shops {
		for _, en := range s.Stock {
			if s.Currency == "crystals" {
				if it := e.Data.Items[en.Item]; it.Sellable() {
					t.Errorf("%s (quầy Tinh Thạch %s) bán lại lấy vàng được", en.Item, npc)
				}
				continue
			}
			if p, ok := minBuy[en.Item]; !ok || en.Price < p {
				minBuy[en.Item] = en.Price
			}
		}
	}
	for id, buy := range minBuy {
		it := e.Data.Items[id]
		if it.Sellable() && *it.SellPrice >= buy {
			t.Errorf("%s: bán %d ≥ mua rẻ nhất %d → bơm vàng", id, *it.SellPrice, buy)
		}
	}
	// Chạy thật: mua rồi bán 99 lần mọi món ở mọi quầy, vàng không được tăng.
	for npcID, s := range e.Data.Shops {
		if s.Currency == "crystals" || npcID == "crystal" {
			continue
		}
		for _, en := range s.Stock {
			c := veteran(e, "arb", "Arb", 1)
			if _, ok := e.Data.NPCs[npcID]; !ok {
				continue
			}
			standNear(t, e, c, npcID)
			c.Gold = 100_000_000
			c.Inventory = map[string]int{}
			start := c.Gold
			for i := 0; i < 20; i++ {
				if err := rawApply(e, c, "shop.buy", fmt.Sprintf(`{"item_id":%q,"quantity":50,"npc_id":%q}`, en.Item, npcID)); err != nil {
					t.Fatalf("%s/%s mua: %v", npcID, en.Item, err)
				}
				if it := e.Data.Items[en.Item]; it.Sellable() {
					if err := rawApply(e, c, "item.sell", fmt.Sprintf(`{"item_id":%q,"quantity":50,"npc_id":%q}`, en.Item, npcID)); err != nil {
						t.Fatalf("%s/%s bán: %v", npcID, en.Item, err)
					}
				} else {
					c.Inventory = map[string]int{}
				}
			}
			if c.Gold > start {
				t.Errorf("%s/%s: vàng tăng %d → %d", npcID, en.Item, start, c.Gold)
			}
		}
	}
}

func TestBagBoundariesExact(t *testing.T) {
	e := engine(t)
	c := veteran(e, "bag", "Bag", 3)
	standNear(t, e, c, "bia_shop")
	c.Gold = 10000
	stack := inventory.Stack(e.Data.Items, "potion")
	// Đúng đầy: 1 ô, đang giữ đúng một chồng đầy → mua thêm 1 phải bị từ chối, vàng nguyên.
	c.BagSlots = 1
	c.Inventory = map[string]int{"potion": stack}
	if e.bagUsed(c) != 1 || e.bagCapacity(c) != 1 {
		t.Fatalf("đếm ô sai: used=%d cap=%d stack=%d", e.bagUsed(c), e.bagCapacity(c), stack)
	}
	before := snap(t, c)
	if err := rawApply(e, c, "shop.buy", `{"item_id":"potion","quantity":1,"npc_id":"bia_shop"}`); err == nil || !strings.Contains(err.Error(), "Túi đầy") {
		t.Fatalf("mua vào túi đầy phải bị từ chối: %v", err)
	}
	if snap(t, c) != before {
		t.Fatal("mua thất bại mà nhân vật đổi")
	}
	// Bớt đúng 1 → mua được đúng 1, rồi lại đầy.
	c.Inventory["potion"] = stack - 1
	if err := rawApply(e, c, "shop.buy", `{"item_id":"potion","quantity":1,"npc_id":"bia_shop"}`); err != nil {
		t.Fatalf("còn đúng chỗ cho 1: %v", err)
	}
	if err := rawApply(e, c, "shop.buy", `{"item_id":"potion","quantity":1,"npc_id":"bia_shop"}`); err == nil {
		t.Fatal("hết chỗ phải từ chối")
	}
	// Bán lại 1 rồi mua lại 1: không lệch.
	if err := rawApply(e, c, "item.sell", `{"item_id":"potion","quantity":1,"npc_id":"bia_shop"}`); err != nil {
		t.Fatal(err)
	}
	if err := rawApply(e, c, "shop.buy", `{"item_id":"potion","quantity":1,"npc_id":"bia_shop"}`); err != nil {
		t.Fatal(err)
	}
	// Bỏ cả chồng rồi đếm ô = 0.
	if err := rawApply(e, c, "item.discard", fmt.Sprintf(`{"item_id":"potion","quantity":%d}`, stack)); err != nil {
		t.Fatal(err)
	}
	if e.bagUsed(c) != 0 {
		t.Fatalf("bỏ hết mà còn %d ô (map: %v)", e.bagUsed(c), c.Inventory)
	}
}

func TestExpandBagClampsAndKeepsItemAtMax(t *testing.T) {
	e := engine(t)
	c := veteran(e, "exp", "Exp", 4)
	max := e.Data.Rules.BagSlotsMax
	c.Inventory["bag_slots_8"] = 3
	c.BagSlots = max - 3
	if err := rawApply(e, c, "item.use", `{"item_id":"bag_slots_8"}`); err != nil {
		t.Fatal(err)
	}
	if c.BagSlots != max || c.Inventory["bag_slots_8"] != 2 {
		t.Fatalf("kẹp trần sai: slots=%d còn %d", c.BagSlots, c.Inventory["bag_slots_8"])
	}
	before := snap(t, c)
	if err := rawApply(e, c, "item.use", `{"item_id":"bag_slots_8"}`); err == nil {
		t.Fatal("đã tối đa phải từ chối")
	}
	if snap(t, c) != before || c.Inventory["bag_slots_8"] != 2 {
		t.Fatal("từ chối mà vẫn tiêu vật phẩm")
	}
	// Save hỏng/cũ có BagSlots khổng lồ hoặc âm không được vượt trần / dưới nền.
	for _, v := range []int{1 << 40, -50} {
		c.BagSlots = v
		if got := e.bagCapacity(c); got > max || got < e.Data.Rules.BagSlotsBase && v < 0 {
			t.Errorf("BagSlots=%d → capacity %d ngoài [%d,%d]", v, got, e.Data.Rules.BagSlotsBase, max)
		}
	}
}

func TestMailClaimIsExactlyOnceAndIsolated(t *testing.T) {
	e := engine(t)
	m := mail.NewMemory()
	a := veteran(e, "mailA", "A", 5)
	b := veteran(e, "mailB", "B", 6)
	_ = m.Insert(mail.Draft{ID: "m1", CharacterID: a.ID, SourceKey: "admin:x", Kind: mail.KindAdmin, Title: "Quà", MustDeliver: true,
		Attach: mail.Attachments{Items: map[string]int{"potion": 3}, Crystals: 7, Gold: 11}})
	// B không nhận được thư của A.
	if _, err := applyBox(e, m, b, "mail.claim", map[string]any{"mail_id": "m1"}); err == nil {
		t.Fatal("nhân vật khác nhận được thư không phải của mình")
	}
	if b.Crystals != 0 || b.Gold != 100 {
		t.Fatalf("B đã bị cộng: %d %d", b.Crystals, b.Gold)
	}
	if _, err := applyBox(e, m, a, "mail.claim", map[string]any{"mail_id": "m1"}); err != nil {
		t.Fatal(err)
	}
	after := snap(t, a)
	for i := 0; i < 3; i++ {
		if _, err := applyBox(e, m, a, "mail.claim", map[string]any{"mail_id": "m1"}); err == nil {
			t.Fatal("nhận lần hai phải bị từ chối")
		}
		if _, err := applyBox(e, m, a, "mail.claim_all", map[string]any{}); err == nil {
			t.Fatal("hết thư mà claim_all vẫn thành công")
		}
	}
	if snap(t, a) != after || a.Crystals != 7 || a.Gold != 111 || a.Inventory["potion"] != 8 {
		t.Fatalf("trạng thái đổi sau nhận lặp: crystals=%d gold=%d potion=%d", a.Crystals, a.Gold, a.Inventory["potion"])
	}
}

func TestMailSoftCapAndMandatory(t *testing.T) {
	e := engine(t)
	m := mail.NewMemory()
	c := veteran(e, "cap", "Cap", 8)
	c.BagSlots = 1
	c.Inventory = map[string]int{"ether": 1}
	for i := 0; i < e.mailSoftCap(); i++ {
		_ = m.Insert(mail.Draft{ID: fmt.Sprintf("s%d", i), CharacterID: c.ID, SourceKey: fmt.Sprintf("auto:%d", i), Kind: mail.KindAdmin, Title: "x", Attach: mail.Attachments{Crystals: 1}})
	}
	// Đồ rơi khi túi đầy + hòm thư đầy → báo bỏ, không panic, túi không đổi.
	tx := m.Begin(c.ID)
	c.box = tx
	ev, err := e.deliverItems(c, map[string]int{"potion": 2}, mail.KindOverflow, "", "")
	c.box = nil
	if err != nil {
		t.Fatal(err)
	}
	lost := false
	for _, x := range ev {
		lost = lost || x.Type == "item_lost"
	}
	if !lost {
		t.Fatalf("phải báo item_lost: %+v", ev)
	}
	// Quest (bắt buộc) vẫn vào thư dù quá trần.
	c.box = m.Begin(c.ID)
	_, err = e.deliverItems(c, map[string]int{"potion": 2}, mail.KindQuestOverflow, "quest:x", "Thưởng")
	c.box = nil
	if err != nil {
		t.Fatal(err)
	}
}

func TestOverflowDropsMergeIntoOneMail(t *testing.T) {
	e := engine(t)
	m := mail.NewMemory()
	c := veteran(e, "merge", "Merge", 9)
	c.BagSlots = 1
	c.Inventory = map[string]int{"ether": 1}
	for i := 0; i < 5; i++ {
		tx := m.Begin(c.ID)
		c.box = tx
		if _, err := e.deliverItems(c, map[string]int{"potion": 1}, mail.KindOverflow, "", ""); err != nil {
			t.Fatal(err)
		}
		c.box = nil
		if err := tx.Commit(); err != nil {
			t.Fatal(err)
		}
	}
	rows := open(m, c.ID)
	if len(rows) != 1 || rows[0].Attach.Items["potion"] != 5 {
		t.Fatalf("5 lần rơi khi túi đầy phải gộp một thư ×5: %+v", rows)
	}
	// Dọn túi rồi nhận: được đủ 5, thư đóng.
	c.Inventory = map[string]int{}
	if _, err := applyBox(e, m, c, "mail.claim", map[string]any{"mail_id": rows[0].ID}); err != nil {
		t.Fatal(err)
	}
	if c.Inventory["potion"] != 5 || len(open(m, c.ID)) != 0 {
		t.Fatalf("nhận gộp sai: %v", c.Inventory)
	}
}

// Thư có vật phẩm đã bị gỡ khỏi catalog không được chặn các thư phía sau khi bấm "Nhận tất cả".
func TestClaimAllNotBlockedByUnclaimableMail(t *testing.T) {
	e := engine(t)
	m := mail.NewMemory()
	c := veteran(e, "block", "Block", 10)
	_ = m.Insert(mail.Draft{ID: "a1", CharacterID: c.ID, SourceKey: "admin:1", Kind: mail.KindAdmin, Title: "Hỏng", MustDeliver: true, Attach: mail.Attachments{Items: map[string]int{"vat_pham_da_go": 1}}})
	time.Sleep(2 * time.Millisecond)
	_ = m.Insert(mail.Draft{ID: "a2", CharacterID: c.ID, SourceKey: "admin:2", Kind: mail.KindAdmin, Title: "Tốt", MustDeliver: true, Attach: mail.Attachments{Crystals: 9}})
	if _, err := applyBox(e, m, c, "mail.claim_all", map[string]any{}); err != nil {
		t.Logf("claim_all lỗi: %v", err)
	}
	if c.Crystals != 9 {
		t.Fatalf("thư hỏng đứng đầu chặn mọi thư sau (crystals=%d); người chơi phải nhận được thư tốt bằng nút Nhận tất cả", c.Crystals)
	}
}

// x3 hết giờ, x2 đang chờ: trận đầu tiên SAU khi x3 hết phải được nhân 2 (không mất một trận).
func TestBoostHandoverAppliesToNextBattle(t *testing.T) {
	e := engine(t)
	k := withClock(e)
	c := veteran(e, "hand", "Hand", 11)
	c.Inventory["exp_boost_x2_60"] = 1
	c.Inventory["exp_boost_x3_60"] = 1
	command(t, e, c, "sys.effects_resume", nil)
	command(t, e, c, "item.use", map[string]any{"item_id": "exp_boost_x2_60"})
	command(t, e, c, "item.use", map[string]any{"item_id": "exp_boost_x3_60"})
	k.add(61 * time.Minute) // x3 (60′) hết; x2 vẫn còn 60′ (đứng yên)
	base := winOne(t, e, c, 3)
	got := c.History[len(c.History)-1]
	_ = got
	for _, ef := range c.Effects {
		if ef.Kind == EffectExpBoost && ef.Multiplier == 3 {
			t.Fatalf("x3 đã hết mà còn trong danh sách")
		}
	}
	// Kiểm số EXP thực nhận ở sự kiện của trận.
	var want = base * 2
	var logged int
	for _, ev := range c.Events {
		if ev.Type == "currency_gain" && strings.HasPrefix(ev.Message, "Earned") {
			fmt.Sscanf(ev.Message, "Earned %d gold and %d experience", new(int), &logged)
		}
	}
	if logged != want {
		t.Fatalf("trận đầu sau khi x3 hết nhận %d EXP, đúng ra phải %d (x2)", logged, want)
	}
}

func TestEffectCapDoesNotConsumeItem(t *testing.T) {
	e := engine(t)
	withClock(e)
	c := veteran(e, "capfx", "Capfx", 12)
	c.Inventory["exp_share_120"] = 10
	used := 0
	for i := 0; i < 10; i++ {
		if err := rawApply(e, c, "item.use", `{"item_id":"exp_share_120"}`); err != nil {
			break
		}
		used++
	}
	left := c.Inventory["exp_share_120"]
	if used+left != 10 {
		t.Fatalf("mất đồ: dùng %d còn %d", used, left)
	}
	if used*120 > int(e.effectMaxMS()/60_000) {
		t.Fatalf("vượt trần: %d phút", used*120)
	}
	for _, ef := range c.Effects {
		if ef.RemainingMS > e.effectMaxMS() {
			t.Fatalf("remaining %d vượt trần", ef.RemainingMS)
		}
	}
}

func TestResumePauseAreIdempotent(t *testing.T) {
	e := engine(t)
	k := withClock(e)
	c := veteran(e, "idem", "Idem", 13)
	c.Inventory["exp_share_30"] = 1
	command(t, e, c, "sys.effects_resume", nil)
	command(t, e, c, "item.use", map[string]any{"item_id": "exp_share_30"})
	for i := 0; i < 5; i++ { // nhiều tab cùng mở/đóng
		command(t, e, c, "sys.effects_resume", nil)
	}
	k.add(10 * time.Minute)
	for i := 0; i < 5; i++ {
		command(t, e, c, "sys.effects_pause", nil)
	}
	rem := remaining(c, EffectExpShare, 0, e.nowMS())
	if d := rem - 20*60_000; d < -2000 || d > 2000 {
		t.Fatalf("mở/đóng lặp làm lệch đồng hồ: còn %d ms (kỳ vọng ~20 phút)", rem)
	}
	k.add(3 * time.Hour) // offline lâu: không trừ
	if r2 := remaining(c, EffectExpShare, 0, e.nowMS()); r2 != rem {
		t.Fatalf("offline vẫn bị trừ: %d → %d", rem, r2)
	}
}

func TestSlotsNeverNegativeOrCrashOnDirtyInventory(t *testing.T) {
	e := engine(t)
	c := veteran(e, "dirty", "Dirty", 14)
	c.Inventory = map[string]int{"potion": 0, "ether": -3, "vat_pham_da_go": 7, "": 1}
	if n := inventory.SlotsUsed(c.Inventory, e.Data.Items, 0); n < 0 {
		t.Fatalf("slots âm: %d", n)
	}
	standNear(t, e, c, "bia_shop")
	if err := rawApply(e, c, "item.discard", `{"item_id":"vat_pham_da_go","quantity":7}`); err != nil {
		t.Fatalf("đồ cũ phải bỏ được: %v", err)
	}
	if err := rawApply(e, c, "shop.buy", `{"item_id":"potion","quantity":1,"npc_id":"bia_shop"}`); err != nil {
		t.Fatalf("mua với túi bẩn: %v", err)
	}
	if reflect.ValueOf(c.Inventory["potion"]).Int() != 1 {
		t.Fatalf("mua sau túi bẩn sai: %v", c.Inventory)
	}
}

// Thư đồ đứng đầu không vừa túi không được chặn thư Tinh Thạch phía sau; thư không vừa vẫn còn trong hòm.
func TestClaimAllSkipsWhatDoesNotFit(t *testing.T) {
	e := engine(t)
	m := mail.NewMemory()
	c := veteran(e, "skip", "Skip", 15)
	c.BagSlots = 1
	c.Inventory = map[string]int{"ether": 1}
	_ = m.Insert(mail.Draft{ID: "b1", CharacterID: c.ID, SourceKey: "admin:b1", Kind: mail.KindAdmin, Title: "Đồ", MustDeliver: true, Attach: mail.Attachments{Items: map[string]int{"potion": 2}}})
	time.Sleep(2 * time.Millisecond)
	_ = m.Insert(mail.Draft{ID: "b2", CharacterID: c.ID, SourceKey: "admin:b2", Kind: mail.KindAdmin, Title: "Tinh Thạch", MustDeliver: true, Attach: mail.Attachments{Crystals: 4}})
	ev, err := applyBox(e, m, c, "mail.claim_all", map[string]any{})
	if err != nil {
		t.Fatal(err)
	}
	if c.Crystals != 4 || c.Inventory["potion"] != 0 {
		t.Fatalf("crystals=%d potion=%d", c.Crystals, c.Inventory["potion"])
	}
	if rows := open(m, c.ID); len(rows) != 1 || rows[0].ID != "b1" {
		t.Fatalf("thư đồ phải còn lại: %+v", rows)
	}
	stop := false
	for _, x := range ev {
		stop = stop || x.Type == "mail_stop"
	}
	if !stop {
		t.Fatal("phải báo còn thư chưa nhận được")
	}
	// Dọn túi → nhận nốt, không nhân đôi Tinh Thạch.
	c.Inventory = map[string]int{}
	if _, err := applyBox(e, m, c, "mail.claim_all", map[string]any{}); err != nil {
		t.Fatal(err)
	}
	if c.Crystals != 4 || c.Inventory["potion"] != 2 || len(open(m, c.ID)) != 0 {
		t.Fatalf("sau dọn túi: crystals=%d potion=%d open=%d", c.Crystals, c.Inventory["potion"], len(open(m, c.ID)))
	}
}

// Thư chứa vật phẩm đã gỡ khỏi catalog: nhận phần còn lại, thư đóng (chấm đỏ không treo).
func TestMailWithRemovedItemStillClosesAndPaysRest(t *testing.T) {
	e := engine(t)
	m := mail.NewMemory()
	c := veteran(e, "gone", "Gone", 16)
	_ = m.Insert(mail.Draft{ID: "g1", CharacterID: c.ID, SourceKey: "admin:g1", Kind: mail.KindAdmin, Title: "Cũ", MustDeliver: true,
		Attach: mail.Attachments{Items: map[string]int{"vat_pham_da_go": 1, "potion": 1}, Crystals: 3}})
	ev, err := applyBox(e, m, c, "mail.claim", map[string]any{"mail_id": "g1"})
	if err != nil {
		t.Fatal(err)
	}
	if c.Crystals != 3 || c.Inventory["potion"] != 6 || c.Inventory["vat_pham_da_go"] != 0 || len(open(m, c.ID)) != 0 {
		t.Fatalf("crystals=%d inv=%v open=%d", c.Crystals, c.Inventory, len(open(m, c.ID)))
	}
	lost := false
	for _, x := range ev {
		lost = lost || (x.Type == "item_lost" && strings.Contains(x.Message, "vat_pham_da_go"))
	}
	if !lost {
		t.Fatalf("phải báo phần bị bỏ qua: %+v", ev)
	}
}

// Chuỗi x3 → x2 hết giờ lần lượt rồi mới đánh: không nhận hệ số cũ, không panic.
func TestBoostChainBothExpiredBeforeBattle(t *testing.T) {
	e := engine(t)
	k := withClock(e)
	c := veteran(e, "chain", "Chain", 17)
	c.Inventory["exp_boost_x2_60"] = 1
	c.Inventory["exp_boost_x3_60"] = 1
	command(t, e, c, "sys.effects_resume", nil)
	command(t, e, c, "item.use", map[string]any{"item_id": "exp_boost_x2_60"})
	command(t, e, c, "item.use", map[string]any{"item_id": "exp_boost_x3_60"})
	k.add(125 * time.Minute) // x3 hết sau 60′, x2 chạy tiếp 60′ → hết ở 120′
	base := winOne(t, e, c, 3)
	var logged int
	for _, ev := range c.Events {
		if ev.Type == "currency_gain" && strings.HasPrefix(ev.Message, "Earned") {
			fmt.Sscanf(ev.Message, "Earned %d gold and %d experience", new(int), &logged)
		}
	}
	if logged != base {
		t.Fatalf("cả hai đã hết mà vẫn nhân: %d vs %d", logged, base)
	}
	if len(c.Effects) != 0 {
		t.Fatalf("hiệu ứng hết hạn phải được dọn: %+v", c.Effects)
	}
}
