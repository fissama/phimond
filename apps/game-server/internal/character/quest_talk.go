package character

import (
	"slices"
	"sort"

	"phimond/server/internal/content"
)

// talk: nói chuyện với NPC. Tính tiến độ "gặp NPC", trao quà còn nợ, rồi chọn câu theo nhiệm vụ.
func (e *Engine) talk(c *Character, n content.NPC) []Event {
	before := map[string]int{}
	for id, s := range c.Quests {
		before[id] = s.Progress
	}
	e.progress(c, "talk_npc", n.ID)
	var gifts []Event
	for _, q := range e.questsInOrder() {
		if q.Giver == n.ID {
			gifts = append(gifts, e.questGiftPet(c, q)...)
		}
	}
	line := e.questLine(c, n, before)
	if line == "" {
		line = e.idleLine(c, n)
	}
	if c.Talks == nil {
		c.Talks = map[string]int{}
	}
	c.Talks[n.ID]++
	return append([]Event{{Type: "npc_dialogue", ActorID: n.ID, Message: n.Name + ": " + line}}, gifts...)
}

// idleLine: câu gốc khi mới gặp, sau đó xoay theo số nhiệm vụ đã xong và số lần ghé.
func (e *Engine) idleLine(c *Character, n content.NPC) string {
	line := n.Dialogue
	if len(n.Lines) > 0 {
		done := 0
		for _, q := range c.Quests {
			if q.Claimed {
				done++
			}
		}
		if i := (done + c.Talks[n.ID]) % (len(n.Lines) + 1); i > 0 {
			line = n.Lines[i-1]
		}
	}
	if line == "" {
		line = "Mỗi linh thú mang câu chuyện của mọi thế hệ trước nó."
	}
	return line
}

// questLine: người vừa được gặp theo nhiệm vụ → việc đã xong chờ báo cáo → việc đang làm → lời cảm ơn sau khi xong
// (xen kẽ với câu thường, và nhường chỗ khi người này đang có việc mới). Rỗng = nói câu thường.
func (e *Engine) questLine(c *Character, n content.NPC, before map[string]int) string {
	all := e.questsInOrder()
	for _, q := range all {
		if s := c.Quests[q.ID]; q.Kind == "talk_npc" && q.Target == n.ID && s != nil && !s.Claimed && before[q.ID] < q.Count && q.Lines.Target != "" {
			return q.Lines.Target
		}
	}
	if has(n.Roles, "quest") {
		for _, q := range all {
			if s := c.Quests[q.ID]; s != nil && !s.Claimed && s.Progress >= q.Count && q.Lines.Ready != "" {
				return q.Lines.Ready
			}
		}
	}
	last, fresh := "", false
	for _, q := range all {
		if q.Giver != n.ID {
			continue
		}
		s := c.Quests[q.ID]
		switch {
		case s != nil && !s.Claimed:
			if q.Lines.Doing != "" {
				return q.Lines.Doing
			}
		case s != nil:
			last = q.Lines.Done
		case c.Level >= q.MinLevel && (q.Requires == "" || (c.Quests[q.Requires] != nil && c.Quests[q.Requires].Claimed)):
			fresh = true
		}
	}
	if last != "" && (fresh || c.Talks[n.ID]%2 == 0) {
		return last
	}
	return ""
}

// questsInOrder: nhiệm vụ theo thứ tự chuỗi (requires trước), ổn định theo id.
func (e *Engine) questsInOrder() []content.Quest {
	depth := func(q content.Quest) int {
		d := 0
		for q.Requires != "" && d < len(e.Data.Quests) {
			q = e.Data.Quests[q.Requires]
			d++
		}
		return d
	}
	out := make([]content.Quest, 0, len(e.Data.Quests))
	for _, q := range e.Data.Quests {
		out = append(out, q)
	}
	sort.Slice(out, func(i, j int) bool {
		if a, b := depth(out[i]), depth(out[j]); a != b {
			return a < b
		}
		return out[i].ID < out[j].ID
	})
	return out
}

// questGiftPet trao linh thú tặng kèm nhiệm vụ đang làm, đúng một lần. Kho đầy thì chưa trao: nói chuyện lại với người
// giao sau khi dọn chỗ. Bản lưu nhận nhiệm vụ từ trước khi có quà cũng được trao theo đường này.
func (e *Engine) questGiftPet(c *Character, q content.Quest) []Event {
	s := c.Quests[q.ID]
	if q.GiftPet == nil || s == nil || s.Claimed || s.Gifted || s.Progress >= q.Count {
		return nil
	}
	if err := e.petRoom(c, 1); err != nil {
		return []Event{event("gift_wait", "Kho linh thú đầy nên chưa nhận được quà. Dọn một chỗ rồi nói chuyện lại")}
	}
	species := e.partnerSpecies(c)
	if species == "" {
		return nil
	}
	party := c.EffectiveParty()
	p := e.NewPet(c, species, q.GiftPet.Level)
	p.Appraised = true
	c.Pets = append(c.Pets, p)
	if len(party) > 0 {
		c.Party = party // giữ đội hình: con được tặng nằm trong kho
	} else {
		c.ActivePetID = p.ID
	}
	s.Gifted = true
	return []Event{event("pet_gain", "Nhận linh thú "+p.Name+" Lv "+itoa(p.Level)+", đang ở trong kho")}
}

// partnerSpecies: loài 1★ ghép được với pet khởi đầu; không rõ pet khởi đầu thì theo tộc của một bản vẽ 2★ đã học.
func (e *Engine) partnerSpecies(c *Character) string {
	if id := e.Data.Rules.StarterPartners[c.Starter]; id != "" {
		return id
	}
	race := e.Data.Species[c.Starter].Race
	if race == "" {
		for _, item := range e.Data.Blueprints(2) {
			if sp := e.Data.Items[item].Ref.SpeciesID; c.KnowsBlueprint(sp) || c.Inventory[item] > 0 {
				race = e.Data.Species[sp].Race
				break
			}
		}
	}
	var kin []string
	for id, s := range e.Data.Species {
		if s.Star == 1 && s.Class == "normal" && s.Catchable && s.Race == race && id != c.Starter {
			kin = append(kin, id)
		}
	}
	slices.Sort(kin)
	if len(kin) == 0 {
		return ""
	}
	return kin[c.RNG.Int(len(kin))]
}
