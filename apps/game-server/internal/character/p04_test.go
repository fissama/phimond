package character

import (
	"encoding/json"
	"math"
	"strings"
	"testing"

	"phimond/server/internal/battle"
	"phimond/server/internal/content"
)

// 2.3 — quái đàn hồi ít đi đúng tỉ lệ; quái gác (Power ≥ 1) và phe người chơi giữ nguyên.
func TestPackHealScalesWithPower(t *testing.T) {
	e := engine(t)
	amount := func(side string, power float64, skill string) (heal, shield, regen int) {
		c := veteran(e, "h", "H", 3)
		c.MapID = "emerald_forest_main_woods"
		command(t, e, c, "world.encounter", nil)
		b := c.Battle
		u := sideUnits(b, "enemy")[0]
		u.Side, u.Power, u.MaxHP, u.HP = side, power, 5000, 1000
		f := &fight{e: e, b: b, round: 1, emit: func(v Event) {}}
		s := e.Data.Skills[skill]
		f.cast(u, s, 1, []*battle.Unit{u})
		heal = u.HP - 1000
		if u.Shield != nil {
			shield = u.Shield.Amount
		}
		if u.Regen != nil {
			regen = u.Regen.Heal
		}
		return
	}
	near := func(got, want int) bool { return math.Abs(float64(got-want)) <= 1 }
	for _, power := range []float64{0.33, 1.3} {
		k := math.Min(1, power)
		full, _, _ := amount("player", power, "heal")
		got, _, _ := amount("enemy", power, "heal")
		if full <= 0 || !near(got, int(float64(full)*k)) {
			t.Fatalf("heal ×%.2f: %d, đủ %d", power, got, full)
		}
		_, _, fullR := amount("player", power, "regen")
		_, _, gotR := amount("enemy", power, "regen")
		if fullR <= 0 || !near(gotR, int(float64(fullR)*k)) {
			t.Fatalf("regen ×%.2f: %d, đủ %d", power, gotR, fullR)
		}
		_, fullS, _ := amount("player", power, "guard")
		_, gotS, _ := amount("enemy", power, "guard")
		if hp := 5000 * 8 / 100; fullS > hp && !near(gotS, hp+int(float64(fullS-hp)*k)) {
			t.Fatalf("khiên ×%.2f: %d, đủ %d", power, gotS, fullS)
		}
	}
}

// 2.5 — số gửi cho client đúng bằng tỉ lệ lệnh bắt dùng, chỉ có phù dùng được, không gửi cho quái đã gục.
func TestCaptureChanceInSnapshotMatchesRule(t *testing.T) {
	e := engine(t)
	c := veteran(e, "cp", "CP", 3)
	command(t, e, c, "world.encounter", nil)
	foe := sideUnits(c.Battle, "enemy")[0]
	c.Inventory["capture_seal"] = 2
	read := func() (map[string]int, bool) {
		b, _ := json.Marshal(e.Snapshot(c)["battle"])
		var v struct {
			Units []struct {
				ID        string         `json:"id"`
				CapturePM map[string]int `json:"capture_pm"`
			} `json:"units"`
		}
		if err := json.Unmarshal(b, &v); err != nil {
			t.Fatal(err)
		}
		for _, u := range v.Units {
			if u.ID == foe.ID {
				return u.CapturePM, u.CapturePM != nil
			}
			if len(u.CapturePM) > 0 && u.ID == c.ActivePetID {
				t.Fatal("pet của mình không có tỉ lệ bắt")
			}
		}
		return nil, false
	}
	foe.HP = foe.MaxHP
	full, ok := read()
	want := int(math.Round(e.CaptureChance(foe.Pet, foe.HP, foe.MaxHP, c.Level) * 1000))
	if !ok || full["capture_seal"] != want {
		t.Fatalf("đầy máu: %v, muốn %d", full, want)
	}
	foe.HP = foe.MaxHP / 2
	half, _ := read()
	foe.Statuses = []battle.ActiveStatus{{ID: "burn"}}
	burn, _ := read()
	if !(half["capture_seal"] > full["capture_seal"] && burn["capture_seal"] > half["capture_seal"]) {
		t.Fatalf("yếu đi và dính trạng thái phải dễ bắt hơn: %v %v %v", full, half, burn)
	}
	foe.HP = 0
	if _, ok := read(); ok {
		t.Fatal("quái đã gục không có tỉ lệ")
	}
}

func said(t *testing.T, e *Engine, c *Character, npc string) string {
	t.Helper()
	standNear(t, e, c, npc)
	for _, x := range command(t, e, c, "npc.interact", map[string]any{"npc_id": npc}) {
		if x.Type == "npc_dialogue" {
			return strings.TrimPrefix(x.Message, e.Data.NPCs[npc].Name+": ")
		}
	}
	t.Fatal("NPC không nói gì")
	return ""
}

// 2.8 — cả 10 nhiệm vụ đầu: người giao nói câu khác nhau lúc đang làm, lúc xong việc và sau khi nhận thưởng.
func TestQuestGiverRemembers(t *testing.T) {
	e := engine(t)
	ids := []string{"first_battle", "first_capture", "meet_rowan", "field_training", "first_steps", "elder_tamo", "wolf_hunt", "to_gate", "report_tessa", "first_hatch"}
	c := veteran(e, "tk", "TK", 5)
	c.Quests = map[string]*QuestState{}
	for _, id := range ids {
		q := e.Data.Quests[id]
		if q.Lines.Doing == "" || q.Lines.Ready == "" || q.Lines.Done == "" || (q.Kind == "talk_npc" && q.Lines.Target == "") {
			t.Fatalf("%s thiếu câu thoại", id)
		}
		standNear(t, e, c, q.Giver)
		command(t, e, c, "quest.accept", map[string]any{"quest_id": id})
		if q.Kind != "reach_map" || c.Quests[id].Progress == 0 {
			if got := said(t, e, c, q.Giver); got != q.Lines.Doing {
				t.Fatalf("%s đang làm: %q", id, got)
			}
		}
		if q.Kind == "talk_npc" {
			if got := said(t, e, c, q.Target); got != q.Lines.Target {
				t.Fatalf("%s người cần gặp: %q", id, got)
			}
		}
		c.Quests[id].Progress = q.Count
		if got := said(t, e, c, q.Giver); got != q.Lines.Ready {
			t.Fatalf("%s chờ báo cáo: %q", id, got)
		}
		command(t, e, c, "quest.claim", map[string]any{"quest_id": id})
		a, b := said(t, e, c, q.Giver), said(t, e, c, q.Giver)
		if a != q.Lines.Done && b != q.Lines.Done {
			t.Fatalf("%s sau khi xong: %q / %q", id, a, b)
		}
	}
}

// 2.9 — nhận "Rễ và cành" là có ngay bạn ghép; mỗi nhân vật một lần; kho đầy thì trao sau; bản lưu cũ cũng được trao.
func TestFirstFusionGiftPet(t *testing.T) {
	for starter, branch := range map[string]string{"species_0021": "species_0029", "species_0109": "species_0117", "species_0071": "species_0080"} {
		e := engine(t)
		c := e.NewCharacter("g", "Gift", 5)
		first := e.GiveStarter(c, starter, 20)
		c.Level = 20
		c.Quests["report_tessa"] = &QuestState{Progress: 1, Claimed: true}
		c.Quests["haru_blueprint"] = &QuestState{Progress: 1, Claimed: true}
		c.Inventory["bp_"+branch] = 1
		c.Inventory["synthesis_soul_2"] = 1
		c.Inventory["synthesis_soul"] = 1
		c.Gold = 1000
		standNear(t, e, c, "pet_master")
		e.Data.Rules.PetStorageBase, e.Data.Rules.PetStorageMax = 1, 1
		command(t, e, c, "quest.accept", map[string]any{"quest_id": "next_generation"})
		if len(c.Pets) != 1 || c.Quests["next_generation"].Gifted {
			t.Fatal("kho đầy thì chưa trao quà")
		}
		e.Data.Rules.PetStorageBase, e.Data.Rules.PetStorageMax = 30, 60
		said(t, e, c, "pet_master")
		said(t, e, c, "pet_master")
		if len(c.Pets) != 2 || c.ActivePetID != first.ID {
			t.Fatalf("phải có đúng một linh thú tặng, con chính giữ nguyên: %d", len(c.Pets))
		}
		if party := c.EffectiveParty(); len(party) != 1 || party[0] != first.ID {
			t.Fatalf("con được tặng nằm trong kho: %v", party)
		}
		mate := c.Pets[1]
		if mate.Level != 20 || mate.Star != 1 {
			t.Fatalf("quà sai: %+v", mate)
		}
		command(t, e, c, "item.use", map[string]any{"item_id": "bp_" + branch})
		command(t, e, c, "breeding.synthesize", map[string]any{"parent_a": first.ID, "parent_b": mate.ID, "target_species": branch})
		if c.Quests["next_generation"].Progress != 1 || len(c.Eggs) != 1 || c.Eggs[0].Pet.SpeciesID != branch {
			t.Fatal("ghép ngay phải ra trứng 2★ của nhánh")
		}
	}
}

// 2.3 — trận thường đầu game (Lv1 đấu 2 Hoa Tinh, vào trận đầy máu, tự động) ngắn: trước khi sửa là 20/11/9 lượt.
func TestEarlyPackBattleLength(t *testing.T) {
	e := engine(t)
	e.Data.Rules.EncounterWeights = []int{0, 1}
	for _, starter := range []string{"species_0021", "species_0109", "species_0071"} {
		turns, wins, hp := 0, 0, 0.0
		const n = 200
		for i := 0; i < n; i++ {
			c := e.NewCharacter("l", "Len", uint64(i+1))
			p := e.GiveStarter(c, starter, 1)
			e.giftStarterAttack(c)
			c.MapID = "emerald_forest_main_woods"
			m := e.Data.Maps[c.MapID]
			m.SpawnZones = []content.SpawnZone{{ID: "z", Species: []string{"species_0022"}, Level: 1}}
			e.Data.Maps[c.MapID] = m
			if _, err := e.startBattleIn(c, false, "z", "species_0022"); err != nil {
				t.Fatal(err)
			}
			for c.Battle != nil {
				turns++
				command(t, e, c, "battle.action", map[string]any{"battle_id": c.Battle.ID, "turn": c.Battle.Turn, "choice": "auto"})
			}
			if c.History[len(c.History)-1].Result == "win" {
				wins++
			}
			q, _ := findPet(c, p.ID)
			hp += float64(q.HP) / float64(q.MaxHP)
		}
		avg := float64(turns) / n
		t.Logf("%s: %.1f lượt, thắng %d/%d, còn %.0f%% máu", e.Data.Species[starter].Name, avg, wins, n, hp/n*100)
		if avg < 4 || avg > 11 || wins < n*97/100 {
			t.Errorf("%s: %.1f lượt, thắng %d/%d", starter, avg, wins, n)
		}
	}
}
