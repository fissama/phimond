package transport

import (
	"context"
	"fmt"
	"sync"
	"sync/atomic"
	"testing"

	"phimond/server/internal/character"
)

// P14 — trang bị trên MySQL thật + WebSocket thật: rèn/cường hoá song song chỉ tiêu nguyên liệu một lần;
// thả pet đang mặc đồ khi túi đầy → thư trả đồ, nhận thư song song chỉ một lần, không nhân/mất đồ.

func atSmithFixture(a *attackEnv, extra func(c *character.Character)) func(c *character.Character) {
	return func(c *character.Character) {
		n := a.engine.Data.NPCs["mk_smith"]
		c.MapID, c.X, c.Y = n.MapID, n.X, n.Y+1
		a.engine.GiveStarter(c, "species_0071", 3)
		c.Inventory = map[string]int{}
		if extra != nil {
			extra(c)
		}
	}
}

func TestAttackConcurrentForgeSpendsOnce(t *testing.T) {
	a := attackSetup(t)
	token, id := a.fixture(t, "forge", atSmithFixture(a, func(c *character.Character) {
		c.Gold = 70
		c.Inventory = map[string]int{"ore_1": 2, "hide_1": 2, "essence_1": 2}
	}))
	conns := []*wsConn{a.dial(t, token), a.dial(t, token), a.dial(t, token)}
	var ok atomic.Int32
	var wg sync.WaitGroup
	for i := 0; i < 18; i++ {
		wg.Add(1)
		go func(i int) {
			defer wg.Done()
			if _, s := conns[i%3].send(t, "gear.forge", fmt.Sprintf("forge-%d", i), map[string]any{"gear_slot": "weapon", "star": 1}); s {
				ok.Add(1)
			}
		}(i)
	}
	wg.Wait()
	c := a.read(t, id)
	if ok.Load() != 1 || len(c.Gear) != 1 || c.Gold != 0 || c.Inventory["ore_1"] != 0 {
		t.Fatalf("18 lệnh rèn song song, đủ cho 1 món: thành công=%d món=%d vàng=%d quặng=%d", ok.Load(), len(c.Gear), c.Gold, c.Inventory["ore_1"])
	}
}

func TestAttackConcurrentEnhanceOneAttempt(t *testing.T) {
	a := attackSetup(t)
	token, id := a.fixture(t, "enh", atSmithFixture(a, func(c *character.Character) {
		c.Gold = 15
		c.Inventory = map[string]int{"enh_1": 1}
		c.Gear = []*character.GearItem{{ID: c.ID + "_gear_x", Slot: "armor", Star: 1}}
	}))
	conns := []*wsConn{a.dial(t, token), a.dial(t, token), a.dial(t, token)}
	var ok atomic.Int32
	var wg sync.WaitGroup
	for i := 0; i < 15; i++ {
		wg.Add(1)
		go func(i int) {
			defer wg.Done()
			if _, s := conns[i%3].send(t, "gear.enhance", fmt.Sprintf("enh-%d", i), map[string]any{"gear_id": id + "_gear_x"}); s {
				ok.Add(1)
			}
		}(i)
	}
	wg.Wait()
	c := a.read(t, id)
	if ok.Load() != 1 || c.Gear[0].Plus != 1 || c.Gold != 0 || c.Inventory["enh_1"] != 0 {
		t.Fatalf("15 lệnh cường hoá song song, đủ 1 lần: thành công=%d +%d vàng=%d đá=%d", ok.Load(), c.Gear[0].Plus, c.Gold, c.Inventory["enh_1"])
	}
}

func TestAttackReleaseGearMailClaimOnce(t *testing.T) {
	a := attackSetup(t)
	token, id := a.fixture(t, "rgm", atSmithFixture(a, func(c *character.Character) {
		p := a.engine.NewPet(c, "species_0001", 5)
		c.Pets = append(c.Pets, p)
		// Túi đầy: lấp mọi ô bằng trang bị nằm trong túi.
		for i := 0; i < a.engine.Data.Rules.BagSlotsBase; i++ {
			c.Gear = append(c.Gear, &character.GearItem{ID: fmt.Sprintf("%s_fill_%d", c.ID, i), Slot: "boots", Star: 1})
		}
		c.Gear = append(c.Gear, &character.GearItem{ID: c.ID + "_worn", Slot: "weapon", Star: 1, Plus: 4, PetID: p.ID})
	}))
	c := a.read(t, id)
	pet := ""
	for _, g := range c.Gear {
		if g.ID == id+"_worn" {
			pet = g.PetID
		}
	}
	w := a.dial(t, token)
	if _, s := w.send(t, "pet.release", "release-1", map[string]any{"pet_id": pet}); !s {
		t.Fatal("thả pet mặc đồ khi túi đầy phải thành công (đồ vào thư)")
	}
	rows, err := a.db.ListMail(context.Background(), id, 10)
	if err != nil || len(rows) != 1 || len(rows[0].Attach.EquipmentIDs) != 1 {
		t.Fatalf("thư trả đồ: %d %v", len(rows), err)
	}
	mailID := rows[0].ID
	// Dọn 1 ô: bỏ một món lấp túi.
	if _, s := w.send(t, "gear.discard", "discard-1", map[string]any{"gear_id": id + "_fill_0"}); !s {
		t.Fatal("bỏ món lấp túi")
	}
	conns := []*wsConn{w, a.dial(t, token), a.dial(t, token)}
	var ok atomic.Int32
	var wg sync.WaitGroup
	for i := 0; i < 12; i++ {
		wg.Add(1)
		go func(i int) {
			defer wg.Done()
			if _, s := conns[i%3].send(t, "mail.claim", fmt.Sprintf("claim-%d", i), map[string]any{"mail_id": mailID}); s {
				ok.Add(1)
			}
		}(i)
	}
	wg.Wait()
	c = a.read(t, id)
	worn := 0
	for _, g := range c.Gear {
		if g.ID == id+"_worn" {
			worn++
			if g.HeldByMail != "" || g.PetID != "" || g.Plus != 4 {
				t.Fatalf("món trả về: %+v", g)
			}
		}
	}
	if ok.Load() != 1 || worn != 1 || len(c.Gear) != a.engine.Data.Rules.BagSlotsBase {
		t.Fatalf("nhận thư trang bị song song: thành công=%d món=%d tổng=%d", ok.Load(), worn, len(c.Gear))
	}
}
