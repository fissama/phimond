package content

import (
	"strings"
	"testing"
)

func TestWorldLevelsLoadedAndValid(t *testing.T) {
	c, err := Load("../../../../data")
	if err != nil {
		t.Fatal(err)
	}
	w := c.World
	if w == nil {
		t.Fatal("thiếu data/world/levels.json")
	}
	floors := 0
	for _, tw := range w.Towers {
		floors += tw.Floors
	}
	if len(w.Fields) != 45 || len(w.Towers) != 4 || floors != 200 || len(w.Secrets) != 4 {
		t.Fatalf("dải cấp: %d field, %d tháp, %d tầng, %d mật thất", len(w.Fields), len(w.Towers), floors, len(w.Secrets))
	}
	runtime := 0
	for _, f := range w.Fields {
		if f.Runtime {
			runtime++
		}
	}
	if runtime != len(w.Fields) { // mọi map quái Lv1–60 đã dựng (2026-12-24)
		t.Fatalf("%d map quái phải runtime=true, có %d", len(w.Fields), runtime)
	}
}

func TestWorldLevelsValidatorRejects(t *testing.T) {
	cases := []struct {
		name string
		edit func(w *WorldLevels)
		want string
	}{
		{"loài không có", func(w *WorldLevels) { w.Fields[3].Zones[0].Species = "species_9999" }, "không có"},
		{"lệch cấp quá 2", func(w *WorldLevels) { w.Fields[3].Zones[0].Spread = 3 }, "lệch cấp"},
		{"ngoài dải map", func(w *WorldLevels) { w.Fields[3].Zones[0].Level = w.Fields[3].Band[1] + 1 }, "ngoài dải"},
		{"lệch với map đang chạy", func(w *WorldLevels) { w.Fields[0].Zones[0].Level++ }, "lệch"},
		{"tầng sai cấp", func(w *WorldLevels) { w.Towers[0].FloorList[4].Level++ }, "level_first"},
		{"quái gác 3★", func(w *WorldLevels) { w.Towers[0].FloorList[8].Guard.Star = 3 }, "4★ hoặc 5★"},
		{"thiếu quái gác", func(w *WorldLevels) { w.Towers[1].FloorList[18].Guard = nil }, "tầng gác"},
		{"mật thất tầng lẻ", func(w *WorldLevels) { w.Secrets[2].Floors[0].Floor = 3 }, "tầng chẵn"},
		{"hở cấp", func(w *WorldLevels) {
			for i := range w.Towers[2].FloorList[10].Zones {
				w.Towers[2].FloorList[10].Zones[i].Level = w.Towers[2].FloorList[10].Level // giữ hợp lệ
			}
			w.Towers[2].FloorList = w.Towers[2].FloorList[:10]
			w.Towers[2].Floors, w.Towers[2].LevelLast = 10, w.Towers[2].LevelFirst+9
		}, "không có bãi thường nào cho Lv"},
	}
	for _, tc := range cases {
		c, err := Load("../../../../data")
		if err != nil {
			t.Fatal(err)
		}
		tc.edit(c.World)
		err = c.validateWorldLevels()
		if err == nil || !strings.Contains(err.Error(), tc.want) {
			t.Fatalf("%s: lỗi %v, cần chứa %q", tc.name, err, tc.want)
		}
	}
}
