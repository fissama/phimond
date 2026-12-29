package transport

import (
	"context"
	"encoding/json"
	"errors"
	"io/fs"
	"log"
	"net/http"
	"os"
	"strings"
	"sync"
	"time"

	"github.com/coder/websocket"
)

// statusMaintenance: mã đóng WebSocket khi game bảo trì. Client thấy mã này thì hiện màn bảo trì, không tự nối lại.
const statusMaintenance = websocket.StatusCode(4503)

const maintenanceMessage = "Game đang bảo trì, bạn quay lại sau nhé. Tiến độ của bạn đã được lưu."

// gateStatus là nội dung status.json do tools/ops/maintenance.sh ghi (docs/MAINTENANCE.md).
type gateStatus struct {
	State    string    `json:"state"` // open | soon | closed
	StartsAt time.Time `json:"starts_at,omitzero"`
	EndsAt   time.Time `json:"ends_at,omitzero"`
	Message  string    `json:"message,omitempty"`
	Testers  []string  `json:"testers,omitempty"` // tên đăng nhập vẫn vào được khi đóng cửa; không gửi ra ngoài
}

// gate là cửa vào game. Không có file trạng thái = mở, nên lỗi cấu hình không tự đóng game; file hỏng thì giữ trạng thái
// đọc được gần nhất.
type gate struct {
	path string
	now  func() time.Time
	mu   sync.Mutex
	st   gateStatus
	bad  string // lỗi đã ghi log, để không ghi lại mỗi giây
}

func newGate(path string) *gate {
	g := &gate{path: path, now: time.Now, st: gateStatus{State: "open"}}
	g.load()
	return g
}

func (g *gate) load() {
	if g.path == "" {
		return
	}
	next := gateStatus{State: "open"}
	raw, err := os.ReadFile(g.path)
	if err == nil {
		next = gateStatus{}
		if err = json.Unmarshal(raw, &next); err == nil && next.State != "open" && next.State != "soon" && next.State != "closed" {
			err = errors.New("state phải là open, soon hoặc closed")
		}
		if err == nil && next.State == "soon" && next.StartsAt.IsZero() {
			err = errors.New("soon cần starts_at")
		}
	} else if errors.Is(err, fs.ErrNotExist) {
		err = nil
	}
	g.mu.Lock()
	defer g.mu.Unlock()
	if err != nil {
		if g.bad != err.Error() {
			g.bad = err.Error()
			log.Printf("bảo trì: không đọc được %s, giữ trạng thái %q: %v", g.path, g.st.State, err)
		}
		return
	}
	g.bad = ""
	if next.State != g.st.State {
		log.Printf("bảo trì: %s -> %s", g.st.State, next.State)
	}
	g.st = next
}

// status trả trạng thái lúc này: tới giờ hẹn thì soon tự thành closed, và đóng tới khi có lệnh mở.
func (g *gate) status() gateStatus {
	g.mu.Lock()
	defer g.mu.Unlock()
	st := g.st
	if st.State == "soon" && !g.now().Before(st.StartsAt) {
		st.State = "closed"
	}
	return st
}

func (g *gate) closed() bool { return g.status().State == "closed" }

// lastMinute: sắp đóng cửa, không mở trận mới.
func (g *gate) lastMinute() bool {
	st := g.status()
	return st.State == "soon" && st.StartsAt.Sub(g.now()) <= time.Minute
}

func (st gateStatus) tester(username string) bool {
	for _, t := range st.Testers {
		if username != "" && strings.EqualFold(t, username) {
			return true
		}
	}
	return false
}

func (g *gate) handle(w http.ResponseWriter, _ *http.Request) {
	st := g.status()
	st.Testers = nil
	jsonResponse(w, 200, st)
}

// mayEnter: phiên này có được vào lúc này không.
func (s *Server) mayEnter(ctx context.Context, token string) bool {
	st := s.gate.status()
	if st.State != "closed" {
		return true
	}
	a, ok := s.Store.(AccountStorage)
	if !ok || len(token) != 64 {
		return false
	}
	info, err := a.AccountInfo(ctx, token)
	return err == nil && st.tester(info.Username)
}

// barred chặn mọi đường API khi đóng cửa, trừ xem trạng thái và đăng nhập (credentials tự kiểm tên). Chặn cả đổi email,
// xoá tài khoản… để không có gì ghi vào DB sau khi sao lưu.
func (s *Server) barred(w http.ResponseWriter, r *http.Request) bool {
	if !strings.HasPrefix(r.URL.Path, "/api/") {
		return false
	}
	switch r.URL.Path {
	case "/api/status", "/api/content", "/api/login":
		return false
	}
	if s.mayEnter(r.Context(), token(r)) {
		return false
	}
	failCode(w, 503, "maintenance", maintenanceMessage)
	return true
}

// startsBattle: lệnh mở trận theo ý người chơi.
func startsBattle(op string) bool { return op == "world.encounter" || op == "arena.challenge" }

// gateLoop đọc lại file và mời người chơi ra khi tới giờ. Rời kết nối thì server ghi nốt nhân vật (ws).
func (s *Server) gateLoop(ctx context.Context, every time.Duration) {
	ticker := time.NewTicker(every)
	defer ticker.Stop()
	said := -1
	for {
		select {
		case <-ctx.Done():
			return
		case <-ticker.C:
		}
		s.gate.load()
		if !s.gate.closed() {
			said = -1
			continue
		}
		if left := s.clearOut(ctx); left != said {
			said = left
			log.Printf("bảo trì: đã đóng cửa, còn %d kết nối", left)
		}
	}
}

// clearOut đóng mọi chỗ chơi không phải tài khoản thử và trả số kết nối còn mở (gồm tài khoản thử).
func (s *Server) clearOut(ctx context.Context) int {
	for _, seat := range s.playing.all() {
		if seat.conn != nil && !s.mayEnter(ctx, seat.token) {
			go func() { _ = seat.conn.Close(statusMaintenance, "maintenance") }()
		}
	}
	s.mu.Lock()
	defer s.mu.Unlock()
	n := 0
	for _, c := range s.connections {
		n += c
	}
	return n
}
