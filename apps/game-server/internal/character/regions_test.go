package character

import "testing"

// Bãi biển + Sa Mạc (2026-12-23): từ trụ Quảng Trường đi hết 11 map bằng đúng cổng P12, thua trận về map an toàn của vùng.
func TestRegionRoutes(t *testing.T) {
	e := engine(t)
	c := veteran(e, "t", "T", 20)
	step := func(portal, want string) {
		t.Helper()
		m := e.Data.Maps[c.MapID]
		for _, p := range m.Portals {
			if p.ID == portal {
				if p.To != want || p.Arrive == nil {
					t.Fatalf("cổng %s tới %s, cần %s", portal, p.To, want)
				}
				c.MapID, c.X, c.Y = p.To, p.Arrive.X, p.Arrive.Y
				return
			}
		}
		t.Fatalf("map %s không có cổng %s", c.MapID, portal)
	}
	travel := func(to string) {
		t.Helper()
		c.MapID, c.X, c.Y = "city_square", 24, 8
		command(t, e, c, "pillar.travel", map[string]any{"map_id": to})
		if c.MapID != to {
			t.Fatalf("trụ phải đưa tới %s, đang ở %s", to, c.MapID)
		}
	}
	travel("treasure_beach_east_beach")
	step("east_to_fishermen", "treasure_beach_fishermen_beach")
	step("fish_to_deep", "treasure_beach_deep_sea")
	step("deep_to_fishermen", "treasure_beach_fishermen_beach")
	step("fish_to_west", "treasure_beach_west_beach")
	step("west_to_prosperity", "treasure_beach_prosperity_island")
	step("island_to_west", "treasure_beach_west_beach")
	step("west_to_fishermen", "treasure_beach_fishermen_beach")
	step("fish_to_east", "treasure_beach_east_beach")
	step("east_to_square", "city_square")
	travel("desert_entrance")
	step("entrance_to_ruins", "desert_shicheng_ruins")
	step("ruins_to_sealed", "desert_sealed_land")
	step("sealed_to_ruins", "desert_shicheng_ruins")
	step("ruins_to_hulu", "desert_hulu_tribe")
	step("hulu_to_disaster", "desert_disaster_sands")
	step("disaster_to_hulu", "desert_hulu_tribe")
	step("hulu_to_barren", "desert_barren_sands")
	step("barren_to_hulu", "desert_hulu_tribe")
	step("hulu_to_ruins", "desert_shicheng_ruins")
	step("ruins_to_entrance", "desert_entrance")
	step("entrance_to_square", "city_square")
	for id, m := range e.Data.Maps {
		if m.Theme != "beach" && m.Theme != "desert" {
			continue
		}
		hub := e.Data.Maps[m.RespawnTo]
		if hub.Theme != m.Theme || len(hub.WildSpawns) != 0 {
			t.Fatalf("map %s: nơi hồi sinh %s phải là map an toàn cùng vùng", id, m.RespawnTo)
		}
		heal := false
		for _, n := range e.Data.NPCs {
			if n.MapID == m.RespawnTo {
				for _, r := range n.Roles {
					heal = heal || r == "heal"
				}
			}
		}
		if !heal {
			t.Fatalf("%s thiếu NPC hồi máu", m.RespawnTo)
		}
	}
}
