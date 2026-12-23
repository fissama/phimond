package transport

import (
	"context"
	"encoding/json"
	"sync"
	"time"

	"phimond/server/internal/character"

	"github.com/coder/websocket"
)

// sharedField giữ bãi quái chung trong bộ nhớ (character.Field) và báo cho mọi kết nối đang đứng trên map khi có quái bị
// giành hoặc được trả lại. Khởi động lại server thì mọi quái hiện đủ, không cần lưu bền.
type sharedField struct {
	mu   sync.Mutex
	rev  int64
	maps map[string]map[string]claim
	last map[string]claim // lần giành gần nhất của mỗi nhân vật, để trả lại khi lưu trận thất bại
	subs map[*fieldSub]struct{}
}

type claim struct {
	mapID, spawnID, owner, battleID string
	until                           int64
}

// fieldSub là một kết nối đang xem bãi quái. dirty gộp nhiều thay đổi dồn dập thành một lần gửi.
type fieldSub struct {
	dirty  chan struct{}
	mapID  string
	shared bool
	own    map[string]int64 // phần ẩn riêng (vừa bỏ chạy)
}

func newSharedField() *sharedField {
	return &sharedField{rev: time.Now().UnixMilli(), maps: map[string]map[string]claim{}, last: map[string]claim{}, subs: map[*fieldSub]struct{}{}}
}

func (f *sharedField) Claim(mapID, spawnID, owner, battleID string, now, until int64) bool {
	f.mu.Lock()
	defer f.mu.Unlock()
	if f.maps[mapID][spawnID].until > now {
		return false
	}
	if f.maps[mapID] == nil {
		f.maps[mapID] = map[string]claim{}
	}
	c := claim{mapID, spawnID, owner, battleID, until}
	f.maps[mapID][spawnID], f.last[owner] = c, c
	f.changed(mapID)
	return true
}

func (f *sharedField) Release(mapID, spawnID, owner, battleID string) {
	f.mu.Lock()
	defer f.mu.Unlock()
	if c, ok := f.maps[mapID][spawnID]; ok && c.owner == owner && c.battleID == battleID {
		delete(f.maps[mapID], spawnID)
		f.changed(mapID)
	}
}

func (f *sharedField) Hidden(mapID string, now int64) (map[string]int64, int64) {
	f.mu.Lock()
	defer f.mu.Unlock()
	out := map[string]int64{}
	for id, c := range f.maps[mapID] {
		if c.until > now {
			out[id] = c.until
		} else {
			delete(f.maps[mapID], id)
		}
	}
	return out, f.rev
}

// forget bỏ dấu lần giành trước; undo trả lại lần giành của lệnh vừa lưu thất bại.
func (f *sharedField) forget(owner string) { f.mu.Lock(); delete(f.last, owner); f.mu.Unlock() }
func (f *sharedField) undo(owner string) {
	f.mu.Lock()
	c, ok := f.last[owner]
	delete(f.last, owner)
	f.mu.Unlock()
	if ok {
		f.Release(c.mapID, c.spawnID, c.owner, c.battleID)
	}
}

// changed: gọi khi đang giữ mu.
func (f *sharedField) changed(mapID string) {
	f.rev++
	for s := range f.subs {
		if s.shared && s.mapID == mapID {
			select {
			case s.dirty <- struct{}{}:
			default:
			}
		}
	}
}

func (f *sharedField) subscribe() *fieldSub {
	s := &fieldSub{dirty: make(chan struct{}, 1)}
	f.mu.Lock()
	f.subs[s] = struct{}{}
	f.mu.Unlock()
	return s
}

func (f *sharedField) unsubscribe(s *fieldSub) { f.mu.Lock(); delete(f.subs, s); f.mu.Unlock() }

// follow cập nhật map mà kết nối đang đứng, theo trạng thái vừa được server xác nhận; true nếu vừa đổi map.
func (f *sharedField) follow(s *fieldSub, e *character.Engine, c *character.Character) bool {
	f.mu.Lock()
	defer f.mu.Unlock()
	moved := s.mapID != c.MapID
	s.mapID, s.shared, s.own = c.MapID, e.SharesField(c), c.SpawnHidden
	return moved
}

// push gửi khung {"op":"field"} mỗi khi bãi quái của map đang đứng thay đổi, tới khi ctx đóng.
func (f *sharedField) push(ctx context.Context, s *fieldSub, e *character.Engine, write func([]byte) error) {
	for {
		select {
		case <-ctx.Done():
			return
		case <-s.dirty:
		}
		f.mu.Lock()
		mapID, shared, own := s.mapID, s.shared, s.own
		f.mu.Unlock()
		if !shared {
			continue
		}
		now := time.Now().UnixMilli()
		if e.Now != nil {
			now = e.Now().UnixMilli()
		}
		hidden, rev := f.Hidden(mapID, now)
		for id, until := range own {
			if until > now {
				hidden[id] = max(hidden[id], until)
			}
		}
		b, _ := json.Marshal(map[string]any{"op": "field", "data": map[string]any{"map_id": mapID, "spawn_hidden": hidden, "spawn_rev": rev, "server_time_ms": now}})
		if write(b) != nil {
			return
		}
	}
}

func wsWriter(ctx context.Context, conn *websocket.Conn) func([]byte) error {
	return func(b []byte) error {
		c, cancel := context.WithTimeout(ctx, 10*time.Second)
		defer cancel()
		return conn.Write(c, websocket.MessageText, b)
	}
}
