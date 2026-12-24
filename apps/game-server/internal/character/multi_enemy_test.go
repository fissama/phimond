package character

import (
	"encoding/json"
	"fmt"
	"math"
	"phimond/server/internal/battle"
	"phimond/server/internal/pet"
	"testing"
)

// Encounter hoang: 1 pet đấu 2–3 quái cùng loài; tỉ lệ 3 quái cao hơn 2 quái.
func TestWildEncounterSpawnsTwoOrThreeIdenticalFoes(t *testing.T) {
	e := engine(t)
	e.Data.Rules.EncounterWeights = []int{0, 40, 60}
	counts := map[int]int{}
	for i := 0; i < 400; i++ {
		c := veteran(e, fmt.Sprintf("t%d", i), "Test", 1)
		c.MapID = "emerald_forest_main_woods"
		c.RNG.State = uint64(i+1) * 0x9e3779b97f4a7c15
		command(t, e, c, "world.encounter", nil)
		foes := sideUnits(c.Battle, "enemy")
		counts[len(foes)]++
		for _, f := range foes {
			if f.SpeciesID != foes[0].SpeciesID || f.Pet.Level != foes[0].Pet.Level {
				t.Fatal("foes must be identical species and level")
			}
		}
		if len(c.Battle.Units) != len(foes)+1 || c.Battle.Units[0].Side != "player" {
			t.Fatal("player unit must lead")
		}
	}
	if counts[1] != 0 || counts[2] == 0 || counts[3] <= counts[2] {
		t.Fatalf("expected only 2–3 foes with 3 more likely: %v", counts)
	}
}

func TestMultiFoeBattleNeedsAllDefeatedAndSumsRewards(t *testing.T) {
	e := engine(t)
	e.Data.Rules.EncounterWeights = []int{0, 0, 1}
	c := veteran(e, "t", "Test", 1)
	c.MapID = "emerald_forest_main_woods"
	command(t, e, c, "world.encounter", nil)
	foes := sideUnits(c.Battle, "enemy")
	if len(foes) != 3 {
		t.Fatalf("want 3 foes got %d", len(foes))
	}
	for _, f := range foes[:2] {
		f.HP = 0
	}
	foes[2].HP = 1
	gold := c.Gold
	// Target a dead foe is rejected.
	if _, err := e.Apply(c, "battle.action", mustJSON(map[string]any{"battle_id": c.Battle.ID, "turn": 1, "choice": "attack", "target_id": foes[0].ID})); err == nil {
		t.Fatal("dead target must be rejected")
	}
	forceStat(e, c.Battle.Units[0], "atk", 99999)
	command(t, e, c, "battle.action", map[string]any{"battle_id": c.Battle.ID, "turn": 1, "choice": "attack", "target_id": foes[2].ID})
	if c.Battle != nil || c.History[len(c.History)-1].Result != "win" {
		t.Fatal("killing the last foe must win")
	}
	// P02-D06: vàng theo cấp quái, cả trận = trung bình một quái × hệ số đàn 3 quái.
	lv := foes[0].Pet.Level
	want := int(math.Round(float64(8+2*lv) * 1.6))
	if c.Gold != gold+want {
		t.Fatalf("gold must follow level and pack reward: got %d want %d", c.Gold-gold, want)
	}
}

// P02-D06: ví dụ trong spec S01 (A3) — đàn 3 quái Lv8: vàng 38, EXP 164 (Lv8 còn 64% theo battle_xp_ramp); luật cũ khi thiếu cấu hình.
func TestBattleRewardByLevelAndPack(t *testing.T) {
	e := engine(t)
	mk := func(n, lv int) []*battle.Unit {
		out := []*battle.Unit{}
		for i := 0; i < n; i++ {
			out = append(out, &battle.Unit{HP: 0, Pet: &pet.Pet{Level: lv}})
		}
		return out
	}
	cases := []struct{ n, lv, xp, gold int }{{1, 8, 102, 24}, {2, 8, 133, 31}, {3, 8, 163, 38}, {3, 3, 96, 22}, {3, 40, 512, 141}}
	for _, k := range cases {
		xp, gold := e.battleReward(mk(k.n, k.lv))
		if xp != k.xp || gold != k.gold {
			t.Fatalf("%d×Lv%d: got xp %d gold %d, want %d/%d", k.n, k.lv, xp, gold, k.xp, k.gold)
		}
	}
	// Quái còn sống (không bị hạ) không góp thưởng.
	alive := mk(3, 8)
	alive[2].HP = 5
	if xp, _ := e.battleReward(alive); xp != int(math.Round(204*1.6/3)) {
		t.Fatalf("alive foe must not pay: %d", xp)
	}
	// Dữ liệu cũ: không có pack_reward/gold theo cấp → nhân đủ số quái, vàng cố định.
	e.Data.Rules.PackReward = nil
	e.Data.Rules.BattleGoldBase, e.Data.Rules.BattleGoldPerLevel = 0, 0
	if xp, gold := e.battleReward(mk(3, 8)); xp != 306 || gold != 3*e.Data.Rules.BattleGold {
		t.Fatalf("legacy rules: %d %d", xp, gold)
	}
}

func mustJSON(v any) []byte { b, _ := json.Marshal(v); return b }

// P02-D07: quái được chọn (B) chết vì phản đòn trước lượt pet → đòn chuyển sang quái sống kế tiếp (C), có target_changed.
func TestChosenTargetDownBeforeTurnRetargets(t *testing.T) {
	e := engine(t)
	e.Data.Rules.EncounterWeights = []int{0, 0, 1}
	// pool: cố định loài quái để kịch bản phản đòn không phụ thuộc bãi quái của map (P15 đổi bãi).
	m := e.Data.Maps["emerald_forest_main_woods"]
	m.Spawns = []string{"species_0022"}
	e.Data.Maps["emerald_forest_main_woods"] = m
	c := veteran(e, "t", "Test", 1)
	command(t, e, c, "world.encounter", nil)
	b := c.Battle
	p := b.Units[0]
	foes := sideUnits(b, "enemy")
	forceStat(e, p, "spd", 1)
	forceStat(e, p, "atk", 500)
	forceStat(e, p, "def", 999)
	p.CounterUntil = 99
	for i, f := range foes {
		forceStat(e, f, "spd", 50+i)
		f.MP = 0 // chỉ đánh thường: B còn 1 máu phải lao vào phản đòn thay vì được hồi máu
	}
	forceStat(e, foes[1], "spd", 90) // phản đòn chỉ một lần mỗi vòng: B phải đánh trước
	foes[1].HP = 1
	ev := command(t, e, c, "battle.action", map[string]any{"battle_id": b.ID, "turn": 1, "choice": "attack", "target_id": foes[1].ID})
	downByCounter, changed := false, false
	for _, x := range ev {
		switch {
		case x.Type == "unit_down" && x.TargetID == foes[1].ID && x.ActorID == p.ID:
			downByCounter = true
		case x.Type == "target_changed":
			changed = x.Detail == foes[1].ID && x.TargetID == foes[2].ID
		case x.Type == "skill_cast" && x.ActorID == p.ID && x.TargetID == foes[1].ID:
			t.Fatal("pet không được đánh vào quái đã gục")
		}
	}
	if !downByCounter {
		t.Fatal("kịch bản cần B gục vì phản đòn trước lượt pet (dữ liệu/AI đổi?)")
	}
	if !changed {
		t.Fatal("phải có target_changed B → C")
	}
}
