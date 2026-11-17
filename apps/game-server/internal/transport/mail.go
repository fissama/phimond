package transport

import (
	"context"
	"encoding/json"
	"errors"
	"log"
	"net/http"
	"phimond/server/internal/character"
	"phimond/server/internal/mail"
	"time"
)

// P19b — hòm thư phía mạng: GET /api/mail (chỉ đọc) và gửi quà event khi mở phiên.

type mailView struct {
	ID        string           `json:"id"`
	Kind      string           `json:"kind"`
	Title     string           `json:"title"`
	Body      string           `json:"body"`
	Attach    mail.Attachments `json:"attachments"`
	CreatedAt time.Time        `json:"created_at"`
	Claimed   bool             `json:"claimed"`
}

func (s *Server) listMail(w http.ResponseWriter, r *http.Request) {
	id, ok := s.authenticate(w, r)
	if !ok {
		return
	}
	rows, e := s.Store.ListMail(r.Context(), id, 20)
	if e != nil {
		fail(w, 503, "mailbox unavailable; try again")
		return
	}
	out := make([]mailView, 0, len(rows))
	open := 0
	for _, m := range rows {
		if m.ClaimedAt == nil {
			open++
		}
		out = append(out, mailView{ID: m.ID, Kind: m.Kind, Title: m.Title, Body: m.Body, Attach: m.Attach, CreatedAt: m.CreatedAt, Claimed: m.ClaimedAt != nil})
	}
	jsonResponse(w, 200, map[string]any{"mail": out, "unclaimed": open})
}

// deliverEvents gửi quà event đang mở cho nhân vật vừa mở phiên. Mỗi event một thư (khóa event:<id>);
// lỗi chỉ ghi log, không chặn vào game (lần mở phiên sau thử lại).
func (s *Server) deliverEvents(ctx context.Context, id string, raw json.RawMessage) {
	if s.Game == nil || len(s.Game.Data.Events) == 0 {
		return
	}
	var c character.Character
	if json.Unmarshal(raw, &c) != nil || c.Draft {
		return
	}
	now := time.Now()
	for evID, ev := range s.Game.Data.Events {
		if !ev.Active(now) || c.Level < ev.MinTrainerLv {
			continue
		}
		d := mail.Draft{ID: "ev_" + evID + "_" + id, CharacterID: id, Kind: mail.KindEvent, SourceKey: "event:" + evID, Title: ev.Title, Body: ev.Body, MustDeliver: true,
			Attach: mail.Attachments{Items: ev.Items, Crystals: ev.Crystals, Gold: ev.Gold}}
		if len(d.ID) > 64 {
			d.ID = d.ID[:64]
		}
		if e := s.Store.InsertMail(ctx, d); e != nil && !errors.Is(e, mail.ErrDuplicate) {
			log.Printf("event mail %s → %s: %v", evID, id, e)
		}
	}
}
