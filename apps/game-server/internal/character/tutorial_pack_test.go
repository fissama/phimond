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
	m := data.Maps["emerald_forest_main_woods"]
	m.EncounterWeights = nil
	data.Maps[m.ID] = m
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

// Bìa Rừng là map người mới: 1–2 quái, không bao giờ 3; Rừng Sâu vẫn theo luật chung 2–3 quái.
func TestFirstForestMeetsOneOrTwoFoes(t *testing.T) {
	data, err := content.Load("../../../../data")
	if err != nil {
		t.Fatal(err)
	}
	e := NewEngine(data)
	roll := func(m string) map[int]int {
		c := e.NewCharacter("w1", "W", 11)
		e.GiveStarter(c, "species_0021", 10)
		c.Quests["first_battle"] = &QuestState{Progress: 1, Claimed: true}
		c.MapID = m
		n := map[int]int{}
		for i := 0; i < 400; i++ {
			c.Battle = nil
			if _, err := e.startBattle(c, false); err != nil {
				t.Fatal(err)
			}
			n[len(sideUnits(c.Battle, "enemy"))]++
		}
		return n
	}
	if n := roll("emerald_forest_main_woods"); n[1] < 150 || n[2] < 150 || n[3] != 0 {
		t.Fatalf("Bìa Rừng: %v, muốn khoảng nửa 1 quái nửa 2 quái", n)
	}
	if n := roll("emerald_forest_deep_woods"); n[1] != 0 || n[2] == 0 || n[3] <= n[2] {
		t.Fatalf("Rừng Sâu phải giữ luật chung 2–3 quái: %v", n)
	}
}
