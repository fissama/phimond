// Command loadtest đo P06-S04: N người chơi qua đúng giao thức WebSocket công khai, trên server và MySQL thật, có giả lập
// mạng chậm. Tài khoản được dựng thẳng vào database nên CHỈ chạy với database tên bắt đầu bằng "phimond_load".
// Cách dùng: tools/p06/README.md.
package main

import (
	"bytes"
	"context"
	"encoding/json"
	"errors"
	"flag"
	"fmt"
	"log"
	"math/rand/v2"
	"os"
	"slices"
	"strconv"
	"strings"
	"sync"
	"sync/atomic"
	"time"

	"phimond/server/internal/character"
	"phimond/server/internal/content"
	"phimond/server/internal/persistence"

	"github.com/coder/websocket"
)

const (
	hotMap     = "treasure_beach_east_beach"
	potionCost = 5
	startGold  = 1_000_000
	replyLimit = 15 * time.Second // như client thật: quá hạn này coi là hỏng kết nối
)

type role string

const (
	walker  role = "di"   // khám phá: đi lại, trò chuyện
	fighter role = "danh" // đánh trận liên tục, mỗi người một con quái riêng
	trader  role = "cho"  // mua, bỏ đồ, đổi đội hình
)

type sample struct {
	mu   sync.Mutex
	data map[string][]float64
}

func (s *sample) add(key string, d time.Duration) {
	s.mu.Lock()
	s.data[key] = append(s.data[key], float64(d)/float64(time.Millisecond))
	s.mu.Unlock()
}

type dist struct {
	N   int     `json:"n"`
	P50 float64 `json:"p50"`
	P95 float64 `json:"p95"`
	P99 float64 `json:"p99"`
	Max float64 `json:"max"`
}

func (s *sample) dists() map[string]dist {
	s.mu.Lock()
	defer s.mu.Unlock()
	out := map[string]dist{}
	for k, v := range s.data {
		slices.Sort(v)
		at := func(p float64) float64 { return float64(int(v[min(len(v)-1, int(float64(len(v))*p))]*10)) / 10 }
		out[k] = dist{len(v), at(0.5), at(0.95), at(0.99), at(1)}
	}
	return out
}

type test struct {
	url       string
	rtt       time.Duration
	jitter    time.Duration
	measuring atomic.Bool
	ack       sample // gửi lệnh → nhận trả lời, đã gồm mạng giả lập
	seen      sample // server nhận bước đi của người này → người khác thấy
	sent      atomic.Int64
	refused   atomic.Int64 // từ chối đúng luật
	broken    atomic.Int64 // lỗi nội bộ, quá hạn, rớt ngoài ý muốn
	reasons   sync.Map
	refusals  sync.Map
	bytes     atomic.Int64
	chatSent  atomic.Int64
	chatHeard atomic.Int64
	rejoins   sample
	where     sync.Map // tên → bước đi gần nhất đã được server nhận
}

type step struct {
	x, y int
	at   time.Time
}

type stateView struct {
	Name      string         `json:"name"`
	Gold      int            `json:"gold"`
	X         int            `json:"x"`
	Y         int            `json:"y"`
	Inventory map[string]int `json:"inventory"`
	Pets      []struct {
		ID string `json:"id"`
	} `json:"pets"`
	Battle *struct {
		ID   string `json:"id"`
		Turn int    `json:"turn"`
	} `json:"battle"`
}

type frame struct {
	Op        string `json:"op"`
	RequestID string `json:"request_id"`
	Data      struct {
		Message   string          `json:"message"`
		Character json.RawMessage `json:"character"`
		Actors    []struct {
			Name string `json:"name"`
			X    int    `json:"x"`
			Y    int    `json:"y"`
		} `json:"actors"`
	} `json:"data"`
}

type bot struct {
	t     *test
	n     int
	role  role
	name  string
	token string
	id    string
	spawn string
	pet   string

	conn    *websocket.Conn
	replies chan frame
	dead    chan struct{}
	up      chan func()
	seq     int
	state   stateView
	buys    int
	drops   int
	wins    int
}

func (t *test) lag() time.Duration {
	if t.rtt == 0 {
		return 0
	}
	return max(0, t.rtt/2+time.Duration((rand.Float64()-0.5)*float64(t.jitter)))
}

// pipe chạy các việc theo đúng thứ tự, mỗi việc trễ một nửa RTT: giống một chiều của đường truyền.
func (t *test) pipe(done <-chan struct{}) chan func() {
	type item struct {
		at time.Time
		do func()
	}
	in, mid := make(chan func(), 512), make(chan item, 512)
	go func() {
		for {
			select {
			case <-done:
				return
			case f := <-in:
				mid <- item{time.Now().Add(t.lag()), f}
			}
		}
	}()
	go func() {
		for {
			select {
			case <-done:
				return
			case it := <-mid:
				time.Sleep(time.Until(it.at))
				it.do()
			}
		}
	}()
	return in
}

func (b *bot) connect(ctx context.Context) error {
	conn, _, err := websocket.Dial(ctx, b.t.url, nil)
	if err != nil {
		return err
	}
	conn.SetReadLimit(1 << 22)
	b.conn, b.replies, b.dead = conn, make(chan frame, 64), make(chan struct{})
	dead, replies := b.dead, b.replies
	b.up = b.t.pipe(dead)
	down := b.t.pipe(dead)
	go func() {
		defer close(dead)
		for {
			_, raw, err := conn.Read(ctx)
			if err != nil {
				return
			}
			b.t.count(raw)
			if b.role == walker {
				b.t.note(raw, b.name)
			}
			down <- func() { b.t.deliver(raw, replies) }
		}
	}()
	f, err := b.send(ctx, "auth.session", map[string]string{"token": b.token}, "")
	if err != nil {
		return err
	}
	return b.adopt(f)
}

func (t *test) count(raw []byte) {
	if t.measuring.Load() {
		t.bytes.Add(int64(len(raw)))
	}
}

// note ghi lúc server đã nhận bước đi: ngay khi gói về tới máy, trước độ trễ giả lập của chính người đi.
func (t *test) note(raw []byte, me string) {
	if !bytes.Contains(raw, []byte(`"character"`)) {
		return
	}
	var f struct {
		Op   string
		Data struct{ Character struct{ X, Y int } }
	}
	if json.Unmarshal(raw, &f) != nil || f.Op != "state" {
		return
	}
	c := f.Data.Character
	if v, ok := t.where.Load(me); !ok || v.(step).x != c.X || v.(step).y != c.Y {
		t.where.Store(me, step{c.X, c.Y, time.Now()})
	}
}

func (t *test) deliver(raw []byte, replies chan<- frame) {
	var f frame
	if json.Unmarshal(raw, &f) != nil {
		return
	}
	switch f.Op {
	case "presence":
		if !t.measuring.Load() {
			return
		}
		for _, a := range f.Data.Actors {
			if v, ok := t.where.Load(a.Name); ok {
				if s := v.(step); s.x == a.X && s.y == a.Y {
					t.seen.add("thay_nguoi_khac", time.Since(s.at))
				}
			}
		}
	case "chat":
		if t.measuring.Load() {
			t.chatHeard.Add(1)
		}
	case "state":
		replies <- f
	case "ack", "error":
		replies <- f
	}
}

var errGone = errors.New("mất kết nối")

// send gửi một lệnh và chờ đúng trả lời của nó. requestID rỗng = lệnh mới.
func (b *bot) send(ctx context.Context, op string, data any, requestID string) (frame, error) {
	if requestID == "" {
		b.seq++
		requestID = fmt.Sprintf("%s-%d-%d", b.name, time.Now().UnixNano(), b.seq)
	}
	raw, _ := json.Marshal(map[string]any{"op": op, "request_id": requestID, "data": data})
	start := time.Now()
	conn := b.conn
	select {
	case b.up <- func() { _ = conn.Write(ctx, websocket.MessageText, raw) }:
	case <-b.dead:
		return frame{}, errGone
	}
	limit := time.NewTimer(replyLimit)
	defer limit.Stop()
	for {
		select {
		case f := <-b.replies:
			if f.RequestID != requestID {
				continue
			}
			if b.t.measuring.Load() {
				b.t.sent.Add(1)
				b.t.ack.add(op, time.Since(start))
			}
			return f, nil
		case <-b.dead:
			return frame{}, errGone
		case <-limit.C:
			return frame{}, errors.New("quá hạn trả lời")
		}
	}
}

func (b *bot) adopt(f frame) error {
	if f.Op == "error" {
		return errors.New(f.Data.Message)
	}
	b.state = stateView{}
	return json.Unmarshal(f.Data.Character, &b.state)
}

func internalError(msg string) bool {
	return msg == "could not apply action" || msg == "slow down" || strings.HasPrefix(msg, "Không thực hiện được")
}

// do gửi lệnh, cập nhật trạng thái; trả true nếu được. Lệnh bền thỉnh thoảng được gửi lại nguyên văn để thử chống nhân đôi.
func (b *bot) do(ctx context.Context, op string, data any) bool {
	b.seq++
	id := fmt.Sprintf("%s-%d-%d", b.name, time.Now().UnixNano(), b.seq)
	f, err := b.send(ctx, op, data, id)
	if err != nil {
		b.t.fail(err.Error())
		return false
	}
	if f.Op == "error" {
		if internalError(f.Data.Message) {
			b.t.fail(op + ": " + f.Data.Message)
		} else if b.t.measuring.Load() {
			b.t.refused.Add(1)
			tally(&b.t.refusals, op+": "+f.Data.Message)
		}
		return false
	}
	if f.Op == "ack" {
		return true
	}
	if op != "world.move" && rand.IntN(20) == 0 {
		if again, err := b.send(ctx, op, data, id); err == nil && again.Op == "state" {
			f = again
		}
	}
	return b.adopt(f) == nil
}

func (t *test) fail(why string) {
	if !t.measuring.Load() {
		return
	}
	t.broken.Add(1)
	tally(&t.reasons, why)
}

func tally(m *sync.Map, why string) {
	n, _ := m.LoadOrStore(why, new(atomic.Int64))
	n.(*atomic.Int64).Add(1)
}

func tallies(m *sync.Map) map[string]int64 {
	out := map[string]int64{}
	m.Range(func(k, v any) bool { out[k.(string)] = v.(*atomic.Int64).Load(); return true })
	return out
}

func pause(ctx context.Context, d time.Duration) bool {
	select {
	case <-ctx.Done():
		return false
	case <-time.After(d):
		return true
	}
}

// play chơi tới khi ctx đóng hoặc cut báo rớt mạng.
func (b *bot) play(ctx context.Context, cut <-chan struct{}) {
	dir := []string{"left", "right"}[b.n%2]
	for ctx.Err() == nil {
		select {
		case <-cut:
			return
		case <-b.dead:
			b.t.fail(errGone.Error())
			return
		default:
		}
		start := time.Now()
		beat := 250 * time.Millisecond
		if rand.IntN(map[role]int{walker: 48, fighter: 6, trader: 5}[b.role]) == 0 { // khoảng 5 câu mỗi phút
			if b.do(ctx, "chat.send", map[string]string{"channel": "map", "text": "chào từ " + b.name}) && b.t.measuring.Load() {
				b.t.chatSent.Add(1)
			}
		}
		switch b.role {
		case walker:
			x := b.state.X
			if !b.do(ctx, "world.move", map[string]string{"direction": dir}) || b.state.X == x {
				dir = map[string]string{"left": "right", "right": "left"}[dir]
			}
		case fighter:
			beat = 2 * time.Second
			if b.state.Battle == nil {
				b.do(ctx, "world.encounter", map[string]string{"spawn_id": b.spawn})
			} else {
				act := func(choice string) bool {
					return b.do(ctx, "battle.action", map[string]any{"battle_id": b.state.Battle.ID, "turn": b.state.Battle.Turn, "choice": choice})
				}
				if !act("attack") { // bị trói thì không đánh thường được
					act("defend")
				}
				if b.state.Battle == nil {
					b.wins++
				}
			}
		case trader:
			beat = 2 * time.Second
			switch b.seq % 3 {
			case 0:
				if b.do(ctx, "shop.buy", map[string]any{"item_id": "potion", "quantity": 1}) {
					b.buys++
				}
			case 1:
				if b.state.Inventory["potion"] > 10 && b.do(ctx, "item.discard", map[string]any{"item_id": "potion", "quantity": 1}) {
					b.drops++
				}
			default:
				b.do(ctx, "pet.party_set", map[string]any{"pet_ids": []string{b.pet}})
			}
		}
		if !pause(ctx, beat-time.Since(start)) {
			return
		}
	}
}

func main() {
	users := flag.Int("users", 50, "số người chơi")
	profile := flag.String("profile", "mixed", "hot: cùng một map; mixed: 40% đi, 40% đánh, 20% mua bán; battle: ai cũng đánh")
	dur := flag.Duration("for", 2*time.Minute, "thời gian đo, sau 15 giây làm nóng")
	rtt := flag.Duration("rtt", 150*time.Millisecond, "độ trễ mạng khứ hồi giả lập")
	jitter := flag.Duration("jitter", 30*time.Millisecond, "dao động độ trễ")
	drop := flag.Int("reconnect", 0, "số người cứ khoảng 20 giây lại rớt mạng rồi vào lại")
	slow := flag.Int("slow", 0, "số kết nối thêm vào chỉ đứng đó và không đọc tin")
	addr := flag.String("server", "127.0.0.1:8090", "địa chỉ server")
	pid := flag.Int("pid", 0, "pid của server, để đo CPU và RAM")
	logPath := flag.String("log", "", "log của server chạy với GAME_METRICS=1, để lấy thời gian xử lý phía server")
	flag.Parse()

	cfg, err := persistence.ConfigFromEnv()
	if err != nil {
		log.Fatal(err)
	}
	if !strings.HasPrefix(cfg.Database, "phimond_load") {
		log.Fatalf("từ chối chạy trên database %q: tên phải bắt đầu bằng phimond_load", cfg.Database)
	}
	dir := os.Getenv("GAME_DATA_DIR")
	if dir == "" {
		dir = "../../data"
	}
	catalog, err := content.Load(dir)
	if err != nil {
		log.Fatal(err)
	}
	ctx, stop := context.WithCancel(context.Background())
	defer stop()
	db, err := persistence.Open(ctx, cfg)
	if err != nil {
		log.Fatal(err)
	}
	defer db.Close()

	t := &test{url: "ws://" + *addr + "/ws", rtt: *rtt, jitter: *jitter, ack: sample{data: map[string][]float64{}}, seen: sample{data: map[string][]float64{}}, rejoins: sample{data: map[string][]float64{}}}
	bots := seed(ctx, db, character.NewEngine(catalog), t, *users+*slow, *profile)
	idle := bots[*users:]
	bots = bots[:*users]
	for _, b := range idle { // khách chậm: xác thực rồi thôi, không đọc gì nữa
		conn, _, err := websocket.Dial(ctx, t.url, nil)
		if err != nil {
			log.Fatal(err)
		}
		raw, _ := json.Marshal(map[string]any{"op": "auth.session", "request_id": "slow", "data": map[string]string{"token": b.token}})
		_ = conn.Write(ctx, websocket.MessageText, raw)
	}

	run, end := context.WithCancel(ctx)
	var wg sync.WaitGroup
	for i, b := range bots {
		wg.Add(1)
		go func() {
			defer wg.Done()
			pause(run, time.Duration(i)*10*time.Second/time.Duration(len(bots))) // vào dần trong 10 giây
			for first := true; run.Err() == nil; first = false {
				start := time.Now()
				if err := b.connect(ctx); err != nil {
					t.fail("vào game: " + err.Error())
					pause(run, time.Second)
					continue
				}
				if !first && t.measuring.Load() {
					t.rejoins.add("vao_lai", time.Since(start))
				}
				cut := make(chan struct{})
				if i < *drop {
					timer := time.AfterFunc(15*time.Second+time.Duration(rand.IntN(10_000))*time.Millisecond, func() { close(cut) })
					b.play(run, cut)
					timer.Stop()
				} else {
					b.play(run, cut)
				}
				_ = b.conn.CloseNow()
				pause(run, time.Duration(200+rand.IntN(1500))*time.Millisecond)
			}
		}()
	}
	time.Sleep(15 * time.Second)
	cpu0, _ := usage(*pid)
	t.measuring.Store(true)
	start, peak := time.Now(), 0.0
	for time.Since(start) < *dur {
		time.Sleep(min(time.Second, *dur-time.Since(start)))
		if _, mb := usage(*pid); mb > peak {
			peak = mb
		}
	}
	t.measuring.Store(false)
	took := time.Since(start).Seconds()
	cpu1, mem := usage(*pid)
	end()
	wg.Wait()
	time.Sleep(3 * time.Second) // chờ server ghi nốt vị trí

	wins := 0
	for _, b := range bots {
		wins += b.wins
	}
	sent := t.sent.Load()
	out := map[string]any{
		"kich_ban": *profile, "nguoi": *users, "giay": int(took), "rtt_ms": rtt.Milliseconds(), "jitter_ms": jitter.Milliseconds(),
		"lenh": sent, "lenh_moi_nguoi_moi_phut": int(float64(sent) / float64(*users) / took * 60),
		"tu_choi_dung_luat": t.refused.Load(), "loi": t.broken.Load(), "loi_phan_tram": float64(t.broken.Load()) / float64(max(1, sent)) * 100, "ly_do_loi": tallies(&t.reasons), "ly_do_tu_choi": tallies(&t.refusals),
		"tra_loi_ms": t.ack.dists(), "thay_nguoi_khac_ms": t.seen.dists(), "vao_lai_ms": t.rejoins.dists(),
		"chat_gui": t.chatSent.Load(), "chat_nghe": t.chatHeard.Load(), "tran_xong": wins,
		"kB_moi_giay_moi_nguoi":         float64(int(float64(t.bytes.Load())/1024/took/float64(*users)*10)) / 10,
		"server_cpu_phan_tram_mot_nhan": int((cpu1 - cpu0) / took * 100), "server_ram_mb": int(mem), "server_ram_dinh_mb": int(peak),
		"sai_so_sach": audit(ctx, db, bots), "server": serverView(*logPath),
	}
	b, _ := json.MarshalIndent(out, "", " ")
	fmt.Println(string(b))
}

// seed tạo tài khoản và nhân vật đủ sức chơi đúng vai.
func seed(ctx context.Context, db *persistence.Store, e *character.Engine, t *test, n int, profile string) []*bot {
	type spot struct {
		mapID, id string
		x, y      int
	}
	var spots []spot
	add := func(mapID string) {
		for _, s := range e.Data.Maps[mapID].WildSpawns {
			spots = append(spots, spot{mapID, s.ID, s.X, s.Y})
		}
	}
	add(hotMap)
	var ids []string
	for id, m := range e.Data.Maps {
		if id != hotMap && len(m.WildSpawns) >= 8 && len(m.Level) == 2 && m.Level[0] >= 8 && m.Level[1] <= 25 {
			ids = append(ids, id)
		}
	}
	slices.Sort(ids)
	for _, id := range ids {
		add(id)
	}
	shop := e.Data.NPCs["bia_shop"]
	tag := strconv.FormatInt(time.Now().UnixMilli()%1e8, 36)
	bots := make([]*bot, n)
	fights := 0
	for i := range bots {
		b := &bot{t: t, n: i, role: walker, name: fmt.Sprintf("Tải %s%d", tag, i)}
		switch {
		case profile == "battle", profile == "mixed" && i%5 >= 1 && i%5 <= 2, profile == "hot" && i%5 == 1:
			b.role = fighter
		case profile == "mixed" && i%5 == 0:
			b.role = trader
		}
		tok, id, err := db.Register(ctx, fmt.Sprintf("tai_%s_%d", tag, i), "matkhau-thu-tai-1", func(id string) (json.RawMessage, error) {
			c := e.NewCharacter(id, b.name, rand.Uint64())
			p := e.GiveStarter(c, "species_0071", 40)
			p.HP = p.MaxHP
			b.pet = p.ID
			c.Level, c.Gold = 30, startGold
			c.Inventory["potion"] = 50
			c.Quests["first_battle"] = &character.QuestState{Progress: 1, Claimed: true}
			c.MapID, c.X, c.Y = hotMap, 5+i%26, 5+i%3
			switch b.role {
			case fighter:
				if fights >= len(spots) {
					return nil, errors.New("không đủ điểm quái cho từng này người đánh")
				}
				s := spots[fights]
				fights++
				b.spawn, c.MapID, c.X, c.Y = s.id, s.mapID, s.x, s.y
			case trader:
				g := e.Data.Maps[shop.MapID].Grid()
				for _, d := range [][2]int{{0, 1}, {1, 0}, {-1, 0}, {0, -1}} {
					if g.Walkable(shop.X+d[0], shop.Y+d[1]) {
						c.MapID, c.X, c.Y = shop.MapID, shop.X+d[0], shop.Y+d[1]
						break
					}
				}
			}
			return json.Marshal(c)
		})
		if err != nil {
			log.Fatal(err)
		}
		b.token, b.id = tok, id
		bots[i] = b
	}
	return bots
}

// audit đọc thẳng database: vàng, đồ và linh thú phải khớp đúng số lệnh đã được xác nhận.
func audit(ctx context.Context, db *persistence.Store, bots []*bot) []string {
	bad := []string{}
	for _, b := range bots {
		raw, err := db.Read(ctx, b.id)
		var c stateView
		if err != nil || json.Unmarshal(raw, &c) != nil {
			bad = append(bad, b.name+": không đọc được")
			continue
		}
		if len(c.Pets) < 1 || c.Pets[0].ID != b.pet {
			bad = append(bad, b.name+": sai linh thú")
		}
		ids := map[string]bool{}
		for _, p := range c.Pets {
			if ids[p.ID] {
				bad = append(bad, b.name+": linh thú bị nhân đôi")
			}
			ids[p.ID] = true
		}
		if b.role != trader {
			continue
		}
		// Lệnh cuối có thể đã lưu mà chưa kịp nghe trả lời khi dừng, nên cho lệch đúng một lệnh.
		buys := (startGold - c.Gold) / potionCost
		if (startGold-c.Gold)%potionCost != 0 || buys < b.buys || buys > b.buys+1 {
			bad = append(bad, fmt.Sprintf("%s: vàng %d, nhưng xác nhận mua %d lần", b.name, c.Gold, b.buys))
		}
		if d := c.Inventory["potion"] - (50 + b.buys - b.drops); d < -1 || d > 1 {
			bad = append(bad, fmt.Sprintf("%s: lệch %d bình thuốc", b.name, d))
		}
	}
	return bad
}

// usage đọc giây CPU đã dùng và RAM (MB) của một tiến trình trên Linux.
func usage(pid int) (cpu, mb float64) {
	raw, err := os.ReadFile(fmt.Sprintf("/proc/%d/stat", pid))
	if err != nil {
		return 0, 0
	}
	f := strings.Fields(string(raw[strings.LastIndexByte(string(raw), ')')+1:]))
	u, _ := strconv.ParseFloat(f[11], 64)
	s, _ := strconv.ParseFloat(f[12], 64)
	pages, _ := strconv.ParseFloat(f[21], 64)
	return (u + s) / 100, pages * float64(os.Getpagesize()) / (1 << 20)
}

// serverView đọc bản đo gần nhất trong log server: tỉ lệ lệnh xử lý xong trong 50 và 100 ms, theo từng loại.
func serverView(path string) map[string]any {
	raw, err := os.ReadFile(path)
	if err != nil {
		return nil
	}
	i := bytes.LastIndex(raw, []byte(`"game_metrics"`))
	if i < 0 {
		return map[string]any{"luu_y": "chưa có bản đo nào; server ghi 30 giây một lần"}
	}
	from := bytes.LastIndexByte(raw[:i], '\n') + 1
	line, _, _ := bytes.Cut(raw[from:], []byte("\n"))
	var m struct {
		Latencies map[string]struct {
			Count   int     `json:"count"`
			MaxMS   float64 `json:"max_ms"`
			Buckets [12]int `json:"buckets_non_cumulative"`
		} `json:"latencies"`
		Heap       int            `json:"heap_bytes"`
		Goroutines int            `json:"goroutines"`
		Pool       map[string]any `json:"db_pool"`
	}
	if json.Unmarshal(line[bytes.IndexByte(line, '{'):], &m) != nil {
		return nil
	}
	ops := map[string]string{}
	for key, v := range m.Latencies {
		stage, op, _ := strings.Cut(key, "/")
		if stage != "response_ready" && key != "checkpoint/world.move" && key != "checkpoint_age/world.move" {
			continue
		}
		upto := func(n int) (c int) {
			for _, k := range v.Buckets[:n] {
				c += k
			}
			return c
		}
		share := func(c int) float64 { return float64(c) / float64(max(1, v.Count)) * 100 }
		if stage != "response_ready" {
			op = stage
		}
		ops[op] = fmt.Sprintf("n=%d ≤50ms %.2f%% ≤100ms %.2f%% max %.0fms", v.Count, share(upto(5)), share(upto(6)), v.MaxMS)
	}
	return map[string]any{"xu_ly": ops, "heap_mb": m.Heap >> 20, "goroutines": m.Goroutines, "db_cho_lan": m.Pool["WaitCount"], "db_cho_ns": m.Pool["WaitDuration"]}
}
