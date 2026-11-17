package character

import (
	"fmt"
	"phimond/server/internal/mail"
	"phimond/server/internal/pet"
)

// P19d — móc cho phase sau (thiết kế §10.6–§10.7). P19 sở hữu luật nhận/thư; P14/P16 chỉ gọi các hàm này
// trong CÙNG lệnh dung hợp/hoàn nguyên/tách, không tự ghi thư.
//
//   - Đồ chồng được (vật phẩm): deliverItems(c, items, mail.KindQuestOverflow|…, key, title) — vào túi tới khi
//     hết ô, phần dư vào một thư bắt buộc nhận.
//   - Pet bố mẹ khôi phục khi kho đầy (R03b, P16): holdPetsInMail — pet ở lại state, gắn cờ chờ thư, mỗi pet
//     một thư riêng để nhận lần lượt khi kho có chỗ.
//   - Trang bị tháo ra (R03a, P14): P14 thêm instance trang bị vào state; phần không vừa túi gắn vị trí thư và
//     đưa id vào Attachments.EquipmentIDs. Hiện claimOne từ chối thư có trang bị ("chưa mở") tới khi P14 có.

// holdPetsInMail đưa các pet (đã có trong c.Pets) vào hòm thư theo thứ tự cho trước. key: khóa của lệnh gọi
// (ví dụ "split:<request>") để thư không trùng khi retry.
func (e *Engine) holdPetsInMail(c *Character, pets []*pet.Pet, key, title string) ([]Event, error) {
	var ev []Event
	for _, p := range pets {
		owned := false
		for _, q := range c.Pets {
			owned = owned || q == p
		}
		if !owned || p.HeldByMail != "" {
			return nil, fmt.Errorf("pet %s không thể đưa vào hòm thư", p.ID)
		}
		id, _, err := e.sendMailID(c, mail.Draft{Kind: mail.KindPetReturn, SourceKey: key + ":" + p.ID, Title: title,
			Body:   p.Name + " chờ trong hòm thư vì kho linh thú đã đầy. Dọn kho rồi nhận lại; cấp độ và chỉ số giữ nguyên.",
			Attach: mail.Attachments{PetIDs: []string{p.ID}}, MustDeliver: true})
		if err != nil {
			return nil, err
		}
		p.HeldByMail = id
		if c.ActivePetID == p.ID {
			c.ActivePetID = ""
		}
		ev = append(ev, event("mail_new", p.Name+" đang chờ trong hòm thư"))
	}
	if c.ActivePetID == "" {
		if ids := c.EffectiveParty(); len(ids) > 0 {
			c.ActivePetID = ids[0]
		}
	}
	return ev, nil
}
