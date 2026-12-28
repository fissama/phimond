package transport

import (
	"encoding/json"
	"testing"
	"time"

	"phimond/server/internal/character"

	"github.com/coder/websocket"
)

func (p *party) load(pl *player) *character.Character {
	p.t.Helper()
	raw, err := p.srv.readLive(p.t.Context(), pl.id)
	if err != nil {
		p.t.Fatal(err)
	}
	var c character.Character
	if err = json.Unmarshal(raw, &c); err != nil {
		p.t.Fatal(err)
	}
	return &c
}

// hunterAt đăng ký một thợ săn đứng cạnh con quái đầu tiên của map.
func (p *party) hunterAt(name, mapID string) *player {
	p.t.Helper()
	pl := p.register(name, mapID)
	c := hunter(p.t, p.srv.Game, pl.id, mapID)
	c.Name = name
	for i := range c.Pets { // id linh thú phải khác nhau giữa hai người
		c.Pets[i].ID = pl.id + "-pet"
		c.ActivePetID = c.Pets[i].ID
	}
	c.Party = []string{c.ActivePetID}
	p.store.Put(pl.id, c)
	return pl
}

// P06-S02: hai người thật chạm cùng một con quái qua mạng; người thắng rớt mạng giữa trận rồi vào lại.
func TestTwoPlayersOneBeastAndDropMidBattle(t *testing.T) {
	const mapID = "treasure_beach_east_beach"
	p := newParty(t)
	an, binh := p.hunterAt("An", mapID).enter().ready(), p.hunterAt("Bình", mapID).enter().ready()
	see := func(pl *player, what string, ok func(actor) bool) actor {
		t.Helper()
		var got actor
		pl.wait(what, func(w wire) bool {
			for _, a := range w.Data.Actors {
				if ok(a) {
					got = a
					return true
				}
			}
			return false
		})
		return got
	}
	spawn := p.srv.Game.Data.Maps[mapID].WildSpawns[0].ID

	// Gửi cùng lúc: đúng một người vào trận, người kia được báo lý do.
	touch := map[string]string{"spawn_id": spawn}
	ra, rb := an.write("world.encounter", touch), binh.write("world.encounter", touch)
	ea := an.wait("kết quả chạm", func(w wire) bool { return w.RequestID == ra }).Data.Message
	eb := binh.wait("kết quả chạm", func(w wire) bool { return w.RequestID == rb }).Data.Message
	if (ea == "") == (eb == "") {
		t.Fatalf("phải đúng một người giành được: An %q, Bình %q", ea, eb)
	}
	win, lose := an, binh
	if ea != "" {
		win, lose = binh, an
	}
	busy := see(lose, "người thắng đang đánh", func(a actor) bool { return a.Name == win.name && a.Busy })
	if p.load(lose).Battle != nil {
		t.Fatal("người hụt không được vào trận")
	}
	fight := p.load(win).Battle

	// Rớt mạng ngay sau khi ra lệnh, chưa kịp nghe trả lời. Vào lại: vẫn trận đó, và gửi lại lệnh cũ không đánh thêm vòng.
	cmd := map[string]any{"battle_id": fight.ID, "turn": fight.Turn, "choice": "defend"}
	id := win.write("battle.action", cmd)
	win.wait("đã nhận lệnh", func(w wire) bool { return w.RequestID == id })
	_ = win.conn.CloseNow()
	lose.wait("người thắng biến mất", func(w wire) bool { return w.Op == "presence" && len(w.Data.Gone) == 1 })
	after := p.load(win)
	win.enter().ready()
	back := see(lose, "người thắng trở lại", func(a actor) bool { return a.Name == win.name })
	if back.ID != busy.ID {
		t.Fatal("vào lại phải là cùng một người, không phải người mới")
	}
	b, _ := json.Marshal(map[string]any{"op": "battle.action", "request_id": id, "data": cmd})
	_ = win.conn.Write(t.Context(), websocket.MessageText, b)
	if e := win.wait("trả lời lệnh gửi lại", func(w wire) bool { return w.RequestID == id }).Data.Message; e != "" {
		t.Fatal("gửi lại lệnh cũ phải yên lặng:", e)
	}
	now := p.load(win)
	if after.Battle == nil || now.Battle == nil || now.Battle.ID != fight.ID || now.Battle.Turn != after.Battle.Turn {
		t.Fatalf("trận bị đổi khi rớt mạng: trước %+v, sau %+v", after.Battle, now.Battle)
	}

	// Bỏ chạy: con quái về bãi, người hụt lúc nãy đánh được ngay.
	if e := win.ask("battle.action", map[string]any{"battle_id": fight.ID, "turn": now.Battle.Turn, "choice": "flee"}); e != "" {
		t.Fatal(e)
	}
	if e := lose.ask("world.encounter", touch); e != "" {
		t.Fatal("quái phải về bãi sau khi người kia chạy:", e)
	}
}

// Mất sóng không kịp báo: người đó tự biến mất khi hết hạn ping, và vào lại sớm hơn thì không nhân đôi.
func TestSilentDropDisappears(t *testing.T) {
	if testing.Short() {
		t.Skip("chờ hạn ping 10 giây")
	}
	old := pingInterval.Load()
	pingInterval.Store(int64(100 * time.Millisecond))
	t.Cleanup(func() { pingInterval.Store(old) })
	p := newParty(t)
	an := p.register("An", "city_square").enter().ready()
	binh := p.register("Bình", "city_square")
	// Bình nối vào rồi câm lặng: không đọc nữa nên không trả lời ping, như điện thoại vào thang máy.
	conn := binh.dialSilent()
	defer conn.CloseNow()
	an.wait("thấy Bình", func(w wire) bool { return len(w.Data.Actors) == 1 && w.Data.Actors[0].Name == "Bình" })
	start := time.Now()
	for time.Since(start) < 20*time.Second {
		if p.srv.presence.mapOf(binh.id) == "" {
			return
		}
		time.Sleep(100 * time.Millisecond)
	}
	t.Fatal("người mất sóng vẫn đứng trên map")
}
