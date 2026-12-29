package transport

import (
	"context"
	"sync"
	"time"

	"github.com/coder/websocket"
)

// statusElsewhere: mã đóng WebSocket khi tài khoản được mở ở nơi khác. Client thấy mã này thì không tự nối lại.
const statusElsewhere = websocket.StatusCode(4001)

// accountOwner: kho biết phiên thuộc tài khoản nào. Luôn hỏi kho (không qua bộ nhớ đệm phiên) để một phiên đã bị đăng
// nhập khác thay thế không giành lại được chỗ chơi.
type accountOwner interface {
	AccountOf(ctx context.Context, token string) (string, error)
}

// playing giữ luật "một tài khoản chỉ chơi ở một nơi": nơi mở sau thay nơi mở trước (owner 2026-12-28).
type playing struct {
	mu  sync.Mutex
	now map[string]*seat // id tài khoản → chỗ đang chơi
	// shared chỉ dành cho test bắn lệnh trùng từ nhiều kết nối (chống nhân đôi đồ); server thật luôn để false.
	shared bool
}

type seat struct {
	token string
	conn  *websocket.Conn
}

func (p *playing) take(account, token string, conn *websocket.Conn) *seat {
	s := &seat{token: token, conn: conn}
	p.mu.Lock()
	old := p.now[account]
	p.now[account] = s
	p.mu.Unlock()
	if !p.shared {
		old.leave()
	}
	return s
}

func (p *playing) free(account string, s *seat) {
	p.mu.Lock()
	defer p.mu.Unlock()
	if p.now[account] == s {
		delete(p.now, account)
	}
}

// evict đóng chỗ đang chơi của tài khoản và trả token của nó ("" nếu không ai chơi).
func (p *playing) evict(account string) string {
	p.mu.Lock()
	old := p.now[account]
	delete(p.now, account)
	p.mu.Unlock()
	old.leave()
	if old == nil {
		return ""
	}
	return old.token
}

func (p *playing) all() []*seat {
	p.mu.Lock()
	defer p.mu.Unlock()
	out := make([]*seat, 0, len(p.now))
	for _, s := range p.now {
		out = append(out, s)
	}
	return out
}

func (s *seat) leave() {
	if s != nil {
		dismiss(s.conn, "elsewhere", statusElsewhere)
	}
}

// dismiss mời một kết nối ra. Báo bằng một tin trước khi đóng: mã đóng hay bị proxy giữa đường làm mất, và client không biết
// lý do sẽ tự nối lại (giành chỗ của nơi mới, hoặc gõ cửa lúc bảo trì).
func dismiss(conn *websocket.Conn, op string, code websocket.StatusCode) {
	if conn == nil {
		return
	}
	// Close chờ bên kia trả lời, nên không được giữ người gọi lại.
	go func() {
		ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
		defer cancel()
		_ = conn.Write(ctx, websocket.MessageText, []byte(`{"op":"`+op+`"}`))
		_ = conn.Close(code, op)
	}()
}
