package transport

import (
	"encoding/json"
	"os"
	"path/filepath"
	"strings"
	"testing"
	"time"

	"phimond/server/internal/character"

	"github.com/coder/websocket"
)

func put(t *testing.T, path, body string) {
	t.Helper()
	if err := os.WriteFile(path, []byte(body), 0o600); err != nil {
		t.Fatal(err)
	}
}

func TestGateReadsStatusSafely(t *testing.T) {
	f := filepath.Join(t.TempDir(), "status.json")
	g := newGate(f)
	at := time.Date(2027, 1, 5, 19, 0, 0, 0, time.UTC)
	now := at.Add(-10 * time.Minute)
	g.now = func() time.Time { return now }
	is := func(want string) {
		t.Helper()
		g.load()
		if got := g.status().State; got != want {
			t.Fatalf("đợi %s, được %s", want, got)
		}
	}
	is("open") // chưa có file

	put(t, f, `{"state":"soon","starts_at":"2027-01-06T02:00:00+07:00"}`) // cùng thời điểm, khác múi giờ
	is("soon")
	if g.lastMinute() {
		t.Fatal("còn 10 phút chưa phải phút cuối")
	}
	now = at.Add(-30 * time.Second)
	if !g.lastMinute() {
		t.Fatal("còn 30 giây là phút cuối")
	}
	now = at
	is("closed")
	now = at.Add(48 * time.Hour) // trễ bao lâu cũng chỉ mở khi có lệnh
	is("closed")

	for _, bad := range []string{`{`, ``, `{"state":"dong"}`, `{"state":"soon"}`} { // file hỏng: giữ nguyên, không tự mở
		put(t, f, bad)
		is("closed")
	}
	put(t, f, `{"state":"open"}`)
	is("open")
	put(t, f, `{"state":"closed"}`)
	is("closed")
	if err := os.Remove(f); err != nil {
		t.Fatal(err)
	}
	is("open")
}

// Đóng cửa giữa trận: người chơi bị mời ra bằng mã riêng, tài khoản thử ở lại, không ai ghi gì vào kho nữa; mở lại thì
// trận còn nguyên.
func TestMaintenanceClosesAndReopens(t *testing.T) {
	const mapID = "treasure_beach_east_beach"
	p := newParty(t)
	f := filepath.Join(t.TempDir(), "status.json")
	p.srv.gate = newGate(f)
	go p.srv.gateLoop(t.Context(), 20*time.Millisecond)
	h := p.srv.Handler()
	an, thu := p.hunterAt("An", mapID).enter().ready(), p.hunterAt("Thử", mapID).enter().ready()
	spawns := p.srv.Game.Data.Maps[mapID].WildSpawns
	if msg := an.ask("world.encounter", map[string]string{"spawn_id": spawns[0].ID}); msg != "" {
		t.Fatal(msg)
	}
	battle := func() *character.Battle { return p.load(an).Battle }
	if battle() == nil {
		t.Fatal("chưa vào trận")
	}

	// Phút cuối: không mở trận mới, việc khác vẫn làm được.
	soon, _ := json.Marshal(gateStatus{State: "soon", StartsAt: time.Now().Add(40 * time.Second)})
	put(t, f, string(soon))
	for i := 0; i < 100 && !p.srv.gate.lastMinute(); i++ {
		time.Sleep(10 * time.Millisecond)
	}
	if msg := thu.ask("world.encounter", map[string]string{"spawn_id": spawns[0].ID}); !strings.Contains(msg, "Sắp bảo trì") {
		t.Fatalf("phút cuối vẫn mở được trận: %q", msg)
	}
	if msg := thu.ask("character.get", map[string]string{}); msg != "" {
		t.Fatal(msg)
	}

	put(t, f, `{"state":"closed","message":"Cập nhật","testers":["`+strings.ToUpper(thu.user)+`"]}`)
	select {
	case c := <-an.closed:
		if c != statusMaintenance {
			t.Fatalf("đóng với mã %d", c)
		}
	case <-time.After(6 * time.Second):
		t.Fatal("người chơi vẫn còn trong game")
	}
	if msg := thu.ask("character.get", map[string]string{}); msg != "" {
		t.Fatalf("tài khoản thử phải ở lại: %s", msg)
	}

	refused := func(method, path, tok, body string) {
		t.Helper()
		if code, out := slotCall(t, h, method, path, tok, body); code != 503 || out["code"] != "maintenance" {
			t.Fatalf("%s %s: %d %v", method, path, code, out)
		}
	}
	refused("POST", "/api/login", "", `{"username":"`+an.user+`","password":"matkhau-thu-12"}`)
	refused("POST", "/api/register", "", `{"username":"nguoi_moi","password":"matkhau-thu-12","terms":true}`)
	refused("POST", "/api/slots/select", an.token, `{"slot":1}`)
	refused("POST", "/api/account/email", an.token, `{"email":"a@example.com"}`)
	refused("POST", "/api/account/delete", an.token, `{"password":"matkhau-thu-12"}`)
	refused("GET", "/api/slots", an.token, "")
	refused("GET", "/api/slots", "", "")
	if code, _ := slotCall(t, h, "GET", "/api/slots", thu.token, ""); code != 200 {
		t.Fatalf("tài khoản thử xem ô: %d", code)
	}
	if code, _ := slotCall(t, h, "GET", "/healthz", "", ""); code != 200 {
		t.Fatal("healthz phải sống, nếu không Kubernetes sẽ giết server")
	}
	if code, out := slotCall(t, h, "GET", "/api/status", "", ""); code != 200 || out["state"] != "closed" || out["message"] != "Cập nhật" || out["testers"] != nil {
		t.Fatalf("trạng thái công khai: %d %v", code, out)
	}
	late := an.dialSilent()
	if _, raw, err := late.Read(t.Context()); err != nil || string(raw) != `{"op":"maintenance"}` {
		t.Fatalf("phải báo lý do bằng tin: %s %v", raw, err)
	}
	if _, _, err := late.Read(t.Context()); websocket.CloseStatus(err) != statusMaintenance {
		t.Fatalf("nối lại khi đóng cửa: %v", err)
	}
	if code, _ := slotCall(t, h, "POST", "/api/login", "", `{"username":"`+thu.user+`","password":"matkhau-thu-12"}`); code != 200 {
		t.Fatalf("tài khoản thử đăng nhập: %d", code)
	}

	put(t, f, `{"state":"open"}`)
	for i := 0; i < 100 && p.srv.gate.closed(); i++ {
		time.Sleep(10 * time.Millisecond)
	}
	an.enter().ready() // phiên cũ còn dùng được
	if battle() == nil {
		t.Fatal("mất trận đang đánh")
	}
}
