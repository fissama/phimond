package content

import (
	"encoding/json"
	"errors"
	"fmt"
	"io/fs"
)

// P14 — catalog trang bị pet (data/gear/gear.json, thiết kế .ai/plan/phases/P14-equipment/P14-design.md).
// Trang bị là bản thể riêng (không nằm trong túi chồng); file này chỉ khai báo ô, ngân sách theo sao, công thức
// rèn, bảng cường hoá. Chỉ số của một món luôn suy ra từ catalog + (ô, sao, cấp cường hoá, lượt gieo dòng phụ), nên
// chỉnh số ở đây áp cho cả đồ đã có.

// GearStats là các kênh chỉ số trang bị được phép cộng (P11 F04: kênh khai báo, không suy từ tên).
var GearStats = []string{"hp", "mp", "atk", "mag", "def", "spd", "status_resistance", "crit"}

// Kiểu cộng: pct = phần trăm (điểm cơ bản, vào gear_percent của P11), flat = cộng thẳng (đơn vị chỉ số),
// pm = phần nghìn tỉ lệ (bạo kích).
const (
	GearPct  = "pct"
	GearFlat = "flat"
	GearPM   = "pm"
)

type GearMainStat struct {
	Stat   string `json:"stat"`
	Weight int    `json:"weight"` // phần nghìn của ngân sách chính theo sao
}

type GearSlot struct {
	ID   string         `json:"id"`
	Name string         `json:"name"`
	Main []GearMainStat `json:"main"`
}

// GearAmount: giá trị theo kiểu cộng.
type GearAmount struct {
	PctBP int `json:"pct_bp"`
	Flat  int `json:"flat"`
	PM    int `json:"pm"`
}

// Of trả giá trị theo kiểu cộng của chỉ số.
func (a GearAmount) Of(kind string) int {
	switch kind {
	case GearPct:
		return a.PctBP
	case GearFlat:
		return a.Flat
	case GearPM:
		return a.PM
	}
	return 0
}

type GearForge struct {
	Gold      int            `json:"gold"`
	Materials map[string]int `json:"materials"`
}

type GearEnhanceStar struct {
	Stone        string `json:"stone"`
	GoldPerLevel int    `json:"gold_per_level"`
}

type GearStar struct {
	Star    int             `json:"star"`
	Main    GearAmount      `json:"main"`
	// MainAdd: phần cộng thẳng kèm theo dòng chính kiểu % (owner 2026-12-15: đồ phải thấy được ở cấp thấp).
	// Nhân trọng số dòng, nhân main_add_mult của chỉ số (HP/MP lớn hơn), tăng theo cấp cường hoá như dòng chính.
	MainAdd int             `json:"main_add"`
	Subs    int             `json:"subs"`
	SubMax  GearAmount      `json:"sub_max"`
	Forge   GearForge       `json:"forge"`
	Enhance GearEnhanceStar `json:"enhance"`
}

type GearEnhanceLevel struct {
	To     int `json:"to"`
	RateBP int `json:"rate_bp"`
	Stones int `json:"stones"`
}

type GearEnhance struct {
	PerLevelBP  int                `json:"per_level_bp"`
	Levels      []GearEnhanceLevel `json:"levels"`
	FailBonusBP int                `json:"fail_bonus_bp"`
	SafeLevel   int                `json:"safe_level"`
	GuardItem   string             `json:"guard_item"`
}

// Gear là toàn bộ catalog trang bị.
type Gear struct {
	Version      int                 `json:"version"`
	MaxPlus      int                 `json:"max_plus"`
	Slots        []GearSlot          `json:"slots"`
	StatKinds    map[string]string   `json:"stat_kinds"`
	// MainAddMult: hệ số phần cộng thẳng theo chỉ số (mặc định 1), vì HP/MP có thang số lớn hơn công/thủ.
	MainAddMult map[string]int `json:"main_add_mult"`
	SubPool      []string            `json:"sub_pool"`
	Stars        []GearStar          `json:"stars"`
	Enhance      GearEnhance         `json:"enhance"`
	SalvagePct   int                 `json:"salvage_pct"`
	CarryPlusPct int                 `json:"carry_plus_pct"`
	Names        map[string][]string `json:"names"`
}

// Slot trả ô theo id.
func (g *Gear) Slot(id string) (GearSlot, bool) {
	for _, s := range g.Slots {
		if s.ID == id {
			return s, true
		}
	}
	return GearSlot{}, false
}

// Star trả ngân sách theo sao (1–5).
func (g *Gear) Star(star int) (GearStar, bool) {
	if star < 1 || star > len(g.Stars) {
		return GearStar{}, false
	}
	return g.Stars[star-1], true
}

// Level trả dòng bảng cường hoá để lên cấp `to`.
func (g *Gear) Level(to int) (GearEnhanceLevel, bool) {
	for _, l := range g.Enhance.Levels {
		if l.To == to {
			return l, true
		}
	}
	return GearEnhanceLevel{}, false
}

// Name trả tên món theo ô và sao.
func (g *Gear) Name(slot string, star int) string {
	if n := g.Names[slot]; star >= 1 && star <= len(n) {
		return n[star-1]
	}
	return slot
}

// MainValue: giá trị một dòng chính ở cấp cường hoá plus (đơn vị theo kiểu cộng của chỉ số).
// = ngân sách sao × trọng số × (1 + plus × per_level_bp), làm tròn xuống một lần.
// MainAddValue: phần cộng thẳng đi kèm dòng chính kiểu % (0 nếu chỉ số không phải kiểu % hoặc sao không khai báo).
func (g *Gear) MainAddValue(star int, m GearMainStat, plus int) int {
	st, ok := g.Star(star)
	if !ok || st.MainAdd <= 0 || g.StatKinds[m.Stat] != GearPct {
		return 0
	}
	mult := 1
	if v, ok := g.MainAddMult[m.Stat]; ok && v > 0 {
		mult = v
	}
	return int(int64(st.MainAdd*mult) * int64(m.Weight) * int64(10000+plus*g.Enhance.PerLevelBP) / (1000 * 10000))
}

func (g *Gear) MainValue(star int, m GearMainStat, plus int) int {
	st, ok := g.Star(star)
	if !ok {
		return 0
	}
	base := int64(st.Main.Of(g.StatKinds[m.Stat]))
	return int(base * int64(m.Weight) * int64(10000+plus*g.Enhance.PerLevelBP) / (1000 * 10000))
}

// SubValue: giá trị dòng phụ với lượt gieo rollPM trong [0,1000]: 50% → 100% trần của sao.
func (g *Gear) SubValue(star int, stat string, rollPM int) int {
	st, ok := g.Star(star)
	if !ok {
		return 0
	}
	rollPM = max(0, min(1000, rollPM))
	return st.SubMax.Of(g.StatKinds[stat]) * (500 + rollPM/2) / 1000
}

// loadGear đọc gear/gear.json nếu có (không có = tính năng trang bị tắt).
func (c *Catalog) loadGear(root fs.FS) error {
	b, err := fs.ReadFile(root, "gear/gear.json")
	if errors.Is(err, fs.ErrNotExist) {
		return nil
	}
	if err != nil {
		return err
	}
	var g Gear
	if err := json.Unmarshal(b, &g); err != nil {
		return fmt.Errorf("gear/gear.json: %w", err)
	}
	c.Gear = &g
	return nil
}

func (c *Catalog) validateGear() error {
	g := c.Gear
	if g == nil {
		return nil
	}
	if g.MaxPlus < 0 || g.MaxPlus > 20 || len(g.Stars) != 5 || len(g.Slots) == 0 {
		return fmt.Errorf("gear: max_plus/stars/slots không hợp lệ")
	}
	for _, s := range GearStats {
		k := g.StatKinds[s]
		if k != GearPct && k != GearFlat && k != GearPM {
			return fmt.Errorf("gear: chỉ số %s thiếu kiểu cộng", s)
		}
	}
	for s := range g.StatKinds {
		if !contains(GearStats, s) {
			return fmt.Errorf("gear: kênh chỉ số lạ %q", s)
		}
	}
	seen := map[string]bool{}
	for _, s := range g.Slots {
		if s.ID == "" || seen[s.ID] || len(s.Main) == 0 {
			return fmt.Errorf("gear: ô %q không hợp lệ", s.ID)
		}
		seen[s.ID] = true
		for _, m := range s.Main {
			if !contains(GearStats, m.Stat) || m.Weight < 1 || m.Weight > 2000 {
				return fmt.Errorf("gear: ô %s dòng chính %q không hợp lệ", s.ID, m.Stat)
			}
		}
		if len(g.Names[s.ID]) != 5 {
			return fmt.Errorf("gear: ô %s cần đủ 5 tên theo sao", s.ID)
		}
	}
	for _, s := range g.SubPool {
		if !contains(GearStats, s) {
			return fmt.Errorf("gear: dòng phụ lạ %q", s)
		}
	}
	for i, st := range g.Stars {
		if st.Star != i+1 || st.Subs < 0 || st.Subs > 3 || st.Forge.Gold < 0 || st.Enhance.GoldPerLevel < 0 {
			return fmt.Errorf("gear: sao %d không hợp lệ", i+1)
		}
		if st.Main.PctBP < 0 || st.Main.PctBP > 5000 || st.Main.Flat < 0 || st.Main.PM < 0 || st.Main.PM > 300 {
			return fmt.Errorf("gear: ngân sách chính sao %d ngoài khoảng", st.Star)
		}
		if st.Subs > 0 && st.Subs > len(g.SubPool)-1 {
			return fmt.Errorf("gear: sao %d nhiều dòng phụ hơn kho dòng phụ", st.Star)
		}
		if len(st.Forge.Materials) == 0 {
			return fmt.Errorf("gear: sao %d thiếu nguyên liệu rèn", st.Star)
		}
		for id, n := range st.Forge.Materials {
			it, ok := c.Items[id]
			if !ok || it.Kind != "forge_material" || n < 1 {
				return fmt.Errorf("gear: sao %d nguyên liệu %q không hợp lệ", st.Star, id)
			}
		}
		stone, ok := c.Items[st.Enhance.Stone]
		if !ok || stone.Kind != "equip_enhance" || stone.Ref == nil || stone.Ref.Star != st.Star {
			return fmt.Errorf("gear: sao %d đá cường hoá %q không khớp", st.Star, st.Enhance.Stone)
		}
	}
	e := g.Enhance
	if e.PerLevelBP < 0 || e.PerLevelBP > 2000 || e.FailBonusBP < 0 || e.SafeLevel < 0 || e.SafeLevel > g.MaxPlus || len(e.Levels) != g.MaxPlus {
		return fmt.Errorf("gear: bảng cường hoá không hợp lệ")
	}
	for i, l := range e.Levels {
		if l.To != i+1 || l.RateBP < 1 || l.RateBP > 10000 || l.Stones < 1 {
			return fmt.Errorf("gear: cường hoá lên +%d không hợp lệ", i+1)
		}
	}
	if e.GuardItem != "" {
		if it, ok := c.Items[e.GuardItem]; !ok || !it.Bound() {
			return fmt.Errorf("gear: bùa bảo hộ %q không có hoặc không khóa", e.GuardItem)
		}
	}
	if g.SalvagePct < 0 || g.SalvagePct > 100 || g.CarryPlusPct < 0 || g.CarryPlusPct > 100 {
		return fmt.Errorf("gear: salvage_pct/carry_plus_pct ngoài 0–100")
	}
	for _, n := range c.NPCs {
		if contains(n.Roles, "forge") && n.MapID == "" {
			return fmt.Errorf("gear: NPC rèn %s chưa được đặt lên map", n.ID)
		}
	}
	return nil
}
