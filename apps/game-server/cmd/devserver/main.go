// devserver chạy server game thật (luật thật, catalog thật) với kho dữ liệu trong bộ nhớ.
// Chỉ dùng cho dev/e2e: không cần MySQL, không lưu dữ liệu. Mặc định 127.0.0.1:8090.
package main

import (
	"context"
	"encoding/json"
	"fmt"
	"log"
	"os"
	"os/signal"
	"phimond/server/internal/character"
	"phimond/server/internal/content"
	"phimond/server/internal/devstore"
	"phimond/server/internal/transport"
	"strconv"
	"strings"
	"syscall"
)

// levelStore: chỉ dev/e2e — tài khoản tên "lvNN..." tạo nhân vật ở cấp NN để thử map có khóa cấp.
type levelStore struct{ *devstore.Store }

func (s levelStore) OpenSlot(ctx context.Context, token string, slot int, initial func(string) (json.RawMessage, error)) (string, error) {
	info, err := s.AccountInfo(ctx, token)
	if err != nil {
		return "", err
	}
	return s.Store.OpenSlot(ctx, token, slot, withLevel(info.Username, initial))
}

func (s levelStore) Register(ctx context.Context, username, password string, initial func(string) (json.RawMessage, error)) (string, string, error) {
	return s.Store.Register(ctx, username, password, withLevel(username, initial))
}

// storyDone: tên có "chuongN" thì coi như đã xong cốt truyện tới hết chương N-1, để thử thẳng chương N (P17).
var storyDone = func(username string, quests map[string]*character.QuestState) {}

func storyBefore(catalog *content.Catalog) func(string, map[string]*character.QuestState) {
	return func(username string, quests map[string]*character.QuestState) {
		_, tail, ok := strings.Cut(username, "chuong")
		at, chapter := 0, 0
		if _, err := fmt.Sscanf(tail, "%1d", &at); !ok || err != nil {
			return
		}
		for id, q := range catalog.Quests {
			if q.Story == nil {
				continue
			}
			if _, err := fmt.Sscanf(id, "p17_%d_", &chapter); err != nil || chapter > at {
				continue
			}
			if chapter < at {
				quests[id] = &character.QuestState{Progress: q.Count, Claimed: true}
			}
			// Việc thường mà chuyện chính đòi phải xong trước (vd chuỗi Mỏm Đá Gió của chương 5).
			for _, dep := range []string{q.Requires, q.Story.Needs} {
				if d, ok := catalog.Quests[dep]; ok && d.Story == nil {
					quests[dep] = &character.QuestState{Progress: d.Count, Claimed: true}
				}
			}
		}
	}
}

func withLevel(username string, initial func(string) (json.RawMessage, error)) func(string) (json.RawMessage, error) {
	level := 0
	_, _ = fmt.Sscanf(username, "lv%d", &level)
	return func(id string) (json.RawMessage, error) {
		raw, err := initial(id)
		if err != nil || level < 1 {
			return raw, err
		}
		var c map[string]json.RawMessage
		if err = json.Unmarshal(raw, &c); err != nil {
			return nil, err
		}
		c["level"] = json.RawMessage(strconv.Itoa(level))
		if level >= 20 { // coi như đã xong chuỗi Emerald → Quảng Trường, để thử nhiệm vụ Lv20 (P20-S05)
			quests := map[string]*character.QuestState{}
			for _, q := range []string{"first_battle", "first_capture", "meet_rowan", "field_training", "first_steps", "elder_tamo", "wolf_hunt", "to_gate", "report_tessa"} {
				quests[q] = &character.QuestState{Progress: 1, Claimed: true}
			}
			// Tên có "trung": để ngỏ nhiệm vụ ấp trứng đầu tiên (P16-S01); còn lại coi như đã ấp.
			if !strings.Contains(username, "trung") {
				quests["first_hatch"] = &character.QuestState{Progress: 1, Claimed: true}
			}
			storyDone(username, quests)
			if c["quests"], err = json.Marshal(quests); err != nil {
				return nil, err
			}
		}
		return json.Marshal(c)
	}
}

func main() {
	dataDir := os.Getenv("GAME_DATA_DIR")
	if dataDir == "" {
		dataDir = "../../data"
	}
	catalog, err := content.Load(dataDir)
	if err != nil {
		log.Fatal(err)
	}
	storyDone = storyBefore(catalog)
	// Chỉ dev/e2e: GAME_ENCOUNTER_WEIGHTS="1" ép encounter 1 quái (test đi bộ không bị 3 quái hạ trước khi chạy kịp).
	if w := os.Getenv("GAME_ENCOUNTER_WEIGHTS"); w != "" {
		catalog.Rules.EncounterWeights = nil
		for _, part := range strings.Split(w, ",") {
			n, convErr := strconv.Atoi(strings.TrimSpace(part))
			if convErr != nil {
				log.Fatalf("GAME_ENCOUNTER_WEIGHTS: %v", convErr)
			}
			catalog.Rules.EncounterWeights = append(catalog.Rules.EncounterWeights, n)
		}
		for id, m := range catalog.Maps { // trọng số riêng của map cũng phải nhường
			m.EncounterWeights = nil
			catalog.Maps[id] = m
		}
	}
	// Chỉ dev/e2e: GAME_GARDEN_TIME_SCALE=N làm cây vườn chín nhanh gấp N lần (thử vòng chơi không phải chờ hàng phút).
	if v := os.Getenv("GAME_GARDEN_TIME_SCALE"); v != "" && catalog.Garden != nil {
		scale, convErr := strconv.Atoi(v)
		if convErr != nil || scale < 1 {
			log.Fatalf("GAME_GARDEN_TIME_SCALE: %q", v)
		}
		for id, cr := range catalog.Garden.Crops {
			cr.GrowS = max(1, cr.GrowS/scale)
			catalog.Garden.Crops[id] = cr
		}
		catalog.Garden.Rules.MoistMinS = max(1, catalog.Garden.Rules.MoistMinS/scale)
		catalog.Garden.Rules.MoistFullFromS = max(1, catalog.Garden.Rules.MoistFullFromS/scale)
		catalog.Garden.Rules.FirstPlantGrowS = max(1, catalog.Garden.Rules.FirstPlantGrowS/scale)
	}
	addr := os.Getenv("GAME_ADDR")
	if addr == "" {
		addr = "127.0.0.1:8090"
	}
	ctx, cancel := signal.NotifyContext(context.Background(), os.Interrupt, syscall.SIGTERM)
	defer cancel()
	log.Println("DEVSERVER: kho dữ liệu trong bộ nhớ, không dùng cho sản xuất")
	store := devstore.New()
	// Chỉ dev/e2e: GAME_DEV_GRANT_ADDR mở cổng riêng nhận POST /grant {character_id, gold, crystals, items} và gửi
	// một thư quản trị (test nhận thư như người chơi). Không có trong server thật.
	if g := os.Getenv("GAME_DEV_GRANT_ADDR"); g != "" {
		go serveGrant(g, store)
	}
	if err = transport.Run(ctx, transport.New(levelStore{store}, character.NewEngine(catalog)), addr); err != nil {
		log.Fatal(err)
	}
}
