package persistence

import (
	"context"
	"database/sql"
	"encoding/json"
	"errors"
	"fmt"
	"phimond/server/internal/mail"
)

// P19b — lưu hòm thư ở bảng `mail` (migration 004). Thư của nhân vật đọc/ghi trong CÙNG transaction
// với state + receipt (MutateMail); admin/event chỉ INSERT dòng thư, không đụng blob nhân vật.

// sqlMailTx triển khai mail.Tx trên một *sql.Tx đã khóa dòng nhân vật.
type sqlMailTx struct {
	ctx    context.Context
	tx     *sql.Tx
	charID string
	loaded bool
	rows   []mail.Row
	sends  []mail.Draft
	claims []string
	merges map[string]map[string]int
}

const mailColumns = "id, character_id, kind, source_key, title, body, attachments, must_deliver, created_at, claimed_at"

func scanMail(sc interface{ Scan(...any) error }) (mail.Row, error) {
	var r mail.Row
	var att []byte
	var claimed sql.NullTime
	if e := sc.Scan(&r.ID, &r.CharacterID, &r.Kind, &r.SourceKey, &r.Title, &r.Body, &att, &r.MustDeliver, &r.CreatedAt, &claimed); e != nil {
		return r, e
	}
	if e := json.Unmarshal(att, &r.Attach); e != nil {
		return r, fmt.Errorf("mail %s: attachments: %w", r.ID, e)
	}
	if claimed.Valid {
		t := claimed.Time
		r.ClaimedAt = &t
	}
	return r, nil
}

func (t *sqlMailTx) Unclaimed() ([]mail.Row, error) {
	if !t.loaded {
		rows, e := t.tx.QueryContext(t.ctx, "SELECT "+mailColumns+" FROM mail WHERE character_id=? AND claimed_at IS NULL ORDER BY created_at, id FOR UPDATE", t.charID)
		if e != nil {
			return nil, e
		}
		defer rows.Close()
		for rows.Next() {
			r, e := scanMail(rows)
			if e != nil {
				return nil, e
			}
			t.rows = append(t.rows, r)
		}
		if e = rows.Err(); e != nil {
			return nil, e
		}
		t.loaded = true
	}
	out := make([]mail.Row, len(t.rows))
	for i, r := range t.rows {
		out[i] = r
		if r.Attach.Items != nil {
			out[i].Attach.Items = map[string]int{}
			for k, v := range r.Attach.Items {
				out[i].Attach.Items[k] = v
			}
		}
	}
	return out, nil
}
func (t *sqlMailTx) Send(d mail.Draft) error { t.sends = append(t.sends, d); return nil }
func (t *sqlMailTx) Claim(id string) error  { t.claims = append(t.claims, id); return nil }
func (t *sqlMailTx) Merge(id string, items map[string]int) error {
	if t.merges == nil {
		t.merges = map[string]map[string]int{}
	}
	if t.merges[id] == nil {
		t.merges[id] = map[string]int{}
	}
	for k, v := range items {
		t.merges[id][k] += v
	}
	return nil
}

func insertMail(ctx context.Context, q interface {
	ExecContext(context.Context, string, ...any) (sql.Result, error)
}, d mail.Draft) error {
	att, e := json.Marshal(d.Attach)
	if e != nil {
		return e
	}
	_, e = q.ExecContext(ctx, "INSERT INTO mail(id, character_id, kind, source_key, title, body, attachments, must_deliver) VALUES (?,?,?,?,?,?,?,?)",
		d.ID, d.CharacterID, d.Kind, d.SourceKey, d.Title, d.Body, string(att), d.MustDeliver)
	if isDup(e) {
		return mail.ErrDuplicate
	}
	return e
}

// flush ghi các thao tác đã đệm (sau khi lệnh thành công, trước commit).
func (t *sqlMailTx) flush(requestID string) error {
	for _, id := range t.claims {
		res, e := t.tx.ExecContext(t.ctx, "UPDATE mail SET claimed_at=UTC_TIMESTAMP(6), claim_request_id=? WHERE id=? AND character_id=? AND claimed_at IS NULL", requestID, id, t.charID)
		if e != nil {
			return e
		}
		if n, _ := res.RowsAffected(); n != 1 {
			return errors.New("mail: thư đã được nhận hoặc không tồn tại")
		}
	}
	for id, items := range t.merges {
		var base *mail.Row
		for i := range t.rows {
			if t.rows[i].ID == id {
				base = &t.rows[i]
			}
		}
		if base == nil {
			return errors.New("mail: gộp vào thư chưa khóa")
		}
		att := base.Attach
		merged := map[string]int{}
		for k, v := range att.Items {
			merged[k] = v
		}
		for k, v := range items {
			merged[k] += v
		}
		att.Items = merged
		b, e := json.Marshal(att)
		if e != nil {
			return e
		}
		if _, e = t.tx.ExecContext(t.ctx, "UPDATE mail SET attachments=? WHERE id=? AND character_id=? AND claimed_at IS NULL", string(b), id, t.charID); e != nil {
			return e
		}
	}
	for _, d := range t.sends {
		// Khóa source_key xác định (quest:<id>, milestone:<id>…) trùng nghĩa là đã gửi: bỏ qua, không nhân đôi.
		if e := insertMail(t.ctx, t.tx, d); e != nil && !errors.Is(e, mail.ErrDuplicate) {
			return e
		}
	}
	return nil
}

// MutateMail như Mutate nhưng cho hàm áp lệnh một cửa sổ hòm thư trong cùng transaction.
func (s *Store) MutateMail(ctx context.Context, id, requestID string, fn func(json.RawMessage, mail.Tx) (json.RawMessage, []AuditEvent, error)) (json.RawMessage, error) {
	return s.mutate(ctx, id, requestID, fn)
}

// ListMail trả thư chưa nhận (cũ → mới) + tối đa recent thư đã nhận gần nhất. Chỉ đọc.
func (s *Store) ListMail(ctx context.Context, charID string, recent int) ([]mail.Row, error) {
	var out []mail.Row
	rows, e := s.DB.QueryContext(ctx, "SELECT "+mailColumns+" FROM mail WHERE character_id=? AND claimed_at IS NULL ORDER BY created_at, id", charID)
	if e != nil {
		return nil, e
	}
	for rows.Next() {
		r, e := scanMail(rows)
		if e != nil {
			rows.Close()
			return nil, e
		}
		out = append(out, r)
	}
	rows.Close()
	rows, e = s.DB.QueryContext(ctx, "SELECT "+mailColumns+" FROM mail WHERE character_id=? AND claimed_at IS NOT NULL ORDER BY claimed_at DESC, id LIMIT ?", charID, recent)
	if e != nil {
		return nil, e
	}
	defer rows.Close()
	var done []mail.Row
	for rows.Next() {
		r, e := scanMail(rows)
		if e != nil {
			return nil, e
		}
		done = append(done, r)
	}
	for i := len(done) - 1; i >= 0; i-- {
		out = append(out, done[i])
	}
	return out, rows.Err()
}

// InsertMail gửi thư ngoài giao dịch nhân vật (event). mail.ErrDuplicate nếu đã gửi.
func (s *Store) InsertMail(ctx context.Context, d mail.Draft) error { return insertMail(ctx, s.DB, d) }

// Grant là một lệnh cấp quà của admin (CLI).
type Grant struct {
	ID          string
	Operator    string
	Reason      string
	CharacterID string
	Title       string
	Body        string
	Attach      mail.Attachments
}

// ResolveCharacter tìm id nhân vật theo username + ô (0..2).
func (s *Store) ResolveCharacter(ctx context.Context, username string, slot int) (string, string, error) {
	var id, state string
	e := s.DB.QueryRowContext(ctx, "SELECT c.id, c.state FROM characters c JOIN accounts a ON a.id=c.account_id WHERE a.username=? AND c.slot=?", username, slot).Scan(&id, &state)
	if errors.Is(e, sql.ErrNoRows) {
		return "", "", fmt.Errorf("không có nhân vật %s ô %d", username, slot)
	}
	return id, state, e
}

// CharacterState đọc state (để CLI in tên nhân vật khi chạy thử).
func (s *Store) CharacterState(ctx context.Context, id string) (string, error) {
	var state string
	e := s.DB.QueryRowContext(ctx, "SELECT state FROM characters WHERE id=?", id).Scan(&state)
	if errors.Is(e, sql.ErrNoRows) {
		return "", fmt.Errorf("không có nhân vật %s", id)
	}
	return state, e
}

// GrantMail ghi ledger admin_grants + thư trong một transaction. Chạy lại cùng grant id không gửi lần hai
// (khóa admin:<grant_id>); trả (false, nil) khi đã gửi trước đó.
func (s *Store) GrantMail(ctx context.Context, g Grant) (bool, error) {
	if g.ID == "" || g.Operator == "" || g.Reason == "" || g.CharacterID == "" {
		return false, errors.New("grant: thiếu id/operator/reason/character")
	}
	tx, e := s.DB.BeginTx(ctx, nil)
	if e != nil {
		return false, e
	}
	defer tx.Rollback()
	mailID := "grant_" + g.ID
	if len(mailID) > 64 {
		return false, errors.New("grant id quá dài")
	}
	e = insertMail(ctx, tx, mail.Draft{ID: mailID, CharacterID: g.CharacterID, Kind: mail.KindAdmin, SourceKey: "admin:" + g.ID, Title: g.Title, Body: g.Body, Attach: g.Attach, MustDeliver: true})
	if errors.Is(e, mail.ErrDuplicate) || isDup(e) {
		return false, nil
	}
	if e != nil {
		return false, e
	}
	payload, _ := json.Marshal(g.Attach)
	if _, e = tx.ExecContext(ctx, "INSERT INTO admin_grants(id, operator, reason, character_id, payload, mail_id) VALUES (?,?,?,?,?,?)", g.ID, g.Operator, g.Reason, g.CharacterID, string(payload), mailID); e != nil {
		if isDup(e) {
			return false, nil
		}
		return false, e
	}
	return true, tx.Commit()
}


