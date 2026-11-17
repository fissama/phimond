// Package mail: hòm thư hệ thống P19 (thiết kế .ai/plan/phases/P19-items/P19-design.md §10).
//
// Thư nằm ở bảng `mail` riêng, KHÔNG nằm trong blob characters.state: admin/event gửi thư không
// đụng dữ liệu nhân vật (tránh bị bản cache phiên live ghi đè). Pet/trang bị trả về không copy vào thư:
// chúng ở lại trong state với cờ chờ thư, thư chỉ giữ id.
//
// Không có thư giữa người chơi (P08). Thư không hết hạn (D32).
package mail

import (
	"errors"
	"sort"
	"sync"
	"time"
)

// Loại thư.
const (
	KindOverflow        = "overflow"         // đồ rơi không vừa túi, gộp vào một thư đang mở
	KindQuestOverflow   = "quest_overflow"   // phần thưởng quest không vừa túi
	KindEquipmentReturn = "equipment_return" // trang bị tháo khi dung hợp/Pet→Egg (P14/P16)
	KindPetReturn       = "pet_return"       // pet bố mẹ khôi phục khi kho đầy (P16)
	KindEvent           = "event"
	KindAdmin           = "admin"
	KindMilestone       = "milestone"
)

// GrantPet: pet tặng (admin/event) dạng spec, tạo instance lúc nhận thư.
type GrantPet struct {
	SpeciesID string `json:"species_id"`
	Level     int    `json:"level"`
}

// Attachments: đính kèm của một thư.
type Attachments struct {
	Items        map[string]int `json:"items,omitempty"`
	Gold         int            `json:"gold,omitempty"`
	Crystals     int            `json:"crystals,omitempty"`
	PetIDs       []string       `json:"pet_ids,omitempty"`
	EquipmentIDs []string       `json:"equipment_ids,omitempty"`
	GrantPets    []GrantPet     `json:"grant_pets,omitempty"`
}

// Empty báo thư không có gì để nhận.
func (a Attachments) Empty() bool {
	n := 0
	for _, v := range a.Items {
		n += v
	}
	return n == 0 && a.Gold == 0 && a.Crystals == 0 && len(a.PetIDs) == 0 && len(a.EquipmentIDs) == 0 && len(a.GrantPets) == 0
}

// Draft: thư sắp tạo.
type Draft struct {
	ID          string      `json:"id"`
	CharacterID string      `json:"character_id"`
	Kind        string      `json:"kind"`
	SourceKey   string      `json:"source_key"`
	Title       string      `json:"title"`
	Body        string      `json:"body"`
	Attach      Attachments `json:"attachments"`
	MustDeliver bool        `json:"must_deliver"`
}

// Row: thư đã lưu.
type Row struct {
	Draft
	CreatedAt time.Time  `json:"created_at"`
	ClaimedAt *time.Time `json:"claimed_at,omitempty"`
}

// Tx là cửa sổ hòm thư của MỘT nhân vật trong cùng giao dịch với lệnh đang áp.
// Unclaimed đọc (và khóa) thư chưa nhận; Send/Claim/Merge chỉ được ghi khi lệnh thành công
// (cùng commit với state + receipt), nên lệnh bị từ chối không để lại thư.
type Tx interface {
	Unclaimed() ([]Row, error)
	Send(d Draft) error
	Claim(id string) error
	Merge(id string, items map[string]int) error
}

// ErrDuplicate: đã có thư cùng (character_id, source_key).
var ErrDuplicate = errors.New("mail: source_key đã tồn tại")

// SortRows xếp thư cũ → mới (ổn định theo id).
func SortRows(rows []Row) {
	sort.SliceStable(rows, func(i, j int) bool {
		if !rows[i].CreatedAt.Equal(rows[j].CreatedAt) {
			return rows[i].CreatedAt.Before(rows[j].CreatedAt)
		}
		return rows[i].ID < rows[j].ID
	})
}

// Memory là kho thư trong bộ nhớ cho dev/e2e/test (devstore).
type Memory struct {
	mu   sync.Mutex
	rows map[string][]*Row // theo character id
	now  func() time.Time
}

// NewMemory tạo kho thư rỗng.
func NewMemory() *Memory { return &Memory{rows: map[string][]*Row{}, now: time.Now} }

// Insert thêm thư ngoài giao dịch nhân vật (admin/event). ErrDuplicate nếu trùng source_key.
func (m *Memory) Insert(d Draft) error {
	m.mu.Lock()
	defer m.mu.Unlock()
	return m.insertLocked(d)
}

func (m *Memory) insertLocked(d Draft) error {
	for _, r := range m.rows[d.CharacterID] {
		if r.SourceKey == d.SourceKey {
			return ErrDuplicate
		}
	}
	r := &Row{Draft: d, CreatedAt: m.now()}
	m.rows[d.CharacterID] = append(m.rows[d.CharacterID], r)
	return nil
}

// List trả thư chưa nhận + tối đa recent thư đã nhận gần nhất.
func (m *Memory) List(charID string, recent int) []Row {
	m.mu.Lock()
	defer m.mu.Unlock()
	var open, done []Row
	for _, r := range m.rows[charID] {
		if r.ClaimedAt == nil {
			open = append(open, *r)
		} else {
			done = append(done, *r)
		}
	}
	SortRows(open)
	SortRows(done)
	if len(done) > recent {
		done = done[len(done)-recent:]
	}
	return append(open, done...)
}

// MemTx: giao dịch hòm thư trong bộ nhớ; ghi được đệm tới Commit.
type MemTx struct {
	m      *Memory
	charID string
	sends  []Draft
	claims []string
	merges map[string]map[string]int
	locked bool
}

// Begin mở giao dịch cho một nhân vật. Gọi khi đang giữ khóa của kho nhân vật.
func (m *Memory) Begin(charID string) *MemTx {
	return &MemTx{m: m, charID: charID, merges: map[string]map[string]int{}}
}

func (t *MemTx) Unclaimed() ([]Row, error) {
	t.m.mu.Lock()
	defer t.m.mu.Unlock()
	var out []Row
	for _, r := range t.m.rows[t.charID] {
		if r.ClaimedAt == nil {
			c := *r
			c.Attach.Items = cloneItems(r.Attach.Items)
			out = append(out, c)
		}
	}
	SortRows(out)
	return out, nil
}
func (t *MemTx) Send(d Draft) error { t.sends = append(t.sends, d); return nil }
func (t *MemTx) Claim(id string) error {
	t.claims = append(t.claims, id)
	return nil
}
func (t *MemTx) Merge(id string, items map[string]int) error {
	if t.merges[id] == nil {
		t.merges[id] = map[string]int{}
	}
	for k, v := range items {
		t.merges[id][k] += v
	}
	return nil
}

// Commit ghi các thao tác đã đệm (sau khi lệnh thành công).
func (t *MemTx) Commit() error {
	t.m.mu.Lock()
	defer t.m.mu.Unlock()
	now := t.m.now()
	for _, id := range t.claims {
		for _, r := range t.m.rows[t.charID] {
			if r.ID == id {
				if r.ClaimedAt != nil {
					return errors.New("mail: thư đã được nhận")
				}
				r.ClaimedAt = &now
			}
		}
	}
	for id, items := range t.merges {
		for _, r := range t.m.rows[t.charID] {
			if r.ID == id && r.ClaimedAt == nil {
				if r.Attach.Items == nil {
					r.Attach.Items = map[string]int{}
				}
				for k, v := range items {
					r.Attach.Items[k] += v
				}
			}
		}
	}
	for _, d := range t.sends {
		if err := t.m.insertLocked(d); err != nil && !errors.Is(err, ErrDuplicate) {
			return err
		}
	}
	return nil
}

func cloneItems(in map[string]int) map[string]int {
	if in == nil {
		return nil
	}
	out := make(map[string]int, len(in))
	for k, v := range in {
		out[k] = v
	}
	return out
}
