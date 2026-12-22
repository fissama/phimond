package character

import (
	"testing"

	"phimond/server/internal/content"
)

// Nhiệm vụ đầu (first_battle) là bài dạy đánh: tới khi thắng trận đầu, mọi trận hoang chỉ có 1 quái, kể cả khi
// người chơi chưa kịp nhận nhiệm vụ. Thắng xong thì về luật thường.
func TestFirstQuestMeetsOneFoeUntilWon(t *testing.T) {
	data, err := content.Load("../../../../data")
	if err != nil {
		t.Fatal(err)
	}
	data.Rules.EncounterWeights = []int{0, 0, 1} // luật thường ở đây luôn 3 quái, để thấy rõ khác biệt
	e := NewEngine(data)
	foes := func(c *Character) int {
		c.Battle = nil
		c.MapID = "emerald_forest_main_woods"
		if _, err := e.startBattle(c, false); err != nil {
			t.Fatal(err)
		}
		return len(sideUnits(c.Battle, "enemy"))
	}
	c := e.NewCharacter("q1", "Q", 7)
	e.GiveStarter(c, "species_0109", 1)
	e.giftStarterAttack(c)
	if n := foes(c); n != 1 {
		t.Fatalf("chưa nhận nhiệm vụ: %d quái, muốn 1", n)
	}
	c.Quests["first_battle"] = &QuestState{}
	if n := foes(c); n != 1 {
		t.Fatalf("đang làm nhiệm vụ: %d quái, muốn 1", n)
	}
	turns := 0
	for ; c.Battle != nil && turns < 40; turns++ {
		command(t, e, c, "battle.action", map[string]any{"battle_id": c.Battle.ID, "turn": c.Battle.Turn, "choice": "auto"})
	}
	if c.History[len(c.History)-1].Result != "win" || c.Quests["first_battle"].Progress != 1 {
		t.Fatalf("phải thắng trận dạy đánh: %+v", c.History[len(c.History)-1])
	}
	if n := foes(c); n != 3 {
		t.Fatalf("xong mục tiêu: %d quái, muốn về luật thường 3", n)
	}
}
