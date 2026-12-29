package character

import (
	"encoding/json"
	"testing"
)

// Save không được phình theo số trận đã đánh; save cũ còn 20 trận được cắt gọn khi nạp, trận vừa xong vẫn còn.
func TestSaveKeepsOnlyLastBattle(t *testing.T) {
	e := engine(t)
	c := veteran(e, "old", "Cũ", 77)
	for i := range 20 {
		c.History = append(c.History, &Battle{ID: string(rune('a' + i)), Events: make([]Event, 60)})
	}
	before, _ := json.Marshal(c)
	e.Settle(c)
	after, _ := json.Marshal(c)
	if len(c.History) != 1 || c.History[0].ID != "t" {
		t.Fatalf("phải còn đúng trận mới nhất: %d", len(c.History))
	}
	if len(after)*3 > len(before) {
		t.Fatalf("save vẫn to: %d → %d byte", len(before), len(after))
	}
}
