package transport

import (
	"context"
	"crypto/rand"
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"os"
	"sync"
	"time"

	"phimond/server/internal/character"
)

// presenceEvery: nhịp gửi tối đa cho mỗi kết nối; nhiều bước đi trong khoảng này gộp thành một tin.
const presenceEvery = 150 * time.Millisecond

// presence cho người cùng map nhìn thấy nhau (P06-S01). Chỉ sống trong bộ nhớ và không đụng nhân vật: hỏng hay tắt thì
// game vẫn chơi như một mình. Bật bằng GAME_PRESENCE=1; tắt (mặc định) thì mọi hàm không làm gì.
type presence struct {
	on   bool
	salt [16]byte
	// words che từ xấu trong tên và chat trước khi cho người khác thấy.
	words wordFilter
	mu    sync.Mutex
	rev   int64
	who   map[string]*presentActor // id nhân vật → chỗ đang đứng
	subs  map[*presenceSub]struct{}
}

// actor là tất cả những gì người khác được biết. ID đổi theo mỗi lần chạy server, không phải id nhân vật.
type actor struct {
	ID     string `json:"id"`
	Name   string `json:"name"`
	Gender string `json:"gender,omitempty"`
	Level  int    `json:"level"`
	X      int    `json:"x"`
	Y      int    `json:"y"`
	Busy   bool   `json:"busy,omitempty"` // đang trong trận
	Pet    string `json:"pet,omitempty"`  // loài của linh thú đang dắt theo (owner 2026-12-28), không kèm chỉ số
}

// privateMaps: map riêng từng người chơi (P12, owner chốt 2026-10-15) và nơi chọn linh thú đầu tiên. Vườn xét riêng ở follow.
var privateMaps = map[string]bool{"summoning_hall_main_hall": true, "city_farm": true, "city_pet_room": true}

type presentActor struct {
	actor
	mapID string // rỗng = đang ở chỗ riêng (xem privateMaps, vườn), không ai thấy
	rev   int64
	conns int
}

type presenceSub struct {
	owner string
	dirty chan struct{}
	mapID string
	sent  map[string]int64 // id công khai → bản đã gửi
	reset bool
}

func newPresence() *presence {
	p := &presence{on: os.Getenv("GAME_PRESENCE") == "1", who: map[string]*presentActor{}, subs: map[*presenceSub]struct{}{}}
	_, _ = rand.Read(p.salt[:])
	return p
}

func (p *presence) publicID(id string) string {
	h := sha256.Sum256(append(p.salt[:], id...))
	return hex.EncodeToString(h[:6])
}

// join mở một kết nối; leave đóng nó. Một nhân vật mở nhiều tab vẫn chỉ là một người.
func (p *presence) join(id string) *presenceSub {
	s := &presenceSub{owner: id, dirty: make(chan struct{}, 1), sent: map[string]int64{}}
	if !p.on {
		return s
	}
	p.mu.Lock()
	defer p.mu.Unlock()
	p.subs[s] = struct{}{}
	if p.who[id] == nil {
		p.who[id] = &presentActor{}
	}
	p.who[id].conns++
	return s
}

func (p *presence) leave(s *presenceSub) {
	if !p.on {
		return
	}
	p.mu.Lock()
	defer p.mu.Unlock()
	delete(p.subs, s)
	if a := p.who[s.owner]; a != nil {
		if a.conns--; a.conns <= 0 {
			delete(p.who, s.owner)
			p.wake(a.mapID)
		}
	}
}

// follow ghi lại chỗ đứng theo trạng thái server vừa xác nhận.
func (p *presence) follow(s *presenceSub, e *character.Engine, c *character.Character) {
	if !p.on {
		return
	}
	mapID := c.MapID
	if _, ok := e.Data.Maps[mapID]; !ok || c.Draft || privateMaps[mapID] || (c.Garden != nil && c.Garden.Inside) {
		mapID = ""
	}
	next := actor{ID: p.publicID(s.owner), Name: p.words.mask(c.Name), Gender: c.Gender, Level: c.Level, X: c.X, Y: c.Y, Busy: c.Battle != nil, Pet: leadSpecies(c)}
	p.mu.Lock()
	defer p.mu.Unlock()
	if s.mapID != mapID {
		s.mapID, s.sent, s.reset = mapID, map[string]int64{}, true
		wake(s)
	}
	a := p.who[s.owner]
	if a == nil || (a.actor == next && a.mapID == mapID) {
		return
	}
	old := a.mapID
	p.rev++
	a.actor, a.mapID, a.rev = next, mapID, p.rev
	if old != mapID {
		p.wake(old)
	}
	p.wake(mapID)
}

// of trả phần công khai của người đang chơi.
func (p *presence) of(id string) (actor, bool) {
	p.mu.Lock()
	defer p.mu.Unlock()
	if a := p.who[id]; a != nil {
		return a.actor, true
	}
	return actor{}, false
}

// mapOf trả map đang đứng, rỗng nếu ở chỗ riêng hoặc không chơi.
func (p *presence) mapOf(id string) string {
	p.mu.Lock()
	defer p.mu.Unlock()
	if a := p.who[id]; a != nil {
		return a.mapID
	}
	return ""
}

func wake(s *presenceSub) {
	select {
	case s.dirty <- struct{}{}:
	default:
	}
}

// wake: gọi khi đang giữ mu.
func (p *presence) wake(mapID string) {
	if mapID == "" {
		return
	}
	for s := range p.subs {
		if s.mapID == mapID {
			wake(s)
		}
	}
}

type presenceFrame struct {
	MapID  string   `json:"map_id"`
	Reset  bool     `json:"reset,omitempty"` // bỏ mọi người đã biết trước đó
	Actors []actor  `json:"actors,omitempty"`
	Gone   []string `json:"gone,omitempty"`
}

// next gom phần thay đổi từ lần gửi trước; false = không có gì mới.
func (p *presence) next(s *presenceSub) (presenceFrame, bool) {
	p.mu.Lock()
	defer p.mu.Unlock()
	f := presenceFrame{MapID: s.mapID, Reset: s.reset}
	s.reset = false
	here := map[string]bool{}
	for id, a := range p.who {
		if id == s.owner || a.mapID == "" || a.mapID != s.mapID {
			continue
		}
		here[a.ID] = true
		if s.sent[a.ID] != a.rev {
			s.sent[a.ID] = a.rev
			f.Actors = append(f.Actors, a.actor)
		}
	}
	for id := range s.sent {
		if !here[id] {
			delete(s.sent, id)
			f.Gone = append(f.Gone, id)
		}
	}
	return f, f.Reset || len(f.Actors) > 0 || len(f.Gone) > 0
}

// push gửi khung {"op":"presence"} khi người cùng map đi lại, tới khi ctx đóng.
func (p *presence) push(ctx context.Context, s *presenceSub, write func([]byte) error) {
	if !p.on {
		return
	}
	pause := time.NewTimer(0)
	<-pause.C
	defer pause.Stop()
	for {
		select {
		case <-ctx.Done():
			return
		case <-s.dirty:
		}
		if f, ok := p.next(s); ok {
			b, _ := json.Marshal(map[string]any{"op": "presence", "data": f})
			if write(b) != nil {
				return
			}
		}
		pause.Reset(presenceEvery)
		select {
		case <-ctx.Done():
			return
		case <-pause.C:
		}
	}
}
