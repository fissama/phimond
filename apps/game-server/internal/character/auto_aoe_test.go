package character

import (
	"fmt"
	"testing"

	"phimond/server/internal/battle"
)

// Học thêm chiêu toàn thể nhẹ không được làm Tự động yếu đi: người mới được nhiệm vụ dẫn đi học chiêu ngay ở Bìa Rừng.
// Trước khi sửa, Sa Hạt Lv3 đấu 2 Hoa Tinh tụt từ 100% xuống 17% thắng sau khi học Thuật Nứt Đất Nhẹ.
func TestAutoNotWeakerAfterLearningAoE(t *testing.T) {
	e := engine(t)
	m := e.Data.Maps["emerald_forest_main_woods"]
	for _, tc := range []struct{ species, single, aoe string }{
		{"species_0109", "bolt_earth", "wave_earth_light"},
		{"species_0071", "strike", "sweep_light"},
	} {
		for _, foe := range []struct{ zone, species string }{{"z1", "species_0022"}, {"z2", "species_0023"}} {
			for n := 2; n <= 3; n++ {
				m.EncounterWeights = make([]int, n)
				m.EncounterWeights[n-1] = 1
				e.Data.Maps[m.ID] = m
				const runs = 60
				wins := 0
				for i := 0; i < runs; i++ {
					c := e.NewCharacter(fmt.Sprintf("a%d", i), "A", uint64(i+3))
					p := e.GiveStarter(c, tc.species, 3)
					p.Skills = []string{tc.single, tc.aoe}
					p.HP, p.MP = p.MaxHP, p.MaxMP
					c.MapID = m.ID
					for id := range e.Data.Quests { // bỏ giới hạn 1 quái của nhiệm vụ dạy đánh
						c.Quests[id] = &QuestState{Claimed: true, Progress: 99}
					}
					if _, err := e.startBattleIn(c, false, foe.zone, foe.species); err != nil {
						t.Fatal(err)
					}
					for c.Battle != nil {
						command(t, e, c, "battle.action", map[string]any{"battle_id": c.Battle.ID, "turn": c.Battle.Turn, "choice": "auto"})
					}
					if c.History[len(c.History)-1].Result == "win" {
						wins++
					}
				}
				if wins*100/runs < 95 {
					t.Errorf("%s đấu %d %s: tự động thắng %d%%, muốn ≥95%%", tc.species, n, foe.species, wins*100/runs)
				}
			}
		}
	}
}

// Chiêu toàn thể mạnh vẫn được dùng khi đáng: 75% lên 3 địch hơn hẳn một đòn 110%.
func TestAutoUsesAoEWhenWorth(t *testing.T) {
	_, f, a, b := combatFixture(t)
	a.Pet.Skills = []string{"strike", "sweep"}
	a.MP = a.MaxMP
	pick := func(n int) string {
		f.b.Units = []*battle.Unit{a}
		for i := 0; i < n; i++ {
			x := *b
			x.ID = fmt.Sprintf("foe%d", i)
			f.b.Units = append(f.b.Units, &x)
		}
		s, _, _ := f.policy(a, true)
		return s.ID
	}
	if got := pick(3); got != "sweep" {
		t.Errorf("3 địch: chọn %s, muốn sweep", got)
	}
	if got := pick(2); got != "strike" {
		t.Errorf("2 địch: chọn %s, muốn strike", got)
	}
}
