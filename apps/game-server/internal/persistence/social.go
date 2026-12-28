package persistence

import (
	"context"
	"database/sql"
	"encoding/json"
	"errors"
)

// MaxFriends: số bạn tối đa, và cũng là số lời mời tối đa đang chờ ở mỗi phía (owner 2026-11-27).
const MaxFriends = 50

// MaxBlocks: đủ rộng để chặn hết người phiền, đủ nhỏ để không thành chỗ phình dữ liệu.
const MaxBlocks = 200

// Quan hệ nhìn từ phía một nhân vật.
const (
	RelFriend  = "friend"
	RelIn      = "in"  // họ mời mình
	RelOut     = "out" // mình mời họ
	RelBlocked = "blocked"
)

// Relation là một dòng trong danh sách xã hội của một nhân vật.
type Relation struct {
	ID, Name, Gender, Kind string
	Level                  int
}

// SocialError là lỗi luật, câu chữ cho người chơi đọc được.
type SocialError string

func (e SocialError) Error() string { return string(e) }

const (
	ErrSocialSelf        = SocialError("Không thể làm vậy với chính mình.")
	ErrSocialGone        = SocialError("Không tìm thấy người chơi này.")
	ErrSocialUnavailable = SocialError("Không gửi được lời mời cho người này.")
	ErrFriendsFull       = SocialError("Danh sách bạn bè của bạn đã đầy (50).")
	ErrTheirFriendsFull  = SocialError("Danh sách bạn bè của người này đã đầy.")
	ErrNoRequest         = SocialError("Lời mời này không còn nữa.")
	ErrRequestsFull      = SocialError("Đang có quá nhiều lời mời chờ trả lời.")
	ErrBlocksFull        = SocialError("Danh sách chặn đã đầy (200).")
)

// Relations trả bạn bè, lời mời hai chiều và người bị chặn.
func (s *Store) Relations(ctx context.Context, id string) ([]Relation, error) {
	const who = "c.id, COALESCE(JSON_UNQUOTE(JSON_EXTRACT(c.state,'$.name')),''), COALESCE(JSON_UNQUOTE(JSON_EXTRACT(c.state,'$.gender')),''), COALESCE(JSON_EXTRACT(c.state,'$.level'),1)"
	rows, e := s.DB.QueryContext(ctx, "SELECT "+who+", IF(r.kind='friend','friend','out') FROM relations r JOIN characters c ON c.id=r.other_id WHERE r.character_id=?"+
		" UNION ALL SELECT "+who+", 'in' FROM relations r JOIN characters c ON c.id=r.character_id WHERE r.other_id=? AND r.kind='request'"+
		" UNION ALL SELECT "+who+", 'blocked' FROM blocks b JOIN characters c ON c.id=b.other_id WHERE b.character_id=?", id, id, id)
	if e != nil {
		return nil, e
	}
	defer rows.Close()
	var out []Relation
	for rows.Next() {
		var r Relation
		if e = rows.Scan(&r.ID, &r.Name, &r.Gender, &r.Level, &r.Kind); e != nil {
			return nil, e
		}
		out = append(out, r)
	}
	return out, rows.Err()
}

// pair khoá hai nhân vật theo thứ tự id, để mọi thay đổi quan hệ của cùng hai người đi lần lượt.
func (s *Store) pair(ctx context.Context, me, other string, fn func(*sql.Tx) error) error {
	if me == other {
		return ErrSocialSelf
	}
	tx, e := s.DB.BeginTx(ctx, nil)
	if e != nil {
		return e
	}
	defer tx.Rollback()
	a, b := min(me, other), max(me, other)
	for _, id := range []string{a, b} {
		var got string
		if e = tx.QueryRowContext(ctx, "SELECT id FROM characters WHERE id=? FOR UPDATE", id).Scan(&got); errors.Is(e, sql.ErrNoRows) {
			return ErrSocialGone
		} else if e != nil {
			return e
		}
	}
	if e = fn(tx); e != nil {
		return e
	}
	return tx.Commit()
}

func count(ctx context.Context, tx *sql.Tx, query string, args ...any) (n int, e error) {
	e = tx.QueryRowContext(ctx, query, args...).Scan(&n)
	return n, e
}

// RequestFriend gửi lời mời; nếu người kia đã mời mình thì thành bạn luôn (trả true).
func (s *Store) RequestFriend(ctx context.Context, me, other string) (friends bool, err error) {
	err = s.pair(ctx, me, other, func(tx *sql.Tx) error {
		if n, e := count(ctx, tx, "SELECT COUNT(*) FROM blocks WHERE (character_id=? AND other_id=?) OR (character_id=? AND other_id=?)", me, other, other, me); e != nil {
			return e
		} else if n > 0 {
			return ErrSocialUnavailable
		}
		if n, e := count(ctx, tx, "SELECT COUNT(*) FROM relations WHERE character_id=? AND other_id=?", me, other); e != nil || n > 0 {
			return e // đã mời hoặc đã là bạn: gửi lại không đổi gì
		}
		if n, e := count(ctx, tx, "SELECT COUNT(*) FROM relations WHERE character_id=? AND other_id=? AND kind='request'", other, me); e != nil {
			return e
		} else if n > 0 {
			friends = true
			return befriend(ctx, tx, me, other)
		}
		for _, c := range []struct {
			q, id string
			err   error
		}{
			{"SELECT COUNT(*) FROM relations WHERE character_id=? AND kind='friend'", me, ErrFriendsFull},
			{"SELECT COUNT(*) FROM relations WHERE character_id=? AND kind='request'", me, ErrRequestsFull},
			{"SELECT COUNT(*) FROM relations WHERE other_id=? AND kind='request'", other, ErrSocialUnavailable},
		} {
			if n, e := count(ctx, tx, c.q, c.id); e != nil {
				return e
			} else if n >= MaxFriends {
				return c.err
			}
		}
		_, e := tx.ExecContext(ctx, "INSERT INTO relations(character_id,other_id,kind) VALUES (?,?,'request')", me, other)
		return e
	})
	return friends && err == nil, err
}

func befriend(ctx context.Context, tx *sql.Tx, me, other string) error {
	for _, c := range []struct {
		id  string
		err error
	}{{me, ErrFriendsFull}, {other, ErrTheirFriendsFull}} {
		if n, e := count(ctx, tx, "SELECT COUNT(*) FROM relations WHERE character_id=? AND kind='friend'", c.id); e != nil {
			return e
		} else if n >= MaxFriends {
			return c.err
		}
	}
	if _, e := tx.ExecContext(ctx, "DELETE FROM relations WHERE (character_id=? AND other_id=?) OR (character_id=? AND other_id=?)", me, other, other, me); e != nil {
		return e
	}
	_, e := tx.ExecContext(ctx, "INSERT INTO relations(character_id,other_id,kind) VALUES (?,?,'friend'),(?,?,'friend')", me, other, other, me)
	return e
}

// AcceptFriend nhận lời mời của other. Nhận lại lời mời đã nhận thì không đổi gì.
func (s *Store) AcceptFriend(ctx context.Context, me, other string) error {
	return s.pair(ctx, me, other, func(tx *sql.Tx) error {
		if n, e := count(ctx, tx, "SELECT COUNT(*) FROM relations WHERE character_id=? AND other_id=? AND kind='friend'", me, other); e != nil || n > 0 {
			return e
		}
		if n, e := count(ctx, tx, "SELECT COUNT(*) FROM relations WHERE character_id=? AND other_id=? AND kind='request'", other, me); e != nil {
			return e
		} else if n == 0 {
			return ErrNoRequest
		}
		return befriend(ctx, tx, me, other)
	})
}

// RemoveFriend huỷ kết bạn, rút lời mời hoặc từ chối lời mời: xoá mọi quan hệ giữa hai người.
func (s *Store) RemoveFriend(ctx context.Context, me, other string) error {
	return s.pair(ctx, me, other, func(tx *sql.Tx) error { return unrelate(ctx, tx, me, other) })
}

func unrelate(ctx context.Context, tx *sql.Tx, me, other string) error {
	_, e := tx.ExecContext(ctx, "DELETE FROM relations WHERE (character_id=? AND other_id=?) OR (character_id=? AND other_id=?)", me, other, other, me)
	return e
}

// Block chặn other và bỏ mọi quan hệ bạn bè giữa hai người.
func (s *Store) Block(ctx context.Context, me, other string) error {
	return s.pair(ctx, me, other, func(tx *sql.Tx) error {
		if n, e := count(ctx, tx, "SELECT COUNT(*) FROM blocks WHERE character_id=? AND other_id<>?", me, other); e != nil {
			return e
		} else if n >= MaxBlocks {
			return ErrBlocksFull
		}
		if e := unrelate(ctx, tx, me, other); e != nil {
			return e
		}
		_, e := tx.ExecContext(ctx, "INSERT IGNORE INTO blocks(character_id,other_id) VALUES (?,?)", me, other)
		return e
	})
}

// Unblock bỏ chặn; không khôi phục quan hệ bạn bè.
func (s *Store) Unblock(ctx context.Context, me, other string) error {
	_, e := s.DB.ExecContext(ctx, "DELETE FROM blocks WHERE character_id=? AND other_id=?", me, other)
	return e
}

// ReportChat lưu một báo xấu kèm các câu gần nhất người báo đã thấy.
func (s *Store) ReportChat(ctx context.Context, me, other string, lines json.RawMessage) error {
	return s.pair(ctx, me, other, func(tx *sql.Tx) error {
		_, e := tx.ExecContext(ctx, "INSERT INTO chat_reports(reporter_id,target_id,context) VALUES (?,?,?)", me, other, string(lines))
		return e
	})
}

// AccountOf trả tài khoản của phiên còn hiệu lực, luôn hỏi kho.
func (s *Store) AccountOf(ctx context.Context, token string) (string, error) {
	return s.accountOfToken(ctx, token)
}
