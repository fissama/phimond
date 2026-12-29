package character

import (
	"encoding/json"
	"strings"
	"testing"

	"phimond/server/internal/content"
)

// P17-S01: cốt truyện chương 1–2.

// storyGo đứng đúng chỗ của bước hiện tại rồi báo xong bước.
func storyGo(t *testing.T, e *Engine, c *Character, id string) {
	t.Helper()
	st, q := c.Quests[id], e.Data.Quests[id]
	if st == nil {
		t.Fatalf("%s chưa được nhận", id)
	}
	s := q.Story.Steps[st.Progress]
	storyStand(e, c, s)
	command(t, e, c, "story.act", map[string]any{"quest_id": id, "slot": st.Progress})
}

func storyStand(e *Engine, c *Character, s content.StoryStep) {
	m, x, y, r := s.Map, s.X, s.Y, s.R
	if s.NPC != "" {
		n := e.Data.NPCs[s.NPC]
		m, x, y, r = n.MapID, n.X, n.Y, 1
	}
	g := e.Data.Maps[m].Grid()
	for d := 0; d <= r; d++ {
		for dy := -d; dy <= d; dy++ {
			for dx := -d; dx <= d; dx++ {
				if g.Walkable(x+dx, y+dy) {
					c.MapID, c.X, c.Y = m, x+dx, y+dy
					return
				}
			}
		}
	}
}

func winStoryBattle(t *testing.T, e *Engine, c *Character) {
	t.Helper()
	for i := 0; c.Battle != nil && i < 40; i++ {
		c.Battle.Units[1].HP = 1
		command(t, e, c, "battle.action", map[string]any{"battle_id": c.Battle.ID, "turn": c.Battle.Turn, "choice": "auto"})
	}
}

// Tài khoản mới: chọn linh thú xong là có bài huýt sáo, xong một bước thì tự trả thưởng; gửi lại bị từ chối.
func TestStoryWhistleForNewPlayer(t *testing.T) {
	e := engine(t)
	c := e.NewCharacter("n", "Mới", 5)
	c.X, c.Y = 9, 3
	command(t, e, c, "starter.choose", map[string]any{"pedestal": 1})
	st := c.Quests["p17_0_whistle"]
	if st == nil || st.Claimed {
		t.Fatalf("chưa nhận bài huýt sáo: %+v", c.Quests)
	}
	gold := c.Gold
	storyGo(t, e, c, "p17_0_whistle")
	if !c.Quests["p17_0_whistle"].Claimed || c.Gold != gold+e.Data.Quests["p17_0_whistle"].Gold {
		t.Fatal("xong bước cuối phải tự trả thưởng")
	}
	mustFail(t, e, c, "story.act", map[string]any{"quest_id": "p17_0_whistle", "slot": 0}, "đã qua")
	mustFail(t, e, c, "story.act", map[string]any{"quest_id": "p17_0_whistle", "slot": 1}, "đã qua")
	c.X, c.Y = 5, 5
	mustFail(t, e, c, "quest.accept", map[string]any{"quest_id": "p17_1_lost_man"}, "unknown quest")
}

// Tài khoản cũ: bỏ qua bài huýt sáo (không thưởng), đi liền hai chương; đứng xa hoặc sai bước đều bị từ chối.
func TestStoryTwoChaptersOldAccount(t *testing.T) {
	e := engine(t)
	c := veteran(e, "old", "Cũ", 77)
	c.Level = 30
	for id, q := range e.Data.Quests {
		if q.Story == nil {
			c.Quests[id] = &QuestState{Progress: q.Count, Claimed: true}
		}
	}
	gold := c.Gold
	c.MapID, c.X, c.Y = "emerald_forest_main_woods", 20, 7
	if _, err := e.Apply(c, "character.get", nil); err != nil || c.Quests["p17_1_lost_man"] != nil {
		t.Fatal("lệnh đọc không được đổi save")
	}
	command(t, e, c, "world.move", map[string]any{"direction": "left"})
	if c.Quests["p17_0_whistle"] != nil {
		t.Fatal("bước đi chỉ được đổi vị trí")
	}
	e.Settle(c) // server làm việc này khi nạp save
	if st := c.Quests["p17_0_whistle"]; st == nil || !st.Claimed || c.Gold != gold {
		t.Fatal("tài khoản cũ phải coi như đã học huýt sáo, không thưởng")
	}
	if c.Quests["p17_1_alpha"] != nil {
		t.Fatal("chưa tới lượt Kẻ Canh Trứng Lạnh")
	}
	mustFail(t, e, c, "story.act", map[string]any{"quest_id": "p17_1_lost_man", "slot": 0}, "tới gần")
	storyGo(t, e, c, "p17_1_lost_man")
	c.Pets[0].HP = 1
	for range e.Data.Quests["p17_1_pack_circle"].Story.Steps {
		storyGo(t, e, c, "p17_1_pack_circle")
	}
	if p := c.Pets[0]; p.HP != p.MaxHP {
		t.Fatal("cụ Tamo phải hồi đầy đội trước trận đầu đàn")
	}
	// Trận truyện: một đối thủ, không bắt được, không rơi đồ; bỏ chạy thì bước còn nguyên.
	storyGo(t, e, c, "p17_1_alpha")
	if c.Battle == nil || len(c.Battle.Units) != 2 || c.Battle.Units[1].Name != "Lam Lang Đầu Đàn" || c.Battle.Units[1].Level != 9 {
		t.Fatalf("trận truyện sai: %+v", c.Battle)
	}
	c.Inventory["capture_seal"] = 5
	mustFail(t, e, c, "battle.action", map[string]any{"battle_id": c.Battle.ID, "turn": 1, "choice": "capture"}, "Không thể bắt")
	command(t, e, c, "battle.action", map[string]any{"battle_id": c.Battle.ID, "turn": 1, "choice": "flee"})
	if c.Battle != nil || c.Quests["p17_1_alpha"].Progress != 0 {
		t.Fatal("bỏ chạy phải giữ nguyên bước")
	}
	storyGo(t, e, c, "p17_1_alpha")
	winStoryBattle(t, e, c)
	if c.Quests["p17_1_alpha"].Progress != 1 {
		t.Fatal("thắng trận phải qua bước")
	}
	storyGo(t, e, c, "p17_1_alpha")
	c.ActivePetID = c.Pets[len(c.Pets)-1].ID // đổi linh thú giữa chương
	for _, id := range []string{"p17_1_listen", "p17_2_ninth_egg", "p17_2_king_story", "p17_2_blank_sign", "p17_2_surveyor"} {
		for range e.Data.Quests[id].Story.Steps {
			storyGo(t, e, c, id)
		}
		if !c.Quests[id].Claimed {
			t.Fatalf("%s chưa xong", id)
		}
	}
}

// Chương 3 trở đi: mỗi chuỗi đi hết được đúng thứ tự, trận đúng tên và cấp, chuyện bên lề không chặn đường.
func TestStoryChapterChains(t *testing.T) {
	for _, tc := range []struct {
		ch          string
		from, to    int
		side        []string
		main        []string
		needsRegion []string
	}{
		{"3", 9, 15, []string{"p17_3_seabed"}, []string{"p17_3_fallen", "p17_3_lighthouse", "p17_3_paintings", "p17_3_bridge", "p17_3_dream_coin", "p17_3_storm", "p17_3_call_down"}, nil},
		{"4", 14, 20, []string{"p17_4_compass", "p17_4_three_flags"}, []string{"p17_4_dry_basin", "p17_4_red_flower", "p17_4_gourds", "p17_4_old_tiger", "p17_4_turn_seal"}, nil},
		{"5", 21, 25, nil, []string{"p17_5_night_watch", "p17_5_giant_steps", "p17_5_cliff", "p17_5_bring_home"}, []string{"wind_goat", "wind_summit"}},
		{"6", 24, 30, nil, []string{"p17_6_camp", "p17_6_sketches", "p17_6_tally_gate", "p17_6_true_name", "p17_6_empty_boats", "p17_6_ticket_keeper"}, nil},
	} {
		t.Run("chương "+tc.ch, func(t *testing.T) {
			e := engine(t)
			c := veteran(e, "ch"+tc.ch, "Người"+tc.ch, 31)
			c.Level = tc.from
			for id, q := range e.Data.Quests {
				if q.Story != nil && id[:5] < "p17_"+tc.ch {
					c.Quests[id] = &QuestState{Progress: q.Count, Claimed: true}
				}
			}
			for _, id := range tc.needsRegion {
				delete(c.Quests, id)
			}
			e.storyTick(c)
			if c.Quests[tc.main[0]] != nil {
				t.Fatal("chưa đủ cấp")
			}
			c.Level = tc.to
			e.storyTick(c)
			for _, id := range tc.needsRegion { // chương xen với chuỗi việc của vùng: chờ xong mới mở
				if c.Quests[tc.main[0]] != nil {
					t.Fatalf("còn thiếu %s mà đã mở", id)
				}
				c.Quests[id] = &QuestState{Progress: e.Data.Quests[id].Count, Claimed: true}
			}
			e.storyTick(c)
			for _, id := range tc.main {
				for i, s := range e.Data.Quests[id].Story.Steps {
					storyGo(t, e, c, id)
					if s.Battle == nil {
						continue
					}
					foe := c.Battle.Units[1]
					if len(c.Battle.Units) != 2 || foe.Name != s.Battle.Name || foe.Level != s.Battle.Level {
						t.Fatalf("%s bước %d: trận sai %+v", id, i, foe)
					}
					winStoryBattle(t, e, c)
					if c.Quests[id].Progress != i+1 {
						t.Fatalf("%s bước %d: thắng phải qua bước", id, i)
					}
					for _, p := range c.Pets {
						p.HP = p.MaxHP
					}
				}
				if !c.Quests[id].Claimed {
					t.Fatalf("%s chưa xong", id)
				}
			}
			for _, id := range tc.side {
				if st := c.Quests[id]; st == nil || st.Claimed || !e.Data.Quests[id].Story.Optional {
					t.Fatalf("%s là chuyện bên lề, để ngỏ mà vẫn đi hết chương", id)
				}
			}
		})
	}
}

func TestStoryLevelGateAndOff(t *testing.T) {
	e := engine(t)
	c := veteran(e, "lv", "Cấp", 9)
	c.Level = 3
	c.MapID, c.X, c.Y = StartMap, e.Data.NPCs["summoner_mira"].X, e.Data.NPCs["summoner_mira"].Y+1
	c.Quests["field_training"] = &QuestState{Progress: 3, Claimed: true}
	e.storyTick(c)
	if c.Quests["p17_1_lost_man"] != nil {
		t.Fatal("chưa đủ cấp 4")
	}
	c.Level = 4
	e.storyTick(c)
	if c.Quests["p17_1_lost_man"] == nil {
		t.Fatal("đủ cấp 4 phải tự nhận")
	}
	// Bỏ data/story: save có nhiệm vụ truyện vẫn chơi bình thường.
	data := *e.Data
	data.Quests = map[string]content.Quest{}
	for id, q := range e.Data.Quests {
		if q.Story == nil {
			data.Quests[id] = q
		}
	}
	e.Data = &data
	command(t, e, c, "npc.interact", map[string]any{"npc_id": "summoner_mira"})
	mustFail(t, e, c, "story.act", map[string]any{"quest_id": "p17_1_lost_man", "slot": 0}, "đã qua")
}

// Truyện không bao giờ tặng thần thú, linh thú hay bản vẽ (owner chốt).
func TestStoryNeverGiftsPets(t *testing.T) {
	e := engine(t)
	n := 0
	for id, q := range e.Data.Quests {
		if q.Story == nil {
			continue
		}
		n++
		b, _ := json.Marshal(q.Items)
		if q.GiftPet != nil || q.GiftBlueprint != nil || strings.Contains(string(b), "blueprint") {
			t.Fatalf("%s tặng linh thú hoặc bản vẽ", id)
		}
	}
	if n != 34 {
		t.Fatalf("có %d nhiệm vụ truyện, muốn 34", n)
	}
}

// Bài huýt sáo không được đẩy lệch lời chào: người mới gặp Lio phải nghe câu chào gốc.
func TestStoryKeepsFirstGreeting(t *testing.T) {
	e := engine(t)
	c := e.NewCharacter("g", "Chào", 3)
	c.X, c.Y = 9, 3
	command(t, e, c, "starter.choose", map[string]any{"pedestal": 1})
	storyGo(t, e, c, "p17_0_whistle")
	n := e.Data.NPCs["forest_guide"]
	c.X, c.Y = n.X, n.Y+1
	ev := command(t, e, c, "npc.interact", map[string]any{"npc_id": n.ID})
	if len(ev) == 0 || !strings.Contains(ev[0].Message, n.Dialogue) {
		t.Fatalf("lời chào đầu tiên của Lio sai: %+v", ev)
	}
}
