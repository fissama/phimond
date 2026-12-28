package transport

import (
	"context"
	"encoding/json"
	"errors"
	"log"
	"strings"
	"sync"
	"time"
	"unicode"

	"phimond/server/internal/character"
	"phimond/server/internal/persistence"
)

const (
	chatMaxRunes     = 120
	chatPerMinute    = 20
	invitesPerMinute = 10
	reportsPerMinute = 5
	reportLines      = 10
)

// SocialStorage là phần kho cho bạn bè, chặn và báo xấu. Kho không có thì cả nhóm tính năng này tắt.
type SocialStorage interface {
	Relations(ctx context.Context, id string) ([]persistence.Relation, error)
	RequestFriend(ctx context.Context, me, other string) (bool, error)
	AcceptFriend(ctx context.Context, me, other string) error
	RemoveFriend(ctx context.Context, me, other string) error
	Block(ctx context.Context, me, other string) error
	Unblock(ctx context.Context, me, other string) error
	ReportChat(ctx context.Context, me, other string, lines json.RawMessage) error
}

// social: chat và bạn bè giữa người đang chơi (P06-S03), bật cùng presence. Chat không lưu: ai đang ở đó thì nghe.
// Mọi tin gửi ra ngoài chỉ dùng id công khai của presence, không bao giờ dùng id nhân vật.
type social struct {
	store SocialStorage
	seen  *presence
	mu    sync.Mutex
	on    map[string]*talker   // id nhân vật → kết nối đang chơi
	refs  map[string]string    // id công khai → id nhân vật, cả người vừa rời đi (để chặn, báo xấu)
	said  map[string][]chatRec // vài câu gần nhất của mỗi người, chỉ dùng khi có báo xấu
	seq   int64
}

type talker struct {
	id    string
	out   chan []byte
	rel   map[string]persistence.Relation // theo id nhân vật; bị chặn thắng
	ready bool                            // đã đọc được danh sách chặn; chưa có thì không cho nghe hay nói
}

type chatRec struct {
	Channel string `json:"channel"`
	Text    string `json:"text"`
	At      int64  `json:"at"`
	mapID   string
	to      string
}

type person struct {
	ID     string `json:"id"`
	Name   string `json:"name"`
	Gender string `json:"gender,omitempty"`
	Level  int    `json:"level"`
	Online bool   `json:"online,omitempty"`
}

func newSocial(store any, seen *presence) *social {
	s := &social{seen: seen, on: map[string]*talker{}, refs: map[string]string{}, said: map[string][]chatRec{}}
	if st, ok := store.(SocialStorage); ok && seen.on {
		s.store = st
	}
	return s
}

func frame(op string, data any) []byte {
	b, _ := json.Marshal(map[string]any{"op": op, "data": data})
	return b
}

// tell không bao giờ chờ: người nhận nghẽn mạng thì mất tin đó, không làm chậm người khác.
func (t *talker) tell(b []byte) {
	select {
	case t.out <- b:
	default:
	}
}

// join bắt đầu nghe và nói; gọi sau khi presence đã biết nhân vật này. Trả hàm rời đi.
func (s *social) join(ctx context.Context, id string, write func([]byte) error) func() {
	if s.store == nil {
		return func() {}
	}
	t := &talker{id: id, out: make(chan []byte, 64), rel: map[string]persistence.Relation{}}
	s.mu.Lock()
	s.on[id] = t
	s.remember(id)
	s.mu.Unlock()
	go func() {
		for {
			select {
			case <-ctx.Done():
				return
			case b := <-t.out:
				if write(b) != nil {
					return
				}
			}
		}
	}()
	s.reload(ctx, id)
	s.tellFriends(id)
	return func() {
		s.mu.Lock()
		if s.on[id] == t {
			delete(s.on, id)
		}
		s.mu.Unlock()
		s.friendsOf(t)
	}
}

// remember: gọi khi giữ mu. Bảng chỉ để tra ngược id công khai, đầy thì bỏ người đã rời.
func (s *social) remember(ids ...string) {
	if len(s.refs) > 20000 {
		for ref, id := range s.refs {
			if s.on[id] == nil {
				delete(s.refs, ref)
				delete(s.said, id)
			}
		}
	}
	for _, id := range ids {
		s.refs[s.seen.publicID(id)] = id
	}
}

// reload đọc lại quan hệ của một người đang chơi từ kho rồi gửi danh sách mới cho họ.
func (s *social) reload(ctx context.Context, id string) {
	s.mu.Lock()
	t := s.on[id]
	s.mu.Unlock()
	if t == nil {
		return
	}
	rows, err := s.store.Relations(ctx, id)
	if err != nil {
		log.Printf("social: không đọc được quan hệ: %v", err)
		return
	}
	rel := make(map[string]persistence.Relation, len(rows))
	for _, r := range rows {
		if had, ok := rel[r.ID]; !ok || had.Kind != persistence.RelBlocked {
			rel[r.ID] = r
		}
	}
	s.mu.Lock()
	t.rel, t.ready = rel, true
	for other := range rel {
		s.remember(other)
	}
	s.mu.Unlock()
	s.sendList(id)
}

func (s *social) sendList(id string) {
	s.mu.Lock()
	defer s.mu.Unlock()
	t := s.on[id]
	if t == nil || !t.ready {
		return
	}
	lists := map[string][]person{persistence.RelFriend: {}, persistence.RelIn: {}, persistence.RelOut: {}, persistence.RelBlocked: {}}
	for other, r := range t.rel {
		p := person{ID: s.seen.publicID(other), Name: s.seen.words.mask(r.Name), Gender: r.Gender, Level: r.Level}
		// Chỉ bạn bè mới biết nhau có đang chơi hay không.
		if a, ok := s.seen.of(other); ok && r.Kind == persistence.RelFriend && s.on[other] != nil {
			p.Level, p.Online = a.Level, true
		}
		lists[r.Kind] = append(lists[r.Kind], p)
	}
	t.tell(frame("social", map[string]any{"friends": lists[persistence.RelFriend], "incoming": lists[persistence.RelIn], "outgoing": lists[persistence.RelOut], "blocked": lists[persistence.RelBlocked]}))
}

func (s *social) tellFriends(id string) {
	s.mu.Lock()
	t := s.on[id]
	s.mu.Unlock()
	if t != nil {
		s.friendsOf(t)
	}
}

// friendsOf báo cho bạn bè đang chơi của t biết t vừa vào hoặc vừa ra.
func (s *social) friendsOf(t *talker) {
	s.mu.Lock()
	var ids []string
	for other, r := range t.rel {
		if r.Kind == persistence.RelFriend && s.on[other] != nil {
			ids = append(ids, other)
		}
	}
	s.mu.Unlock()
	for _, id := range ids {
		s.sendList(id)
	}
}

func isSocialOp(op string) bool { return op == "chat.send" || strings.HasPrefix(op, "social.") }

var errSocialOff = persistence.SocialError("Trò chuyện và bạn bè chưa mở trên máy chủ này.")

// do chạy một lệnh chat/bạn bè. Lỗi SocialError an toàn để hiện cho người chơi; lỗi khác thì không.
func (s *social) do(ctx context.Context, me string, m envelope, allow func(key string, limit int) bool) error {
	if s.store == nil {
		return errSocialOff
	}
	var d struct {
		ID      string `json:"id"`
		Channel string `json:"channel"`
		Text    string `json:"text"`
	}
	if json.Unmarshal(m.Data, &d) != nil {
		return persistence.SocialError("Yêu cầu không hợp lệ.")
	}
	s.mu.Lock()
	other := s.refs[d.ID]
	t := s.on[me]
	s.mu.Unlock()
	if t == nil {
		return errSocialOff
	}
	if m.Op == "chat.send" {
		if !allow("chat:"+me, chatPerMinute) {
			return persistence.SocialError("Bạn nhắn nhanh quá, chờ một chút nhé.")
		}
		return s.say(me, other, d.Channel, d.Text)
	}
	if other == "" {
		return persistence.ErrSocialGone
	}
	var err error
	switch m.Op {
	case "social.request":
		if !allow("invite:"+me, invitesPerMinute) {
			return persistence.SocialError("Bạn mời nhanh quá, chờ một chút nhé.")
		}
		_, err = s.store.RequestFriend(ctx, me, other)
	case "social.accept":
		err = s.store.AcceptFriend(ctx, me, other)
	case "social.remove":
		err = s.store.RemoveFriend(ctx, me, other)
	case "social.block":
		err = s.store.Block(ctx, me, other)
	case "social.unblock":
		err = s.store.Unblock(ctx, me, other)
	case "social.report":
		if !allow("report:"+me, reportsPerMinute) {
			return persistence.SocialError("Bạn báo xấu nhanh quá, chờ một chút nhé.")
		}
		return s.report(ctx, me, other)
	default:
		return persistence.SocialError("Yêu cầu không hợp lệ.")
	}
	if err != nil {
		return err
	}
	s.reload(ctx, me)
	s.reload(ctx, other)
	return nil
}

// cleanText gộp khoảng trắng và bỏ ký tự điều khiển, ký tự ẩn (đảo chiều chữ, khoảng trắng rộng bằng 0…).
func cleanText(raw string) (string, error) {
	var b strings.Builder
	for _, r := range raw {
		switch {
		case unicode.IsSpace(r):
			b.WriteByte(' ')
		case r == '\u200d' || unicode.IsPrint(r): // U+200D nối các biểu tượng ghép
			b.WriteRune(r)
		}
	}
	text := strings.Join(strings.Fields(b.String()), " ")
	if strings.Trim(text, "\u200d ") == "" {
		return "", persistence.SocialError("Bạn chưa nhập gì.")
	}
	if len([]rune(text)) > chatMaxRunes {
		return "", persistence.SocialError("Tin dài quá 120 ký tự.")
	}
	return text, nil
}

// muted: một trong hai bên đã chặn bên kia.
func muted(a, b *talker) bool {
	return a.rel[b.id].Kind == persistence.RelBlocked || b.rel[a.id].Kind == persistence.RelBlocked
}

func (s *social) say(me, other, channel, raw string) error {
	text, err := cleanText(raw)
	if err != nil {
		return err
	}
	if channel == "guild" {
		return persistence.SocialError("Bạn chưa có bang hội.")
	}
	if channel != "map" && channel != "private" {
		return persistence.SocialError("Kênh trò chuyện này chưa mở.")
	}
	here, _ := s.seen.of(me)
	where := s.seen.mapOf(me)
	s.mu.Lock()
	defer s.mu.Unlock()
	from := s.on[me]
	if from == nil || !from.ready {
		return persistence.SocialError("Trò chuyện đang tạm gián đoạn, thử lại sau.")
	}
	s.seq++
	// Sổ báo xấu giữ câu gốc; người chơi chỉ thấy câu đã che.
	rec := chatRec{Channel: channel, Text: text, At: time.Now().UnixMilli(), mapID: where, to: other}
	msg := map[string]any{"seq": s.seq, "channel": channel, "text": s.seen.words.mask(text), "at": rec.At, "from": person{ID: here.ID, Name: here.Name, Level: here.Level}}
	if channel == "private" {
		to := s.on[other]
		if other == me {
			return persistence.ErrSocialSelf
		}
		// Bị chặn và không chơi nhận cùng một câu: không để lộ ai đã chặn mình.
		if to == nil || !to.ready || muted(from, to) {
			return persistence.SocialError("Người này hiện không nhận tin.")
		}
		them, _ := s.seen.of(other)
		msg["to"] = person{ID: them.ID, Name: them.Name, Level: them.Level}
		to.tell(frame("chat", msg))
	} else {
		if where == "" {
			return persistence.SocialError("Đây là chỗ riêng của bạn, không có ai nghe thấy.")
		}
		b := frame("chat", msg)
		for id, t := range s.on {
			if t.ready && s.seen.mapOf(id) == where && id != me && !muted(from, t) {
				t.tell(b)
			}
		}
	}
	msg["mine"] = true // tin của chính mình quay về, để client biết đã gửi và không phải đoán theo tên
	from.tell(frame("chat", msg))
	said := append(s.said[me], rec)
	s.said[me] = said[max(0, len(said)-3*reportLines):]
	return nil
}

func (s *social) report(ctx context.Context, me, other string) error {
	where := s.seen.mapOf(me)
	s.mu.Lock()
	lines := []chatRec{}
	for _, r := range s.said[other] {
		// Tin riêng của họ với người khác không thuộc về người báo.
		if (r.Channel == "map" && r.mapID == where) || (r.Channel == "private" && r.to == me) {
			lines = append(lines, r)
		}
	}
	s.mu.Unlock()
	b, err := json.Marshal(lines[max(0, len(lines)-reportLines):])
	if err != nil {
		return err
	}
	return s.store.ReportChat(ctx, me, other, b)
}

// socialReply đổi kết quả lệnh thành khung trả lời.
func socialReply(m envelope, err error) map[string]any {
	if err == nil {
		return map[string]any{"op": "ack", "request_id": m.RequestID, "data": map[string]any{}}
	}
	msg := "Không thực hiện được, thử lại sau."
	var known persistence.SocialError
	if errors.As(err, &known) {
		msg = known.Error()
	} else {
		log.Printf("social %s: %v", m.Op, err)
	}
	return map[string]any{"op": "error", "request_id": m.RequestID, "data": errorData(msg, "social")}
}

// leadSpecies: loài của linh thú đang dắt, rỗng nếu chưa có.
func leadSpecies(c *character.Character) string {
	for i := range c.Pets {
		if c.Pets[i].ID == c.ActivePetID {
			return c.Pets[i].SpeciesID
		}
	}
	return ""
}
