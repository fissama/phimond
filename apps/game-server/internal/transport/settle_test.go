package transport

import (
	"context"
	"encoding/json"
	"testing"

	"phimond/server/internal/character"
)

// Nhân vật cũ vào bản mới rồi đi ngay: truyện mới, vị trí không còn hợp lệ hay trường save mới không được làm hỏng việc lưu
// vị trí. Trước đây lần lưu đó hỏng mãi, kéo theo mọi lệnh mua bán, đánh trận sau đó.
func TestOldSaveWalksThenSaves(t *testing.T) {
	for name, age := range map[string]func(map[string]any){
		"thiếu nhiệm vụ truyện":          func(m map[string]any) {},
		"map đã bỏ":                      func(m map[string]any) { m["map_id"], m["x"], m["y"] = "map_da_bo", 3.0, 3.0 },
		"thoát game khi đang trong vườn": func(m map[string]any) { m["garden"] = map[string]any{"inside": true} },
		"save chưa có trường mới": func(m map[string]any) {
			for _, k := range []string{"garden", "bag", "party", "eggs", "mastery", "effects"} {
				delete(m, k)
			}
		},
	} {
		t.Run(name, func(t *testing.T) {
			s, _ := liveFixture(t)
			m := &memoryStore{receipts: map[string]bool{}}
			s.Store = m
			c := hunter(t, s.Game, "hero", presenceMap)
			c.Level, c.Quests = 30, map[string]*character.QuestState{"first_battle": {Progress: 1, Claimed: true}}
			c.MapID, c.X, c.Y = "city_square", 16, 6
			raw, _ := json.Marshal(c)
			var save map[string]any
			_ = json.Unmarshal(raw, &save)
			age(save)
			m.raw, _ = json.Marshal(save)

			ctx := context.Background()
			if _, err := s.applyLive(ctx, "hero", move("m1", "right")); err != nil {
				if _, err = s.applyLive(ctx, "hero", move("m2", "down")); err != nil {
					t.Fatal(err)
				}
			}
			if err := s.flushLive(ctx, "hero"); err != nil {
				t.Fatalf("không lưu được vị trí: %v", err)
			}
			if _, err := s.applyLive(ctx, "hero", envelope{Op: "pet.party_set", RequestID: "p", Data: json.RawMessage(`{"pet_ids":["` + c.ActivePetID + `"]}`)}); err != nil {
				t.Fatalf("lệnh bền sau khi đi phải chạy được: %v", err)
			}
			got := loadCharacter(t, m.raw)
			if got.Quests["p17_0_whistle"] == nil {
				t.Fatal("nhân vật cũ phải nhận truyện ngay khi vào")
			}
			// Đã yên chỗ thì nạp lại không ghi thêm lần nào.
			rev := got.Revision
			s.live = map[string]*liveCharacter{}
			if _, err := s.readLive(ctx, "hero"); err != nil || loadCharacter(t, m.raw).Revision != rev {
				t.Fatal("nạp lại không được ghi thừa", err)
			}
		})
	}
}
