package character

import (
	"fmt"
	"phimond/server/internal/content"
	"phimond/server/internal/inventory"
)

// P19c — hiệu ứng thời gian: chia EXP và nhân EXP (D33, thiết kế §12). Đồng hồ chỉ chạy khi nhân vật
// có phiên chơi: transport gọi sys.effects_resume khi mở phiên và sys.effects_pause khi phiên cuối đóng.
// Nhân 2/nhân 3 không cộng dồn: chỉ hiệu ứng nhân cao nhất chạy, mức thấp đứng yên.

const (
	EffectExpShare = "exp_share"
	EffectExpBoost = "exp_boost"
	// crashGraceMS: server sập không kịp pause thì chỉ tính tối đa tới last_seen + 60 s.
	crashGraceMS = 60_000
	// defaultEffectMaxMS: trần tổng thời gian còn lại của một hiệu ứng (600 phút).
	defaultEffectMaxMS = 600 * 60_000
)

// TimedEffect là một hiệu ứng thời gian của nhân vật.
type TimedEffect struct {
	Kind       string `json:"kind"`
	Multiplier int    `json:"multiplier,omitempty"`
	// RemainingMS: thời gian còn lại tính tới RunningSinceMS (hoặc tới lúc dừng gần nhất).
	RemainingMS int64 `json:"remaining_ms"`
	// RunningSinceMS: > 0 khi đang chạy (Unix ms), 0 khi đứng yên.
	RunningSinceMS int64 `json:"running_since_ms,omitempty"`
}

func (e *Engine) effectMaxMS() int64 {
	if v := e.Data.Rules.EffectMaxMS; v > 0 {
		return v
	}
	return defaultEffectMaxMS
}

// remainingAt: thời gian còn lại tại thời điểm at.
func (t TimedEffect) remainingAt(at int64) int64 {
	if t.RunningSinceMS > 0 && at > t.RunningSinceMS {
		return t.RemainingMS - (at - t.RunningSinceMS)
	}
	return t.RemainingMS
}

// endsAt: thời điểm hết (chỉ có nghĩa khi đang chạy).
func (t TimedEffect) endsAt() int64 { return t.RunningSinceMS + t.RemainingMS }

// settleEffects dừng mọi đồng hồ tại stopAt, bỏ hiệu ứng đã hết, rồi (nếu online) chạy lại từ startAt:
// chia EXP luôn chạy; trong các nhân EXP chỉ mức cao nhất chạy.
func (c *Character) settleEffects(stopAt, startAt int64, online bool) (expired []TimedEffect) {
	kept := c.Effects[:0:0]
	for _, t := range c.Effects {
		t.RemainingMS = t.remainingAt(stopAt)
		t.RunningSinceMS = 0
		if t.RemainingMS <= 0 {
			expired = append(expired, t)
			continue
		}
		kept = append(kept, t)
	}
	c.Effects = kept
	if !online {
		return expired
	}
	top := -1
	for i, t := range c.Effects {
		if t.Kind == EffectExpBoost && (top < 0 || t.Multiplier > c.Effects[top].Multiplier) {
			top = i
		}
	}
	for i := range c.Effects {
		if c.Effects[i].Kind != EffectExpBoost || i == top {
			c.Effects[i].RunningSinceMS = startAt
		}
	}
	return expired
}

func effectName(t TimedEffect) string {
	switch t.Kind {
	case EffectExpBoost:
		return fmt.Sprintf("Nhân %d EXP", t.Multiplier)
	case EffectGoldBoost:
		return fmt.Sprintf("Thêm %d%% vàng", t.Multiplier-100)
	case EffectDropBoost:
		return fmt.Sprintf("Thêm %d%% tỉ lệ rơi đồ", t.Multiplier-100)
	}
	return "Chia EXP"
}

// boostPct: phần trăm của hiệu ứng kind áp cho trận bắt đầu lúc startedMS (100 = không có).
// Giống battleExpBonus: trận bắt đầu khi hiệu ứng còn chạy vẫn được tính dù kết thúc sau khi hết giờ.
func (e *Engine) boostPct(c *Character, kind string, startedMS int64) int {
	pct, now := 100, e.nowMS()
	for _, t := range c.Effects {
		if t.Kind != kind || t.RunningSinceMS == 0 {
			continue
		}
		if t.remainingAt(now) > 0 || (startedMS > 0 && t.endsAt() > startedMS) {
			pct = max(pct, t.Multiplier)
		}
	}
	return pct
}

func expiredEvents(list []TimedEffect) []Event {
	var ev []Event
	for _, t := range list {
		ev = append(ev, event("effect_end", effectName(t)+" đã hết"))
	}
	return ev
}

// resumeEffects: mở phiên. Nếu lần trước chưa kịp dừng (server sập), chỉ tính tới last_seen + 60 s.
func (e *Engine) resumeEffects(c *Character) []Event {
	if len(c.Effects) == 0 {
		return nil
	}
	now := e.nowMS()
	stop := now
	for _, t := range c.Effects {
		if t.RunningSinceMS > 0 {
			if limit := c.LastSeenMS + crashGraceMS; c.LastSeenMS > 0 && limit < stop {
				stop = max(limit, t.RunningSinceMS)
			}
		}
	}
	return expiredEvents(c.settleEffects(stop, now, true))
}

// pauseEffects: phiên cuối đóng (thoát, mất mạng, AFK, đổi nhân vật).
func (e *Engine) pauseEffects(c *Character) []Event {
	if len(c.Effects) == 0 {
		return nil
	}
	now := e.nowMS()
	return expiredEvents(c.settleEffects(now, now, false))
}

// activateEffect: dùng item chia/nhân EXP — cộng thời gian vào hiệu ứng cùng loại (cùng mức nhân).
func (e *Engine) activateEffect(c *Character, kind string, mult int, dur int64) error {
	if dur <= 0 {
		return fmt.Errorf("Vật phẩm không có thời lượng")
	}
	now := e.nowMS()
	c.settleEffects(now, now, true)
	for i := range c.Effects {
		t := &c.Effects[i]
		if t.Kind == kind && t.Multiplier == mult {
			if t.RemainingMS+dur > e.effectMaxMS() {
				return fmt.Errorf("%s đã gần đầy thời gian (tối đa %d phút)", effectName(*t), e.effectMaxMS()/60_000)
			}
			t.RemainingMS += dur
			c.settleEffects(now, now, true)
			return nil
		}
	}
	if dur > e.effectMaxMS() {
		return fmt.Errorf("Thời lượng vượt trần")
	}
	c.Effects = append(c.Effects, TimedEffect{Kind: kind, Multiplier: mult, RemainingMS: dur})
	c.settleEffects(now, now, true)
	return nil
}

// battleExpBonus: hiệu ứng áp cho trận vừa kết thúc. Trận bắt đầu khi hiệu ứng còn chạy vẫn được tính dù
// kết thúc sau khi hết giờ. Trả (chia EXP?, hệ số nhân) và dọn hiệu ứng đã hết.
func (e *Engine) battleExpBonus(c *Character, startedMS int64) (share bool, mult int, ev []Event) {
	mult = 1
	now := e.nowMS()
	// Bàn giao nhân EXP: hiệu ứng nhân cao hơn đã hết TRƯỚC khi trận bắt đầu thì mức thấp hơn (đang đứng yên)
	// phải chạy từ lúc đó, nếu không trận đầu tiên sau khi hết giờ mất hệ số nhân. Lặp để xử lý chuỗi x3 → x2.
	for startedMS > 0 {
		first := int64(0)
		for _, t := range c.Effects {
			if t.RunningSinceMS > 0 && t.endsAt() <= startedMS && (first == 0 || t.endsAt() < first) {
				first = t.endsAt()
			}
		}
		if first == 0 {
			break
		}
		ev = append(ev, expiredEvents(c.settleEffects(first, first, true))...)
	}
	for _, t := range c.Effects {
		if t.RunningSinceMS == 0 {
			continue
		}
		if t.remainingAt(now) > 0 || (startedMS > 0 && t.endsAt() > startedMS) {
			if t.Kind == EffectExpShare {
				share = true
			}
			if t.Kind == EffectExpBoost && t.Multiplier > mult {
				mult = t.Multiplier
			}
		}
	}
	ev = append(ev, expiredEvents(c.settleEffects(now, now, true))...)
	return share, mult, ev
}

// useItem mở rộng item.use cho các tác dụng P19 (chia/nhân EXP, mở rộng túi). heal/mp giữ luồng cũ.
func (e *Engine) useEffectItem(c *Character, it content.Item) ([]Event, error) {
	if it.Use == nil || !has(it.Use.Contexts, "field") {
		return nil, fmt.Errorf("Không dùng được vật phẩm này")
	}
	if c.Inventory[it.ID] < 1 {
		return nil, fmt.Errorf("Không đủ vật phẩm")
	}
	fx := it.Use.Effect
	msg := ""
	switch fx.Type {
	case "timed_exp_share":
		if err := e.activateEffect(c, EffectExpShare, 0, fx.DurationMS); err != nil {
			return nil, err
		}
		msg = fmt.Sprintf("Chia EXP: cả đội nhận EXP thêm %d phút chơi", fx.DurationMS/60_000)
	case "timed_exp_boost":
		if fx.Multiplier < 2 {
			return nil, fmt.Errorf("Vật phẩm nhân EXP không hợp lệ")
		}
		if err := e.activateEffect(c, EffectExpBoost, fx.Multiplier, fx.DurationMS); err != nil {
			return nil, err
		}
		msg = fmt.Sprintf("Nhân %d EXP thêm %d phút chơi", fx.Multiplier, fx.DurationMS/60_000)
	case "expand_bag":
		cur := e.bagCapacity(c)
		if fx.Slots < 1 || cur >= e.Data.Rules.BagSlotsMax {
			return nil, fmt.Errorf("Túi đã mở rộng tối đa (%d ô)", e.Data.Rules.BagSlotsMax)
		}
		c.BagSlots = min(e.Data.Rules.BagSlotsMax, cur+fx.Slots)
		msg = fmt.Sprintf("Túi mở rộng lên %d ô", c.BagSlots)
	case "expand_pet_storage":
		r := e.Data.Rules
		cur := e.petCapacity(c)
		if r.PetStorageBase == 0 || fx.Slots < 1 || cur >= r.PetStorageMax {
			return nil, fmt.Errorf("Kho linh thú đã mở rộng tối đa (%d chỗ)", r.PetStorageMax)
		}
		c.PetSlots = min(r.PetStorageMax, cur+fx.Slots) - r.PetStorageBase
		msg = fmt.Sprintf("Kho linh thú mở rộng lên %d chỗ", e.petCapacity(c))
	case "learn_blueprint":
		return nil, fmt.Errorf("Học công thức từ bản vẽ chưa mở ở bản này")
	default:
		return nil, fmt.Errorf("Không dùng được vật phẩm này")
	}
	if err := inventory.Remove(c.Inventory, it.ID, 1); err != nil {
		return nil, err
	}
	return []Event{event("item_spend", "Used "+it.Name), event("effect_start", msg)}, nil
}

// EffectsView: hiệu ứng cho client (thời gian còn lại tính tới bây giờ).
func (e *Engine) effectsView(c *Character) []map[string]any {
	now := e.nowMS()
	out := []map[string]any{}
	for _, t := range c.Effects {
		out = append(out, map[string]any{"kind": t.Kind, "multiplier": t.Multiplier, "remaining_ms": max(0, t.remainingAt(now)), "running": t.RunningSinceMS > 0})
	}
	return out
}
