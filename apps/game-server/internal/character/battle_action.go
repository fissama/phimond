package character

import (
	"fmt"
	"math"
	"phimond/server/internal/battle"
	"phimond/server/internal/content"
	"phimond/server/internal/mail"
)

// battleAction chạy trọn một vòng: chốt thứ tự theo SPD hiệu lực, người chơi và quái lần lượt hành động, xử lý DoT/hồi/hết
// hạn cuối vòng, kiểm tra thắng thua. Lệnh không hợp lệ bị từ chối trước khi tiêu MP/lượt (copy-on-success của Apply).
func (e *Engine) battleAction(c *Character, d Intent) ([]Event, error) {
	b := c.Battle
	if b == nil || d.BattleID != b.ID || d.Turn != b.Turn || b.Phase != "WAIT_COMMAND" {
		return nil, battleErr("turn_stale", "Lượt này đã qua, trận đang được tải lại")
	}
	// P02-D05: không từ chối lệnh khi đã chạm trần lượt (save cũ có thể ở lượt > trần mới); vòng này chạy rồi kết thúc Hòa.
	player := b.Units[0]
	foes := sideUnits(b, "enemy")
	enemy := firstAlive(foes)
	if enemy == nil {
		return nil, battleErr("battle_missing", "Trận đã kết thúc")
	}
	f := &fight{e: e, b: b, round: b.Turn}
	// Mục tiêu do người chơi chọn (nếu có): đơn vị còn sống bất kỳ; kiểm hợp lệ theo từng loại hành động bên dưới.
	var chosen *battle.Unit
	if d.TargetID != "" {
		for _, u := range b.Units {
			if u.ID == d.TargetID && u.HP > 0 {
				chosen = u
			}
		}
		if chosen == nil {
			return nil, battleErr("invalid_target", "Mục tiêu không hợp lệ")
		}
	}
	item := content.Item{}
	seal := content.Item{}
	var skill content.Skill
	rank := 1
	switch d.Choice {
	case "attack":
		if chosen != nil && chosen.Side != "enemy" {
			return nil, battleErr("invalid_target", "Mục tiêu không hợp lệ")
		}
		if why := blockedChannel(player, "physical"); why != "" {
			return nil, battleErr("bound", "Đang bị trói, không thể đánh thường")
		}
		if chosen != nil {
			enemy = chosen
		}
	case "auto":
	case "skill":
		var ok bool
		skill, ok = e.Data.Skills[d.SkillID]
		if !ok || !has(player.Pet.Skills, d.SkillID) {
			return nil, battleErr("skill_not_learned", "Linh thú chưa học kỹ năng này")
		}
		rank = player.Pet.Rank(skill.ID)
		switch f.usable(player, skill, rank) {
		case "mp":
			return nil, battleErr("mp_low", "Không đủ MP")
		case "cooldown":
			return nil, battleErr("cooldown", "Kỹ năng đang hồi chiêu")
		case "bind":
			return nil, battleErr("bound", "Đang bị trói, không dùng được kỹ năng vật lý")
		case "silence":
			return nil, battleErr("silenced", "Đang bị câm lặng, không dùng được kỹ năng phép")
		}
		if ts := f.targets(player, skill, chosen); !f.valid(player, skill, ts) {
			return nil, battleErr("invalid_target", "Kỹ năng không có mục tiêu phù hợp")
		}
	case "capture":
		if chosen != nil && chosen.Side == "enemy" {
			enemy = chosen
		}
		if b.Arena || !e.Data.Species[enemy.SpeciesID].Catchable {
			return nil, battleErr("cannot_capture", "Không thể bắt mục tiêu này")
		}
		// P16-D04/D07: bắt ra trứng, trứng cần 1 ô túi; đầy thì chặn trước khi tốn phù và lượt.
		if err := e.eggRoom(c); err != nil {
			return nil, battleErr("bag_full", err.Error())
		}
		var err error
		if seal, err = e.captureSeal(c, d.ItemID, enemy.Pet); err != nil {
			return nil, err
		}
	case "item":
		var ok bool
		item, ok = e.Data.Items[d.ItemID]
		if !ok || c.Inventory[item.ID] < 1 {
			return nil, battleErr("item_unavailable", "Không có vật phẩm dùng được")
		}
		if err := e.battleItemUsable(item, player); err != nil {
			return nil, err
		}
	case "flee", "defend":
	default:
		return nil, battleErr("unknown_action", "Lệnh không hợp lệ")
	}
	b.Commands = append(b.Commands, d)
	b.Phase = "LOCK_COMMANDS"
	ev := []Event{}
	emit := func(v Event) { b.Sequence++; v.Seq = b.Sequence; ev = append(ev, v); b.Events = append(b.Events, v) }
	f.emit = emit
	b.Phase = "CALCULATE_ORDER"
	order := f.order()
	b.Phase = "EXECUTE_ACTIONS"
	// Chạy luôn đi trước mọi đòn đánh: chạm quái là lựa chọn của người chơi, rút lui không bị phạt máu.
	if d.Choice == "flee" {
		b.Result = "flee"
		emit(event("battle_flee", "You returned to the path"))
	}
	// Phòng thủ (P02-D09) có hiệu lực ngay đầu vòng, che cả đòn của quái nhanh hơn. Đang ngủ/hóa đá/hỗn loạn thì
	// không thủ được: lượt của pet vẫn bị khống chế tiêu như mọi lệnh khác. Trói/câm lặng không chặn.
	if d.Choice == "defend" && !hasStatus(player, "sleep") && !hasStatus(player, "petrify") && !hasStatus(player, "confuse") {
		player.DefendRound = b.Turn
		gain := 0
		if bp := e.Data.Rules.DefendMPBP; bp > 0 && player.MaxMP > 0 {
			gain = min(player.MaxMP-player.MP, max(1, (player.MaxMP*bp+9999)/10000))
			player.MP += gain
		}
		f.say("defend", player, player, gain, player.Name+" takes a defensive stance", "")
	}
	for _, u := range order {
		if player.HP <= 0 || !anyAlive(foes) || b.Result != "" {
			break
		}
		if u.HP <= 0 {
			continue
		}
		blocked, confused := f.consumeControl(u)
		if blocked {
			continue
		}
		if confused {
			// Hỗn loạn: thay hành động bằng đòn thường vào một đối thủ sống do RNG của trận chọn.
			if opp := living(foesOf(b, u)); len(opp) > 0 {
				f.basic(u, opp[b.RNG.Int(len(opp))])
			}
			continue
		}
		if u.Side == "enemy" {
			f.enemyTurn(u)
			continue
		}
		// P02-D07: mục tiêu đã chọn gục trước lượt (vd chết vì phản đòn) → chuyển sang quái sống kế tiếp A→B→C.
		switch d.Choice {
		case "attack", "capture":
			if enemy = f.retarget(foes, enemy); enemy == nil {
				continue
			}
		case "skill":
			if chosen != nil && chosen.Side == "enemy" && chosen.HP <= 0 {
				if chosen = f.retarget(foes, chosen); chosen == nil {
					continue
				}
			}
		}
		switch d.Choice {
		case "capture":
			c.Inventory[seal.ID]--
			chance := e.sealChance(c, enemy, seal)
			if seal.ID == "capture_seal" {
				emit(event("item_spend", "Used one binding seal"))
			} else {
				emit(event("item_spend", "Used "+seal.Name))
			}
			if b.RNG.Float() < chance {
				p := e.captureEgg(c, enemy.Pet).Pet
				enemy.HP = 0 // rời sân; XP vẫn tính như quái bị hạ
				if !anyAlive(foes) {
					b.Result = "capture"
				}
				e.progress(c, "pet_capture", p.SpeciesID)
				emit(Event{Type: "pet_capture", ActorID: player.ID, TargetID: enemy.ID, Message: p.Name + " joined as an egg in your bag"})
			} else {
				emit(event("capture_failed", "The beast broke free"))
			}
		case "item":
			c.Inventory[item.ID]--
			e.applyBattleItem(item, u)
			emit(event("item_spend", "Used "+item.Name))
		case "flee":
			b.Result = "flee"
			emit(event("battle_flee", "You returned to the path"))
		case "defend":
			// Đã thủ ở đầu vòng; lượt của pet không làm gì thêm.
		case "attack":
			f.basic(u, enemy)
		case "auto":
			f.autoTurn(u, true)
		case "skill":
			// Kiểm lại lúc thực thi: nếu đã đổi (bị khống chế, mục tiêu chết…) thì lùi về chính sách tự động, không đổi hướng thủ công.
			ts := f.targets(u, skill, chosen)
			if f.usable(u, skill, rank) == "" && f.valid(u, skill, ts) {
				f.cast(u, skill, rank, ts)
			} else {
				emit(event("action_fallback", u.Name+" changed action"))
				f.autoTurn(u, true)
			}
		}
	}
	b.Phase = "APPLY_END_TURN_EFFECTS"
	if b.Result == "" {
		f.endRound()
	}
	b.Phase = "CHECK_VICTORY"
	if b.Result == "" {
		if player.HP <= 0 {
			b.Result = "loss"
		} else if !anyAlive(foes) {
			b.Result = "win"
		} else if e.Data.Rules.BattleTurnCap > 0 && b.Turn >= e.Data.Rules.BattleTurnCap {
			b.Result = "draw"
		}
	}
	// The pet in the character aggregate is distinct after JSON restore, so sync explicitly.
	p, _ := findPet(c, player.ID)
	p.HP = min(player.HP, p.MaxHP)
	p.MP = min(player.MP, p.MaxMP)
	if b.Result != "" {
		b.Phase = "FINISHED"
		// Thắng thì hồi một phần MP, để farm bằng chiêu nhẹ không phải về hồi sau mỗi trận.
		if bp := e.Data.Rules.WinMPBP; bp > 0 && !b.Arena && (b.Result == "win" || b.Result == "capture") {
			p.MP = min(p.MaxMP, p.MP+max(1, (p.MaxMP*bp+9999)/10000))
		}
		if b.Result == "win" || b.Result == "capture" {
			xp, gold := e.battleReward(foes)
			// P15-D08: quái gác/mật thất nhân EXP (trainer và pet) và vàng theo rules.zone_roles.
			xpPct, goldPct := 100, 100
			if zr, ok := e.Data.Rules.ZoneRoles[b.ZoneRole]; ok && b.ZoneRole != "" {
				xpPct, goldPct = zr.XPPct, zr.GoldPct
			}
			xp, gold = xp*xpPct/100, gold*goldPct/100
			// P19e: Kim Tiền Phù / Phúc Duyên Phù — đọc trước khi battleExpBonus dọn hiệu ứng đã hết.
			gold = gold * e.boostPct(c, EffectGoldBoost, b.StartedMS) / 100
			dropPct := e.boostPct(c, EffectDropBoost, b.StartedMS)
			// P19c: nhân EXP áp cho mọi pet nhận EXP; chia EXP: 2 pet dự bị nhận 100% (D33), trainer và vàng không nhân.
			share, mult, fx := e.battleExpBonus(c, b.StartedMS)
			// P15-D03: mỗi pet nhận EXP theo chênh cấp giữa quái và CHÍNH pet đó (lệch quá xa → 0), nên pet chính cấp
			// cao kéo pet phụ cấp thấp qua EXP share thì pet phụ hưởng đủ còn pet chính có thể không có EXP.
			// Trainer nhận EXP gốc (không chênh cấp, không nhân).
			leadXP := e.battleXPFor(foes, p.Level) * xpPct / 100 * mult
			e.petXP(p, leadXP)
			if share && xp > 0 {
				for _, id := range c.EffectiveParty() {
					if q, err := findPet(c, id); err == nil && q.ID != p.ID {
						e.petXP(q, e.battleXPFor(foes, q.Level)*xpPct/100*mult)
					}
				}
			}
			e.trainerXP(c, xp)
			c.Gold += gold
			msg := fmt.Sprintf("Earned %d gold and %d experience", gold, leadXP)
			if share {
				msg += " (shared)"
			}
			emit(currencyEvent("gold", gold, "battle", b.ID, c.Gold, msg))
			for _, x := range fx {
				emit(x)
			}
			drops, seeds := e.rollDropsBoost(c, b, foes, dropPct)
			if len(drops) > 0 {
				emit(event("item_gain", e.itemList(drops)))
				got, err := e.deliverItems(c, drops, mail.KindOverflow, "", "")
				if err != nil {
					return nil, err
				}
				for _, x := range got {
					emit(x)
				}
			}
			for _, x := range e.applySeedDrops(c, seeds) {
				emit(x)
			}
			if b.ZoneRole == "guard" {
				for _, x := range e.clearGuard(c) {
					emit(x)
				}
			}
			if b.Result == "win" {
				e.progress(c, "battle_win", enemy.SpeciesID)
				if b.Arena {
					c.ArenaTier = max(c.ArenaTier, 1)
				}
			}
		}
		emit(event("battle_"+b.Result, "Battle ended: "+b.Result))
		if !b.Arena {
			e.afterWildBattle(c, b, emit)
			e.autoCare(c, emit)
		}
		c.History = append(c.History, b)
		if len(c.History) > 20 {
			c.History = c.History[len(c.History)-20:]
		}
		c.Battle = nil
	} else {
		b.Turn++
		b.Phase = "WAIT_COMMAND"
		b.Order = f.orderIDs()
	}
	return ev, nil
}

// BattleError là lỗi lệnh trận có mã ổn định (P02-S01) và câu tiếng Việt cho người chơi.
type BattleError struct{ Code, Message string }

func (e *BattleError) Error() string     { return e.Message }
func (e *BattleError) ErrorCode() string { return e.Code }

func battleErr(code, msg string) error { return &BattleError{Code: code, Message: msg} }

// sealChance: tỉ lệ bắt quái bằng một loại phù ở trạng thái hiện tại — dùng chung cho lệnh bắt và số hiện cho người chơi.
func (e *Engine) sealChance(c *Character, enemy *battle.Unit, seal content.Item) float64 {
	chance := e.CaptureChanceWith(enemy.Pet, enemy.HP, enemy.MaxHP, c.Level, sealMultiplier(seal))
	if len(enemy.Statuses) > 0 {
		chance = math.Min(e.Data.Rules.CaptureCap, chance+e.Data.Rules.CaptureStatusBonus)
	}
	return chance
}

// captureView: phù đang có → tỉ lệ bắt (phần nghìn) cho quái này; nil nếu không bắt được.
func (e *Engine) captureView(c *Character, u *battle.Unit) map[string]int {
	if u.Side != "enemy" || u.HP <= 0 || u.Pet == nil || !e.Data.Species[u.SpeciesID].Catchable {
		return nil
	}
	out := map[string]int{}
	for id := range c.Inventory {
		if e.Data.Items[id].Kind != "capture" {
			continue
		}
		if seal, err := e.captureSeal(c, id, u.Pet); err == nil {
			out[id] = int(math.Round(e.sealChance(c, u, seal) * 1000))
		}
	}
	return out
}

// retarget trả t nếu còn sống; nếu đã gục thì trả quái sống đầu tiên đứng sau t theo thứ tự A→B→C (vòng lại từ A),
// kèm event target_changed (target_id = mục tiêu mới, detail = id mục tiêu cũ); không còn quái sống thì nil (hành động bỏ, trận sắp kết thúc).
func (f *fight) retarget(foes []*battle.Unit, t *battle.Unit) *battle.Unit {
	if t == nil || t.HP > 0 {
		return t
	}
	at := 0
	for i, u := range foes {
		if u == t {
			at = i
		}
	}
	for k := 1; k <= len(foes); k++ {
		if u := foes[(at+k)%len(foes)]; u.HP > 0 {
			f.say("target_changed", nil, u, 0, "Target changed to "+u.Name, t.ID)
			return u
		}
	}
	return nil
}

// battleReward tính EXP và vàng của trận thắng/bắt (P02-D06). Mỗi quái bị hạ/bắt góp EXP = battle_xp × cấp và
// vàng = battle_gold_base + battle_gold_per_level × cấp; tổng được quy về trung bình một quái rồi nhân hệ số đàn
// theo số quái lúc vào trận (pack_reward), thay cho việc nhân đủ số quái. Thiếu cấu hình mới thì giữ luật cũ.
func (e *Engine) battleReward(foes []*battle.Unit) (int, int) {
	r := e.Data.Rules
	xp, gold := 0, 0
	for _, u := range foes {
		if u.HP > 0 {
			continue
		}
		lv := max(1, u.Pet.Level)
		xp += r.MonsterXP(lv)
		if r.BattleGoldBase > 0 || r.BattleGoldPerLevel > 0 {
			gold += r.BattleGoldBase + r.BattleGoldPerLevel*lv
		} else {
			gold += r.BattleGold
		}
	}
	n := len(foes)
	if n == 0 || n > len(r.PackReward) || r.PackReward[n-1] <= 0 {
		return xp, gold
	}
	f := r.PackReward[n-1] / float64(n)
	return int(math.Round(float64(xp) * f)), int(math.Round(float64(gold) * f))
}

// battleXPFor: EXP trận cho một pet ở cấp level — như battleReward nhưng mỗi quái nhân hệ số chênh cấp
// rules.XPDiffPct(cấp quái − cấp pet) (P15-D03).
func (e *Engine) battleXPFor(foes []*battle.Unit, level int) int {
	r := e.Data.Rules
	xp := 0.0
	for _, u := range foes {
		if u.HP > 0 {
			continue
		}
		lv := max(1, u.Pet.Level)
		xp += float64(r.MonsterXP(lv)) * float64(r.XPDiffPct(lv-level)) / 100
	}
	n := len(foes)
	if n > 0 && n <= len(r.PackReward) && r.PackReward[n-1] > 0 {
		xp *= r.PackReward[n-1] / float64(n)
	}
	return int(math.Round(xp))
}

// autoTurn hành động theo chính sách tự động: kỹ năng phù hợp nhất, không có thì đòn thường vào địch yếu máu nhất.
func (f *fight) autoTurn(u *battle.Unit, player bool) {
	if s, rank, t := f.policy(u, player); s != nil {
		if ts := f.targets(u, *s, t); f.valid(u, *s, ts) {
			f.cast(u, *s, rank, ts)
			return
		}
	}
	foes := byID(living(foesOf(f.b, u)))
	if len(foes) == 0 {
		return
	}
	t := foes[0]
	for _, x := range foes[1:] {
		if x.HP*t.MaxHP < t.HP*x.MaxHP {
			t = x
		}
	}
	f.basic(u, t)
}

func (f *fight) enemyTurn(u *battle.Unit) { f.autoTurn(u, false) }
