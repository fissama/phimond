package character

import (
	"fmt"
	"maps"
	"math"
	"slices"

	"phimond/server/internal/battle"
	"phimond/server/internal/content"
	"phimond/server/internal/mail"
	"phimond/server/internal/world"
)

// Settle đưa một save vừa nạp về đúng dạng bản này dùng: dữ liệu bản cũ, chỗ đứng còn hợp lệ, truyện vừa đủ điều kiện.
// Sau đó bước đi không còn đổi gì ngoài vị trí; cấp và nhiệm vụ chỉ đổi qua lệnh bền, và lệnh bền tự gọi storyTick.
func (e *Engine) Settle(c *Character) {
	e.MigrateLegacy(c)
	e.NormalizeLocation(c)
	e.storyTick(c)
	c.trimHistory()
}

// storyTick nhận các nhiệm vụ truyện vừa đủ điều kiện (chạy khi nạp save và sau mọi lệnh bền thành công). Không có nhiệm vụ mới thì không
// đổi gì; không phát sự kiện, client tự thấy nhiệm vụ mới trong state. Tài khoản cũ đã qua đoạn mở đầu thì bỏ qua bài dành cho người mới (new_only), không thưởng.
func (e *Engine) storyTick(c *Character) {
	if c.Draft || !c.started() {
		return
	}
	for again := true; again; { // xong một việc có thể mở ngay việc kế
		again = false
		for _, id := range e.storyIDs() {
			q := e.Data.Quests[id]
			if c.Quests[id] != nil || c.Level < q.MinLevel {
				continue
			}
			if !c.questDone(q.Requires) || !c.questDone(q.Story.Needs) {
				continue
			}
			again = true
			if n := q.Story.NewOnly; n != "" && (c.Quests[n] != nil || c.Level > 1) {
				c.Quests[id] = &QuestState{Progress: q.Count, Claimed: true}
				continue
			}
			c.Quests[id] = &QuestState{}
		}
	}
}

// questDone: nhiệm vụ đã trả (rỗng = không đòi gì).
func (c *Character) questDone(id string) bool {
	return id == "" || c.Quests[id] != nil && c.Quests[id].Claimed
}

// storyIDs: id các nhiệm vụ truyện theo thứ tự ổn định.
func (e *Engine) storyIDs() []string {
	out := []string{}
	for id, q := range e.Data.Quests {
		if q.Story != nil {
			out = append(out, id)
		}
	}
	slices.Sort(out)
	return out
}

// storyAct: client đã diễn xong cảnh của bước hiện tại (slot = số bước, để gửi lặp không tính hai lần).
// Server tự kiểm vị trí; bước trận thì mở trận, thắng mới qua bước.
func (e *Engine) storyAct(c *Character, d Intent) ([]Event, error) {
	q, ok := e.Data.Quests[d.QuestID]
	st := c.Quests[d.QuestID]
	if !ok || q.Story == nil || st == nil || st.Claimed || d.Slot != st.Progress || st.Progress >= q.Count {
		return nil, fmt.Errorf("Đoạn truyện này đã qua hoặc chưa tới")
	}
	step := q.Story.Steps[st.Progress]
	if step.NPC != "" {
		if _, err := e.npcNear(c, step.NPC); err != nil {
			return nil, err
		}
	} else if c.MapID != step.Map || world.Chebyshev(step.X, step.Y, c.X, c.Y) > step.R {
		return nil, fmt.Errorf("Hãy tới gần hơn")
	}
	if step.Battle != nil {
		return e.startStoryBattle(c, q.ID, step.Battle)
	}
	return e.storyAdvance(c, q)
}

// storyAdvance qua một bước; hết bước thì tự trả thưởng.
func (e *Engine) storyAdvance(c *Character, q content.Quest) ([]Event, error) {
	st := c.Quests[q.ID]
	if q.Story.Steps[st.Progress].Heal {
		healAll(c)
	}
	st.Progress++
	if st.Progress < q.Count {
		return []Event{event("story_step", q.Name)}, nil
	}
	return e.payQuest(c, q, st)
}

// storyBattleWon: thắng trận truyện thì qua bước (gọi khi trận kết thúc).
func (e *Engine) storyBattleWon(c *Character, b *Battle) ([]Event, error) {
	q, ok := e.Data.Quests[b.Story]
	st := c.Quests[b.Story]
	if b.Story == "" || !ok || q.Story == nil || st == nil || st.Claimed || st.Progress >= q.Count {
		return nil, nil
	}
	return e.storyAdvance(c, q)
}

// payQuest trả thưởng và đóng nhiệm vụ. Dùng chung cho nhận thưởng ở NPC và nhiệm vụ truyện tự trả.
func (e *Engine) payQuest(c *Character, q content.Quest, state *QuestState) ([]Event, error) {
	state.Claimed = true
	var mailGift []Event
	c.Gold += q.Gold
	e.trainerXP(c, q.XP)
	reward := q.Items
	if q.GiftBlueprint != nil {
		reward = maps.Clone(q.Items)
		if reward == nil {
			reward = map[string]int{}
		}
		gift := e.giftBlueprint(c, *q.GiftBlueprint)
		reward[gift]++
		mailGift = append(mailGift, event("item_gain", e.itemList(map[string]int{gift: 1})))
	}
	supplies := event("item_gain", "Quest supplies received")
	if len(q.Items) > 0 { // nói rõ tên món: người mới phải biết mình vừa có bùa EXP
		supplies = event("item_gain", e.itemList(q.Items))
	}
	mailEv, err := e.deliverItems(c, reward, mail.KindQuestOverflow, "quest:"+q.ID, "Thưởng nhiệm vụ: "+q.Name)
	if err != nil {
		return nil, err
	}
	return append([]Event{event("quest_complete", q.Name), currencyEvent("gold", q.Gold, "quest.claim", q.ID, c.Gold, fmt.Sprintf("Received %d gold", q.Gold)), supplies}, append(mailGift, mailEv...)...), nil
}

// startStoryBattle mở trận truyện: linh thú dẫn đội đấu một đối thủ có loài và cấp định sẵn.
func (e *Engine) startStoryBattle(c *Character, quest string, s *content.StoryBattle) ([]Event, error) {
	p, err := findPet(c, c.ActivePetID)
	if err != nil {
		return nil, err
	}
	if p.HP <= 0 {
		return nil, fmt.Errorf("heal your active beast before battle")
	}
	enemy := e.newWild(c, s.Species, s.Level)
	enemy.Name = s.Name
	foe := unit(enemy, "enemy")
	foe.AISkills = e.aiSkills(e.Data.Species[s.Species], enemy.Level)
	if s.Scale > 0 && s.Scale != 1 {
		foe.MaxHP = max(1, int(math.Round(float64(foe.MaxHP)*s.Scale)))
		foe.HP, foe.Power = foe.MaxHP, s.Scale
	}
	me := unit(p, "player")
	me.Rank, foe.Rank = c.RNG.Next(), c.RNG.Next()
	seed := c.RNG.Next()
	b := &Battle{ID: c.id("battle"), Turn: 1, Phase: "WAIT_COMMAND", Units: []*battle.Unit{me, foe}, Seed: seed, RNG: RNG{seed}, Story: quest, Commands: []Intent{}, Events: []Event{}, StartedMS: e.nowMS()}
	b.Order = (&fight{e: e, b: b, round: b.Turn}).orderIDs()
	b.SaveMP = c.AutoCare != nil && c.AutoCare.SaveMP
	c.Battle = b
	return []Event{event("battle_start", "Encountered "+enemy.Name)}, nil
}

// healAll hồi đầy HP, MP cho mọi linh thú còn dùng được.
func healAll(c *Character) {
	for _, p := range c.Pets {
		if !p.Retired {
			p.HP, p.MP = p.MaxHP, p.MaxMP
		}
	}
}
