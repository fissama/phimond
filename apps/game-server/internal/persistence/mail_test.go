package persistence

import (
	"context"
	"encoding/json"
	"errors"
	"os"
	"phimond/server/internal/mail"
	"sync"
	"testing"
)

// P19b với MySQL thật: thư nhận đúng một lần, rollback không để lại thư, grant không gửi trùng, xóa tài khoản dọn thư.
func TestMySQLMailExactlyOnce(t *testing.T) {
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
	username, _ := randomID()
	username = "m" + username[:20]
	token, id, err := s.Register(ctx, username, "integration-password", func(id string) (json.RawMessage, error) {
		return json.Marshal(map[string]any{"id": id, "revision": 0, "pets": []any{}, "n": 0})
	})
	if err != nil {
		t.Fatal(err)
	}
	g := Grant{ID: "t_" + id[:12], Operator: "test", Reason: "integration", CharacterID: id, Title: "Quà", Attach: mail.Attachments{Crystals: 5}}
	if sent, err := s.GrantMail(ctx, g); err != nil || !sent {
		t.Fatalf("grant đầu: %v %v", sent, err)
	}
	if sent, err := s.GrantMail(ctx, g); err != nil || sent {
		t.Fatalf("grant trùng phải bỏ qua: %v %v", sent, err)
	}
	// Lệnh gửi thư rồi lỗi → rollback, không có thư.
	_, err = s.MutateMail(ctx, id, "fail", func(raw json.RawMessage, box mail.Tx) (json.RawMessage, []AuditEvent, error) {
		box.Send(mail.Draft{ID: id + "_x", CharacterID: id, Kind: mail.KindOverflow, SourceKey: "overflow:1", Title: "x"})
		return nil, nil, errors.New("domain reject")
	})
	if err == nil {
		t.Fatal("expected reject")
	}
	rows, err := s.ListMail(ctx, id, 10)
	if err != nil || len(rows) != 1 {
		t.Fatalf("chỉ còn thư grant: %d %v", len(rows), err)
	}
	claim := func(req string) error {
		_, err := s.MutateMail(ctx, id, req, func(raw json.RawMessage, box mail.Tx) (json.RawMessage, []AuditEvent, error) {
			open, err := box.Unclaimed()
			if err != nil {
				return nil, nil, err
			}
			if len(open) > 0 {
				box.Claim(open[0].ID)
			} else {
				box.Claim(rows[0].ID) // cố nhận lại thư đã nhận
			}
			var st map[string]any
			json.Unmarshal(raw, &st)
			st["n"] = st["n"].(float64) + 1
			b, _ := json.Marshal(st)
			return b, nil, nil
		})
		return err
	}
	// Hai lệnh nhận song song: đúng một thành công.
	var wg sync.WaitGroup
	errs := make([]error, 2)
	for i := range errs {
		wg.Add(1)
		go func(i int) { defer wg.Done(); errs[i] = claim([]string{"c1", "c2"}[i]) }(i)
	}
	wg.Wait()
	if (errs[0] == nil) == (errs[1] == nil) {
		t.Fatalf("đúng một lệnh nhận phải thành công: %v / %v", errs[0], errs[1])
	}
	// Gửi lại request đã thành công: receipt trả state cũ, không áp lại.
	okReq := "c1"
	if errs[0] != nil {
		okReq = "c2"
	}
	if err := claim(okReq); err != nil {
		t.Fatal("retry cùng request_id phải trả thành công từ receipt")
	}
	raw, _ := s.Read(ctx, id)
	var st map[string]any
	json.Unmarshal(raw, &st)
	if st["n"].(float64) != 1 {
		t.Fatalf("state áp %v lần", st["n"])
	}
	rows, _ = s.ListMail(ctx, id, 10)
	if len(rows) != 1 || rows[0].ClaimedAt == nil {
		t.Fatal("thư phải ở trạng thái đã nhận")
	}
	// Gộp thư overflow trong cùng giao dịch.
	_, err = s.MutateMail(ctx, id, "ov1", func(raw json.RawMessage, box mail.Tx) (json.RawMessage, []AuditEvent, error) {
		return raw, nil, box.Send(mail.Draft{ID: id + "_ov", CharacterID: id, Kind: mail.KindOverflow, SourceKey: "overflow:1", Title: "ov", Attach: mail.Attachments{Items: map[string]int{"potion": 1}}})
	})
	if err != nil {
		t.Fatal(err)
	}
	_, err = s.MutateMail(ctx, id, "ov2", func(raw json.RawMessage, box mail.Tx) (json.RawMessage, []AuditEvent, error) {
		open, _ := box.Unclaimed()
		return raw, nil, box.Merge(open[0].ID, map[string]int{"potion": 2, "ether": 1})
	})
	if err != nil {
		t.Fatal(err)
	}
	rows, _ = s.ListMail(ctx, id, 10)
	if rows[0].Attach.Items["potion"] != 3 || rows[0].Attach.Items["ether"] != 1 {
		t.Fatalf("gộp sai: %+v", rows[0].Attach)
	}
	if _, err := s.DeleteAccount(ctx, token, "integration-password"); err != nil {
		t.Fatalf("xóa tài khoản có thư: %v", err)
	}
}
