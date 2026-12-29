package transport

import (
	"bytes"
	"compress/gzip"
	"context"
	"crypto/rand"
	"encoding/binary"
	"encoding/json"
	"errors"
	"github.com/coder/websocket"
	"io"
	"log"
	"net"
	"net/http"
	"os"
	"phimond/server/internal/character"
	"phimond/server/internal/mail"
	"phimond/server/internal/persistence"
	"strings"
	"sync"
	"sync/atomic"
	"time"
)

type Storage interface {
	Receipts(context.Context, string, func(string)) error
	HasReceipt(context.Context, string, string) (bool, error)
	Checkpoint(context.Context, string, int, json.RawMessage, []string) error
	Register(context.Context, string, string, func(string) (json.RawMessage, error)) (string, string, error)
	Login(context.Context, string, string) (string, string, error)
	Authenticate(context.Context, string) (string, error)
	Logout(context.Context, string) error
	Read(context.Context, string) (json.RawMessage, error)
	Slots(context.Context, string) ([]persistence.Slot, error)
	OpenSlot(context.Context, string, int, func(string) (json.RawMessage, error)) (string, error)
	// MutateMail: lệnh bền kèm cửa sổ hòm thư trong cùng transaction (P19b).
	MutateMail(context.Context, string, string, func(json.RawMessage, mail.Tx) (json.RawMessage, []persistence.AuditEvent, error)) (json.RawMessage, error)
	// ListMail/InsertMail: đọc hòm thư, gửi thư event (không đụng blob nhân vật).
	ListMail(context.Context, string, int) ([]mail.Row, error)
	InsertMail(context.Context, mail.Draft) error
}
type window struct {
	Start time.Time
	Count int
}
type Server struct {
	metrics        *runtimeMetrics
	liveMu         sync.Mutex
	live           map[string]*liveCharacter
	sessionMu      sync.Mutex
	sessions       map[string]sessionEntry
	stopping       atomic.Bool
	Store          Storage
	Game           *character.Engine
	mu             sync.Mutex
	limits         map[string]window
	connections    map[string]int
	cors           map[string]bool
	mailer         Mailer
	trustedProxies []*net.IPNet
	field          *sharedField // bãi quái chung của mọi người chơi
	presence       *presence    // người cùng map nhìn thấy nhau (GAME_PRESENCE)
	social         *social      // chat và bạn bè, bật cùng presence
	playing        playing      // một tài khoản chỉ chơi ở một nơi
	gate           *gate        // cửa vào game: báo trước và bảo trì (GAME_STATUS_FILE)
}

// pingInterval: chu kỳ ping WebSocket (ngắn hơn timeout idle 60 giây thường gặp ở ingress).
var pingInterval atomic.Int64 // nanosecond; atomic để test đổi chu kỳ không đua với goroutine ws cũ

func init() { pingInterval.Store(int64(25 * time.Second)) }

func New(s Storage, e *character.Engine) *Server {
	field := newSharedField()
	if e != nil {
		e.Field = field
	}
	seen := newPresence()
	if e != nil {
		seen.words = newWordFilter(e.Data.BannedWords)
	}
	return &Server{field: field, presence: seen, social: newSocial(s, seen), playing: playing{now: map[string]*seat{}}, gate: newGate(os.Getenv("GAME_STATUS_FILE")), metrics: newRuntimeMetrics(os.Getenv("GAME_METRICS") == "1"), Store: s, Game: e, limits: map[string]window{}, connections: map[string]int{}, live: map[string]*liveCharacter{}, sessions: map[string]sessionEntry{}, cors: parseCORSOrigins(os.Getenv("GAME_CORS_ORIGINS")), mailer: mailerFromEnv(), trustedProxies: parseTrustedProxies(os.Getenv("GAME_TRUSTED_PROXIES"))}
}
func jsonResponse(w http.ResponseWriter, status int, data any) {
	w.Header().Set("Content-Type", "application/json")
	w.Header().Set("Cache-Control", "no-store")
	w.WriteHeader(status)
	_ = json.NewEncoder(w).Encode(data)
}
// contentHandler: catalog không đổi khi server đang chạy nên mã hoá và nén một lần. Có hơn 200 tầng tháp nên bản nén nhỏ hơn
// bản thô khoảng mười lần.
func contentHandler(data func() any) http.HandlerFunc {
	pack := sync.OnceValues(func() ([]byte, []byte) {
		raw, err := json.Marshal(data())
		if err != nil {
			return nil, nil
		}
		var z bytes.Buffer
		gz := gzip.NewWriter(&z)
		_, _ = gz.Write(raw)
		_ = gz.Close()
		return raw, z.Bytes()
	})
	return func(w http.ResponseWriter, r *http.Request) {
		raw, zipped := pack()
		if raw == nil {
			fail(w, 500, "content unavailable")
			return
		}
		w.Header().Set("Content-Type", "application/json")
		w.Header().Set("Cache-Control", "no-store")
		w.Header().Set("Vary", "Accept-Encoding")
		if strings.Contains(r.Header.Get("Accept-Encoding"), "gzip") {
			w.Header().Set("Content-Encoding", "gzip")
			raw = zipped
		}
		w.WriteHeader(200)
		_, _ = w.Write(raw)
	}
}
func fail(w http.ResponseWriter, status int, msg string) {
	jsonResponse(w, status, map[string]string{"message": msg})
}
func decode(r *http.Request, w http.ResponseWriter, out any) error {
	r.Body = http.MaxBytesReader(w, r.Body, 16384)
	d := json.NewDecoder(r.Body)
	d.DisallowUnknownFields()
	if e := d.Decode(out); e != nil {
		return e
	}
	if d.Decode(&struct{}{}) != io.EOF {
		return errors.New("trailing JSON")
	}
	return nil
}
func (s *Server) allow(key string, limit int) bool {
	s.mu.Lock()
	defer s.mu.Unlock()
	now := time.Now()
	if len(s.limits) > 10000 {
		for k, v := range s.limits {
			if now.Sub(v.Start) > time.Minute {
				delete(s.limits, k)
			}
		}
	}
	v := s.limits[key]
	if now.Sub(v.Start) > time.Minute {
		v = window{Start: now}
	}
	v.Count++
	s.limits[key] = v
	return v.Count <= limit
}
func token(r *http.Request) string {
	return strings.TrimPrefix(r.Header.Get("Authorization"), "Bearer ")
}
func (s *Server) authenticate(w http.ResponseWriter, r *http.Request) (string, bool) {
	t := token(r)
	if len(t) != 64 || s.Store == nil {
		fail(w, 401, "login required")
		return "", false
	}
	id, e := s.authenticateSession(r.Context(), t)
	if e != nil {
		if errors.Is(e, persistence.ErrSession) {
			fail(w, 401, "session expired; log in again")
		} else {
			fail(w, 503, "session service unavailable; try again")
		}
		return "", false
	}
	return id, true
}
func (s *Server) Handler() http.Handler {
	mux := http.NewServeMux()
	mux.HandleFunc("GET /healthz", func(w http.ResponseWriter, r *http.Request) {
		jsonResponse(w, 200, map[string]string{"service": "Phimond", "status": "ok"})
	})
	mux.HandleFunc("GET /api/status", s.gate.handle)
	mux.HandleFunc("GET /api/content", contentHandler(func() any { return s.Game.Data }))
	for _, path := range []string{"/api/register", "/api/login"} {
		mux.HandleFunc("POST "+path, s.credentials)
	}
	s.registerAccountRoutes(mux)
	mux.HandleFunc("POST /api/logout", func(w http.ResponseWriter, r *http.Request) {
		id, ok := s.authenticate(w, r)
		if !ok {
			return
		}
		if e := s.logoutSession(r.Context(), token(r), id); e != nil {
			fail(w, 500, "logout failed")
			return
		}
		jsonResponse(w, 200, map[string]bool{"ok": true})
	})
	mux.HandleFunc("GET /api/slots", s.listSlots)
	mux.HandleFunc("GET /api/mail", s.listMail)
	mux.HandleFunc("POST /api/slots/select", s.selectSlot)
	mux.HandleFunc("GET /api/character", func(w http.ResponseWriter, r *http.Request) {
		c, ok := s.character(w, r)
		if !ok {
			return
		}
		jsonResponse(w, 200, s.Game.Snapshot(c))
	})
	mux.HandleFunc("GET /api/lineage/{id}", func(w http.ResponseWriter, r *http.Request) {
		c, ok := s.character(w, r)
		if !ok {
			return
		}
		n := s.Game.Lineage(c, r.PathValue("id"))
		if n == nil {
			fail(w, 404, "pet not found")
			return
		}
		jsonResponse(w, 200, n)
	})
	mux.HandleFunc("GET /api/battles", func(w http.ResponseWriter, r *http.Request) {
		c, ok := s.character(w, r)
		if !ok {
			return
		}
		jsonResponse(w, 200, map[string]any{"battles": s.Game.PublicHistory(c)})
	})
	mux.HandleFunc("GET /ws", s.ws)
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("X-Content-Type-Options", "nosniff")
		if s.applyCORS(w, r) {
			return
		}
		ip := s.clientIP(r)
		if !s.allow("http:"+ip, 600) {
			fail(w, 429, "too many requests")
			return
		}
		if s.barred(w, r) {
			return
		}
		mux.ServeHTTP(w, r)
	})
}
func (s *Server) credentials(w http.ResponseWriter, r *http.Request) {
	var d struct {
		Username string `json:"username"`
		Password string `json:"password"`
		Email    string `json:"email"`
		Terms    bool   `json:"terms"`
	}
	if e := decode(r, w, &d); e != nil {
		failCode(w, 400, "bad_request", "Yêu cầu không hợp lệ.")
		return
	}
	if !s.allow("auth:"+s.clientIP(r), 20) {
		failCode(w, 429, "rate_limited", "Bạn thử quá nhiều lần, vui lòng đợi một phút rồi thử lại.")
		return
	}
	if s.Store == nil {
		failCode(w, 503, "unavailable", "Cơ sở dữ liệu tạm thời không khả dụng.")
		return
	}
	if st := s.gate.status(); st.State == "closed" && !st.tester(d.Username) {
		failCode(w, 503, "maintenance", maintenanceMessage)
		return
	}
	var tok, id string
	var err error
	if r.URL.Path == "/api/register" {
		if !d.Terms {
			failCode(w, 400, "terms_required", "Bạn cần đồng ý Điều khoản sử dụng và Chính sách quyền riêng tư để tạo tài khoản.")
			return
		}
		email, ee := persistence.NormalizeEmail(d.Email)
		if ee != nil {
			credentialError(w, ee)
			return
		}
		tok, id, err = s.Store.Register(r.Context(), d.Username, d.Password, func(id string) (json.RawMessage, error) {
			var seed [8]byte
			if _, e := rand.Read(seed[:]); e != nil {
				return nil, e
			}
			// Ô 0 là bản nháp: người chơi đặt tên và chọn nam/nữ sau khi đăng ký.
			return json.Marshal(s.Game.NewDraft(id, binary.LittleEndian.Uint64(seed[:])))
		})
		if err == nil && email != "" {
			// Email là tuỳ chọn: lỗi (đã dùng, kho không hỗ trợ) không làm hỏng việc đăng ký.
			if a, ok := s.Store.(AccountStorage); ok {
				if e := a.SetEmail(r.Context(), tok, email); e != nil {
					log.Printf("register: bỏ qua email: %v", e)
				}
			}
		}
	} else {
		tok, id, err = s.Store.Login(r.Context(), d.Username, d.Password)
		if err == nil { // kho đã xoá phiên cũ; đóng luôn chỗ đang chơi bằng phiên đó
			if old := s.playing.evict(id); old != "" {
				s.revokeSession(old)
			}
		}
	}
	if err != nil {
		credentialError(w, err)
		return
	}
	jsonResponse(w, 200, map[string]string{"token": tok, "character_id": id})
}
func (s *Server) character(w http.ResponseWriter, r *http.Request) (*character.Character, bool) {
	id, ok := s.authenticate(w, r)
	if !ok {
		return nil, false
	}
	raw, e := s.readLive(r.Context(), id)
	if e != nil {
		fail(w, 500, "could not load character")
		return nil, false
	}
	var c character.Character
	if json.Unmarshal(raw, &c) != nil {
		fail(w, 500, "invalid saved character")
		return nil, false
	}
	return &c, true
}

type envelope struct {
	Op        string          `json:"op"`
	RequestID string          `json:"request_id"`
	Data      json.RawMessage `json:"data"`
}

func parseEnvelope(raw []byte) (envelope, error) {
	var m envelope
	d := json.NewDecoder(bytes.NewReader(raw))
	d.DisallowUnknownFields()
	if e := d.Decode(&m); e != nil {
		return m, e
	}
	if d.Decode(&struct{}{}) != io.EOF {
		return m, errors.New("trailing JSON")
	}
	if m.RequestID == "" || len(m.RequestID) > 128 || len(m.Op) > 64 {
		return m, errors.New("valid request_id and op required")
	}
	return m, nil
}
func (s *Server) ws(w http.ResponseWriter, r *http.Request) {
	origins := []string{"localhost:3100", "127.0.0.1:3100"}
	if v := os.Getenv("GAME_ALLOWED_ORIGINS"); v != "" {
		origins = strings.Split(v, ",")
	}
	conn, err := websocket.Accept(w, r, &websocket.AcceptOptions{OriginPatterns: origins})
	if err != nil {
		return
	}
	defer conn.CloseNow()
	conn.SetReadLimit(16384)
	ctx := r.Context()
	authCtx, cancel := context.WithTimeout(ctx, 10*time.Second)
	_, raw, err := conn.Read(authCtx)
	cancel()
	if err != nil {
		return
	}
	m, err := parseEnvelope(raw)
	if err != nil || m.Op != "auth.session" {
		_ = conn.Close(websocket.StatusPolicyViolation, "authenticate first")
		return
	}
	var auth struct {
		Token string `json:"token"`
	}
	if json.Unmarshal(m.Data, &auth) != nil {
		return
	}
	id, err := s.authenticateSession(ctx, auth.Token)
	if err != nil {
		if errors.Is(err, persistence.ErrSession) {
			_ = conn.Close(websocket.StatusPolicyViolation, "invalid session")
		} else {
			_ = conn.Close(websocket.StatusInternalError, "session service unavailable")
		}
		return
	}
	account := id
	if a, ok := s.Store.(accountOwner); ok {
		if account, err = a.AccountOf(ctx, auth.Token); err != nil {
			if errors.Is(err, persistence.ErrSession) {
				_ = conn.Close(websocket.StatusPolicyViolation, "invalid session")
			} else {
				_ = conn.Close(websocket.StatusInternalError, "session service unavailable")
			}
			return
		}
	}
	mine := s.playing.take(account, auth.Token, conn)
	defer s.playing.free(account, mine)
	if !s.mayEnter(ctx, auth.Token) { // sau take: đóng cửa đúng lúc này thì clearOut cũng thấy chỗ này
		_ = conn.Write(ctx, websocket.MessageText, []byte(`{"op":"maintenance"}`)) // như dismiss, nhưng đợi gửi xong mới rời
		_ = conn.Close(statusMaintenance, "maintenance")
		return
	}
	s.mu.Lock()
	active := s.connections[id]
	if active < 3 {
		s.connections[id]++
	}
	s.mu.Unlock()
	if active >= 3 {
		_ = conn.Close(websocket.StatusPolicyViolation, "connection limit")
		return
	}
	defer func() {
		flushCtx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
		defer cancel()
		_ = s.flushLive(flushCtx, id)
		s.mu.Lock()
		s.connections[id]--
		last := s.connections[id] == 0
		if last {
			delete(s.connections, id)
		}
		s.mu.Unlock()
		if last {
			s.systemOp(flushCtx, id, "sys.effects_pause") // P19c: đồng hồ chia/nhân EXP dừng khi offline
		}
	}()
	requestStarted := time.Now()
	send := func(payload any) bool {
		b, e := json.Marshal(payload)
		if e != nil {
			return false
		}
		response, _ := payload.(map[string]any)
		s.metrics.observe("response_ready", m.Op, time.Since(requestStarted), response["op"] == "error")
		if response["op"] == "error" {
			s.metrics.observe("rejected_response", m.Op, time.Since(requestStarted), true)
		}
		writeCtx, c := context.WithTimeout(ctx, 10*time.Second)
		defer c()
		started := time.Now()
		err := conn.Write(writeCtx, websocket.MessageText, b)
		s.metrics.observe("socket_write", m.Op, time.Since(started), err != nil)
		if err == nil {
			s.metrics.recordBytes(m.Op, len(b))
		}
		return err == nil
	}
	sub := s.field.subscribe()
	defer s.field.unsubscribe(sub)
	seen := s.presence.join(id)
	defer s.presence.leave(seen)
	state := func(request envelope, raw json.RawMessage, fresh bool) bool {
		payload, c, err := s.stateOf(request, raw, fresh)
		if err != nil {
			return false
		}
		moved := s.field.follow(sub, s.Game, c)
		s.presence.follow(seen, s.Game, c)
		if !send(payload) {
			return false
		}
		if moved { // bù thay đổi lọt vào giữa lúc dựng trạng thái và lúc bắt đầu theo dõi map mới
			select {
			case sub.dirty <- struct{}{}:
			default:
			}
		}
		return true
	}
	initial, err := s.readLive(ctx, id)
	if err != nil || !state(m, initial, false) {
		return
	}
	go s.field.push(ctx, sub, s.Game, wsWriter(ctx, conn))
	go s.presence.push(ctx, seen, wsWriter(ctx, conn))
	defer s.social.join(ctx, id, wsWriter(ctx, conn))()
	s.deliverEvents(ctx, id, initial)
	s.systemOp(ctx, id, "sys.effects_resume")
	// Giữ kết nối: ping định kỳ để proxy/ingress không cắt WebSocket khi người chơi đứng yên.
	go func() {
		ticker := time.NewTicker(time.Duration(pingInterval.Load()))
		defer ticker.Stop()
		for {
			select {
			case <-ctx.Done():
				return
			case <-ticker.C:
				pingCtx, c := context.WithTimeout(ctx, 10*time.Second)
				e := conn.Ping(pingCtx)
				c()
				if e != nil {
					_ = conn.CloseNow()
					return
				}
			}
		}
	}()
	for {
		readCtx, cancel := context.WithTimeout(ctx, 10*time.Minute)
		_, raw, err = conn.Read(readCtx)
		cancel()
		requestStarted = time.Now()
		if err != nil {
			return
		}
		m, err = parseEnvelope(raw)
		if err != nil || isSystemOp(m.Op) {
			if !send(map[string]any{"op": "error", "request_id": m.RequestID, "data": map[string]string{"message": "invalid message envelope"}}) {
				return
			}
			continue
		}
		if !s.allow("ws:"+id, 400) {
			if !send(map[string]any{"op": "error", "request_id": m.RequestID, "data": map[string]string{"message": "slow down"}}) {
				return
			}
			continue
		}
		if _, err = s.authenticateSession(ctx, auth.Token); err != nil {
			if errors.Is(err, persistence.ErrSession) {
				_ = conn.Close(websocket.StatusPolicyViolation, "session expired")
			} else {
				_ = conn.Close(websocket.StatusInternalError, "session service unavailable")
			}
			return
		}
		if isSocialOp(m.Op) {
			if !send(socialReply(m, s.social.do(ctx, id, m, s.allow))) {
				return
			}
			continue
		}
		if startsBattle(m.Op) && s.gate.lastMinute() {
			if !send(map[string]any{"op": "error", "request_id": m.RequestID, "data": errorData("Sắp bảo trì rồi, bạn đợi mở cửa lại hãy vào trận mới nhé.", "maintenance_soon")}) {
				return
			}
			continue
		}
		fresh := false
		updated, err := s.applyLive(ctx, id, m, &fresh)
		if err != nil {
			msg, code := "could not apply action", "" // Domain failures are safe; DB errors are kept out of the wire.
			var de *domainError
			if errors.As(err, &de) {
				msg, code = de.Error(), errorCode(de.error)
			}
			if !send(map[string]any{"op": "error", "request_id": m.RequestID, "data": errorData(msg, code)}) {
				return
			}
			continue
		}
		if !state(m, updated, fresh) {
			return
		}
	}
}

type domainError struct{ error }

// errorCode trả mã lỗi ổn định nếu lỗi miền có (vd lệnh trận P02-S01: turn_stale, mp_low…), không thì rỗng.
func errorCode(err error) string {
	var c interface{ ErrorCode() string }
	if errors.As(err, &c) {
		return c.ErrorCode()
	}
	return ""
}

// errorData là phần data của khung lỗi; chỉ thêm "code" khi có để client cũ không đổi.
func errorData(msg, code string) map[string]string {
	d := map[string]string{"message": msg}
	if code != "" {
		d["code"] = code
	}
	return d
}

func Run(ctx context.Context, s *Server, addr string) error {
	checkpoints, stopCheckpoints := context.WithCancel(context.Background())
	done := make(chan struct{})
	go func() { s.checkpointLoop(checkpoints, checkpointInterval); close(done) }()
	go s.metricsLoop(checkpoints)
	go s.gateLoop(checkpoints, time.Second)
	defer func() {
		s.stopping.Store(true)
		stopCheckpoints()
		<-done
		flushCtx, cancel := context.WithTimeout(context.Background(), 15*time.Second)
		defer cancel()
		s.checkpointAll(flushCtx)
	}()
	srv := &http.Server{Addr: addr, Handler: s.Handler(), ReadHeaderTimeout: 5 * time.Second, ReadTimeout: 15 * time.Second, IdleTimeout: time.Minute}
	go func() {
		<-ctx.Done()
		s.stopping.Store(true)
		shutdown, cancel := context.WithTimeout(context.Background(), 5*time.Second)
		defer cancel()
		_ = srv.Shutdown(shutdown)
	}()
	log.Printf("Phimond listening on http://%s", addr)
	e := srv.ListenAndServe()
	if errors.Is(e, http.ErrServerClosed) {
		return nil
	}
	return e
}

// slotSummary là phần công khai của một ô nhân vật trên màn hình chọn nhân vật.
type slotSummary struct {
	Slot   int    `json:"slot"`
	Empty  bool   `json:"empty"`
	Name   string `json:"name,omitempty"`
	Gender string `json:"gender,omitempty"`
	Level  int    `json:"level,omitempty"`
	MapID  string `json:"map_id,omitempty"`
	Pet    string `json:"pet,omitempty"`
}

func (s *Server) listSlots(w http.ResponseWriter, r *http.Request) {
	if _, ok := s.authenticate(w, r); !ok {
		return
	}
	rows, e := s.Store.Slots(r.Context(), token(r))
	if e != nil {
		fail(w, 500, "could not load characters")
		return
	}
	out := make([]slotSummary, persistence.MaxSlots)
	for i := range out {
		out[i] = slotSummary{Slot: i, Empty: true}
	}
	for _, row := range rows {
		var c character.Character
		if row.Slot < 0 || row.Slot >= len(out) || json.Unmarshal(row.State, &c) != nil || c.Draft {
			continue
		}
		sm := slotSummary{Slot: row.Slot, Name: c.Name, Gender: c.Gender, Level: c.Level, MapID: c.MapID}
		for _, p := range c.Pets {
			if p.ID == c.ActivePetID {
				sm.Pet = p.Name
			}
		}
		out[row.Slot] = sm
	}
	jsonResponse(w, 200, map[string]any{"slots": out, "max": persistence.MaxSlots})
}

// selectSlot gắn phiên với một ô nhân vật (tạo bản nháp nếu ô trống). Client mở lại WebSocket sau đó.
func (s *Server) selectSlot(w http.ResponseWriter, r *http.Request) {
	oldID, ok := s.authenticate(w, r)
	if !ok {
		return
	}
	var d struct {
		Slot int `json:"slot"`
	}
	if e := decode(r, w, &d); e != nil || d.Slot < 0 || d.Slot >= persistence.MaxSlots {
		fail(w, 400, "invalid slot")
		return
	}
	t := token(r)
	_ = s.flushLive(r.Context(), oldID)
	id, e := s.Store.OpenSlot(r.Context(), t, d.Slot, func(id string) (json.RawMessage, error) {
		var seed [8]byte
		if _, e := rand.Read(seed[:]); e != nil {
			return nil, e
		}
		return json.Marshal(s.Game.NewDraft(id, binary.LittleEndian.Uint64(seed[:])))
	})
	if e != nil {
		fail(w, 500, "could not open character")
		return
	}
	s.sessionMu.Lock()
	s.sessions[t] = sessionEntry{id: id, until: time.Now().Add(sessionValidationInterval)}
	s.sessionMu.Unlock()
	jsonResponse(w, 200, map[string]string{"character_id": id})
}
