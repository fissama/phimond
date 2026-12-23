package content

import (
	"fmt"
	"sort"
	"time"
)

// P19b — mốc Tinh Thạch và quà event (thiết kế §11). Danh sách mốc/lượng thuộc P04/P15; P19 chỉ có khung.

// Milestone: thưởng một lần mỗi nhân vật khi đạt điều kiện. Kind: trainer_level, pet_generation, pet_star, pets_owned.
type Milestone struct {
	Kind     string         `json:"kind"`
	Value    int            `json:"value"`
	Title    string         `json:"title"`
	Body     string         `json:"body,omitempty"`
	Crystals int            `json:"crystals,omitempty"`
	Gold     int            `json:"gold,omitempty"`
	Items    map[string]int `json:"items,omitempty"`
}

// Event: quà gửi vào hòm thư khi nhân vật mở phiên trong cửa sổ thời gian (một lần/nhân vật).
type Event struct {
	Start         time.Time      `json:"start"`
	End           time.Time      `json:"end"`
	MinTrainerLv  int            `json:"min_trainer_level,omitempty"`
	CreatedBefore *time.Time     `json:"created_before,omitempty"`
	Title         string         `json:"title"`
	Body          string         `json:"body,omitempty"`
	Crystals      int            `json:"crystals,omitempty"`
	Gold          int            `json:"gold,omitempty"`
	Items         map[string]int `json:"items,omitempty"`
}

// Active báo event đang trong cửa sổ.
func (ev Event) Active(now time.Time) bool { return !now.Before(ev.Start) && now.Before(ev.End) }

// MilestoneIDs trả id mốc theo thứ tự ổn định.
func (c *Catalog) MilestoneIDs() []string {
	ids := make([]string, 0, len(c.Milestones))
	for id := range c.Milestones {
		ids = append(ids, id)
	}
	sort.Strings(ids)
	return ids
}

func (c *Catalog) validateRewards(where, src string, items map[string]int, crystals, gold int) error {
	if crystals < 0 || gold < 0 {
		return fmt.Errorf("%s: thưởng âm", where)
	}
	for id, n := range items {
		it, ok := c.Items[id]
		if !ok || n < 1 {
			return fmt.Errorf("%s: vật phẩm %q không hợp lệ", where, id)
		}
		if !it.HasSource(src) {
			return fmt.Errorf("%s: %s không cho phép nguồn %s", where, id, src)
		}
	}
	return nil
}

func (c *Catalog) validateEventsAndMilestones() error {
	kinds := []string{"trainer_level", "pet_generation", "pet_star", "pets_owned"}
	for id, m := range c.Milestones {
		if !contains(kinds, m.Kind) || m.Value < 1 || m.Title == "" {
			return fmt.Errorf("mốc %s không hợp lệ", id)
		}
		if err := c.validateRewards("mốc "+id, "milestone", m.Items, m.Crystals, m.Gold); err != nil {
			return err
		}
	}
	for id, ev := range c.Events {
		if ev.Title == "" || !ev.End.After(ev.Start) || len(id) > 24 {
			return fmt.Errorf("event %s không hợp lệ", id)
		}
		// Nhân vật chưa lưu ngày tạo nên không kiểm được điều kiện này: từ chối thay vì gửi quà cho mọi người.
		if ev.CreatedBefore != nil {
			return fmt.Errorf("event %s: created_before chưa hỗ trợ", id)
		}
		if err := c.validateRewards("event "+id, "event", ev.Items, ev.Crystals, ev.Gold); err != nil {
			return err
		}
	}
	if c.Rules.MailboxSoftCap < 1 {
		return fmt.Errorf("rules: mailbox_soft_cap phải ≥ 1")
	}
	return nil
}
