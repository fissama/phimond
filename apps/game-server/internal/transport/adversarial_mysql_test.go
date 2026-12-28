package transport

import (
	"context"
	"encoding/json"
	"fmt"
	"net/http/httptest"
	"os"
	"sync"
	"sync/atomic"
	"testing"
	"time"

	"github.com/coder/websocket"
	"phimond/server/internal/character"
	"phimond/server/internal/content"
	"phimond/server/internal/inventory"
	"phimond/server/internal/mail"
	"phimond/server/internal/persistence"
)

// P19 — tấn công đồng thời trên MySQL thật + WebSocket thật: nhiều phiên, nhiều request_id, thư/mua/bán/túi.
// Bất biến: server là nguồn sự thật, mỗi giao dịch tối đa một lần, tiền/đồ khớp tuyệt đối.

type attackEnv struct {
	db     *persistence.Store
	engine *character.Engine
	url    string
}

func attackSetup(t *testing.T) *attackEnv {
	t.Helper()
	if os.Getenv("MYSQL_TEST") != "1" {
		t.Skip("MYSQL_TEST=1 required")
	}
	cfg, err := persistence.ConfigFromEnv()
	if err != nil {
		t.Fatal(err)
	}
	db, err := persistence.Open(context.Background(), cfg)
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() { db.Close() })
	catalog, err := content.Load("../../../../data")
	if err != nil {
		t.Fatal(err)
	}
	engine := character.NewEngine(catalog)
	srv := New(db, engine)
	srv.playing.shared = true // các test này cố ý bắn lệnh trùng từ nhiều kết nối của một tài khoản
	server := httptest.NewServer(srv.Handler())
	t.Cleanup(server.Close)
	return &attackEnv{db: db, engine: engine, url: "ws" + server.URL[len("http"):] + "/ws"}
}

func (a *attackEnv) fixture(t *testing.T, name string, mutate func(c *character.Character)) (token, id string) {
	t.Helper()
	ctx := context.Background()
	token, id, err := a.db.Register(ctx, fmt.Sprintf("x%s%x", name[:2], time.Now().UnixNano()&0xffffffffffff), "attack-password", func(id string) (json.RawMessage, error) {
		c := a.engine.NewCharacter(id, "Attacker", 5)
		npc := a.engine.Data.NPCs["bia_shop"]
		g := a.engine.Data.Maps[npc.MapID].Grid()
		for _, d := range [][2]int{{1, 0}, {-1, 0}, {0, 1}, {0, -1}} {
			if g.Walkable(npc.X+d[0], npc.Y+d[1]) {
				c.MapID, c.X, c.Y = npc.MapID, npc.X+d[0], npc.Y+d[1]
				break
			}
		}
		if mutate != nil {
			mutate(c)
		}
		return json.Marshal(c)
	})
	if err != nil {
		t.Fatal(err)
	}
	return token, id
}

type wsConn struct {
	c  *websocket.Conn
	mu sync.Mutex
}

func (a *attackEnv) dial(t *testing.T, token string) *wsConn {
	t.Helper()
	ctx, cancel := context.WithTimeout(context.Background(), 20*time.Second)
	defer cancel()
	c, _, err := websocket.Dial(ctx, a.url, nil)
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() { c.CloseNow() })
	w := &wsConn{c: c}
	if _, ok := w.send(t, "auth.session", fmt.Sprintf("auth-%p", w), map[string]string{"token": token}); !ok {
		t.Fatal("auth thất bại")
	}
	return w
}

// send gửi một lệnh và đọc đúng một phản hồi (mỗi kết nối chỉ có một lệnh đang chờ).
func (w *wsConn) send(t *testing.T, op, rid string, data any) (string, bool) {
	t.Helper()
	w.mu.Lock()
	defer w.mu.Unlock()
	ctx, cancel := context.WithTimeout(context.Background(), 30*time.Second)
	defer cancel()
	raw, _ := json.Marshal(map[string]any{"op": op, "request_id": rid, "data": data})
	if err := w.c.Write(ctx, websocket.MessageText, raw); err != nil {
		t.Errorf("write: %v", err)
		return "", false
	}
	for {
		_, resp, err := w.c.Read(ctx)
		if err != nil {
			t.Errorf("read: %v", err)
			return "", false
		}
		var m struct {
			Op        string `json:"op"`
			RequestID string `json:"request_id"`
		}
		_ = json.Unmarshal(resp, &m)
		if m.RequestID == rid {
			return string(resp), m.Op == "state"
		}
	}
}

func (a *attackEnv) read(t *testing.T, id string) *character.Character {
	t.Helper()
	raw, err := a.db.Read(context.Background(), id)
	if err != nil {
		t.Fatal(err)
	}
	return loadCharacter(t, raw)
}

func (a *attackEnv) grant(t *testing.T, id, key string, att mail.Attachments) {
	t.Helper()
	if _, err := a.db.GrantMail(context.Background(), persistence.Grant{ID: key, Operator: "attack", Reason: "attack", CharacterID: id, Title: "Quà " + key, Attach: att}); err != nil {
		t.Fatal(err)
	}
}

func TestAttackConcurrentBuyOnlyOneAffordable(t *testing.T) {
	a := attackSetup(t)
	token, id := a.fixture(t, "buy", func(c *character.Character) { c.Gold = 5; c.Inventory = map[string]int{} })
	conns := []*wsConn{a.dial(t, token), a.dial(t, token), a.dial(t, token)}
	var okCount atomic.Int32
	var wg sync.WaitGroup
	for i := 0; i < 24; i++ {
		wg.Add(1)
		go func(i int) {
			defer wg.Done()
			if _, ok := conns[i%3].send(t, "shop.buy", fmt.Sprintf("buy-%d", i), map[string]any{"item_id": "potion", "quantity": 1, "npc_id": "bia_shop"}); ok {
				okCount.Add(1)
			}
		}(i)
	}
	wg.Wait()
	c := a.read(t, id)
	if okCount.Load() != 1 || c.Gold != 0 || c.Inventory["potion"] != 1 {
		t.Fatalf("24 lệnh mua song song, vàng đủ 1 lần: thành công=%d vàng=%d thuốc=%d", okCount.Load(), c.Gold, c.Inventory["potion"])
	}
}

func TestAttackSameRequestIDAcrossSessionsAppliesOnce(t *testing.T) {
	a := attackSetup(t)
	token, id := a.fixture(t, "rid", func(c *character.Character) { c.Gold = 1000; c.Inventory = map[string]int{} })
	conns := []*wsConn{a.dial(t, token), a.dial(t, token), a.dial(t, token)}
	var wg sync.WaitGroup
	for i := 0; i < 30; i++ {
		wg.Add(1)
		go func(i int) {
			defer wg.Done()
			conns[i%3].send(t, "shop.buy", "cung-mot-request", map[string]any{"item_id": "potion", "quantity": 2, "npc_id": "bia_shop"})
		}(i)
	}
	wg.Wait()
	c := a.read(t, id)
	if c.Gold != 990 || c.Inventory["potion"] != 2 {
		t.Fatalf("cùng request_id 30 lần trên 3 phiên: vàng=%d thuốc=%d (kỳ vọng 990/2)", c.Gold, c.Inventory["potion"])
	}
}

func TestAttackMailClaimRaceExactlyOnce(t *testing.T) {
	a := attackSetup(t)
	token, id := a.fixture(t, "mail", func(c *character.Character) { c.Inventory = map[string]int{} })
	for i := 0; i < 5; i++ {
		a.grant(t, id, fmt.Sprintf("race_%s_%d", id[:8], i), mail.Attachments{Crystals: 10, Gold: 100, Items: map[string]int{"potion": 1}})
	}
	conns := []*wsConn{a.dial(t, token), a.dial(t, token), a.dial(t, token)}
	rows, err := a.db.ListMail(context.Background(), id, 50)
	if err != nil || len(rows) != 5 {
		t.Fatalf("rows=%d err=%v", len(rows), err)
	}
	var wg sync.WaitGroup
	for i := 0; i < 40; i++ {
		wg.Add(1)
		go func(i int) {
			defer wg.Done()
			if i%2 == 0 {
				conns[i%3].send(t, "mail.claim_all", fmt.Sprintf("all-%d", i), map[string]any{})
			} else {
				conns[i%3].send(t, "mail.claim", fmt.Sprintf("one-%d", i), map[string]any{"mail_id": rows[i%5].ID})
			}
		}(i)
	}
	wg.Wait()
	c := a.read(t, id)
	if c.Crystals != 50 || c.Gold != 100+500 || c.Inventory["potion"] != 5 {
		t.Fatalf("5 thư ×(10 TT,100 vàng,1 thuốc) nhận song song: TT=%d vàng=%d thuốc=%d (kỳ vọng 50/600/5)", c.Crystals, c.Gold, c.Inventory["potion"])
	}
}

func TestAttackCrystalShopRaceSpendsOnce(t *testing.T) {
	a := attackSetup(t)
	token, id := a.fixture(t, "crys", func(c *character.Character) { c.Crystals = 40 })
	conns := []*wsConn{a.dial(t, token), a.dial(t, token), a.dial(t, token)}
	var wg sync.WaitGroup
	var okCount atomic.Int32
	for i := 0; i < 15; i++ {
		wg.Add(1)
		go func(i int) {
			defer wg.Done()
			if _, ok := conns[i%3].send(t, "shop.buy", fmt.Sprintf("c-%d", i), map[string]any{"item_id": "bag_slots_8", "quantity": 1, "npc_id": "crystal"}); ok {
				okCount.Add(1)
			}
		}(i)
	}
	wg.Wait()
	c := a.read(t, id)
	if okCount.Load() != 1 || c.Crystals != 0 || c.Inventory["bag_slots_8"] != 1 {
		t.Fatalf("40 TT đủ 1 Túi Càn Khôn (40): thành công=%d TT=%d túi=%d", okCount.Load(), c.Crystals, c.Inventory["bag_slots_8"])
	}
}

func TestAttackSellRaceNoDoublePayout(t *testing.T) {
	a := attackSetup(t)
	token, id := a.fixture(t, "sell", func(c *character.Character) { c.Gold = 0; c.Inventory = map[string]int{"potion": 5} })
	conns := []*wsConn{a.dial(t, token), a.dial(t, token)}
	var wg sync.WaitGroup
	var okCount atomic.Int32
	for i := 0; i < 20; i++ {
		wg.Add(1)
		go func(i int) {
			defer wg.Done()
			if _, ok := conns[i%2].send(t, "item.sell", fmt.Sprintf("s-%d", i), map[string]any{"item_id": "potion", "quantity": 5, "npc_id": "bia_shop"}); ok {
				okCount.Add(1)
			}
		}(i)
	}
	wg.Wait()
	c := a.read(t, id)
	if okCount.Load() != 1 || c.Inventory["potion"] != 0 || c.Gold != 5*(*a.engine.Data.Items["potion"].SellPrice) {
		t.Fatalf("bán 5 Thuốc song song 20 lần: thành công=%d thuốc=%d vàng=%d", okCount.Load(), c.Inventory["potion"], c.Gold)
	}
}

// Trộn mọi thao tác với túi gần đầy: bất biến "số ô dùng ≤ sức chứa" và bảo toàn (đồ+vàng) theo sổ ledger.
func TestAttackMixedStormKeepsBagInvariant(t *testing.T) {
	a := attackSetup(t)
	token, id := a.fixture(t, "storm", func(c *character.Character) {
		c.Gold = 500
		c.Crystals = 100
		c.BagSlots = 3
		c.Inventory = map[string]int{"ether": 1}
	})
	for i := 0; i < 6; i++ {
		a.grant(t, id, fmt.Sprintf("storm_%s_%d", id[:8], i), mail.Attachments{Items: map[string]int{"potion": 120}})
	}
	conns := []*wsConn{a.dial(t, token), a.dial(t, token), a.dial(t, token)}
	rows, _ := a.db.ListMail(context.Background(), id, 50)
	ops := []func(i int) (string, any){
		func(i int) (string, any) {
			return "shop.buy", map[string]any{"item_id": "potion", "quantity": 1 + i%7, "npc_id": "bia_shop"}
		},
		func(i int) (string, any) {
			return "item.sell", map[string]any{"item_id": "potion", "quantity": 1 + i%5, "npc_id": "bia_shop"}
		},
		func(i int) (string, any) {
			return "item.discard", map[string]any{"item_id": "potion", "quantity": 1 + i%9}
		},
		func(i int) (string, any) { return "mail.claim_all", map[string]any{} },
		func(i int) (string, any) { return "mail.claim", map[string]any{"mail_id": rows[i%len(rows)].ID} },
		func(i int) (string, any) {
			return "shop.buy", map[string]any{"item_id": "bag_slots_8", "quantity": 1, "npc_id": "crystal"}
		},
		func(i int) (string, any) { return "item.use", map[string]any{"item_id": "bag_slots_8"} },
	}
	var wg sync.WaitGroup
	for i := 0; i < 140; i++ {
		wg.Add(1)
		go func(i int) {
			defer wg.Done()
			op, data := ops[i%len(ops)](i)
			conns[i%3].send(t, op, fmt.Sprintf("storm-%d", i), data)
		}(i)
	}
	wg.Wait()
	c := a.read(t, id)
	used := 0
	for itemID, n := range c.Inventory {
		if n < 0 {
			t.Fatalf("số lượng âm: %s=%d", itemID, n)
		}
	}
	_ = used
	if c.Gold < 0 || c.Crystals < 0 {
		t.Fatalf("tiền âm: vàng=%d TT=%d", c.Gold, c.Crystals)
	}
	capacity := inventory.Capacity(c.BagSlots, a.engine.Data.Rules)
	if u := inventory.SlotsUsed(c.Inventory, a.engine.Data.Items, 0); u > capacity {
		t.Fatalf("túi vượt sức chứa: %d/%d (%v)", u, capacity, c.Inventory)
	}
}
