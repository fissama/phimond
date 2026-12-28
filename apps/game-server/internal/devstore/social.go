package devstore

import (
	"context"
	"encoding/json"

	"phimond/server/internal/persistence"
)

type link struct{ from, to string }

// social giữ cùng luật với persistence/social.go, trong bộ nhớ.
type social struct {
	rel     map[link]string // "request" | "friend" (hai chiều, đủ hai mục)
	blocks  map[link]bool
	reports []json.RawMessage
}

func newSocial() social { return social{rel: map[link]string{}, blocks: map[link]bool{}} }

func (s *social) count(match func(link, string) bool) (n int) {
	for l, k := range s.rel {
		if match(l, k) {
			n++
		}
	}
	return n
}

func (s *social) friends(id string) int {
	return s.count(func(l link, k string) bool { return l.from == id && k == "friend" })
}

func (s *social) unrelate(a, b string) {
	delete(s.rel, link{a, b})
	delete(s.rel, link{b, a})
}

func (s *social) forget(id string) {
	for l := range s.rel {
		if l.from == id || l.to == id {
			delete(s.rel, l)
		}
	}
	for l := range s.blocks {
		if l.from == id || l.to == id {
			delete(s.blocks, l)
		}
	}
}

func (s *social) befriend(me, other string) error {
	if s.friends(me) >= persistence.MaxFriends {
		return persistence.ErrFriendsFull
	}
	if s.friends(other) >= persistence.MaxFriends {
		return persistence.ErrTheirFriendsFull
	}
	s.rel[link{me, other}], s.rel[link{other, me}] = "friend", "friend"
	return nil
}

func (m *Store) pair(me, other string, fn func(*social) error) error {
	if me == other {
		return persistence.ErrSocialSelf
	}
	m.mu.Lock()
	defer m.mu.Unlock()
	if m.chars[me] == nil || m.chars[other] == nil {
		return persistence.ErrSocialGone
	}
	return fn(&m.social)
}

// Relations trả bạn bè, lời mời hai chiều và người bị chặn.
func (m *Store) Relations(_ context.Context, id string) ([]persistence.Relation, error) {
	m.mu.Lock()
	defer m.mu.Unlock()
	var out []persistence.Relation
	add := func(other, kind string) {
		var c struct {
			Name, Gender string
			Level        int
		}
		_ = json.Unmarshal(m.chars[other], &c)
		out = append(out, persistence.Relation{ID: other, Name: c.Name, Gender: c.Gender, Level: c.Level, Kind: kind})
	}
	for l, k := range m.social.rel {
		switch {
		case l.from == id && k == "friend":
			add(l.to, persistence.RelFriend)
		case l.from == id:
			add(l.to, persistence.RelOut)
		case l.to == id && k == "request":
			add(l.from, persistence.RelIn)
		}
	}
	for l := range m.social.blocks {
		if l.from == id {
			add(l.to, persistence.RelBlocked)
		}
	}
	return out, nil
}

// RequestFriend gửi lời mời; hai bên mời nhau thì thành bạn luôn.
func (m *Store) RequestFriend(_ context.Context, me, other string) (friends bool, err error) {
	err = m.pair(me, other, func(s *social) error {
		if s.blocks[link{me, other}] || s.blocks[link{other, me}] {
			return persistence.ErrSocialUnavailable
		}
		if s.rel[link{me, other}] != "" {
			return nil
		}
		if s.rel[link{other, me}] == "request" {
			friends = true
			return s.befriend(me, other)
		}
		if s.friends(me) >= persistence.MaxFriends {
			return persistence.ErrFriendsFull
		}
		if s.count(func(l link, k string) bool { return l.from == me && k == "request" }) >= persistence.MaxFriends {
			return persistence.ErrRequestsFull
		}
		if s.count(func(l link, k string) bool { return l.to == other && k == "request" }) >= persistence.MaxFriends {
			return persistence.ErrSocialUnavailable
		}
		s.rel[link{me, other}] = "request"
		return nil
	})
	return friends && err == nil, err
}

// AcceptFriend nhận lời mời của other.
func (m *Store) AcceptFriend(_ context.Context, me, other string) error {
	return m.pair(me, other, func(s *social) error {
		if s.rel[link{me, other}] == "friend" {
			return nil
		}
		if s.rel[link{other, me}] != "request" {
			return persistence.ErrNoRequest
		}
		return s.befriend(me, other)
	})
}

// RemoveFriend xoá mọi quan hệ giữa hai người.
func (m *Store) RemoveFriend(_ context.Context, me, other string) error {
	return m.pair(me, other, func(s *social) error { s.unrelate(me, other); return nil })
}

// Block chặn và huỷ kết bạn.
func (m *Store) Block(_ context.Context, me, other string) error {
	return m.pair(me, other, func(s *social) error {
		n := 0
		for l := range s.blocks {
			if l.from == me && l.to != other {
				n++
			}
		}
		if n >= persistence.MaxBlocks {
			return persistence.ErrBlocksFull
		}
		s.unrelate(me, other)
		s.blocks[link{me, other}] = true
		return nil
	})
}

// Unblock bỏ chặn.
func (m *Store) Unblock(_ context.Context, me, other string) error {
	return m.pair(me, other, func(s *social) error { delete(s.blocks, link{me, other}); return nil })
}

// ReportChat giữ báo xấu trong bộ nhớ.
func (m *Store) ReportChat(_ context.Context, me, other string, lines json.RawMessage) error {
	return m.pair(me, other, func(s *social) error { s.reports = append(s.reports, lines); return nil })
}

// Reports trả các báo xấu đã nhận (cho test).
func (m *Store) Reports() []json.RawMessage {
	m.mu.Lock()
	defer m.mu.Unlock()
	return append([]json.RawMessage{}, m.social.reports...)
}

// AccountOf trả tài khoản của phiên.
func (m *Store) AccountOf(_ context.Context, token string) (string, error) {
	m.mu.Lock()
	defer m.mu.Unlock()
	acc, ok := m.owner[token]
	if !ok || m.tokens[token] == "" {
		return "", persistence.ErrSession
	}
	return acc, nil
}

// Put ghi thẳng trạng thái một nhân vật (cho test dựng cảnh).
func (m *Store) Put(id string, state any) {
	raw, _ := json.Marshal(state)
	m.mu.Lock()
	defer m.mu.Unlock()
	m.chars[id] = raw
}
