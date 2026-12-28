package devstore

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"os"
	"testing"
	"time"

	"phimond/server/internal/persistence"
)

type socialStore interface {
	Register(context.Context, string, string, func(string) (json.RawMessage, error)) (string, string, error)
	Login(context.Context, string, string) (string, string, error)
	Authenticate(context.Context, string) (string, error)
	AccountOf(context.Context, string) (string, error)
	DeleteAccount(context.Context, string, string) ([]string, error)
	Relations(context.Context, string) ([]persistence.Relation, error)
	RequestFriend(context.Context, string, string) (bool, error)
	AcceptFriend(context.Context, string, string) error
	RemoveFriend(context.Context, string, string) error
	Block(context.Context, string, string) error
	Unblock(context.Context, string, string) error
	ReportChat(context.Context, string, string, json.RawMessage) error
}

const pass = "matkhau-xa-hoi-1"

func TestSocialRulesInMemory(t *testing.T) { socialRules(t, New()) }

// Cùng bộ luật trên MySQL thật (MYSQL_TEST=1), để kho thử và kho thật không lệch nhau.
func TestSocialRulesMySQL(t *testing.T) {
	if os.Getenv("MYSQL_TEST") != "1" {
		t.Skip("MYSQL_TEST=1 required")
	}
	cfg, err := persistence.ConfigFromEnv()
	if err != nil {
		t.Fatal(err)
	}
	st, err := persistence.Open(context.Background(), cfg)
	if err != nil {
		t.Fatal(err)
	}
	defer st.Close()
	socialRules(t, st)
}

func socialRules(t *testing.T, st socialStore) {
	ctx := context.Background()
	tag := fmt.Sprintf("s%x", time.Now().UnixNano()%1e12)
	toks := map[string]string{}
	hero := func(name string) string {
		t.Helper()
		tok, id, err := st.Register(ctx, tag+name, pass, func(id string) (json.RawMessage, error) {
			return json.Marshal(map[string]any{"id": id, "name": "Tên " + name, "gender": "female", "level": 7, "revision": 1, "pets": []any{}})
		})
		if err != nil {
			t.Fatal(err)
		}
		toks[name] = tok
		return id
	}
	kinds := func(id string) map[string]string {
		t.Helper()
		rows, err := st.Relations(ctx, id)
		if err != nil {
			t.Fatal(err)
		}
		m := map[string]string{}
		for _, r := range rows {
			if r.Level != 7 || r.Gender != "female" || len(r.Name) < 5 {
				t.Fatalf("thiếu thông tin: %+v", r)
			}
			m[r.ID] = r.Kind
		}
		return m
	}
	is := func(err, want error) {
		t.Helper()
		if !errors.Is(err, want) {
			t.Fatalf("lỗi %v, muốn %v", err, want)
		}
	}
	a, b, c := hero("a"), hero("b"), hero("c")

	// Mời, gửi lại không nhân đôi, chưa nhận thì chưa là bạn.
	for range 2 {
		if f, err := st.RequestFriend(ctx, a, b); err != nil || f {
			t.Fatal(f, err)
		}
	}
	if kinds(a)[b] != "out" || kinds(b)[a] != "in" {
		t.Fatal(kinds(a), kinds(b))
	}
	is(st.AcceptFriend(ctx, a, b), persistence.ErrNoRequest) // không tự nhận lời mời của chính mình
	is(st.AcceptFriend(ctx, b, a), nil)
	is(st.AcceptFriend(ctx, b, a), nil)
	if kinds(a)[b] != "friend" || kinds(b)[a] != "friend" || len(kinds(a)) != 1 {
		t.Fatal(kinds(a), kinds(b))
	}
	// Hai người cùng mời nhau thì thành bạn.
	_, err := st.RequestFriend(ctx, a, c)
	is(err, nil)
	if f, err := st.RequestFriend(ctx, c, a); err != nil || !f {
		t.Fatal(f, err)
	}
	// Huỷ là huỷ cả hai phía; từ chối lời mời cũng vậy.
	is(st.RemoveFriend(ctx, c, a), nil)
	if len(kinds(c)) != 0 || kinds(a)[c] != "" {
		t.Fatal("huỷ kết bạn phải sạch hai phía")
	}
	// Chặn: mất bạn, hai bên không mời được nhau, người bị chặn không thấy mình bị chặn.
	is(st.Block(ctx, a, b), nil)
	is(st.Block(ctx, a, b), nil)
	if kinds(a)[b] != "blocked" || len(kinds(b)) != 0 {
		t.Fatal(kinds(a), kinds(b))
	}
	_, err = st.RequestFriend(ctx, a, b)
	is(err, persistence.ErrSocialUnavailable)
	_, err = st.RequestFriend(ctx, b, a)
	is(err, persistence.ErrSocialUnavailable)
	is(st.Unblock(ctx, a, b), nil)
	if len(kinds(a)) != 0 {
		t.Fatal("bỏ chặn không được khôi phục bạn bè")
	}
	_, err = st.RequestFriend(ctx, a, a)
	is(err, persistence.ErrSocialSelf)
	_, err = st.RequestFriend(ctx, a, "khong-co")
	is(err, persistence.ErrSocialGone)
	is(st.ReportChat(ctx, a, b, json.RawMessage(`[{"text":"xấu"}]`)), nil)

	// Đủ 50 bạn thì không nhận thêm, ở cả hai phía.
	is(st.RemoveFriend(ctx, a, c), nil)
	for i := range persistence.MaxFriends {
		f := hero(fmt.Sprint("f", i))
		_, err := st.RequestFriend(ctx, f, a)
		is(err, nil)
		is(st.AcceptFriend(ctx, a, f), nil)
	}
	_, err = st.RequestFriend(ctx, a, c)
	is(err, persistence.ErrFriendsFull)
	_, err = st.RequestFriend(ctx, c, a)
	is(err, nil)
	is(st.AcceptFriend(ctx, a, c), persistence.ErrFriendsFull)

	// Hai người mời nhau cùng lúc: luôn kết thúc là bạn, không kẹt.
	done := make(chan error, 2)
	for _, p := range [][2]string{{b, c}, {c, b}} {
		go func() { _, err := st.RequestFriend(ctx, p[0], p[1]); done <- err }()
	}
	is(<-done, nil)
	is(<-done, nil)
	if kinds(b)[c] != "friend" || kinds(c)[b] != "friend" {
		t.Fatal(kinds(b), kinds(c))
	}

	// Một tài khoản một phiên: đăng nhập lại thì phiên cũ hết hiệu lực.
	fresh, _, err := st.Login(ctx, tag+"b", pass)
	is(err, nil)
	if _, err = st.Authenticate(ctx, toks["b"]); !errors.Is(err, persistence.ErrSession) {
		t.Fatal("phiên cũ phải hết hiệu lực", err)
	}
	if _, err = st.AccountOf(ctx, toks["b"]); !errors.Is(err, persistence.ErrSession) {
		t.Fatal("phiên cũ không được giành chỗ", err)
	}
	if acc, err := st.AccountOf(ctx, fresh); err != nil || acc != b {
		t.Fatal(acc, err)
	}
	// Xoá tài khoản kéo theo quan hệ.
	if _, err = st.DeleteAccount(ctx, fresh, pass); err != nil {
		t.Fatal(err)
	}
	if kinds(c)[b] != "" {
		t.Fatal("còn quan hệ với tài khoản đã xoá")
	}
}
