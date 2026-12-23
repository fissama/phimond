package character

import (
	"errors"
	"fmt"
	"phimond/server/internal/inventory"
	"phimond/server/internal/mail"
	"strings"
)

// P19b — hòm thư phía luật chơi (thiết kế §10). Thư lưu ở bảng riêng qua mail.Tx; mọi thao tác thư
// được ghi cùng commit với state + receipt, nên retry/reconnect không tạo/nhận thư hai lần.

var errMailUnavailable = errors.New("Hòm thư chưa sẵn sàng, hãy thử lại")

// fatalMail: lỗi hạ tầng khi đóng thư; hủy cả lệnh thay vì bỏ qua thư đó.
type fatalMail struct{ error }

func (f fatalMail) Unwrap() error { return f.error }

const defaultMailboxSoftCap = 100

func (e *Engine) mailSoftCap() int {
	if n := e.Data.Rules.MailboxSoftCap; n > 0 {
		return n
	}
	return defaultMailboxSoftCap
}

// sendMail tạo một thư mới cho nhân vật. Thư không bắt buộc (must_deliver=false) bị bỏ khi hòm thư vượt
// trần mềm; khi đó trả ok=false để người gọi báo ở chat hệ thống.
func (e *Engine) sendMail(c *Character, d mail.Draft) (ok bool, err error) {
	_, ok, err = e.sendMailID(c, d)
	return ok, err
}

// sendMailID như sendMail, trả thêm id thư (dùng khi state cần trỏ tới thư, ví dụ pet chờ thư).
func (e *Engine) sendMailID(c *Character, d mail.Draft) (id string, ok bool, err error) {
	if c.box == nil {
		return "", false, errMailUnavailable
	}
	if !d.MustDeliver {
		rows, err := c.box.Unclaimed()
		if err != nil {
			return "", false, err
		}
		if len(rows) >= e.mailSoftCap() {
			return "", false, nil
		}
	}
	d.ID = c.id("mail")
	d.CharacterID = c.ID
	if d.SourceKey == "" {
		d.SourceKey = "auto:" + d.ID
	}
	return d.ID, true, c.box.Send(d)
}

// deliverItems đưa đồ vào túi; phần không vừa đi vào thư (quest/trả đồ: luôn nhận; đồ rơi: gộp vào thư
// "Đồ chờ do túi đầy" đang mở). Không có hòm thư thì phần dư làm lệnh bị từ chối (không mất đồ).
func (e *Engine) deliverItems(c *Character, items map[string]int, kind, key, title string) ([]Event, error) {
	fits, rest := inventory.Fit(c.Inventory, e.Data.Items, items, e.bagCapacity(c), bagInstanceSlots(c))
	if len(rest) > 0 && c.box == nil && kind == mail.KindOverflow {
		// Đồ rơi khi không có hòm thư (chỉ ở đường chạy không bền, ví dụ test): bỏ phần dư và báo.
		inventory.Add(c.Inventory, fits)
		return []Event{event("item_lost", "Túi đầy: "+e.itemList(rest)+" bị bỏ")}, nil
	}
	if len(rest) > 0 && c.box == nil {
		return nil, errBagFull(inventory.Need(c.Inventory, e.Data.Items, items, e.bagCapacity(c), bagInstanceSlots(c)))
	}
	inventory.Add(c.Inventory, fits)
	if len(rest) == 0 {
		return nil, nil
	}
	names := e.itemList(rest)
	if kind == mail.KindOverflow {
		rows, err := c.box.Unclaimed()
		if err != nil {
			return nil, err
		}
		for _, r := range rows {
			if r.Kind == mail.KindOverflow {
				if err := c.box.Merge(r.ID, rest); err != nil {
					return nil, err
				}
				return []Event{event("mail_new", "Túi đầy: "+names+" đã vào hòm thư")}, nil
			}
		}
		ok, err := e.sendMail(c, mail.Draft{Kind: mail.KindOverflow, Title: "Đồ chờ do túi đầy", Body: "Đồ nhận được khi túi đầy. Dọn túi rồi nhận lại ở đây.", Attach: mail.Attachments{Items: rest}})
		if err != nil {
			return nil, err
		}
		if !ok {
			return []Event{event("item_lost", "Túi và hòm thư đều đầy: "+names+" bị bỏ")}, nil
		}
		return []Event{event("mail_new", "Túi đầy: "+names+" đã vào hòm thư")}, nil
	}
	if _, err := e.sendMail(c, mail.Draft{Kind: kind, SourceKey: key, Title: title, Body: "Túi đầy nên phần này được gửi vào hòm thư.", Attach: mail.Attachments{Items: rest}, MustDeliver: true}); err != nil {
		return nil, err
	}
	return []Event{event("mail_new", "Túi đầy: "+names+" đã vào hòm thư")}, nil
}

func (e *Engine) itemList(items map[string]int) string {
	parts := []string{}
	for _, id := range sortedKeys(items) {
		name := id
		if it, ok := e.Data.Items[id]; ok {
			name = it.Name
		}
		parts = append(parts, fmt.Sprintf("%s ×%d", name, items[id]))
	}
	return strings.Join(parts, ", ")
}

// claimOne áp một thư vào state: kiểm đủ ô cho TOÀN BỘ đính kèm, nhận trọn thư hoặc không nhận gì.
// Phần không còn tồn tại trong game (vật phẩm/linh thú đã gỡ khỏi danh mục) được bỏ qua kèm thông báo, để thư
// không bao giờ kẹt vĩnh viễn và chấm đỏ không treo mãi.
func (e *Engine) claimOne(c *Character, r mail.Row) ([]Event, error) {
	a := r.Attach
	var skipped []Event
	// P14: trang bị chờ thư nằm sẵn trong state (cờ HeldByMail); nhận thư chỉ gỡ cờ, mỗi món cần 1 ô túi.
	var heldGear []*GearItem
	for _, id := range a.EquipmentIDs {
		found := false
		for _, g := range c.Gear {
			if g.ID == id && g.HeldByMail == r.ID {
				heldGear = append(heldGear, g)
				found = true
			}
		}
		if !found {
			skipped = append(skipped, event("item_lost", "Trang bị trong thư không còn, bỏ qua"))
		}
	}
	if len(a.Items) > 0 {
		valid := map[string]int{}
		gone := map[string]int{}
		for id, n := range a.Items {
			if _, ok := e.Data.Items[id]; ok {
				valid[id] = n
			} else {
				gone[id] = n
			}
		}
		if len(gone) > 0 {
			skipped = append(skipped, event("item_lost", "Không còn trong game, bỏ qua: "+e.itemList(gone)))
			a.Items = valid
		}
	}
	if len(a.GrantPets) > 0 {
		valid := a.GrantPets[:0:0]
		for _, g := range a.GrantPets {
			if _, ok := e.Data.Species[g.SpeciesID]; !ok || g.Level < 1 {
				skipped = append(skipped, event("item_lost", "Linh thú không còn trong game, bỏ qua: "+g.SpeciesID))
				continue
			}
			valid = append(valid, g)
		}
		a.GrantPets = valid
	}
	for _, id := range a.PetIDs {
		held := false
		for _, p := range c.Pets {
			held = held || (p.ID == id && p.HeldByMail == r.ID)
		}
		if !held {
			skipped = append(skipped, event("item_lost", "Linh thú trong thư không còn, bỏ qua"))
		}
	}
	if need := inventory.Need(c.Inventory, e.Data.Items, a.Items, e.bagCapacity(c), bagInstanceSlots(c)+len(heldGear)); need > 0 {
		return nil, errBagFull(need)
	}
	// P03: linh thú trong thư (chờ về kho + tặng mới) cần đủ chỗ kho; nhận trọn thư hoặc không.
	incoming := len(a.GrantPets)
	for _, id := range a.PetIDs {
		for _, p := range c.Pets {
			if p.ID == id && p.HeldByMail == r.ID {
				incoming++
			}
		}
	}
	if incoming > 0 {
		if err := e.petRoom(c, incoming); err != nil {
			return nil, err
		}
	}
	ev := append([]Event{event("mail_claim", "Đã nhận thư: "+r.Title)}, skipped...)
	inventory.Add(c.Inventory, a.Items)
	if len(a.Items) > 0 {
		ev = append(ev, event("item_gain", e.itemList(a.Items)))
	}
	if a.Gold > 0 {
		c.Gold += a.Gold
		ev = append(ev, currencyEvent("gold", a.Gold, "mail:"+r.Kind, r.ID, c.Gold, fmt.Sprintf("Received %d gold", a.Gold)))
	}
	if a.Crystals > 0 {
		c.Crystals += a.Crystals
		ev = append(ev, currencyEvent("crystals", a.Crystals, "mail:"+r.Kind, r.ID, c.Crystals, fmt.Sprintf("Nhận %d Tinh Thạch", a.Crystals)))
	}
	for _, id := range a.PetIDs {
		for _, p := range c.Pets {
			if p.ID == id && p.HeldByMail == r.ID {
				p.HeldByMail = ""
				ev = append(ev, event("pet_return", p.Name+" đã về kho"))
			}
		}
	}
	for _, g := range heldGear {
		g.HeldByMail = ""
		ev = append(ev, event("gear_return", e.gearLabel(g)+" đã về túi"))
	}
	for _, g := range a.GrantPets {
		p := e.NewPet(c, g.SpeciesID, g.Level)
		c.Pets = append(c.Pets, p)
		ev = append(ev, event("pet_gain", p.Name+" đã đến"))
	}
	c.ensureMain()
	if err := c.box.Claim(r.ID); err != nil {
		// Sau khi state đã đổi: lỗi hạ tầng phải hủy cả lệnh (copy-on-success), không được "bỏ qua thư".
		return nil, fatalMail{err}
	}
	return ev, nil
}

func (e *Engine) mailClaim(c *Character, id string) ([]Event, error) {
	if c.box == nil {
		return nil, errMailUnavailable
	}
	rows, err := c.box.Unclaimed()
	if err != nil {
		return nil, err
	}
	for _, r := range rows {
		if r.ID == id {
			return e.claimOne(c, r)
		}
	}
	return nil, fmt.Errorf("Thư không tồn tại hoặc đã nhận")
}

// mailClaimAll nhận lần lượt thư cũ → mới. Thư không nhận được (túi không đủ chỗ, trang bị chưa mở) được bỏ qua
// để không chặn các thư phía sau; thư bị bỏ qua vẫn nằm trong hòm thư. Không nhận được thư nào thì trả lỗi đầu tiên.
func (e *Engine) mailClaimAll(c *Character) ([]Event, error) {
	if c.box == nil {
		return nil, errMailUnavailable
	}
	rows, err := c.box.Unclaimed()
	if err != nil {
		return nil, err
	}
	var ev []Event
	var firstErr error
	left := 0
	for _, r := range rows {
		// claimOne kiểm hết điều kiện TRƯỚC khi đổi state, nên thư bị từ chối không để lại thay đổi dở dang.
		got, err := e.claimOne(c, r)
		if err != nil {
			var fatal fatalMail
			if errors.Is(err, errMailUnavailable) || errors.As(err, &fatal) {
				return nil, err
			}
			if firstErr == nil {
				firstErr = err
			}
			left++
			continue
		}
		ev = append(ev, got...)
	}
	if len(ev) == 0 {
		if firstErr != nil {
			return nil, firstErr
		}
		return nil, fmt.Errorf("Không có thư nào để nhận")
	}
	if left > 0 {
		ev = append(ev, event("mail_stop", fmt.Sprintf("Còn %d thư chưa nhận được: %s", left, firstErr.Error())))
	}
	return ev, nil
}

// checkMilestones gửi thư thưởng mốc (Tinh Thạch, D29) khi điều kiện vừa thỏa; mỗi mốc một lần/nhân vật.
func (e *Engine) checkMilestones(c *Character) []Event {
	var ev []Event
	for _, id := range e.Data.MilestoneIDs() {
		if c.Milestones[id] {
			continue
		}
		m := e.Data.Milestones[id]
		if !e.milestoneMet(c, m.Kind, m.Value) {
			continue
		}
		if c.Milestones == nil {
			c.Milestones = map[string]bool{}
		}
		c.Milestones[id] = true
		if _, err := e.sendMail(c, mail.Draft{Kind: mail.KindMilestone, SourceKey: "milestone:" + id, Title: m.Title, Body: m.Body, MustDeliver: true,
			Attach: mail.Attachments{Items: m.Items, Crystals: m.Crystals, Gold: m.Gold}}); err != nil {
			delete(c.Milestones, id) // thử lại ở lệnh sau
			continue
		}
		ev = append(ev, event("mail_new", "Đạt mốc: "+m.Title))
	}
	return ev
}

func (e *Engine) milestoneMet(c *Character, kind string, value int) bool {
	switch kind {
	case "trainer_level":
		return c.Level >= value
	case "pet_generation":
		for _, p := range c.withEggs() {
			if p.Generation >= value {
				return true
			}
		}
	case "pet_star":
		for _, p := range c.withEggs() {
			if p.Star >= value {
				return true
			}
		}
	case "pets_owned":
		return len(c.Pets)+len(c.Archive) >= value // kể cả con đã rời tay, như trước P16
	}
	return false
}
