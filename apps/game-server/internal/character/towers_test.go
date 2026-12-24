package character

import (
	"fmt"
	"strings"
	"testing"
)

// P01-B4: bốn tháp — đi hết từ cổng vùng lên tầng cao nhất và ngược lại bằng đúng cổng, quái gác khoá từng chặng.
func TestTowerClimb(t *testing.T) {
	e := engine(t)
	for base, tw := range e.Data.Towers {
		if tw.SecretOf != "" {
			continue
		}
		c := veteran(e, "t", "T", 200)
		c.Level = 200
		go1 := func(portal string) error {
			for _, p := range e.Data.Maps[c.MapID].Portals {
				if p.ID == portal {
					c.X, c.Y = p.Rect[0], p.Rect[1]
					_, err := e.portal(c, portal)
					return err
				}
			}
			return fmt.Errorf("map %s không có cổng %s", c.MapID, portal)
		}
		c.MapID = tw.Gate
		if err := go1(tw.Gate + "_to_f01"); err != nil {
			t.Fatal(err)
		}
		for f := 1; f < tw.Floors; f++ {
			if want := fmt.Sprintf("%s_f%02d", base, f); c.MapID != want {
				t.Fatalf("đang ở %s, cần %s", c.MapID, want)
			}
			m := e.Data.Maps[c.MapID]
			if m.Level[0] != tw.LevelFirst+f-1 || m.MinLevel != m.Level[0] || m.RespawnTo != tw.Gate {
				t.Fatalf("%s: cấp %v, khoá %d, hồi sinh %s", m.ID, m.Level, m.MinLevel, m.RespawnTo)
			}
			g := m.Zone("guard")
			if f%10 == 9 {
				if g == nil {
					t.Fatalf("%s thiếu quái gác", m.ID)
				}
				if err := go1("floor_up"); err == nil || !strings.Contains(err.Error(), "Hãy hạ quái gác") {
					t.Fatalf("%s: chưa hạ quái gác mà lên được (%v)", m.ID, err)
				}
				// Bia ở cổng vùng cũng chưa đưa lên được.
				keep := *c
				gate := e.Data.Maps[tw.Gate]
				c.MapID, c.X, c.Y = tw.Gate, gate.Pillar.X, gate.Pillar.Y+1
				mustFail(t, e, c, "pillar.travel", map[string]any{"map_id": fmt.Sprintf("%s_f%02d", base, f+1)}, "Hãy hạ quái gác")
				c.MapID, c.X, c.Y = keep.MapID, keep.X, keep.Y
				if len(e.clearGuard(c)) != 1 || c.TowerCleared[base] != f || e.clearGuard(c) != nil {
					t.Fatalf("mốc quái gác: %v", c.TowerCleared)
				}
			} else if g != nil {
				t.Fatalf("%s có quái gác ngoài mốc", m.ID)
			}
			if f%10 == 0 {
				keep := *c
				c.X, c.Y = m.Pillar.X, m.Pillar.Y+1
				command(t, e, c, "pillar.travel", map[string]any{"map_id": tw.Gate})
				c.X, c.Y = e.Data.Maps[tw.Gate].Pillar.X, e.Data.Maps[tw.Gate].Pillar.Y+1
				command(t, e, c, "pillar.travel", map[string]any{"map_id": m.ID})
				if c.MapID != keep.MapID {
					t.Fatalf("Bia Hồi Quy: đi về rồi lên lại phải tới %s, đang ở %s", keep.MapID, c.MapID)
				}
			}
			secret := false
			for _, p := range m.Portals {
				if p.ID == "floor_secret" {
					secret = true
					back := e.Data.Maps[p.To]
					if back.Level[0] != m.Level[0] || back.Portals[0].To != tw.Gate || back.SpawnZones[0].Role != "secret" {
						t.Fatalf("mật tầng %s sai: %v", p.To, back.Level)
					}
				}
			}
			if want := f%2 == 0 && (base == "tower_region_deep_woods" || base == "immortal_maze_floor"); secret != want {
				t.Fatalf("%s: cổng mật tầng %v, cần %v", m.ID, secret, want)
			}
			if err := go1("floor_up"); err != nil {
				t.Fatal(err)
			}
		}
		if base == "ghost_castle_deep_woods" || base == "world_tree_deep_woods" {
			if err := go1("floor_up"); err != nil {
				t.Fatal(err)
			}
			if m := e.Data.Maps[c.MapID]; m.Level[0] != 190 || len(m.SpawnZones) != 6 {
				t.Fatalf("mật thất %s: %v, %d bãi", m.ID, m.Level, len(m.SpawnZones))
			}
			if err := go1("secret_out"); err != nil || c.MapID != tw.Gate {
				t.Fatalf("mật thất phải về %s: %v, %s", tw.Gate, err, c.MapID)
			}
			c.MapID = fmt.Sprintf("%s_f%02d", base, tw.Floors)
		}
		for f := tw.Floors; f >= 1; f-- {
			if err := go1("floor_down"); err != nil {
				t.Fatal(err)
			}
		}
		if c.MapID != tw.Gate {
			t.Fatalf("xuống hết phải về %s, đang ở %s", tw.Gate, c.MapID)
		}
	}
}

// Hạ quái gác bằng trận thật: đánh một mình, thắng thì mở mốc và lưu theo nhân vật.
func TestGuardBattleUnlocks(t *testing.T) {
	e := engine(t)
	c := veteran(e, "t", "T", 200)
	c.Level = 200
	c.MapID = "ghost_castle_deep_woods_f09"
	for _, w := range e.Data.Maps[c.MapID].WildSpawns {
		if w.Zone == "guard" {
			c.X, c.Y = w.X, w.Y
			command(t, e, c, "world.encounter", map[string]any{"spawn_id": w.ID})
		}
	}
	if c.Battle == nil || c.Battle.ZoneRole != "guard" || len(c.Battle.Units) != 2 {
		t.Fatalf("trận quái gác: %+v", c.Battle)
	}
	for _, u := range c.Battle.Units {
		if u.Side == "enemy" {
			u.HP = 1
		} else {
			u.Power = 50
		}
	}
	for i := 0; i < 20 && c.Battle != nil; i++ {
		command(t, e, c, "battle.action", map[string]any{"battle_id": c.Battle.ID, "turn": c.Battle.Turn, "choice": "attack"})
	}
	if c.TowerCleared["ghost_castle_deep_woods"] != 9 {
		t.Fatalf("thắng quái gác phải mở mốc 9: %v", c.TowerCleared)
	}
}
