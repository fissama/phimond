package persistence

import (
	"context"
	"encoding/json"
	"fmt"
	"os"
	"sync"
	"testing"
)

// Nhiều người khác nhau đăng nhập cùng lúc (như khi vừa mở cửa sau bảo trì): không ai bị lỗi vì khoá của người khác.
func TestMySQLManyLoginsAtOnce(t *testing.T) {
	if os.Getenv("MYSQL_TEST") != "1" {
		t.Skip("MYSQL_TEST=1 required")
	}
	ctx := context.Background()
	cfg, err := ConfigFromEnv()
	if err != nil {
		t.Fatal(err)
	}
	s, err := Open(ctx, cfg)
	if err != nil {
		t.Fatal(err)
	}
	defer s.Close()
	run, _ := randomID()
	var ids []string
	for i := range 16 {
		name := fmt.Sprintf("l%s%d", run[:16], i)
		_, id, err := s.Register(ctx, name, "integration-password", func(id string) (json.RawMessage, error) {
			return json.Marshal(map[string]any{"id": id, "revision": 0, "pets": []any{}})
		})
		if err != nil {
			t.Fatal(err)
		}
		ids = append(ids, id)
	}
	var wg sync.WaitGroup
	for _, id := range ids {
		wg.Go(func() { // gọi thẳng phần đổi phiên: phép băm mật khẩu làm các lượt giãn ra, che mất lỗi khoá chéo
			tok := ""
			for range 100 {
				var err error
				if tok, err = s.replaceSession(ctx, id); err != nil {
					t.Error(err)
				}
			}
			if got, err := s.Authenticate(ctx, tok); err != nil || got != id {
				t.Errorf("phiên cuối phải dùng được: %q %v", got, err)
			}
		})
	}
	wg.Wait()
	if tok, id, err := s.Login(ctx, fmt.Sprintf("l%s0", run[:16]), "integration-password"); err != nil || tok == "" || id == "" {
		t.Fatal("đăng nhập", err)
	}
}
