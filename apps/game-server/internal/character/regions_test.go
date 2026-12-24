package character

import (
	"fmt"
	"testing"
)

// Bãi biển + Sa Mạc (2026-12-23): từ trụ Quảng Trường đi hết 11 map (thêm 6 map Mỏm Đá Gió) bằng đúng cổng P12, thua trận về map an toàn của vùng.
func TestRegionRoutes(t *testing.T) {
	e := engine(t)
	c := veteran(e, "t", "T", 20)
	c.Level = 20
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
	c.Level = 24
	travel("windrock_mountain_stone_bridge")
	step("bridge_to_camp", "windrock_mountain_camp")
	step("camp_to_canyon", "windrock_mountain_howling_canyon")
	step("canyon_to_camp", "windrock_mountain_camp")
	step("camp_to_range", "windrock_mountain_mountain_range")
	step("range_to_path", "windrock_mountain_mountain_path")
	step("path_to_summit", "windrock_mountain_summit")
	step("summit_to_path", "windrock_mountain_mountain_path")
	step("path_to_range", "windrock_mountain_mountain_range")
	step("range_to_camp", "windrock_mountain_camp")
	step("camp_to_bridge", "windrock_mountain_stone_bridge")
	step("bridge_to_square", "city_square")
	c.Level = 60
	travel("nightmare_island_east_magic_island")
	step("magic_to_camp", "nightmare_island_survivor_camp")
	step("camp_to_disaster", "nightmare_island_disaster_gate")
	step("disaster_to_camp", "nightmare_island_survivor_camp")
	step("camp_to_ruins", "nightmare_island_ruins")
	step("ruins_to_camp", "nightmare_island_survivor_camp")
	step("camp_to_resentment", "nightmare_island_resentment_path")
	step("resent_to_despair", "nightmare_island_despair_land")
	travel("tomb_region_resentment_path")
	step("tresent_to_despair", "tomb_region_despair_path")
	step("tdespair_to_camp", "tomb_region_camp")
	step("tcamp_to_dead", "tomb_region_dead_ruins")
	step("tdead_to_deep", "tomb_region_deep_ruins")
	step("tdeep_to_dead", "tomb_region_dead_ruins")
	step("tdead_to_camp", "tomb_region_camp")
	step("tcamp_to_cemetery", "tomb_region_soul_cemetery")
	step("tsoul_to_gods", "tomb_region_gods_tomb")
	step("tgods_to_soul", "tomb_region_soul_cemetery")
	step("tsoul_to_c01", "tomb_region_unnamed_area_01")
	step("tc01_to_soul", "tomb_region_soul_cemetery")
	step("tsoul_to_c02", "tomb_region_unnamed_area_02")
	travel("crossroads_unnamed_area_01")
	step("c1_to_c5", "crossroads_unnamed_area_05")
	step("c5_to_c1", "crossroads_unnamed_area_01")
	step("c1_to_c2", "crossroads_unnamed_area_02")
	step("c2_to_c3", "crossroads_unnamed_area_03")
	step("c3_to_c4", "crossroads_unnamed_area_04")
	step("c4_to_c6", "crossroads_unnamed_area_06")
	travel("middle_corridor_main_hall")
	c.X, c.Y = 23, 7
	command(t, e, c, "pillar.travel", map[string]any{"map_id": "ancient_ruins_unnamed_area_01"})
	step("a1_to_a2", "ancient_ruins_unnamed_area_02")
	step("a2_to_a1", "ancient_ruins_unnamed_area_01")
	step("a1_to_a3", "ancient_ruins_unnamed_area_03")
	step("a3_to_a1", "ancient_ruins_unnamed_area_01")
	step("a1_to_a4", "ancient_ruins_unnamed_area_04")
	step("a4_to_a5", "ancient_ruins_unnamed_area_05")
	step("a5_to_a6", "ancient_ruins_unnamed_area_06")
	c.MapID, c.X, c.Y = "middle_corridor_main_hall", 23, 7
	command(t, e, c, "pillar.travel", map[string]any{"map_id": "astral_realm_spacetime_rift"})
	step("rift_to_s1", "astral_realm_unnamed_area_01")
	step("s1_to_s4", "astral_realm_unnamed_area_04")
	step("s4_to_s1", "astral_realm_unnamed_area_01")
	step("s1_to_s2", "astral_realm_unnamed_area_02")
	step("s2_to_s3", "astral_realm_unnamed_area_03")
	step("s3_to_s2", "astral_realm_unnamed_area_02")
	step("s2_to_s1", "astral_realm_unnamed_area_01")
	step("s1_to_s5", "astral_realm_unnamed_area_05")
	step("s5_to_s6", "astral_realm_unnamed_area_06")
	step("s6_to_s5", "astral_realm_unnamed_area_05")
	step("s5_to_s1", "astral_realm_unnamed_area_01")
	step("s1_to_rift", "astral_realm_spacetime_rift")
	step("rift_to_ship", "middle_corridor_main_hall")
	for id, m := range e.Data.Maps {
		if m.MinLevel < 10 || len(m.WildSpawns) == 0 {
			continue
		}
		hub := e.Data.Maps[m.RespawnTo]
		// Trại Tàn Sinh là map hỗn hợp (P12): có NPC chữa trị, quái chỉ ở rìa đông.
		if hub.Theme != m.Theme || (len(hub.WildSpawns) != 0 && hub.ID != "nightmare_island_survivor_camp") {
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

// Khóa vào map theo cấp người chơi (owner 2026-12-23): cổng, trụ đá và cuộn dịch chuyển đều chặn; cấp pet không tính.
func TestRegionPlayerLevelGate(t *testing.T) {
	e := engine(t)
	c := veteran(e, "t", "T", 9)
	for _, p := range c.Pets {
		p.Level = 60 // pet cao cấp không mở được map
	}
	c.MapID, c.X, c.Y = "city_square", 24, 8
	mustFail(t, e, c, "pillar.travel", map[string]any{"map_id": "treasure_beach_east_beach"}, "Cần nhân vật cấp 10")
	mustFail(t, e, c, "pillar.travel", map[string]any{"map_id": "desert_entrance"}, "Cần nhân vật cấp 15")
	mustFail(t, e, c, "pillar.travel", map[string]any{"map_id": "windrock_mountain_stone_bridge"}, "Cần nhân vật cấp 20")
	c.Level = 15
	command(t, e, c, "pillar.travel", map[string]any{"map_id": "desert_entrance"})
	c.MapID, c.X, c.Y = "desert_shicheng_ruins", 13, 10
	mustFail(t, e, c, "world.portal", map[string]any{"portal_id": "ruins_to_sealed"}, "Cần nhân vật cấp 16")
	c.Level = 16
	command(t, e, c, "world.portal", map[string]any{"portal_id": "ruins_to_sealed"})
	c.Level, c.MapID, c.X, c.Y = 15, "city_square", 15, 6
	c.Inventory["teleport_scroll"] = 1
	mustFail(t, e, c, "item.use", map[string]any{"item_id": "teleport_scroll", "map_id": "desert_sealed_land"}, "Cần nhân vật cấp 16")
	for id, m := range e.Data.Maps {
		if m.MinLevel >= 10 && len(m.WildSpawns) > 0 {
			if m.MinLevel != m.Level[0] || len(m.WildSpawns) < 12 {
				t.Fatalf("%s: min_level %d (cần %d), %d điểm quái (cần ≥ 12)", id, m.MinLevel, m.Level[0], len(m.WildSpawns))
			}
		}
	}
}

// Quái riêng từng nhân vật: 100 người đứng cùng một map, ai cũng đánh được đúng con đó ngay cả khi 99 người kia vừa hạ nó.
func TestHundredPlayersShareNoSpawns(t *testing.T) {
	e := engine(t)
	w := e.Data.Maps["desert_entrance"].WildSpawns[0]
	for i := 0; i < 100; i++ {
		c := veteran(e, fmt.Sprintf("p%d", i), "P", 15)
		c.MapID, c.X, c.Y = "desert_entrance", w.X, w.Y
		command(t, e, c, "world.encounter", map[string]any{"spawn_id": w.ID})
		if c.Battle == nil || c.Battle.SpawnID != w.ID {
			t.Fatalf("người chơi %d không gặp được quái %s", i, w.ID)
		}
	}
}
