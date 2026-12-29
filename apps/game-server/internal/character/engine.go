package character

import (
	"encoding/json"
	"fmt"
	"strings"
	"unicode"
	"unicode/utf8"
	"phimond/server/internal/content"
	"phimond/server/internal/pet"
	"time"
)

// NewEngine builds an Engine backed by the supplied catalog. Moved verbatim
// from internal/game/model.go.
func NewEngine(c *content.Catalog) *Engine { return &Engine{Data: c, Now: time.Now} }

// StartMap là nơi người chơi mới xuất hiện (P01 §7 câu 1): Triệu Linh Điện, chưa có pet.
const StartMap = "summoning_hall_main_hall"

// NewCharacter tạo nhân vật mới ở Triệu Linh Điện, chưa có pet; người chơi chọn bệ đá để nhận
// pet khởi đầu (intent starter.choose). Túi đồ khởi đầu giữ như bản cũ.
func (e *Engine) NewCharacter(id, name string, seed uint64) *Character {
	m := e.Data.Maps[StartMap]
	c := &Character{ID: id, Name: name, Level: 1, Gold: 100, MapID: StartMap, X: m.SpawnDefault.X, Y: m.SpawnDefault.Y, Inventory: map[string]int{"capture_seal": 10, "potion": 5, "ether": 3, "synthesis_soul": 2}, Quests: map[string]*QuestState{}, Pets: []*pet.Pet{}, RNG: RNG{seed}, Visited: []string{StartMap}}
	// Người mới chưa biết mở Cài đặt: tự uống thuốc khi máu dưới một nửa (owner 2026-12-25). Tắt được trong Cài đặt.
	c.AutoCare = &AutoCare{HP: 50}
	if len(e.Data.Rules.XPCurve) > 0 {
		c.XPCurve = XPCurveVersion
	}
	return c
}

// NewDraft tạo ô nhân vật mới chưa đặt tên/giới tính; người chơi hoàn tất bằng intent character.create.
func (e *Engine) NewDraft(id string, seed uint64) *Character {
	c := e.NewCharacter(id, "", seed)
	c.Draft = true
	return c
}

// ValidName chuẩn hóa và kiểm tên nhân vật: 2–16 ký tự (chữ có dấu, số, khoảng trắng đơn, gạch nối/dưới).
func ValidName(name string) (string, bool) {
	name = strings.Join(strings.Fields(name), " ")
	n := utf8.RuneCountInString(name)
	if n < 2 || n > 16 {
		return "", false
	}
	for _, r := range name {
		if !(unicode.IsLetter(r) || unicode.IsDigit(r) || r == ' ' || r == '-' || r == '_') {
			return "", false
		}
	}
	return name, true
}

// createCharacter hoàn tất ô nhân vật mới: đặt tên và giới tính, đặt vào giữa vòng triệu hồi.
func (e *Engine) createCharacter(c *Character, d Intent) ([]Event, error) {
	if !c.Draft {
		return nil, fmt.Errorf("Nhân vật đã được tạo")
	}
	name, ok := ValidName(d.Name)
	if !ok {
		return nil, fmt.Errorf("Tên 2–16 ký tự: chữ, số, khoảng trắng, gạch nối hoặc gạch dưới")
	}
	if d.Gender != "male" && d.Gender != "female" {
		return nil, fmt.Errorf("Hãy chọn nam hoặc nữ")
	}
	c.Name, c.Gender, c.Draft = name, d.Gender, false
	return []Event{event("character_created", name)}, nil
}

// GiveStarter thêm pet khởi đầu đã giám định và đặt làm pet chính (dùng cho bệ đá và test). Theo P13, linh thú mới
// chưa biết kỹ năng nào: chỉ có đòn thường, phải học kỹ năng ở người dạy bằng vàng.
func (e *Engine) GiveStarter(c *Character, species string, level int) *pet.Pet {
	p := e.NewPet(c, species, level)
	p.Appraised = true
	c.Pets = append(c.Pets, p)
	c.ActivePetID = p.ID
	c.Starter = species
	return p
}

// Snapshot builds the public, deterministic view of the character by
// stripping the RNG, history, last events and un-appraised pet internals.
// Moved verbatim from internal/game/model.go.
func (e *Engine) Snapshot(c *Character) map[string]any {
	now := e.nowMS()
	view := *c
	view.Archive = nil // chỉ gửi phần cần cho phả hệ (ancestors), không gửi cả kho lưu
	b, _ := json.Marshal(&view)
	var out map[string]any
	json.Unmarshal(b, &out)
	delete(out, "rng")
	delete(out, "counter")
	delete(out, "battle_history")
	delete(out, "last_events")
	// Chỉ công bố điểm quái còn đang ẩn, kèm giờ server để client tự tính thời gian còn lại.
	hidden, rev := e.SpawnHiddenView(c)
	out["party"] = c.EffectiveParty()
	out["spawn_hidden"] = hidden
	out["spawn_rev"] = rev
	out["server_time_ms"] = now
	out["bag"] = map[string]int{"used": e.bagUsed(c), "max": e.bagCapacity(c)}
	out["effects"] = e.effectsView(c)
	out["gear"] = e.gearViews(c)
	out["pet_storage"] = map[string]int{"used": petsStored(c), "max": e.petCapacity(c)}
	out["ancestors"] = c.ancestors()
	delete(out, "last_seen_ms")
	if out["visited"] == nil {
		out["visited"] = []string{}
	}
	hide := func(p any) { // chưa giám định: không lộ tư chất và kế thừa
		m := p.(map[string]any)
		if !m["appraised"].(bool) {
			for _, k := range []string{"grades", "credit", "bonus_milli"} {
				delete(m, k)
			}
		}
	}
	for _, p := range out["pets"].([]any) {
		hide(p)
	}
	if eggs, ok := out["eggs"].([]any); ok {
		for _, g := range eggs {
			hide(g.(map[string]any)["pet"])
		}
	} else {
		out["eggs"] = []any{}
	}
	if b, ok := out["battle"].(map[string]any); ok {
		for _, k := range []string{"rng", "seed", "commands", "events", "wild"} {
			delete(b, k)
		}
		for _, u := range b["units"].([]any) {
			m := u.(map[string]any)
			delete(m, "pet")
		}
		b["capture_odds"] = e.captureView(c)
	}
	return out
}

// Lineage returns the ancestry chain rooted at the given pet id, depth
// limited to 32 to bound cycles. Moved verbatim from internal/game/model.go.
func (e *Engine) Lineage(c *Character, id string) *LineageNode {
	seen := map[string]bool{}
	var visit func(string, int) *LineageNode
	visit = func(id string, depth int) *LineageNode {
		if seen[id] || depth > 32 {
			return nil
		}
		seen[id] = true
		p := c.anyPet(id)
		if p == nil {
			return nil
		}
		copy := *p
		if !p.Appraised {
			copy.Grades = nil
			copy.Credit = nil
			copy.Bonus = nil
		}
		n := &LineageNode{Pet: &copy, Parents: []*LineageNode{}}
		for _, pid := range p.Parents {
			if parent := visit(pid, depth+1); parent != nil {
				n.Parents = append(n.Parents, parent)
			}
		}
		delete(seen, id)
		return n
	}
	return visit(id, 0)
}

// keepBattles: chỉ trận vừa xong cần nằm trong save, để dựng màn kết quả. Từng giữ 20 trận: save phình tới 350 KB, mà mỗi
// bước đi cũng phải đọc và ghi lại cả save. Diễn biến các trận cũ vẫn có trong bảng audit_events.
const keepBattles = 1

func (c *Character) trimHistory() {
	if n := len(c.History); n > keepBattles {
		c.History = append([]*Battle{}, c.History[n-keepBattles:]...)
	}
}

// PublicHistory returns the public view of every past battle, including the
// skill cast events but excluding the deterministic seed and any hidden
// pet potential. Moved verbatim from internal/game/model.go.
func (e *Engine) PublicHistory(c *Character) []map[string]any {
	out := []map[string]any{}
	for _, b := range c.History {
		copy := *c
		copy.Battle = b
		snapshot := e.Snapshot(&copy)
		h := snapshot["battle"].(map[string]any)
		h["events"] = b.Events
		out = append(out, h)
	}
	return out
}
