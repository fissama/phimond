package character

import (
	"encoding/json"
	"os"
	"testing"
)

// Bản phát hành kế tiếp nhảy thẳng từ v1.1.1. Hồ sơ trong testdata do chính mã v1.1.1 tạo ra (đủ 160 loài, linh thú đã
// rời tay, trận dở, nhiệm vụ dở, ô nhân vật nháp): nâng lên không được mất hay tụt thứ gì, và nâng lần hai không đổi gì.
func TestUpgradeFromV111KeepsEverything(t *testing.T) {
	raw, err := os.ReadFile("testdata/save_v1.1.1_upgrade.json")
	if err != nil {
		t.Fatal(err)
	}
	var saves map[string]json.RawMessage
	if err := json.Unmarshal(raw, &saves); err != nil || len(saves) != 4 {
		t.Fatal(err, len(saves))
	}
	e := engine(t)
	for name, b := range saves {
		var o, c Character
		if json.Unmarshal(b, &o) != nil || json.Unmarshal(b, &c) != nil {
			t.Fatal(name)
		}
		e.MigrateLegacy(&c)
		e.NormalizeLocation(&c)
		if e.MigrateLegacy(&c) || e.NormalizeLocation(&c) {
			t.Errorf("%s: nâng lần hai vẫn đổi", name)
		}
		if c.Gold != o.Gold || c.Crystals != o.Crystals || c.Level != o.Level || (o.Battle != nil) != (c.Battle != nil) {
			t.Errorf("%s: vàng, tinh thạch, cấp hoặc trận dở bị đổi", name)
		}
		for id, n := range o.Inventory {
			if _, ok := e.Data.Items[id]; !ok || c.Inventory[id] != n {
				t.Errorf("%s: vật phẩm %s ×%d không còn đủ", name, id, n)
			}
		}
		for id, q := range o.Quests {
			if _, ok := e.Data.Quests[id]; !ok || c.Quests[id] == nil || c.Quests[id].Claimed != q.Claimed {
				t.Errorf("%s: nhiệm vụ %s bị đổi", name, id)
			}
		}
		for _, p := range o.Pets {
			if p.Retired {
				if c.archived(p.ID) == nil {
					t.Errorf("%s: mất bản lưu %s", name, p.ID)
				}
				continue
			}
			q, err := findPet(&c, p.ID)
			if err != nil {
				t.Errorf("%s: mất %s", name, p.SpeciesID)
				continue
			}
			if q.SpeciesID != p.SpeciesID || q.Star != p.Star || q.Level != p.Level || q.Plus != p.Strengthening || len(q.Skills) != len(p.Skills) || q.MaxHP <= 0 || q.HP > q.MaxHP {
				t.Errorf("%s: %s bị đổi: lv %d→%d, +%d→+%d", name, p.SpeciesID, p.Level, q.Level, p.Strengthening, q.Plus)
			}
		}
		e.Snapshot(&c)
		// Trận đang đánh dở lúc phát hành: đánh tiếp tới khi xong trên bản mới.
		for i := 0; c.Battle != nil && c.Battle.Result == "" && i < 60; i++ {
			command(t, e, &c, "battle.action", map[string]any{"battle_id": c.Battle.ID, "turn": c.Battle.Turn, "choice": "attack"})
		}
		if c.Battle != nil && c.Battle.Result == "" {
			t.Errorf("%s: trận dở từ v1.1.1 không kết thúc được", name)
		}
	}
}

// Lưu rồi nạp lại giữa trận (server khởi động lại, người chơi vắng lâu): trận phải còn nguyên, hồ sơ không bị coi là cũ.
func TestReloadKeepsBattle(t *testing.T) {
	e := engine(t)
	c := veteran(e, "reload", "Nạp Lại", 5)
	if _, err := e.startBattle(c, false); err != nil {
		t.Fatal(err)
	}
	e.MigrateLegacy(c)
	for range 2 {
		b, err := json.Marshal(c)
		if err != nil {
			t.Fatal(err)
		}
		c = &Character{}
		if err := json.Unmarshal(b, c); err != nil {
			t.Fatal(err)
		}
		if e.MigrateLegacy(c) || c.Battle == nil {
			t.Fatal("nạp lại hồ sơ đã hủy trận đang đánh")
		}
	}
}
