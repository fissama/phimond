package transport

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"testing"

	"phimond/server/internal/character"
	"phimond/server/internal/content"
)

// battleFixture: nhân vật đang trong trận 1 pet vs 1 quái ở Bìa Rừng, kho dữ liệu trong bộ nhớ (P02-S01 A5/A6/A8).
func battleFixture(t *testing.T) (*Server, *memoryStore, *character.Character) {
	t.Helper()
	catalog, err := content.Load("../../../../data")
	if err != nil {
		t.Fatal(err)
	}
	catalog.Rules.EncounterWeights = []int{1}
	e := character.NewEngine(catalog)
	c := e.NewCharacter("hero", "Hero", 5)
	e.GiveStarter(c, "species_0071", 3)
	m := catalog.Maps["emerald_forest_main_woods"]
	c.MapID, c.X, c.Y = m.ID, m.SpawnDefault.X, m.SpawnDefault.Y
	if _, err := e.Apply(c, "world.encounter", json.RawMessage(`{}`)); err != nil || c.Battle == nil {
		t.Fatal("không vào được trận", err)
	}
	raw, _ := json.Marshal(c)
	db := &memoryStore{raw: raw, receipts: map[string]bool{}}
	return New(db, e), db, c
}

func battleCmd(id string, c *character.Character, turn int, choice string) envelope {
	data := fmt.Sprintf(`{"battle_id":%q,"turn":%d,"choice":%q}`, c.Battle.ID, turn, choice)
	return envelope{Op: "battle.action", RequestID: id, Data: json.RawMessage(data)}
}

// A5: gửi lại cùng request_id (mất ack) không chạy thêm vòng, không trừ Phù lần hai.
func TestBattleActionRetrySameRequestDoesNotReplay(t *testing.T) {
	s, _, c := battleFixture(t)
	ctx := context.Background()
	seals := c.Inventory["capture_seal"]
	cmd := battleCmd("cap-1", c, 1, "capture")
	raw, err := s.applyLive(ctx, "hero", cmd)
	if err != nil {
		t.Fatal(err)
	}
	after := loadCharacter(t, raw)
	if after.Inventory["capture_seal"] != seals-1 {
		t.Fatalf("phải tiêu đúng 1 Phù: %d → %d", seals, after.Inventory["capture_seal"])
	}
	raw, err = s.applyLive(ctx, "hero", cmd)
	if err != nil {
		t.Fatal("gửi lại phải trả kết quả cũ, không lỗi:", err)
	}
	again := loadCharacter(t, raw)
	if again.Inventory["capture_seal"] != seals-1 || again.Revision != after.Revision {
		t.Fatal("gửi lại cùng request_id đã chạy thêm một vòng")
	}
}

// A6: hai lệnh khác request_id cho cùng lượt → lệnh sau bị từ chối với mã turn_stale, câu tiếng Việt.
func TestBattleActionStaleTurnHasCode(t *testing.T) {
	s, _, c := battleFixture(t)
	ctx := context.Background()
	if _, err := s.applyLive(ctx, "hero", battleCmd("a", c, 1, "defend")); err != nil {
		t.Fatal(err)
	}
	_, err := s.applyLive(ctx, "hero", battleCmd("b", c, 1, "attack"))
	if err == nil {
		t.Fatal("lệnh lượt cũ phải bị từ chối")
	}
	var de *domainError
	if !errors.As(err, &de) || errorCode(de.error) != "turn_stale" {
		t.Fatalf("mã lỗi phải là turn_stale: %v", err)
	}
	d := errorData(de.Error(), errorCode(de.error))
	if d["code"] != "turn_stale" || d["message"] == "" || d["message"] == "battle or turn is stale" {
		t.Fatalf("khung lỗi thiếu mã/câu tiếng Việt: %v", d)
	}
	// Lỗi không có mã thì khung giữ nguyên dạng cũ (chỉ message).
	if _, ok := errorData("x", "")["code"]; ok {
		t.Fatal("không có mã thì không thêm trường code")
	}
}

// A8: vòng kết thúc trận (Chạy) đã ghi rồi mới mất ack; gửi lại không tạo trận/thưởng lần hai, nhân vật đã ra khỏi trận.
func TestBattleFinishRetryAfterLostAck(t *testing.T) {
	s, _, c := battleFixture(t)
	ctx := context.Background()
	cmd := battleCmd("flee-1", c, 1, "flee")
	raw, err := s.applyLive(ctx, "hero", cmd)
	if err != nil {
		t.Fatal(err)
	}
	done := loadCharacter(t, raw)
	if done.Battle != nil {
		t.Fatal("Chạy phải kết thúc trận")
	}
	raw, err = s.applyLive(ctx, "hero", cmd)
	if err != nil {
		t.Fatal(err)
	}
	if again := loadCharacter(t, raw); again.Battle != nil || len(again.History) != len(done.History) || again.Gold != done.Gold {
		t.Fatal("gửi lại lệnh kết thúc đã ghi thêm lịch sử/thưởng")
	}
}
