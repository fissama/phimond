package transport

import (
	"context"
	"encoding/json"
	"fmt"
	"net/http/httptest"
	"strings"
	"sync"
	"sync/atomic"
	"testing"
	"time"

	"phimond/server/internal/character"

	"github.com/coder/websocket"
)

func hunter(t *testing.T, e *character.Engine, id, mapID string) *character.Character {
	t.Helper()
	c := e.NewCharacter(id, id, uint64(len(id)*31+7))
	p := e.GiveStarter(c, "species_0071", 10)
	p.HP = p.MaxHP
	c.Quests["first_battle"] = &character.QuestState{Progress: 1, Claimed: true}
	s := e.Data.Maps[mapID].WildSpawns[0]
	c.Level, c.MapID, c.X, c.Y = 10, mapID, s.X, s.Y
	return c
}

func act(e *character.Engine, c *character.Character, op string, data any) error {
	raw, _ := json.Marshal(data)
	_, err := e.Apply(c, op, raw)
	return err
}

// 100 người cùng chạm một con: đúng một người được, 99 người còn lại bị từ chối với mã beast_taken.
func TestSharedSpawnGoesToExactlyOnePlayer(t *testing.T) {
	s, _ := liveFixture(t)
	e := s.Game
	now := time.UnixMilli(5_000_000)
	e.Now = func() time.Time { return now }
	const mapID = "treasure_beach_east_beach"
	sp := e.Data.Maps[mapID].WildSpawns[0]
	var won, taken atomic.Int32
	var wg sync.WaitGroup
	chars := make([]*character.Character, 100)
	for i := range chars {
		chars[i] = hunter(t, e, fmt.Sprintf("p%d", i), mapID)
		wg.Add(1)
		go func(c *character.Character) {
			defer wg.Done()
			if err := act(e, c, "world.encounter", map[string]any{"spawn_id": sp.ID}); err == nil {
				won.Add(1)
			} else if errorCode(err) == "beast_taken" {
				taken.Add(1)
			}
		}(chars[i])
	}
	wg.Wait()
	if won.Load() != 1 || taken.Load() != 99 {
		t.Fatalf("%d người giành được, %d bị báo đã giành; cần 1 và 99", won.Load(), taken.Load())
	}
	// Người thứ ba nhìn thấy quái ẩn đúng 10 giây kể từ lúc chạm, dù trận chưa xong.
	c := hunter(t, e, "late", mapID)
	if h, _ := e.SpawnHiddenView(c); h[sp.ID] != now.UnixMilli()+10_000 {
		t.Fatalf("ẩn tới %d, cần chạm + 10 giây", h[sp.ID])
	}
	now = now.Add(10 * time.Second)
	if err := act(e, c, "world.encounter", map[string]any{"spawn_id": sp.ID}); err != nil {
		t.Fatalf("sau 10 giây quái phải đánh được: %v", err)
	}
}

// Bỏ chạy: quái về bãi ngay cho người khác, người vừa chạy phải chờ. Người mới có quái riêng.
func TestFleeReturnsSpawnAndNewbieIsPrivate(t *testing.T) {
	s, _ := liveFixture(t)
	e := s.Game
	const mapID = "treasure_beach_east_beach"
	sp := e.Data.Maps[mapID].WildSpawns[0]
	enc := map[string]any{"spawn_id": sp.ID}
	a, b := hunter(t, e, "a", mapID), hunter(t, e, "b", mapID)
	if err := act(e, a, "world.encounter", enc); err != nil {
		t.Fatal(err)
	}
	if err := act(e, a, "battle.action", map[string]any{"battle_id": a.Battle.ID, "turn": 1, "choice": "flee"}); err != nil {
		t.Fatal(err)
	}
	if err := act(e, a, "world.encounter", enc); err == nil {
		t.Fatal("người vừa bỏ chạy không được chạm lại ngay")
	}
	if err := act(e, b, "world.encounter", enc); err != nil {
		t.Fatalf("quái phải về bãi ngay sau khi có người bỏ chạy: %v", err)
	}
	forest := "emerald_forest_main_woods"
	f := e.Data.Maps[forest].WildSpawns[0]
	s.field.Claim(forest, f.ID, "someone", "x", 0, time.Now().UnixMilli()+60_000)
	n := hunter(t, e, "newbie", forest)
	n.Level, n.Quests = 1, map[string]*character.QuestState{}
	if err := act(e, n, "world.encounter", map[string]any{"spawn_id": f.ID}); err != nil {
		t.Fatalf("người mới phải có quái riêng: %v", err)
	}
	n.Battle, n.Level = nil, 6
	if e.SharesField(n) != true {
		t.Fatal("bỏ ngỏ nhiệm vụ đầu không được giữ bãi riêng mãi")
	}
}

// Lưu trận thất bại thì quái được trả lại bãi.
func TestFailedEncounterSaveReleasesSpawn(t *testing.T) {
	s, m := liveFixture(t)
	const mapID = "treasure_beach_east_beach"
	c := hunter(t, s.Game, "hero", mapID)
	m.raw, _ = json.Marshal(c)
	m.failAction = true
	raw, _ := json.Marshal(map[string]any{"spawn_id": s.Game.Data.Maps[mapID].WildSpawns[0].ID})
	if _, err := s.applyLive(context.Background(), "hero", envelope{Op: "world.encounter", RequestID: "r1", Data: raw}); err == nil {
		t.Fatal("phải lỗi lưu")
	}
	if h, _ := s.field.Hidden(mapID, time.Now().UnixMilli()); len(h) != 0 {
		t.Fatalf("quái bị ẩn oan: %v", h)
	}
}

// Người đứng cùng map nhận tin ngay khi quái bị người khác giành, không cần gửi lệnh nào.
func TestFieldPushReachesIdlePlayer(t *testing.T) {
	s, m := liveFixture(t)
	const mapID = "treasure_beach_east_beach"
	m.raw, _ = json.Marshal(hunter(t, s.Game, "hero", mapID))
	server := httptest.NewServer(s.Handler())
	defer server.Close()
	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()
	conn, _, err := websocket.Dial(ctx, "ws"+strings.TrimPrefix(server.URL, "http")+"/ws", nil)
	if err != nil {
		t.Fatal(err)
	}
	defer conn.CloseNow()
	conn.SetReadLimit(1 << 22)
	raw, _ := json.Marshal(map[string]any{"op": "auth.session", "request_id": "auth", "data": map[string]string{"token": strings.Repeat("a", 64)}})
	if err = conn.Write(ctx, websocket.MessageText, raw); err != nil {
		t.Fatal(err)
	}
	if _, _, err = conn.Read(ctx); err != nil {
		t.Fatal(err)
	}
	spawn := s.Game.Data.Maps[mapID].WildSpawns[3].ID
	now := time.Now().UnixMilli()
	s.field.Claim("desert_entrance", "elsewhere", "other", "b0", now, now+10_000) // map khác: không được báo
	s.field.Claim(mapID, spawn, "other", "b1", now, now+10_000)
	for {
		_, raw, err := conn.Read(ctx)
		if err != nil {
			t.Fatal(err)
		}
		var msg struct {
			Op   string
			Data struct {
				MapID  string           `json:"map_id"`
				Hidden map[string]int64 `json:"spawn_hidden"`
			}
		}
		_ = json.Unmarshal(raw, &msg)
		if msg.Op == "field" && msg.Data.Hidden[spawn] != 0 {
			if msg.Data.MapID != mapID || len(msg.Data.Hidden) != 1 {
				t.Fatalf("tin sai: %s", raw)
			}
			return
		}
	}
}
