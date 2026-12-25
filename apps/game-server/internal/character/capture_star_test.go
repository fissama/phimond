package character

import (
	"encoding/json"
	"slices"
	"strings"
	"testing"
)

// Owner 2026-12-25: ngoài hoang chỉ bắt được 1★, từ 2★ trở lên phải dung hợp. Quái gác 4★/5★ cũng vậy.
func TestOnlyOneStarCanBeCaptured(t *testing.T) {
	e := engine(t)
	if e.Data.Rules.CaptureMaxStar != 1 {
		t.Fatalf("capture_max_star = %d", e.Data.Rules.CaptureMaxStar)
	}
	c := e1Char(t, e, "cap", 7)
	foe := startFight(t, e, c, speciesOf(e, 1, ""))
	c.Inventory["capture_seal"], c.Inventory["seal_two_star"], c.Inventory["seal_spirit"] = 9, 9, 9
	if len(e.captureView(c)[foe.ID]) != 3 {
		t.Fatalf("1★ phải bắt được bằng cả ba loại phù: %v", e.captureView(c))
	}
	for star := 2; star <= 5; star++ {
		id := speciesOf(e, star, "")
		foe.SpeciesID, foe.Pet.SpeciesID, foe.Pet.Star = id, id, star
		if len(e.captureView(c)) != 0 || e.CaptureChance(foe.Pet, 1, 100, 200) != 0 {
			t.Fatalf("%d★ vẫn có tỉ lệ bắt", star)
		}
		for _, seal := range []string{"capture_seal", "seal_two_star", "seal_spirit"} {
			before := snapshotInv(c)
			err := act(e, c, "capture", map[string]any{"item_id": seal, "target_id": foe.ID})
			if err == nil || !strings.Contains(err.Error(), "phải dung hợp") || snapshotInv(c) != before {
				t.Fatalf("%s với %d★: %v", seal, star, err)
			}
		}
	}
	for id, s := range e.Data.Shops {
		for _, en := range s.Stock {
			if en.Item == "seal_two_star" || en.Item == "seal_spirit" || strings.HasPrefix(en.Item, "seal_race_") {
				t.Fatalf("%s còn bán %s, không còn tác dụng hơn Phù Nhất Tinh", id, en.Item)
			}
		}
	}
}

// Nhận thưởng "Tới Hoàng Môn" ở Tessa thì "Báo cáo Quản Sự" coi như đã gặp, không phải quay lại Hoàng Môn.
func TestClaimNextToTheNextPersonCountsAsMeeting(t *testing.T) {
	e := engine(t)
	for npc, meet := range map[string]bool{"sq_board": true, "gate_captain": false} {
		c := veteran(e, "meet", "Meet", 9)
		n := e.Data.NPCs[npc]
		c.MapID, c.X, c.Y = n.MapID, n.X, n.Y+1
		c.Quests["to_gate"] = &QuestState{Progress: 1}
		delete(c.Quests, "report_tessa")
		b, _ := json.Marshal(map[string]string{"quest_id": "to_gate"})
		if _, err := e.Apply(c, "quest.claim", b); err != nil {
			t.Fatal(err)
		}
		q := c.Quests["report_tessa"]
		if (q != nil && q.Progress == 1 && !q.Claimed) != meet {
			t.Fatalf("%s: %+v", npc, q)
		}
	}
}

// Lv10–20 lúc nào cũng có việc: mỗi cấp một việc trở lên, mọi đích tới được và quái đúng tầm cấp.
func TestLevel10To20HasSideQuests(t *testing.T) {
	e := engine(t)
	have := map[int]bool{}
	for id, q := range e.Data.Quests {
		if !strings.HasPrefix(id, "beach_0") && !strings.HasPrefix(id, "desert_0") {
			continue
		}
		have[q.MinLevel] = true
		if g := e.Data.NPCs[q.Giver]; e.Data.Maps[g.MapID].MinLevel > q.MinLevel {
			t.Fatalf("%s: chưa vào được map của người giao %s", id, q.Giver)
		}
		switch q.Kind {
		case "talk_npc":
			if n, ok := e.Data.NPCs[q.Target]; !ok || e.Data.Maps[n.MapID].MinLevel > q.MinLevel {
				t.Fatalf("%s: chưa tới được %s", id, q.Target)
			}
			if q.Say.Met == "" {
				t.Fatalf("%s: thiếu câu lúc gặp", id)
			}
		case "battle_win":
			ok := false
			for _, m := range e.Data.Maps {
				for _, z := range m.SpawnZones {
					ok = ok || m.MinLevel <= q.MinLevel && z.Level <= q.MinLevel+2 && slices.Contains(z.Species, q.Target)
				}
			}
			if !ok {
				t.Fatalf("%s: không có bãi %s hợp cấp %d", id, q.Target, q.MinLevel)
			}
		}
	}
	for lv := 10; lv < 20; lv++ {
		if !have[lv] {
			t.Fatalf("Lv%d không có việc nào", lv)
		}
	}
}
