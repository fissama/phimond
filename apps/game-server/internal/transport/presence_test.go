package transport

import (
	"encoding/json"
	"fmt"
	"strings"
	"testing"

	"phimond/server/internal/character"
)

const presenceMap = "treasure_beach_east_beach"

func presenceFixture(t *testing.T) *Server {
	t.Setenv("GAME_PRESENCE", "1")
	s, _ := liveFixture(t)
	return s
}

// Hai người cùng map thấy nhau, đi lại, sang map khác rồi thoát; không ai thấy chính mình.
func TestPresenceSeesMovesAndLeaves(t *testing.T) {
	s := presenceFixture(t)
	p := s.presence
	a, b := hunter(t, s.Game, "a", presenceMap), hunter(t, s.Game, "b", presenceMap)
	a.Name, b.Name = "An", "Bình"
	sa, sb := p.join("a"), p.join("b")
	p.follow(sa, s.Game, a)
	p.follow(sb, s.Game, b)
	fa, _ := p.next(sa)
	fb, _ := p.next(sb)
	if !fa.Reset || len(fa.Actors) != 1 || fa.Actors[0].Name != "Bình" || len(fb.Actors) != 1 || fb.Actors[0].Name != "An" {
		t.Fatalf("lần đầu phải thấy nhau, không thấy mình: %+v %+v", fa, fb)
	}
	if _, more := p.next(sa); more {
		t.Fatal("không có gì đổi thì không gửi")
	}
	b.X++
	p.follow(sb, s.Game, b)
	if f, ok := p.next(sa); !ok || f.Reset || len(f.Actors) != 1 || f.Actors[0].X != b.X {
		t.Fatalf("phải thấy bước đi: %+v", f)
	}
	b.MapID = "desert_entrance"
	p.follow(sb, s.Game, b)
	if f, _ := p.next(sa); len(f.Gone) != 1 {
		t.Fatalf("sang map khác thì phải biến mất: %+v", f)
	}
	if f, _ := p.next(sb); !f.Reset || len(f.Actors) != 0 {
		t.Fatalf("map mới không có ai, nhưng phải xoá người cũ: %+v", f)
	}
	b.MapID = presenceMap
	p.follow(sb, s.Game, b)
	p.next(sa)
	p.leave(sb)
	if f, _ := p.next(sa); len(f.Gone) != 1 {
		t.Fatalf("thoát game thì phải biến mất: %+v", f)
	}
}

// Nối lại trước khi kết nối cũ đóng: vẫn một người, không nhân đôi, không biến mất oan.
func TestPresenceReconnectKeepsOneActor(t *testing.T) {
	s := presenceFixture(t)
	p := s.presence
	a, b := hunter(t, s.Game, "a", presenceMap), hunter(t, s.Game, "b", presenceMap)
	sa, old := p.join("a"), p.join("b")
	p.follow(sa, s.Game, a)
	p.follow(old, s.Game, b)
	again := p.join("b")
	p.follow(again, s.Game, b)
	p.leave(old)
	if f, _ := p.next(sa); len(f.Actors) != 1 || len(f.Gone) != 0 {
		t.Fatalf("phải thấy đúng một người: %+v", f)
	}
}

// Chỗ riêng thì không ai thấy; id nhân vật thật và mọi thứ ngoài danh sách cho phép không được lộ.
func TestPresencePrivacy(t *testing.T) {
	s := presenceFixture(t)
	p := s.presence
	a, b := hunter(t, s.Game, "secret-id-a", presenceMap), hunter(t, s.Game, "b", presenceMap)
	a.Name = "An"
	sa, sb := p.join("secret-id-a"), p.join("b")
	p.follow(sa, s.Game, a)
	p.follow(sb, s.Game, b)
	f, _ := p.next(sb)
	raw, _ := json.Marshal(f)
	if strings.Contains(string(raw), "secret-id-a") {
		t.Fatalf("lộ id nhân vật: %s", raw)
	}
	var wire struct{ Actors []map[string]any }
	_ = json.Unmarshal(raw, &wire)
	allowed := map[string]bool{"id": true, "name": true, "gender": true, "level": true, "x": true, "y": true, "busy": true, "pet": true}
	for k := range wire.Actors[0] {
		if !allowed[k] {
			t.Errorf("trường %q không được gửi cho người khác", k)
		}
	}
	// Chỗ riêng không ai thấy ai; hội sảnh là chỗ chung nên vẫn thấy.
	for _, id := range []string{"summoning_hall_main_hall", "city_farm", "city_pet_room", "city_activity_hall"} {
		if _, ok := s.Game.Data.Maps[id]; !ok {
			t.Fatalf("không có map %s", id)
		}
		a.MapID, b.MapID = id, id
		p.follow(sa, s.Game, a)
		p.follow(sb, s.Game, b)
		f, _ := p.next(sb)
		if want := id == "city_activity_hall"; (len(f.Actors) == 1) != want {
			t.Errorf("%s: thấy nhau=%v, muốn %v", id, len(f.Actors) == 1, want)
		}
	}
	a.Garden = &character.Garden{Inside: true}
	p.follow(sa, s.Game, a)
	if f, _ := p.next(sb); len(f.Gone) != 1 {
		t.Errorf("vào vườn thì phải biến mất: %+v", f)
	}
}

// Mặc định tắt: không giữ gì, không gửi gì.
func TestPresenceOffByDefault(t *testing.T) {
	s, _ := liveFixture(t)
	a := hunter(t, s.Game, "a", presenceMap)
	sa := s.presence.join("a")
	s.presence.follow(sa, s.Game, a)
	if s.presence.on || len(s.presence.who) != 0 || len(s.presence.subs) != 0 {
		t.Fatal("chưa bật mà đã giữ dữ liệu")
	}
	s.presence.leave(sa)
}

// 50 người cùng một map, ai cũng bước: tính cỡ tin mỗi người nhận.
func BenchmarkPresenceFiftyInOneMap(b *testing.B) {
	b.Setenv("GAME_PRESENCE", "1")
	p := newPresence()
	subs := make([]*presenceSub, 50)
	for i := range subs {
		id := fmt.Sprintf("p%02d", i)
		subs[i] = p.join(id)
		subs[i].mapID = presenceMap
		p.who[id].actor, p.who[id].mapID = actor{ID: p.publicID(id), Name: "Người chơi " + id, Level: 40}, presenceMap
	}
	bytes := 0
	for b.Loop() {
		for _, a := range p.who {
			p.rev++
			a.X, a.rev = a.X+1, p.rev
		}
		for _, s := range subs {
			f, _ := p.next(s)
			raw, _ := json.Marshal(f)
			bytes += len(raw)
		}
	}
	b.ReportMetric(float64(bytes)/float64(b.N)/50, "bytes/người/nhịp")
}
