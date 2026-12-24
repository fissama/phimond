package character

import (
	"fmt"
	"os"
	"testing"
)

// Đo sức quái gác (P01-B4): một pet cùng cấp tầng và hơn 5 cấp, đánh tự động 10 trận, chưa có trang bị hay thuốc.
//
//	REGION_PLAYTEST=1 go test ./internal/character -run TestGuardStrength -v
func TestGuardStrength(t *testing.T) {
	if os.Getenv("REGION_PLAYTEST") == "" {
		t.Skip("đặt REGION_PLAYTEST=1 để đo")
	}
	e := engine(t)
	for _, tw := range e.Data.World.Towers {
		for _, g := range tw.GuardFloors {
			fl := tw.FloorList[g-1]
			for _, dl := range []int{0, 5} {
				lv := fl.Level + dl
				out := ""
				for _, sp := range []string{fl.Zones[0].Species, fl.Guard.Species} {
					w, turns := 0, 0
					for s := uint64(1); s <= 10; s++ {
						c := e.NewCharacter("p", "P", s)
						c.Quests["first_battle"] = &QuestState{Progress: 1, Claimed: true}
						pt := e.GiveStarter(c, sp, lv)
						e.giftStarterAttack(c)
						c.Party, c.ActivePetID, c.Level = []string{pt.ID}, pt.ID, min(200, lv)
						c.MapID = fmt.Sprintf("%s_f%02d", tw.Map, g)
						for _, ws := range e.Data.Maps[c.MapID].WildSpawns {
							if ws.Zone == "guard" {
								c.X, c.Y = ws.X, ws.Y
								command(t, e, c, "world.encounter", map[string]any{"spawn_id": ws.ID})
							}
						}
						for c.Battle != nil {
							command(t, e, c, "battle.action", map[string]any{"battle_id": c.Battle.ID, "turn": c.Battle.Turn, "choice": "auto"})
							turns++
						}
						if c.History[0].Result == "win" {
							w++
						}
					}
					out += fmt.Sprintf("%s %d★ Lv%d: %d/10 thắng, %d lượt | ", e.Data.Species[sp].Name, e.Data.Species[sp].Star, lv, w, turns/10)
				}
				t.Logf("%s f%d gác Lv%d: %s", tw.Map, g, fl.Guard.Level, out)
			}
		}
	}
}
