package character

import (
	"bytes"
	"encoding/json"
	"fmt"
	"io"
	"phimond/server/internal/mail"
)

// Apply uses copy-on-success so a rejected intent cannot consume RNG,
// items or turns. Moved verbatim from internal/game/service.go. The case
// branches remain inlined rather than dispatched into separate domain
// packages because the *Engine methods they call live here too; sending
// them out would either import cycle the dispatch back into the domain
// packages or duplicate logic across two files.
func (e *Engine) Apply(c *Character, op string, raw json.RawMessage) ([]Event, error) {
	return e.ApplyTx(c, op, raw, nil)
}

// ApplyTx như Apply nhưng có hòm thư của nhân vật trong cùng giao dịch (P19). box = nil: lệnh cần thư
// bị từ chối, phần thưởng không vừa túi bị từ chối thay vì vào thư (không bao giờ mất đồ).
func (e *Engine) ApplyTx(c *Character, op string, raw json.RawMessage, box mail.Tx) ([]Event, error) {
	d := Intent{}
	if len(raw) > 0 && string(raw) != "null" {
		decoder := json.NewDecoder(bytes.NewReader(raw))
		decoder.DisallowUnknownFields()
		if err := decoder.Decode(&d); err != nil {
			return nil, fmt.Errorf("invalid intent: %w", err)
		}
		if decoder.Decode(&struct{}{}) != io.EOF {
			return nil, fmt.Errorf("trailing intent data")
		}
	}
	b, err := json.Marshal(c)
	if err != nil {
		return nil, err
	}
	var next Character
	if err = json.Unmarshal(b, &next); err != nil {
		return nil, err
	}
	next.box = box
	ev, err := e.apply(&next, op, d)
	if err == nil && box != nil {
		ev = append(ev, e.checkMilestones(&next)...)
		// Sau khi áp: resumeEffects cần giá trị của lệnh bền TRƯỚC đó để giới hạn trừ giờ khi server sập.
		next.LastSeenMS = e.nowMS()
	}
	next.box = nil
	if err != nil {
		return nil, err
	}
	next.Revision++
	for i := range ev {
		ev[i].Seq = i + 1
	}
	next.Events = ev
	*c = next
	return ev, nil
}

// apply dispatches a parsed intent to its per-op handler. Each case branch
// lives in this file (rather than in the package that the domain comment
// describes in §3) because the *Engine methods they exercise are also
// defined in this package; splitting them out would create an import
// cycle through the dispatcher. The case bodies are otherwise unchanged
// from internal/game/service.go. Moved verbatim with type renames.
func (e *Engine) apply(c *Character, op string, d Intent) ([]Event, error) {
	if op == "character.get" {
		return []Event{}, nil
	}
	if op == "character.create" {
		return e.createCharacter(c, d)
	}
	if c.Draft {
		return nil, fmt.Errorf("Hãy tạo nhân vật trước")
	}
	e.normalizeLocation(c)
	// Lệnh hệ thống (transport gọi khi mở/đóng phiên; client không gửi được, transport chặn tiền tố "sys.").
	switch op {
	case "sys.effects_resume":
		return e.resumeEffects(c), nil
	case "sys.effects_pause":
		return e.pauseEffects(c), nil
	}
	if op == "battle.action" {
		return e.battleAction(c, d)
	}
	if c.Battle != nil {
		return nil, fmt.Errorf("finish your battle first")
	}
	if isGardenOp(op) {
		return e.gardenOp(c, op, d)
	}
	if c.Garden != nil && c.Garden.Inside && gardenBlocked[op] {
		return nil, errInGarden
	}
	switch op {
	case "world.move":
		return e.move(c, d.Direction)
	case "world.portal":
		return e.portal(c, d.PortalID)
	case "world.encounter":
		return e.encounter(c, d.SpawnID)
	case "starter.choose":
		return e.chooseStarter(c, d.Pedestal)
	case "pillar.travel":
		return e.pillarTravel(c, d.MapID)
	case "arena.challenge":
		if err := e.near(c, "arena"); err != nil {
			return nil, err
		}
		if c.Level < 10 {
			return nil, fmt.Errorf("Arena I requires trainer level 10")
		}
		return e.startBattle(c, true)
	case "npc.interact":
		n, err := e.npcNear(c, d.NPCID)
		if err != nil {
			return nil, err
		}
		e.progress(c, "talk_npc", n.ID)
		line := n.Dialogue
		if len(n.Lines) > 0 {
			// Câu thoại đổi theo tiến độ: câu gốc khi mới gặp, sau đó xoay theo số nhiệm vụ đã xong và số lần ghé.
			done := 0
			for _, q := range c.Quests {
				if q.Claimed {
					done++
				}
			}
			if i := (done + c.Talks[n.ID]) % (len(n.Lines) + 1); i > 0 {
				line = n.Lines[i-1]
			}
			if c.Talks == nil {
				c.Talks = map[string]int{}
			}
			c.Talks[n.ID]++
		}
		if line == "" {
			line = "Mỗi linh thú mang câu chuyện của mọi thế hệ trước nó."
		}
		return []Event{{Type: "npc_dialogue", ActorID: n.ID, Message: n.Name + ": " + line}}, nil
	case "pet.appraise":
		if err := e.near(c, "appraise"); err != nil {
			return nil, err
		}
		p, err := findPet(c, d.PetID)
		if err != nil {
			return nil, err
		}
		if p.Appraised {
			return nil, fmt.Errorf("already appraised")
		}
		if c.Gold < e.Data.Rules.AppraisalCost {
			return nil, fmt.Errorf("insufficient gold")
		}
		c.Gold -= e.Data.Rules.AppraisalCost
		p.Appraised = true
		return []Event{event("pet_appraise", p.Name+" potential revealed"), currencyEvent("gold", -e.Data.Rules.AppraisalCost, "pet.appraise", p.ID, c.Gold, "Appraisal fee paid")}, nil
	case "pet.activate":
		p, err := findPet(c, d.PetID)
		if err != nil {
			return nil, err
		}
		if p.Retired {
			return nil, fmt.Errorf("pet is retired")
		}
		c.setMainPet(p.ID)
		return []Event{event("pet_activate", p.Name+" is following you")}, nil
	case "pet.party_set":
		if err := e.setParty(c, d.PetIDs); err != nil {
			return nil, err
		}
		return []Event{event("pet_party", "Party updated")}, nil
	case "pet.learn":
		return e.learnSkill(c, d)
	case "pet.skill_upgrade":
		return e.upgradeSkill(c, d)
	case "pet.release":
		p, err := findPet(c, d.PetID)
		if err != nil {
			return nil, err
		}
		if p.ID == c.ActivePetID {
			return nil, fmt.Errorf("switch active pet before releasing")
		}
		p.Retired = true
		return []Event{event("pet_release", p.Name+" released; ancestry retained")}, nil
	case "pet.strengthen":
		if err := e.near(c, "strengthen"); err != nil {
			return nil, err
		}
		p, err := findPet(c, d.PetID)
		if err != nil {
			return nil, err
		}
		donor, err := findPet(c, d.DonorID)
		if err != nil {
			return nil, err
		}
		if p.ID == donor.ID || p.Star != donor.Star || donor.ID == c.ActivePetID || p.Strengthening >= 10 {
			return nil, fmt.Errorf("requires distinct inactive donor of same star; maximum 10 strengthens")
		}
		donor.Retired = true
		p.Strengthening++
		return []Event{event("pet_strengthen", p.Name+" inheritance foundation strengthened")}, nil
	case "breeding.synthesize":
		return e.breed(c, d)
	case "recipe.learn":
		if err := e.near(c, "recipe"); err != nil {
			return nil, err
		}
		if _, ok := e.Data.Recipes[d.RecipeID]; !ok || has(c.Recipes, d.RecipeID) {
			return nil, fmt.Errorf("recipe unavailable or already learned")
		}
		if c.Gold < 30 {
			return nil, fmt.Errorf("recipe study costs 30 gold")
		}
		c.Gold -= 30
		c.Recipes = append(c.Recipes, d.RecipeID)
		return []Event{event("recipe_learn", "Recipe permanently learned"), currencyEvent("gold", -30, "recipe.learn", d.RecipeID, c.Gold, "Recipe study fee paid")}, nil
	case "pet.heal":
		if err := e.near(c, "heal"); err != nil {
			return nil, err
		}
		if c.Gold < e.Data.Rules.HealCost {
			return nil, fmt.Errorf("insufficient gold")
		}
		c.Gold -= e.Data.Rules.HealCost
		for _, p := range c.Pets {
			if !p.Retired {
				p.HP = p.MaxHP
				p.MP = p.MaxMP
			}
		}
		return []Event{event("pet_heal", "Your beasts are rested")}, nil
	case "shop.buy":
		return e.shopBuy(c, d)
	case "item.sell":
		return e.itemSell(c, d)
	case "item.discard":
		return e.itemDiscard(c, d)
	case "item.use":
		// Dùng thuốc ngoài trận cho linh thú (mặc định linh thú đang theo).
		it, ok := e.Data.Items[d.ItemID]
		if ok && it.Kind != "heal" && it.Kind != "mp" {
			return e.useEffectItem(c, it)
		}
		if !ok || c.Inventory[it.ID] < 1 {
			return nil, fmt.Errorf("Không dùng được vật phẩm này")
		}
		id := d.PetID
		if id == "" {
			id = c.ActivePetID
		}
		p, err := findPet(c, id)
		if err != nil {
			return nil, err
		}
		if (it.Kind == "heal" && p.HP >= p.MaxHP) || (it.Kind == "mp" && p.MP >= p.MaxMP) {
			return nil, fmt.Errorf("%s đang đầy", p.Name)
		}
		c.Inventory[it.ID]--
		if it.Kind == "heal" {
			p.HP = min(p.MaxHP, p.HP+it.Power)
		} else {
			p.MP = min(p.MaxMP, p.MP+it.Power)
		}
		return []Event{event("item_spend", "Used "+it.Name)}, nil
	case "quest.accept":
		if err := e.near(c, "quest"); err != nil {
			return nil, err
		}
		q, ok := e.Data.Quests[d.QuestID]
		if !ok {
			return nil, fmt.Errorf("unknown quest")
		}
		if _, ok = c.Quests[q.ID]; ok {
			return nil, fmt.Errorf("quest already accepted")
		}
		if q.Requires != "" {
			if prev := c.Quests[q.Requires]; prev == nil || !prev.Claimed {
				return nil, fmt.Errorf("Hãy hoàn thành nhiệm vụ trước đó")
			}
		}
		if q.Giver != "" {
			if _, err := e.npcNear(c, q.Giver); err != nil {
				return nil, fmt.Errorf("Hãy gặp %s để nhận nhiệm vụ này", e.Data.NPCs[q.Giver].Name)
			}
		}
		c.Quests[q.ID] = &QuestState{}
		if q.Kind == "reach_map" && q.Target == c.MapID {
			c.Quests[q.ID].Progress = 1
		}
		ev := []Event{event("quest_accept", q.Name)}
		if q.GiftSkill == "starter_attack" {
			ev = append(ev, e.giftStarterAttack(c)...)
		}
		return ev, nil
	case "quest.claim":
		if err := e.near(c, "quest"); err != nil {
			return nil, err
		}
		q, ok := e.Data.Quests[d.QuestID]
		state := c.Quests[d.QuestID]
		if !ok || state == nil || state.Claimed || state.Progress < q.Count {
			return nil, fmt.Errorf("quest is not ready for reward")
		}
		state.Claimed = true
		c.Gold += q.Gold
		e.trainerXP(c, q.XP)
		mailEv, err := e.deliverItems(c, q.Items, mail.KindQuestOverflow, "quest:"+q.ID, "Thưởng nhiệm vụ: "+q.Name)
		if err != nil {
			return nil, err
		}
		if q.Recipe != "" && !has(c.Recipes, q.Recipe) {
			c.Recipes = append(c.Recipes, q.Recipe)
		}
		return append([]Event{event("quest_complete", q.Name), currencyEvent("gold", q.Gold, "quest.claim", q.ID, c.Gold, fmt.Sprintf("Received %d gold", q.Gold)), event("item_gain", "Quest supplies received")}, mailEv...), nil
	case "mail.claim":
		return e.mailClaim(c, d.MailID)
	case "mail.claim_all":
		return e.mailClaimAll(c)
	}
	return nil, fmt.Errorf("unknown operation %q", op)
}
