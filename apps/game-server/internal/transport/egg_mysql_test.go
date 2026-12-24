package transport

import (
	"context"
	"encoding/json"
	"fmt"
	"sync"
	"sync/atomic"
	"testing"
	"time"

	"github.com/coder/websocket"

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

// Nghiệm thu P16: mất kết nối ngay sau khi gửi, ở từng bước của vòng ghép. Client nối lại và gửi lại đúng request_id;
// mỗi bước phải xảy ra đúng một lần: không mất, không nhân đôi linh thú, trứng, vật phẩm, vàng.
func TestAttackDisconnectAtEveryFusionStep(t *testing.T) {
	a := attackSetup(t)
	n := a.engine.Data.NPCs["pet_master"]
	h := a.engine.Data.NPCs["pet_hatch"] // đứng một chỗ gặp cả hai người
	h.X, h.Y = n.X+1, n.Y+1
	a.engine.Data.NPCs["pet_hatch"] = h
	for round := 0; round < 5; round++ {
		var pa, pb, main string
		token, id := a.fixture(t, fmt.Sprintf("cut%d", round), func(c *character.Character) {
			c.MapID, c.X, c.Y = n.MapID, n.X, n.Y+1
			main = a.engine.GiveStarter(c, "species_0071", 3).ID
			x, y := a.engine.NewPet(c, "species_0021", 30), a.engine.NewPet(c, "species_0022", 30)
			pa, pb = x.ID, y.ID
			c.Pets = append(c.Pets, x, y)
			c.Party = []string{main}
			c.Blueprints, c.Gold = []string{"species_0029"}, 2000
			for _, it := range []string{"synthesis_soul_2", "blessing_leaf_2", "grade_reroll", "grade_reroll_one", "egg_return", "egg_split"} {
				c.Inventory[it] = 5
			}
		})
		egg := func() string { return a.read(t, id).Eggs[0].ID }
		child := ""
		for i, s := range []struct {
			op, item string
			data     func() map[string]any
			pets     int
			eggs     int
			gold     int
		}{
			{"breeding.synthesize", "synthesis_soul_2", func() map[string]any {
				return map[string]any{"parent_a": pa, "parent_b": pb, "target_species": "species_0029", "blessing": 1}
			}, 1, 1, 200},
			{"egg.appraise", "", func() map[string]any { return map[string]any{"egg_id": egg()} }, 1, 1, a.engine.Data.Rules.AppraisalCost},
			{"egg.reroll", "grade_reroll", func() map[string]any { return map[string]any{"egg_id": egg()} }, 1, 1, 0},
			{"egg.reroll_pick", "", func() map[string]any { return map[string]any{"egg_id": egg(), "fresh": true} }, 1, 1, 0},
			{"egg.reroll", "grade_reroll_one", func() map[string]any { return map[string]any{"egg_id": egg(), "stat": "atk"} }, 1, 1, 0},
			{"egg.hatch", "", func() map[string]any { return map[string]any{"egg_id": egg()} }, 2, 0, 0},
			{"pet.to_egg", "egg_return", func() map[string]any { return map[string]any{"pet_id": child} }, 1, 1, 0},
			{"egg.split", "egg_split", func() map[string]any { return map[string]any{"egg_id": egg()} }, 3, 0, 0},
		} {
			before := a.read(t, id)
			if s.op == "egg.reroll_pick" && (before.Eggs[0].Roll == nil || !before.Eggs[0].Roll.Pending) {
				continue // lần tẩy này không phải chọn
			}
			d, rid := s.data(), fmt.Sprintf("cut-%d-%d", round, i)
			w := a.dial(t, token)
			raw, _ := json.Marshal(map[string]any{"op": s.op, "request_id": rid, "data": d})
			if err := w.c.Write(context.Background(), websocket.MessageText, raw); err != nil {
				t.Fatal(err)
			}
			time.Sleep(time.Duration(round) * 2 * time.Millisecond) // cắt trước, trong và sau khi server ghi
			w.c.CloseNow()
			w = a.dial(t, token)
			resp, ok := w.send(t, s.op, rid, d)
			w.c.CloseNow()
			if !ok {
				t.Fatalf("%s: gửi lại sau khi nối lại phải nhận được trạng thái: %s", s.op, resp)
			}
			c := a.read(t, id)
			if len(c.Pets) != s.pets || len(c.Eggs) != s.eggs || c.Gold != before.Gold-s.gold {
				t.Fatalf("%s vòng %d: %d linh thú, %d trứng, vàng %d→%d", s.op, round, len(c.Pets), len(c.Eggs), before.Gold, c.Gold)
			}
			if s.item != "" && c.Inventory[s.item] != before.Inventory[s.item]-1 {
				t.Fatalf("%s vòng %d: %s %d→%d, phải mất đúng 1", s.op, round, s.item, before.Inventory[s.item], c.Inventory[s.item])
			}
			if s.op == "egg.hatch" {
				child = c.Pets[1].ID
			}
		}
		c := a.read(t, id)
		if c.Pets[0].ID != main || c.Pets[1].ID != pa || c.Pets[2].ID != pb || c.Pets[1].Level != 30 || c.Pets[2].Level != 30 || len(c.Archive) != 0 {
			t.Fatalf("sau khi tách phải còn đúng ba con ban đầu: %d linh thú, %d lưu", len(c.Pets), len(c.Archive))
		}
	}
}
