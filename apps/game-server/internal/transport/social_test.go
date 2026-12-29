package transport

import (
	"bytes"
	"context"
	"encoding/json"
	"fmt"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
	"time"

	"phimond/server/internal/character"
	"phimond/server/internal/content"
	"phimond/server/internal/devstore"

	"github.com/coder/websocket"
)

type party struct {
	t     *testing.T
	srv   *Server
	store *devstore.Store
	url   string
	n     int
}

func newParty(t *testing.T) *party {
	t.Helper()
	t.Setenv("GAME_PRESENCE", "1")
	catalog, err := content.Load("../../../../data")
	if err != nil {
		t.Fatal(err)
	}
	st := devstore.New()
	srv := New(st, character.NewEngine(catalog))
	h := httptest.NewServer(srv.Handler())
	t.Cleanup(h.Close)
	return &party{t: t, srv: srv, store: st, url: h.URL}
}

type wire struct {
	Op        string
	RequestID string `json:"request_id"`
	Data      struct {
		Message   string
		Channel   string
		Text      string
		From, To  person
		Actors    []actor
		Gone      []string
		Friends   []person
		Incoming  []person
		Outgoing  []person
		Blocked   []person
		Character struct{ ID, Name string }
	}
}

// player là một client thật nói chuyện qua WebSocket.
type player struct {
	p          *party
	name, user string
	id, token  string
	conn       *websocket.Conn
	in         chan wire
	closed     chan websocket.StatusCode
	req        int
}

func (p *party) register(name, mapID string) *player {
	p.t.Helper()
	p.n++
	pl := &player{p: p, name: name, user: fmt.Sprintf("nguoi_%d", p.n)}
	tok, id, err := p.store.Register(context.Background(), pl.user, "matkhau-thu-12", func(id string) (json.RawMessage, error) {
		c := p.srv.Game.NewCharacter(id, name, 5)
		p.srv.Game.GiveStarter(c, "species_0071", 3)
		c.MapID, c.X, c.Y = mapID, 16, 6
		return json.Marshal(c)
	})
	if err != nil {
		p.t.Fatal(err)
	}
	pl.id, pl.token = id, tok
	return pl
}

func (pl *player) enter() *player {
	pl.p.t.Helper()
	ctx := context.Background()
	conn, _, err := websocket.Dial(ctx, "ws"+strings.TrimPrefix(pl.p.url, "http")+"/ws", nil)
	if err != nil {
		pl.p.t.Fatal(err)
	}
	conn.SetReadLimit(1 << 22)
	pl.p.t.Cleanup(func() { _ = conn.CloseNow() })
	in, closed := make(chan wire, 400), make(chan websocket.StatusCode, 1)
	pl.conn, pl.in, pl.closed = conn, in, closed
	go func() {
		for {
			_, raw, err := conn.Read(ctx)
			if err != nil {
				closed <- websocket.CloseStatus(err)
				return
			}
			var w wire
			_ = json.Unmarshal(raw, &w)
			in <- w
		}
	}()
	pl.write("auth.session", map[string]string{"token": pl.token})
	return pl
}

// dialSilent xác thực rồi không đọc gì nữa.
func (pl *player) dialSilent() *websocket.Conn {
	pl.p.t.Helper()
	conn, _, err := websocket.Dial(pl.p.t.Context(), "ws"+strings.TrimPrefix(pl.p.url, "http")+"/ws", nil)
	if err != nil {
		pl.p.t.Fatal(err)
	}
	pl.conn = conn
	pl.write("auth.session", map[string]string{"token": pl.token})
	return conn
}

func (pl *player) write(op string, data any) string {
	pl.req++
	id := fmt.Sprintf("%s-%d", pl.user, pl.req)
	b, _ := json.Marshal(map[string]any{"op": op, "request_id": id, "data": data})
	_ = pl.conn.Write(context.Background(), websocket.MessageText, b)
	return id
}

func (pl *player) wait(what string, ok func(wire) bool) wire {
	pl.p.t.Helper()
	limit := time.After(5 * time.Second)
	for {
		select {
		case w := <-pl.in:
			if ok(w) {
				return w
			}
		case <-limit:
			pl.p.t.Fatalf("%s không nhận được: %s", pl.name, what)
		}
	}
}

// ask gửi lệnh và trả câu lỗi ("" = được).
func (pl *player) ask(op string, data any) string {
	pl.p.t.Helper()
	id := pl.write(op, data)
	return pl.wait("trả lời "+op, func(w wire) bool { return w.RequestID == id }).Data.Message
}

// quiet: từ giờ tới khi lệnh kế tiếp được trả lời, không có tin chat nào lọt vào.
func (pl *player) quiet(why string) {
	pl.p.t.Helper()
	id := pl.write("social.unblock", map[string]string{"id": "khong-co"})
	pl.wait("mốc", func(w wire) bool {
		if w.Op == "chat" {
			pl.p.t.Fatalf("%s: %s không được nghe %q", why, pl.name, w.Data.Text)
		}
		return w.RequestID == id
	})
}

func (pl *player) ref() string { return pl.p.srv.presence.publicID(pl.id) }

func (pl *player) ready() *player {
	pl.p.t.Helper()
	pl.wait("danh sách bạn bè", func(w wire) bool { return w.Op == "social" })
	return pl
}

func to(pl *player) map[string]string { return map[string]string{"id": pl.ref()} }

func say(channel, text string, who ...*player) map[string]string {
	m := map[string]string{"channel": channel, "text": text}
	if len(who) > 0 {
		m["id"] = who[0].ref()
	}
	return m
}

func isChat(text string) func(wire) bool {
	return func(w wire) bool { return w.Op == "chat" && w.Data.Text == text }
}

func TestSocialChatFriendsAndBlocks(t *testing.T) {
	p := newParty(t)
	an := p.register("An", "city_square").enter().ready()
	binh := p.register("Bình", "city_square").enter().ready()
	xa := p.register("Xa", "desert_entrance").enter().ready()

	// Chat map: người cùng map và chính mình nghe, map khác thì không.
	if e := an.ask("chat.send", say("map", "  xin \n chào\u202e  ")); e != "" {
		t.Fatal(e)
	}
	w := binh.wait("chat map", isChat("xin chào"))
	if w.Data.From.Name != "An" || w.Data.From.ID != an.ref() || w.Data.From.ID == an.id {
		t.Fatalf("người gửi sai: %+v", w.Data.From)
	}
	xa.quiet("chat map")

	// Chat riêng với người lạ, khác map cũng được.
	if e := an.ask("chat.send", say("private", "nói riêng", xa)); e != "" {
		t.Fatal(e)
	}
	if w = xa.wait("chat riêng", isChat("nói riêng")); w.Data.Channel != "private" || w.Data.To.Name != "Xa" {
		t.Fatalf("%+v", w)
	}
	binh.quiet("chat riêng của người khác")

	// Lời hỏng.
	for _, bad := range []map[string]string{say("map", " \u200b\u200d "), say("map", strings.Repeat("a", 121)), say("guild", "hi"), say("la", "hi"), say("private", "hi", an), {"channel": "private", "text": "hi", "id": "bịa"}} {
		if e := an.ask("chat.send", bad); e == "" {
			t.Errorf("phải từ chối %v", bad)
		}
	}

	// Kết bạn: người kia thấy lời mời, nhận xong hai bên cùng thấy nhau đang chơi.
	if e := an.ask("social.request", to(binh)); e != "" {
		t.Fatal(e)
	}
	binh.wait("lời mời", func(w wire) bool {
		return w.Op == "social" && len(w.Data.Incoming) == 1 && w.Data.Incoming[0].Name == "An" && !w.Data.Incoming[0].Online
	})
	if e := binh.ask("social.accept", to(an)); e != "" {
		t.Fatal(e)
	}
	an.wait("bạn mới", func(w wire) bool { return w.Op == "social" && len(w.Data.Friends) == 1 && w.Data.Friends[0].Online })
	_ = binh.conn.Close(websocket.StatusNormalClosure, "")
	an.wait("bạn rời đi", func(w wire) bool { return w.Op == "social" && len(w.Data.Friends) == 1 && !w.Data.Friends[0].Online })
	binh.enter().ready()
	an.wait("bạn trở lại", func(w wire) bool { return w.Op == "social" && len(w.Data.Friends) == 1 && w.Data.Friends[0].Online })

	// Báo xấu chỉ kèm những câu người báo đã thấy.
	binh.ask("chat.send", say("map", "câu xấu đm"))
	xa.quiet("chat map")
	an.wait("câu đã che", isChat("câu xấu **"))
	binh.ask("chat.send", say("private", "bí mật", xa))
	if e := an.ask("social.report", to(binh)); e != "" {
		t.Fatal(e)
	}
	if r := p.store.Reports(); len(r) != 1 || !bytes.Contains(r[0], []byte("câu xấu đm")) || bytes.Contains(r[0], []byte("bí mật")) {
		t.Fatalf("báo xấu: %s", r)
	}

	// Chặn: cả hai chiều im lặng, và người bị chặn chỉ thấy như người kia không chơi.
	xa.wait("tin của Bình", isChat("bí mật"))
	if e := an.ask("social.block", to(binh)); e != "" {
		t.Fatal(e)
	}
	binh.wait("mất bạn", func(w wire) bool { return w.Op == "social" && len(w.Data.Friends) == 0 && len(w.Data.Blocked) == 0 })
	binh.write("chat.send", say("map", "nghe không"))
	binh.wait("tin của mình", isChat("nghe không"))
	an.quiet("đã chặn")
	blocked := binh.ask("chat.send", say("private", "này", an))
	_ = xa.conn.Close(websocket.StatusNormalClosure, "")
	for i := 0; i < 100 && p.srv.presence.mapOf(xa.id) != ""; i++ {
		time.Sleep(20 * time.Millisecond)
	}
	if offline := binh.ask("chat.send", say("private", "này", xa)); blocked == "" || blocked != offline {
		t.Fatalf("lộ việc bị chặn: %q khác %q", blocked, offline)
	}

	// Nhắn dồn dập thì bị chặn lại.
	last := ""
	for range chatPerMinute + 1 {
		last = an.ask("chat.send", say("map", "nhanh"))
	}
	if last == "" {
		t.Fatal("phải giới hạn tốc độ nhắn")
	}
}

// Một tài khoản chỉ chơi ở một nơi: nơi mở sau thay nơi trước, và phiên cũ không giành lại được.
func TestOneSeatPerAccount(t *testing.T) {
	p := newParty(t)
	a := p.register("An", "city_square").enter().ready()
	bystander := p.register("Bình", "city_square").enter().ready()

	kicked := func(closed chan websocket.StatusCode, why string) {
		t.Helper()
		select {
		case c := <-closed:
			if c != statusElsewhere {
				t.Fatalf("%s: đóng với mã %d", why, c)
			}
		case <-time.After(6 * time.Second):
			t.Fatalf("%s: chỗ cũ vẫn mở", why)
		}
	}
	// Tab thứ hai cùng phiên.
	old := a.closed
	in := a.in
	a.enter().ready()
	kicked(old, "mở tab mới")
	told := false
	for len(in) > 0 {
		told = (<-in).Op == "elsewhere" || told
	}
	if !told {
		t.Fatal("phải báo lý do bằng tin, không chỉ bằng mã đóng")
	}

	// Đăng nhập lại ở máy khác: chỗ cũ bị đóng ngay khi đăng nhập, token cũ hết dùng được.
	old, oldTok := a.closed, a.token
	res, err := http.Post(p.url+"/api/login", "application/json", strings.NewReader(`{"username":"`+a.user+`","password":"matkhau-thu-12"}`))
	if err != nil || res.StatusCode != 200 {
		t.Fatal(err, res)
	}
	var got struct{ Token string }
	_ = json.NewDecoder(res.Body).Decode(&got)
	kicked(old, "đăng nhập nơi khác")
	a.token = got.Token
	a.enter().ready()
	stale := *a
	stale.token = oldTok
	stale.enter()
	select {
	case c := <-stale.closed:
		if c != websocket.StatusPolicyViolation {
			t.Fatalf("token cũ đóng với mã %d", c)
		}
	case <-time.After(6 * time.Second):
		t.Fatal("token cũ vẫn vào được")
	}
	if e := a.ask("chat.send", say("map", "vẫn còn đây")); e != "" {
		t.Fatal("chỗ mới bị ảnh hưởng:", e)
	}
	bystander.wait("người khác không bị ảnh hưởng", isChat("vẫn còn đây"))
}

// Mặc định tắt: không gửi danh sách, lệnh trả lỗi rõ ràng.
func TestSocialOffByDefault(t *testing.T) {
	p := newParty(t)
	t.Setenv("GAME_PRESENCE", "")
	p.srv.presence = newPresence()
	p.srv.social = newSocial(p.store, p.srv.presence)
	a := p.register("An", "city_square").enter()
	if e := a.ask("chat.send", say("map", "có ai không")); e != errSocialOff.Error() {
		t.Fatalf("%q", e)
	}
}
