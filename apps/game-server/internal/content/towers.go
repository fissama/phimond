package content

import (
	"fmt"
	"io/fs"
	"path"
	"sort"
	"strconv"
	"strings"

	"phimond/server/internal/world"
)

// Tháp nhiều tầng (P01-B4, P12-S4 floor-templates). Mỗi tầng là một map thật, sinh lúc nạp catalog từ:
//   - tầng mẫu ở data/maps/towers (hình dạng, cổng, chỗ đứng của quái; sinh bằng tools/p01/build_maps.py), và
//   - loài, cấp của từng tầng ở data/world/levels.json (P15).
// Nhờ vậy cổng, bãi quái chung, khoá cấp, rơi đồ và lưu vị trí dùng nguyên luật của map thường.
//
// Id tầng: "<map tháp>_f07". Tầng 9, 19, 29… có quái gác; hạ một lần là mở vĩnh viễn các tầng kế tiếp cho nhân vật đó.

// TowerInfo mô tả một tháp cho client (tên hiện trong danh mục, mốc quái gác để biết tầng nào còn khoá).
type TowerInfo struct {
	Name        string `json:"name"`
	Gate        string `json:"gate"`
	Floors      int    `json:"floors"`
	LevelFirst  int    `json:"level_first"`
	GuardFloors []int  `json:"guard_floors,omitempty"`
	// SecretOf: đây là mật tầng của tháp này (mỗi tầng chẵn một mật tầng).
	SecretOf string `json:"secret_of,omitempty"`
	star     int
}

type towerPlan struct{ name, gate, secret string }

// Tên theo P12-world-names-master; gate = cổng vùng, nơi cửa xuống của tầng 1, Bia Hồi Quy và mật thất dẫn về.
var towerPlans = map[string]towerPlan{
	"ghost_castle_deep_woods": {"U Linh Cổ Thành", "ghost_castle_gate", "ghost_castle_ancient_city_secret_chamber"},
	"world_tree_deep_woods":   {"Thế Thụ Thâm Lâm", "world_tree_gate", "world_tree_secret_chamber"},
	"tower_region_deep_woods": {"Vân Tiêu Thiên Tầng", "tower_region_main_tower", "tower_region_secret_floor"},
	"immortal_maze_floor":     {"Bất Tử Mê Tầng", "immortal_maze_main_maze", "immortal_maze_secret_floor"},
}

func floorID(base string, floor int) string { return fmt.Sprintf("%s_f%02d", base, floor) }

// SplitFloor tách id tầng thành id tháp và số tầng; ok = false nếu map không phải tầng tháp.
func (c *Catalog) SplitFloor(mapID string) (base string, floor int, ok bool) {
	i := strings.LastIndex(mapID, "_f")
	if i < 0 {
		return "", 0, false
	}
	n, err := strconv.Atoi(mapID[i+2:])
	if err != nil {
		return "", 0, false
	}
	if _, ok := c.Towers[mapID[:i]]; !ok {
		return "", 0, false
	}
	return mapID[:i], n, true
}

// GuardFor: tầng gác phải hạ trước khi vào tầng `floor` của tháp (0 = không cần).
func (t TowerInfo) GuardFor(floor int) int {
	need := 0
	for _, g := range t.GuardFloors {
		if g < floor {
			need = g
		}
	}
	return need
}

// expandTowers dựng map cho mọi tầng tháp và mật thất. Gọi sau loadWorldLevels, trước Validate.
func (c *Catalog) expandTowers(root fs.FS) error {
	files, err := fs.Glob(root, "maps/towers/*.json")
	if err != nil || len(files) == 0 || c.World == nil {
		return err // catalog demo cũ chưa có tháp
	}
	tpl := map[string]Map{}
	for _, f := range files {
		var m Map
		if err := read(root, f, &m); err != nil {
			return err
		}
		if want := path.Base(f); want != m.ID+".json" {
			return fmt.Errorf("%s: id %q không khớp tên file", f, m.ID)
		}
		if m.grid, err = world.ParseWalk(m.Walk, m.Width, m.Height); err != nil {
			return fmt.Errorf("tầng mẫu %s: %w", m.ID, err)
		}
		tpl[m.ID] = m
	}
	c.Towers = map[string]TowerInfo{}
	drops := func(base, id string) {
		if ids, ok := c.Drops.Maps[base]; ok {
			c.Drops.Maps[id] = ids
		}
	}
	add := func(m Map) error {
		if _, dup := c.Maps[m.ID]; dup {
			return fmt.Errorf("map trùng id %s", m.ID)
		}
		c.Maps[m.ID] = m
		return nil
	}
	// arrive: chỗ đứng khi tới tầng này qua cửa `door` của nó — hai ô phía trong cửa, quay lưng lại cửa.
	arrive := func(t Map, door string) *world.Point {
		for _, p := range t.Portals {
			if p.ID != door {
				continue
			}
			switch {
			case p.Rect[0] < 4:
				return &world.Point{X: 6, Y: 7, Face: "right"}
			case p.Rect[0] > t.Width-6:
				return &world.Point{X: t.Width - 7, Y: 7, Face: "left"}
			}
			return &world.Point{X: p.Rect[0], Y: 7, Face: "up"}
		}
		return nil
	}
	for _, t := range c.World.Towers {
		plan, ok := towerPlans[t.Map]
		if !ok {
			return fmt.Errorf("tháp %s chưa có tên/cổng", t.Map)
		}
		gate, ok := c.Maps[plan.gate]
		if !ok {
			return fmt.Errorf("tháp %s: chưa có map cổng %s", t.Map, plan.gate)
		}
		star := 3
		if t.Map == "immortal_maze_floor" {
			star = 4
		}
		c.Towers[t.Map] = TowerInfo{Name: plan.name, Gate: plan.gate, Floors: t.Floors, LevelFirst: t.LevelFirst, GuardFloors: t.GuardFloors, star: star}
		variant := func(f int) (Map, error) {
			v := map[bool][]string{true: {"a1", "a2"}, false: {"b1", "b2"}}[f%2 == 1][(f-1)/2%2]
			if f%10 == 0 {
				v = "s"
			}
			if t.FloorList[f-1].Guard != nil {
				v = "g"
			}
			m, ok := tpl[t.Map+"_"+v]
			if !ok {
				return m, fmt.Errorf("thiếu tầng mẫu %s_%s", t.Map, v)
			}
			return m, nil
		}
		var secret *SecretLevels
		for i := range c.World.Secrets {
			if c.World.Secrets[i].Map == plan.secret {
				secret = &c.World.Secrets[i]
			}
		}
		if secret == nil {
			return fmt.Errorf("tháp %s: thiếu mật thất %s", t.Map, plan.secret)
		}
		perFloor := secret.Mode == "per_even_floor"
		room, ok := tpl[plan.secret]
		if !ok {
			return fmt.Errorf("thiếu tầng mẫu %s", plan.secret)
		}
		if perFloor {
			c.Towers[plan.secret] = TowerInfo{Name: room.Name, Gate: plan.gate, Floors: t.Floors, LevelFirst: t.LevelFirst, SecretOf: t.Map, star: 4}
		}
		toGate := func(p *Portal) {
			p.To = plan.gate
			// Về cổng vùng thì đứng ngay trước cửa lên tầng 1.
			for _, q := range gate.Portals {
				if q.To == floorID(t.Map, 1) {
					p.Arrive = arrive(gate, q.ID)
				}
			}
		}
		for f := 1; f <= t.Floors; f++ {
			fl := t.FloorList[f-1]
			m, err := variant(f)
			if err != nil {
				return err
			}
			zones := fl.Zones
			if fl.Guard != nil {
				zones = append([]LevelZone{{ID: "guard", Species: fl.Guard.Species, Level: fl.Guard.Level, Spread: fl.Guard.Spread, Role: "guard"}}, zones...)
			}
			if err := m.fill(floorID(t.Map, f), fmt.Sprintf("%s · Tầng %d", plan.name, f), fl.Level, zones); err != nil {
				return err
			}
			var ps []Portal
			for _, p := range m.Portals {
				switch p.To {
				case "@down":
					if f == 1 {
						toGate(&p)
					} else {
						below, err := variant(f - 1)
						if err != nil {
							return err
						}
						p.To, p.Arrive = floorID(t.Map, f-1), arrive(below, "floor_up")
					}
				case "@up":
					switch {
					case f < t.Floors:
						above, err := variant(f + 1)
						if err != nil {
							return err
						}
						p.To, p.Arrive = floorID(t.Map, f+1), arrive(above, "floor_down")
					case !perFloor:
						p.To, p.Arrive = plan.secret, &world.Point{X: room.SpawnDefault.X, Y: room.SpawnDefault.Y, Face: "up"}
					default:
						continue // tầng cao nhất của Tháp Chim và Mê Thành: không có cửa lên
					}
				case "@secret":
					p.To, p.Arrive = floorID(plan.secret, f), &world.Point{X: room.SpawnDefault.X, Y: room.SpawnDefault.Y, Face: "up"}
				}
				ps = append(ps, p)
			}
			m.Portals = ps
			for _, n := range m.NPCPlaces {
				if f == 1 {
					npc := c.NPCs[n.ID]
					npc.MapID, npc.X, npc.Y, npc.Face = m.ID, n.X, n.Y, n.Face
					c.NPCs[n.ID] = npc
				}
			}
			if f != 1 {
				m.NPCPlaces = nil
			}
			if err := add(m); err != nil {
				return err
			}
			drops(t.Map, m.ID)
		}
		secretRoom := func(id, name string, minLevel int, zones []LevelZone) error {
			m := room
			if err := m.fill(id, name, minLevel, zones); err != nil {
				return err
			}
			m.Portals = append([]Portal{}, m.Portals...)
			for i := range m.Portals {
				toGate(&m.Portals[i])
			}
			if err := add(m); err != nil {
				return err
			}
			drops(plan.secret, id)
			return nil
		}
		if !perFloor {
			if err := secretRoom(plan.secret, room.Name, secret.Band[0], secret.Zones); err != nil {
				return err
			}
			continue
		}
		for _, fl := range secret.Floors {
			zs := append([]LevelZone{}, fl.Zones...)
			for i := range zs {
				zs[i].ID, zs[i].Role = fmt.Sprintf("s%d", i+1), "secret"
			}
			if err := secretRoom(floorID(plan.secret, fl.Floor), fmt.Sprintf("%s · Tầng %d", room.Name, fl.Floor), fl.Level, zs); err != nil {
				return err
			}
		}
	}
	for base := range c.Towers {
		delete(c.Drops.Maps, base) // bảng rơi đã chép xuống từng tầng
	}
	return nil
}

// fill biến tầng mẫu thành map thật: gắn id, tên, cấp, loài vào từng bãi và điểm quái.
func (m *Map) fill(id, name string, level int, zones []LevelZone) error {
	byID := map[string]LevelZone{}
	hi := level
	for i, z := range zones {
		if z.Role == "" {
			z.ID = fmt.Sprintf("z%d", i+1)
			if zones[0].Role == "guard" {
				z.ID = fmt.Sprintf("z%d", i)
			}
		}
		byID[z.ID] = z
		hi = max(hi, z.Level+z.Spread)
	}
	old := m.ID
	m.ID, m.Name, m.Level, m.MinLevel = id, name, []int{level, hi}, level
	m.SpawnZones = append([]SpawnZone{}, m.SpawnZones...)
	kept := m.SpawnZones[:0]
	seen := map[string]bool{}
	m.Spawns = nil
	for _, z := range m.SpawnZones {
		l, ok := byID[z.ID]
		if !ok {
			continue // tầng có ít bãi hơn tầng mẫu
		}
		z.Species, z.Level, z.Spread, z.Role = []string{l.Species}, l.Level, l.Spread, l.Role
		kept = append(kept, z)
		seen[z.ID] = true
		if !contains(m.Spawns, l.Species) {
			m.Spawns = append(m.Spawns, l.Species)
		}
	}
	m.SpawnZones = kept
	if len(seen) != len(byID) {
		return fmt.Errorf("%s: tầng mẫu %s thiếu bãi (cần %d, có %d)", id, old, len(byID), len(seen))
	}
	sort.Strings(m.Spawns)
	ws := make([]WildSpawn, 0, len(m.WildSpawns))
	for _, w := range m.WildSpawns {
		l, ok := byID[w.Zone]
		if !ok {
			continue
		}
		w.ID, w.SpeciesID = id+strings.TrimPrefix(w.ID, old), l.Species
		ws = append(ws, w)
	}
	m.WildSpawns = ws
	return nil
}
