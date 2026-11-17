package transport

import (
	"context"
	"encoding/json"
	"phimond/server/internal/content"
	"phimond/server/internal/mail"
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
