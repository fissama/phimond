package content

import (
	"fmt"
	"io/fs"
)

// P15 S03 — dải cấp toàn thế giới (data/world/levels.json, sinh bằng tools/p15/build_world_levels.py).
// Map đã dựng (runtime=true) phải khớp spawn_zones của map; phần còn lại là dữ liệu chờ dựng map nhưng vẫn được
// kiểm đủ luật P15 ngay khi nạp: loài tồn tại, mỗi bãi một loài một cấp, lệch ≤ 2, nằm trong dải map, phủ liền
// Lv1…trần quái để mọi cấp pet đều có bãi nhận đủ EXP (D03).

type LevelZone struct {
	ID      string `json:"id"`
	Species string `json:"species"`
	Level   int    `json:"level"`
	Spread  int    `json:"spread"`
	Role    string `json:"role,omitempty"`
	Star    int    `json:"star,omitempty"`
	Unlocks []int  `json:"unlocks,omitempty"`
}

type FieldLevels struct {
	Map     string      `json:"map"`
	Name    string      `json:"name"`
	Region  string      `json:"region"`
	Band    []int       `json:"band"`
	Runtime bool        `json:"runtime"`
	Zones   []LevelZone `json:"zones"`
}

type FloorLevels struct {
	Floor int         `json:"floor"`
	Level int         `json:"level"`
	Zones []LevelZone `json:"zones"`
	Guard *LevelZone  `json:"guard,omitempty"`
}

type TowerLevels struct {
	Region      string        `json:"region"`
	Map         string        `json:"map"`
	Floors      int           `json:"floors"`
	LevelFirst  int           `json:"level_first"`
	LevelLast   int           `json:"level_last"`
	Races       []string      `json:"races"`
	GuardFloors []int         `json:"guard_floors"`
	FloorList   []FloorLevels `json:"floor_list"`
}

type SecretLevels struct {
	Region string        `json:"region"`
	Map    string        `json:"map"`
	Races  []string      `json:"races"`
	Role   string        `json:"role"`
	Mode   string        `json:"mode"`
	Band   []int         `json:"band,omitempty"`
	Zones  []LevelZone   `json:"zones,omitempty"`
	Floors []FloorLevels `json:"floors,omitempty"`
}

type WorldLevels struct {
	Version         int            `json:"version"`
	MonsterLevelCap int            `json:"monster_level_cap"`
	Fields          []FieldLevels  `json:"fields"`
	Towers          []TowerLevels  `json:"towers"`
	Secrets         []SecretLevels `json:"secrets"`
}

func (c *Catalog) loadWorldLevels(root fs.FS) error {
	if _, err := fs.Stat(root, "world/levels.json"); err != nil {
		return nil // chưa có dữ liệu thế giới (bản demo cũ)
	}
	var w WorldLevels
	if err := read(root, "world/levels.json", &w); err != nil {
		return err
	}
	c.World = &w
	return nil
}

func (c *Catalog) validateWorldLevels() error {
	w := c.World
	if w == nil {
		return nil
	}
	cap := c.Rules.MonsterCap()
	if w.Version != 1 || w.MonsterLevelCap != cap {
		return fmt.Errorf("world/levels.json: version %d, trần quái %d (rules %d)", w.Version, w.MonsterLevelCap, cap)
	}
	covered := make([]bool, cap+2)
	zone := func(where string, z LevelZone, lo, hi int) error {
		s, ok := c.Species[z.Species]
		if !ok {
			return fmt.Errorf("%s bãi %s: loài %s không có", where, z.ID, z.Species)
		}
		if z.Spread < 0 || z.Spread > 2 {
			return fmt.Errorf("%s bãi %s: lệch cấp %d (tối đa 2)", where, z.ID, z.Spread)
		}
		if z.Level < lo || z.Level+z.Spread > hi || z.Level < 1 || z.Level+z.Spread > cap {
			return fmt.Errorf("%s bãi %s: cấp %d–%d ngoài dải %d–%d", where, z.ID, z.Level, z.Level+z.Spread, lo, hi)
		}
		if z.Role != "" {
			if _, ok := c.Rules.ZoneRoles[z.Role]; !ok {
				return fmt.Errorf("%s bãi %s: vai %q không có trong rules.zone_roles", where, z.ID, z.Role)
			}
		}
		if z.Star != 0 && z.Star != s.Star {
			return fmt.Errorf("%s bãi %s: ghi %d★ nhưng loài %s là %d★", where, z.ID, z.Star, z.Species, s.Star)
		}
		return nil
	}
	mark := func(z LevelZone) {
		for l := z.Level; l <= z.Level+z.Spread && l <= cap; l++ {
			covered[l] = true
		}
	}
	seen := map[string]bool{}
	for _, f := range w.Fields {
		if seen[f.Map] {
			return fmt.Errorf("world/levels.json: map %s trùng", f.Map)
		}
		seen[f.Map] = true
		if len(f.Band) != 2 || f.Band[0] < 1 || f.Band[0] > f.Band[1] || len(f.Zones) == 0 {
			return fmt.Errorf("field %s: dải %v / %d bãi không hợp lệ", f.Map, f.Band, len(f.Zones))
		}
		for _, z := range f.Zones {
			if err := zone("field "+f.Map, z, f.Band[0], f.Band[1]); err != nil {
				return err
			}
			mark(z)
		}
		m, built := c.Maps[f.Map]
		if f.Runtime != built {
			return fmt.Errorf("field %s: runtime=%v nhưng map %s", f.Map, f.Runtime, map[bool]string{true: "đã có", false: "chưa có"}[built])
		}
		if built {
			if len(m.Level) != 2 || m.Level[0] != f.Band[0] || m.Level[1] != f.Band[1] || len(m.SpawnZones) != len(f.Zones) {
				return fmt.Errorf("field %s: dải/bãi lệch với data/maps (chạy lại tools/p15/build_world_levels.py)", f.Map)
			}
			for i, z := range f.Zones {
				mz := m.SpawnZones[i]
				if mz.ID != z.ID || len(mz.Species) != 1 || mz.Species[0] != z.Species || mz.Level != z.Level || mz.Spread != z.Spread {
					return fmt.Errorf("field %s bãi %s lệch với data/maps", f.Map, z.ID)
				}
			}
		}
	}
	for _, t := range w.Towers {
		if len(t.FloorList) != t.Floors || t.LevelLast != t.LevelFirst+t.Floors-1 || t.LevelLast > cap {
			return fmt.Errorf("tháp %s: %d tầng, cấp %d–%d không khớp", t.Map, len(t.FloorList), t.LevelFirst, t.LevelLast)
		}
		guards := map[int]bool{}
		for _, g := range t.GuardFloors {
			guards[g] = true
		}
		for i, fl := range t.FloorList {
			if fl.Floor != i+1 || fl.Level != t.LevelFirst+i || len(fl.Zones) == 0 {
				return fmt.Errorf("tháp %s tầng %d: tầng f phải là cấp level_first+f−1", t.Map, fl.Floor)
			}
			for _, z := range fl.Zones {
				if err := zone(fmt.Sprintf("tháp %s tầng %d", t.Map, fl.Floor), z, fl.Level, fl.Level); err != nil {
					return err
				}
				mark(z)
			}
			if guards[fl.Floor] != (fl.Guard != nil) {
				return fmt.Errorf("tháp %s tầng %d: quái gác phải ở đúng tầng gác %v", t.Map, fl.Floor, t.GuardFloors)
			}
			if g := fl.Guard; g != nil {
				if g.Role != "guard" || g.Star < 4 {
					return fmt.Errorf("tháp %s tầng %d: quái gác phải vai guard, 4★ hoặc 5★", t.Map, fl.Floor)
				}
				if err := zone(fmt.Sprintf("tháp %s gác tầng %d", t.Map, fl.Floor), *g, fl.Level, min(cap, fl.Level+2)); err != nil {
					return err
				}
				if fl.Floor == t.GuardFloors[len(t.GuardFloors)-1] && g.Star != 5 {
					return fmt.Errorf("tháp %s: quái gác tầng gác cuối phải 5★", t.Map)
				}
			}
		}
	}
	for _, s := range w.Secrets {
		if s.Role == "" {
			return fmt.Errorf("mật thất %s thiếu vai", s.Map)
		}
		switch s.Mode {
		case "fixed":
			if len(s.Band) != 2 || len(s.Zones) == 0 {
				return fmt.Errorf("mật thất %s: thiếu dải/bãi", s.Map)
			}
			for _, z := range s.Zones {
				if z.Role != s.Role {
					return fmt.Errorf("mật thất %s bãi %s phải vai %s", s.Map, z.ID, s.Role)
				}
				if err := zone("mật thất "+s.Map, z, s.Band[0], s.Band[1]); err != nil {
					return err
				}
			}
		case "per_even_floor":
			if len(s.Floors) == 0 {
				return fmt.Errorf("mật thất %s: thiếu tầng", s.Map)
			}
			for _, fl := range s.Floors {
				if fl.Floor%2 != 0 {
					return fmt.Errorf("mật thất %s: chỉ có ở tầng chẵn (gặp tầng %d)", s.Map, fl.Floor)
				}
				for _, z := range fl.Zones {
					if err := zone("mật thất "+s.Map, z, fl.Level, fl.Level); err != nil {
						return err
					}
				}
			}
		default:
			return fmt.Errorf("mật thất %s: mode %q", s.Map, s.Mode)
		}
	}
	for l := 1; l <= cap; l++ {
		if !covered[l] {
			return fmt.Errorf("world/levels.json: không có bãi thường nào cho Lv%d (D03 cần bãi trong ±1 cấp ở mọi cấp)", l)
		}
	}
	return nil
}
