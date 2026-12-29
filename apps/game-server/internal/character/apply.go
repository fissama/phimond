package character

import (
	"bytes"
	"encoding/json"
	"fmt"
	"io"
	"phimond/server/internal/mail"
	"phimond/server/internal/pet"
	"strings"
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
	if err == nil && op != "character.get" && op != "world.move" && !strings.HasPrefix(op, "sys.") { // lệnh đọc không đổi save; bước đi chỉ được đổi vị trí (persistence.CheckMovement)
		e.storyTick(&next)
	}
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
		return nil, fmt.Errorf("Hãy xong trận đang đánh đã")
	}
	if isGardenOp(op) {
		return e.gardenOp(c, op, d)
	}
	if isGearOp(op) {
		return e.gearOp(c, op, d)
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
			for id, q := range c.Quests {
				if q.Claimed && e.Data.Quests[id].Story == nil { // chuyện chính không đẩy lệch vòng lời chào
					done++
				}
			}
			// Lần gặp đầu luôn là câu gốc (tự giới thiệu), dù đã xong bao nhiêu nhiệm vụ.
			if i := (done + c.Talks[n.ID]) % (len(n.Lines) + 1); i > 0 && c.Talks[n.ID] > 0 {
				line = n.Lines[i-1]
			}
			if c.Talks == nil {
				c.Talks = map[string]int{}
			}
			c.Talks[n.ID]++
		}
		if say := e.questLine(c, n); say != "" {
			line = say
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
		return e.appraise(c, p)
	case "egg.hatch":
		return e.hatchEgg(c, d.EggID)
	case "egg.appraise":
		return e.appraiseEgg(c, d.EggID)
	case "egg.discard":
		return e.discardEgg(c, d.EggID)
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
		return []Event{event("pet_party", "Đã đổi đội hình")}, nil
	case "pet.rename":
		return e.renamePet(c, d)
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
			return nil, fmt.Errorf("Đổi con ra trận trước khi thả %s", p.Name)
		}
		gearEv, err := e.stripGear(c, []*pet.Pet{p}, "release:"+p.ID)
		if err != nil {
			return nil, err
		}
		if err := c.archivePets(p); err != nil {
			return nil, err
		}
		return append([]Event{event("pet_release", p.Name+" đã được thả (phả hệ vẫn lưu)")}, gearEv...), nil
	case "breeding.synthesize":
		return e.synthesize(c, d)
	case "breeding.reinforce":
		return e.reinforce(c, d)
	case "egg.reroll":
		return e.rerollEgg(c, d.EggID, d.Stat)
	case "egg.reroll_pick":
		return e.pickRoll(c, d.EggID, d.Fresh)
	case "egg.split":
		return e.splitEgg(c, d.EggID)
	case "pet.to_egg":
		return e.returnToEgg(c, d.PetID)
	case "pet.heal":
		if err := e.near(c, "heal"); err != nil {
			return nil, err
		}
		if c.Gold < e.Data.Rules.HealCost {
			return nil, fmt.Errorf("Không đủ vàng")
		}
		c.Gold -= e.Data.Rules.HealCost
		healAll(c)
		return []Event{event("pet_heal", "Your beasts are rested")}, nil
	case "shop.buy":
		return e.shopBuy(c, d)
	case "item.sell":
		return e.itemSell(c, d)
	case "item.discard":
		return e.itemDiscard(c, d)
	case "settings.auto_care":
		return e.autoCareSet(c, d)
	case "item.use":
		return e.itemUse(c, d)
	case "quest.accept":
		if err := e.near(c, "quest"); err != nil {
			return nil, err
		}
		q, ok := e.Data.Quests[d.QuestID]
		if !ok || q.Story != nil { // nhiệm vụ truyện tự nhận (storyTick)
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
		if c.Level < q.MinLevel {
			return nil, fmt.Errorf("Cần nhân vật cấp %d (bạn đang cấp %d)", q.MinLevel, c.Level)
		}
		if q.MinGardenLevel > 0 && (c.Garden == nil || c.Garden.Level < q.MinGardenLevel) {
			return nil, fmt.Errorf("Cần vườn cấp %d", q.MinGardenLevel)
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
		// "Cành Non": đã ấp con dung hợp trước khi nhận nhiệm vụ thì vẫn tính.
		if q.Kind == "pet_hatch" && q.TargetStar > 0 {
			for _, p := range c.Pets {
				if p.Star == q.TargetStar && p.Generation > 1 {
					c.Quests[q.ID].Progress = 1
				}
			}
		}
		// Nâng chậu trước khi nhận quest vẫn được tính một lần.
		if q.Kind == "garden_pot_upgrade" && c.Garden != nil && e.Data.Garden != nil {
			for _, cell := range c.Garden.Cells {
				if e.Data.Garden.Pots[cell.Pot].Grade >= 2 {
					c.Quests[q.ID].Progress = min(q.Count, 1)
					break
				}
			}
		}
		if q.GiftSkill == "starter_attack" {
			ev = append(ev, e.giftStarterAttack(c)...)
		}
		if q.GiftPet != nil {
			gift, err := e.giftPartner(c, *q.GiftPet)
			if err != nil {
				return nil, err
			}
			ev = append(ev, gift...)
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
		ev, err := e.payQuest(c, q, state)
		if err != nil {
			return nil, err
		}
		return append(ev, e.meetNext(c, q.ID)...), nil
	case "story.act":
		return e.storyAct(c, d)
	case "mail.claim":
		return e.mailClaim(c, d.MailID)
	case "mail.claim_all":
		return e.mailClaimAll(c)
	}
	return nil, fmt.Errorf("unknown operation %q", op)
}
