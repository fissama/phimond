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
