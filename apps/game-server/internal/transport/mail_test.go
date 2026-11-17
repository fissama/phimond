package transport

import (
	"context"
	"encoding/json"
	"phimond/server/internal/character"
	"phimond/server/internal/content"
	"phimond/server/internal/mail"
	"strings"
	"testing"
	"time"
)

func claimCmd(req, id string) envelope {
	return envelope{Op: "mail.claim", RequestID: req, Data: json.RawMessage(`{"mail_id":"` + id + `"}`)}
}

// Gửi lại cùng request_id sau khi mất ack (commit đã xong) không nhận thư lần hai.
func TestMailClaimRetryAfterLostAckDoesNotDuplicate(t *testing.T) {
	s, db := liveFixture(t)
	ctx := context.Background()
	if err := db.InsertMail(ctx, mail.Draft{ID: "g1", CharacterID: "hero", Kind: mail.KindAdmin, SourceKey: "admin:g1", Title: "Quà", MustDeliver: true,
		Attach: mail.Attachments{Items: map[string]int{"potion": 4}, Crystals: 7}}); err != nil {
		t.Fatal(err)
	}
	db.uncertainAction = true
	if _, err := s.applyLive(ctx, "hero", claimCmd("claim1", "g1")); err == nil {
		t.Fatal("expected uncertain outcome")
	}
	raw, err := s.applyLive(ctx, "hero", claimCmd("claim1", "g1"))
	if err != nil {
		t.Fatal(err)
	}
	c := loadCharacter(t, raw)
	if c.Inventory["potion"] != 5+4 || c.Crystals != 7 {
		t.Fatalf("sau retry: potion=%d crystals=%d", c.Inventory["potion"], c.Crystals)
	}
	// Một request khác cho cùng thư bị từ chối.
	if _, err := s.applyLive(ctx, "hero", claimCmd("claim2", "g1")); err == nil {
		t.Fatal("thư đã nhận phải bị từ chối")
	}
	rows, _ := db.ListMail(ctx, "hero", 5)
	if len(rows) != 1 || rows[0].ClaimedAt == nil {
		t.Fatal("thư phải ở trạng thái đã nhận")
	}
}

// Lệnh nhận thư bị rollback (DB lỗi) không đánh dấu thư đã nhận.
func TestMailClaimRollbackKeepsMail(t *testing.T) {
	s, db := liveFixture(t)
	ctx := context.Background()
	db.InsertMail(ctx, mail.Draft{ID: "g2", CharacterID: "hero", Kind: mail.KindAdmin, SourceKey: "admin:g2", Title: "Quà", MustDeliver: true, Attach: mail.Attachments{Crystals: 3}})
	db.failAction = true
	if _, err := s.applyLive(ctx, "hero", claimCmd("c", "g2")); err == nil {
		t.Fatal("expected failure")
	}
	rows, _ := db.ListMail(ctx, "hero", 5)
	if len(rows) != 1 || rows[0].ClaimedAt != nil {
		t.Fatal("thư phải còn chưa nhận")
	}
}

// Quà event gửi đúng một lần dù mở phiên nhiều lần; ngoài cửa sổ không gửi.
func TestEventMailDeliveredOnce(t *testing.T) {
	s, db := liveFixture(t)
	ctx := context.Background()
	now := time.Now()
	s.Game.Data.Events = map[string]content.Event{
		"open":   {Start: now.Add(-time.Hour), End: now.Add(time.Hour), Title: "Quà mở", Crystals: 5},
		"closed": {Start: now.Add(-2 * time.Hour), End: now.Add(-time.Hour), Title: "Hết hạn", Crystals: 5},
	}
	raw, _ := s.readLive(ctx, "hero")
	s.deliverEvents(ctx, "hero", raw)
	s.deliverEvents(ctx, "hero", raw)
	rows, _ := db.ListMail(ctx, "hero", 5)
	if len(rows) != 1 || rows[0].SourceKey != "event:open" {
		t.Fatalf("cần đúng một thư event: %+v", rows)
	}
}

// Lệnh hệ thống "sys.*" (dừng/chạy đồng hồ chia EXP) không được nhận từ client.
func TestClientCannotSendSystemOps(t *testing.T) {
	s, _ := liveFixture(t)
	c := s.NewLocalConn()
	c.id, c.authed = "hero", true
	out, closed := c.Handle(context.Background(), []byte(`{"op":"sys.effects_pause","request_id":"x","data":{}}`))
	if closed || !strings.Contains(string(out), "invalid message envelope") {
		t.Fatalf("sys op phải bị từ chối: %s", out)
	}
}

// Đồng hồ hiệu ứng dừng/chạy qua systemOp (lệnh bền riêng), bỏ qua khi không có hiệu ứng.
func TestSystemOpPausesEffects(t *testing.T) {
	s, db := liveFixture(t)
	ctx := context.Background()
	saves := len(db.receipts)
	s.systemOp(ctx, "hero", "sys.effects_pause")
	if len(db.receipts) != saves {
		t.Fatal("không có hiệu ứng thì không ghi DB")
	}
	var c character.Character
	json.Unmarshal(db.raw, &c)
	c.Effects = []character.TimedEffect{{Kind: character.EffectExpShare, RemainingMS: 600_000, RunningSinceMS: time.Now().UnixMilli() - 60_000}}
	db.raw, _ = json.Marshal(&c)
	s = New(db, s.Game) // phiên mới đọc lại từ DB
	s.systemOp(ctx, "hero", "sys.effects_pause")
	c = character.Character{}
	json.Unmarshal(db.raw, &c)
	if len(c.Effects) != 1 || c.Effects[0].RunningSinceMS != 0 || c.Effects[0].RemainingMS > 540_000+1000 {
		t.Fatalf("pause phải dừng đồng hồ: %+v", c.Effects)
	}
}
