package character

import (
	"strings"
	"testing"

	"phimond/server/internal/content"
)

// Người mới được bật sẵn tự hồi HP dưới 50%; tắt đi thì giữ là tắt.
func TestNewCharacterAutoHeal(t *testing.T) {
	e := engine(t)
	c := e.NewDraft("c", 1)
	if c.AutoCare == nil || c.AutoCare.HP != 50 || c.AutoCare.MP != 0 {
		t.Fatalf("nhân vật mới phải bật sẵn hồi HP 50%%: %+v", c.AutoCare)
	}
	if _, err := e.autoCareSet(c, Intent{}); err != nil || c.AutoCare != nil {
		t.Fatalf("tắt không được: %v %+v", err, c.AutoCare)
	}
}

// Lần đầu gặp NPC luôn nghe câu tự giới thiệu, dù đã xong vài nhiệm vụ trước đó.
func TestFirstMeetingUsesIntroLine(t *testing.T) {
	e := engine(t)
	for done := range 5 {
		c := e.NewCharacter("c", "A", 1)
		var n content.NPC
		for id, x := range e.Data.NPCs {
			if strings.HasPrefix(x.Dialogue, "Rừng Lục Bảo hiền hòa") {
				n = e.Data.NPCs[id]
			}
		}
		c.MapID, c.X, c.Y = n.MapID, n.X, n.Y+1
		for i := range done {
			c.Quests[string(rune('a'+i))] = &QuestState{Claimed: true}
		}
		ev := command(t, e, c, "npc.interact", map[string]any{"npc_id": n.ID})
		if !strings.Contains(ev[0].Message, n.Dialogue) {
			t.Fatalf("xong %d nhiệm vụ: câu đầu là %q", done, ev[0].Message)
		}
	}
}
