package transport

import (
	"fmt"
	"sync"
	"sync/atomic"
	"testing"

	"phimond/server/internal/character"
)

// P16-S01 — trứng trên MySQL thật + WebSocket thật: ấp song song một quả chỉ nở một con; đọc lại từ DB còn đúng con đó.
func TestAttackConcurrentHatchOnce(t *testing.T) {
	a := attackSetup(t)
	var egg, inside string
	token, id := a.fixture(t, "egg", func(c *character.Character) {
		n := a.engine.Data.NPCs["pet_hatch"]
		c.MapID, c.X, c.Y = n.MapID, n.X, n.Y+1
		a.engine.GiveStarter(c, "species_0071", 3)
		p := a.engine.NewPet(c, "species_0022", 1)
		egg, inside = c.ID+"_egg_x", p.ID
		c.Eggs = []*character.Egg{{ID: egg, Source: character.EggCapture, Pet: p}}
	})
	conns := []*wsConn{a.dial(t, token), a.dial(t, token), a.dial(t, token)}
	var ok atomic.Int32
	var wg sync.WaitGroup
	for i := 0; i < 15; i++ {
		wg.Add(1)
		go func(i int) {
			defer wg.Done()
			if _, s := conns[i%3].send(t, "egg.hatch", fmt.Sprintf("hatch-%d", i), map[string]any{"egg_id": egg}); s {
				ok.Add(1)
			}
		}(i)
	}
	wg.Wait()
	c := a.read(t, id)
	if ok.Load() != 1 || len(c.Eggs) != 0 || len(c.Pets) != 2 || c.Pets[1].ID != inside || len(c.Party) != 2 {
		t.Fatalf("15 lệnh ấp song song một trứng: thành công=%d trứng=%d linh thú=%d đội=%v", ok.Load(), len(c.Eggs), len(c.Pets), c.Party)
	}
}

// P16-S02/S04 — ghép rồi tách song song trên MySQL thật: mỗi việc chỉ xảy ra một lần, bố mẹ về đúng hai con, bảng pets khớp.
func TestAttackConcurrentFuseAndSplitOnce(t *testing.T) {
	a := attackSetup(t)
	var pa, pb string
	token, id := a.fixture(t, "split", func(c *character.Character) {
		n := a.engine.Data.NPCs["pet_master"]
		c.MapID, c.X, c.Y = n.MapID, n.X, n.Y+1
		h := a.engine.Data.NPCs["pet_hatch"] // đứng một chỗ gặp cả hai người
		h.X, h.Y = n.X+1, n.Y+1
		a.engine.Data.NPCs["pet_hatch"] = h
		a.engine.GiveStarter(c, "species_0071", 3)
		x, y := a.engine.NewPet(c, "species_0021", 30), a.engine.NewPet(c, "species_0022", 30)
		pa, pb = x.ID, y.ID
		c.Pets = append(c.Pets, x, y)
		c.Blueprints, c.Gold = []string{"species_0029"}, 2000
		c.Inventory["synthesis_soul_2"], c.Inventory["egg_split"] = 9, 9
	})
	conns := []*wsConn{a.dial(t, token), a.dial(t, token), a.dial(t, token)}
	burst := func(op string, d map[string]any) int32 {
		var ok atomic.Int32
		var wg sync.WaitGroup
		for i := 0; i < 15; i++ {
			wg.Add(1)
			go func(i int) {
				defer wg.Done()
				if _, s := conns[i%3].send(t, op, fmt.Sprintf("%s-%d", op, i), d); s {
					ok.Add(1)
				}
			}(i)
		}
		wg.Wait()
		return ok.Load()
	}
	n := burst("breeding.synthesize", map[string]any{"parent_a": pa, "parent_b": pb, "target_species": "species_0029"})
	c := a.read(t, id)
	if n != 1 || len(c.Eggs) != 1 || len(c.Pets) != 1 || c.Gold != 1800 || c.Inventory["synthesis_soul_2"] != 8 {
		t.Fatalf("ghép song song: thành công=%d trứng=%d linh thú=%d vàng=%d", n, len(c.Eggs), len(c.Pets), c.Gold)
	}
	n = burst("egg.split", map[string]any{"egg_id": c.Eggs[0].ID})
	c = a.read(t, id)
	if n != 1 || len(c.Eggs) != 0 || len(c.Pets) != 3 || c.Inventory["egg_split"] != 8 || c.Pets[1].ID != pa || c.Pets[2].ID != pb || c.Pets[1].Level != 30 {
		t.Fatalf("tách song song: thành công=%d trứng=%d linh thú=%d", n, len(c.Eggs), len(c.Pets))
	}
}
