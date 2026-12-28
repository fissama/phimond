package content

import (
	"fmt"
	"io/fs"
)

// Cốt truyện chính (P17-S01). Mọi thứ nằm trong data/story/: xoá thư mục này là truyện tắt, game chạy như trước.
//
// Nhiệm vụ truyện là Quest có Kind "story": tự nhận khi đủ điều kiện và tự trả khi xong bước cuối. Tiến độ (Progress)
// chính là số bước đã qua, nên save không cần trường mới.
const StoryKind = "story"

// StoryStep: một bước. Nơi làm là một NPC (đứng kề) hoặc một ô trên map (trong bán kính R).
type StoryStep struct {
	// Kind: talk (gặp NPC) | scene (tới nơi là diễn) | inspect (xem vật) | whistle (huýt sáo) | battle (trận truyện).
	Kind string `json:"kind"`
	NPC  string `json:"npc,omitempty"`
	Map  string `json:"map,omitempty"`
	X    int    `json:"x,omitempty"`
	Y    int    `json:"y,omitempty"`
	R    int    `json:"r,omitempty"`
	// Scene: cảnh thoại client diễn trước khi báo xong bước.
	Scene string `json:"scene"`
	// Hint: câu mục tiêu trong HUD và sổ nhiệm vụ.
	Hint string `json:"hint"`
	// Label: chữ trên nút tương tác (rỗng = client tự chọn theo Kind).
	Label  string       `json:"label,omitempty"`
	Battle *StoryBattle `json:"battle,omitempty"`
	// Heal: xong bước thì cả đội được hồi đầy (vd cụ Tamo đắp lá trước trận đầu đàn).
	Heal bool `json:"heal,omitempty"`
}

// StoryBattle: trận truyện — một đối thủ, loài và cấp cố định, không bắt được.
type StoryBattle struct {
	Species string `json:"species"`
	Level   int    `json:"level"`
	Name    string `json:"name"`
	// Scale: hệ số sức mạnh và máu (như zone_roles.scale), 0 = giữ nguyên.
	Scale float64 `json:"scale,omitempty"`
}

// StoryProp: vật chỉ người chơi đang ở đúng đoạn truyện mới thấy (server không tính va chạm).
type StoryProp struct {
	Map    string  `json:"map"`
	X      float64 `json:"x"`
	Y      float64 `json:"y"`
	Sprite string  `json:"sprite,omitempty"`
	NPC    string  `json:"npc,omitempty"`
	Pet    string  `json:"pet,omitempty"`
	Label  string  `json:"label,omitempty"`
	Scale  float64 `json:"scale,omitempty"`
	Flat   bool    `json:"flat,omitempty"`
	// Deep: kéo dài vật nằm bẹt theo chiều sâu, cho hình đã vẽ sẵn góc nhìn chếch (cầu ván) hiện đúng như bản vẽ.
	Deep float64 `json:"deep,omitempty"`
	Tint   string  `json:"tint,omitempty"`
	Face   string  `json:"face,omitempty"`
	// Hiện khi tiến độ nhiệm vụ nằm trong [From, To] và chưa trả. To = 0: tới hết nhiệm vụ.
	From int `json:"from,omitempty"`
	To   int `json:"to,omitempty"`
	// DownFrom: từ bước này trở đi linh thú nằm xuống (0 = luôn đứng).
	DownFrom int `json:"down_from,omitempty"`
	// Lying: linh thú nằm sẵn. Keep: xong nhiệm vụ vẫn còn đó (vd con sói già và đống lửa của cụ Tamo).
	Lying bool `json:"lying,omitempty"`
	Keep  bool `json:"keep,omitempty"`
	// Until: còn đó cho tới khi nhiệm vụ này xong (vd rồng nằm ở bến tới đêm bão). Up: treo cao khỏi mặt đất (đèn, bạt).
	Until string  `json:"until,omitempty"`
	Up    float64 `json:"up,omitempty"`
	// Land: còn ở trên không cho tới câu thứ Land có fx "land" (rồng hạ cánh, đồ rơi). Xong nhiệm vụ thì coi như đã đáp.
	Land int `json:"land,omitempty"`
	// Calm: thú dữ trong 3 ô quanh đây đậu yên, không nhào vào người chơi (Dune ở Bờ Tây).
	Calm bool `json:"calm,omitempty"`
	// Clear: thú dữ trong 7 ô tản đi hết (chỗ diễn cao trào).
	Clear bool `json:"clear,omitempty"`
	// Enter: vật có Land tới bằng đường đất: left | right (chạy vào) | dig (trồi lên). Spin: khoét đĩa tròn xoay được.
	Enter string     `json:"enter,omitempty"`
	Spin  *StorySpin `json:"spin,omitempty"`
	// Không phải hình mà là không khí: Glow = "rhythm" (đèn nháy theo nhịp) | "spring" (ánh mạch), Sky = "night" | "storm" trên cả map.
	Glow string `json:"glow,omitempty"`
	Sky  string `json:"sky,omitempty"`
}

// StorySpin: tâm và bán kính đĩa xoay, tính bằng pixel trong ảnh Sprite.
type StorySpin struct {
	X float64 `json:"x"`
	Y float64 `json:"y"`
	R float64 `json:"r"`
}

// kinds đếm số loại vật được khai (phải đúng một).
func (p StoryProp) kinds() (n int) {
	for _, s := range []string{p.Sprite, p.NPC, p.Pet, p.Glow, p.Sky} {
		if s != "" {
			n++
		}
	}
	return n
}

// Story: phần truyện của một nhiệm vụ.
type Story struct {
	Chapter string `json:"chapter"`
	// Icon: hình trong sổ nhiệm vụ (rỗng = không có).
	Icon string `json:"icon,omitempty"`
	// Optional: bỏ qua không chặn chuyện chính, đứng cuối danh sách mục tiêu.
	Optional bool `json:"optional,omitempty"`
	// NewOnly: chỉ dành cho tài khoản mới; ai đã nhận nhiệm vụ này (id) thì coi như xong, không thưởng.
	NewOnly string `json:"new_only,omitempty"`
	// Needs: thêm một nhiệm vụ phải xong ngoài Requires (vd chương xen với chuỗi việc của vùng).
	Needs string      `json:"needs,omitempty"`
	Steps []StoryStep `json:"steps"`
	Props []StoryProp `json:"props,omitempty"`
	// After: NPC → câu nhắc lại chuyện này sau khi xong (xen kẽ lời chào, như quest.say.after).
	After map[string]string `json:"after,omitempty"`
}

// StoryLine: một câu trong cảnh. Do: whistle (người chơi bấm huýt sáo) | order (xếp tranh theo thứ tự Pictures).
// FX: whistle | hush | hush_end | turn | vanish | night | storm | calm | land | douse | nudge | spin | gourd | run | lift | lift_end.
type StoryLine struct {
	Who     string   `json:"who,omitempty"` // id NPC, "pet" = linh thú dẫn đội, rỗng = lời kể
	Name    string   `json:"name,omitempty"`
	Text    string   `json:"text,omitempty"`
	Do      string   `json:"do,omitempty"`
	FX      string   `json:"fx,omitempty"`
	Pause   int      `json:"pause,omitempty"`
	Choices []string `json:"choices,omitempty"`
	// Show: bức tranh thứ mấy (từ 1) trong Pictures được giơ lên cùng câu này.
	Show int `json:"show,omitempty"`
}

// StoryPicture: tranh do client ghép từ hình có sẵn (Items: hình, chỗ đặt theo phần trăm khung, soi bóng nước…).
type StoryPicture struct {
	BG    string           `json:"bg,omitempty"`
	Tint  string           `json:"tint,omitempty"`
	Items []map[string]any `json:"items"`
}

// StoryScene: Stage = khoá nền phủ kín (vd "hall": nối tiếp lễ trao hậu duệ), rỗng = diễn trên cảnh map.
type StoryScene struct {
	Stage    string         `json:"stage,omitempty"`
	Pictures []StoryPicture `json:"pictures,omitempty"`
	Hints    []string       `json:"hints,omitempty"`
	Lines    []StoryLine    `json:"lines"`
}

func (c *Catalog) loadStory(root fs.FS) error {
	if _, err := fs.Stat(root, "story/quests.json"); err != nil {
		return nil // truyện tắt
	}
	var quests map[string]Quest
	if err := read(root, "story/quests.json", &quests); err != nil {
		return err
	}
	if err := read(root, "story/scenes.json", &c.StoryScenes); err != nil {
		return err
	}
	for id, q := range quests {
		if _, dup := c.Quests[id]; dup {
			return fmt.Errorf("story: nhiệm vụ %s trùng với quests.json", id)
		}
		if q.Story != nil {
			q.Count = len(q.Story.Steps)
		}
		c.Quests[id] = q
	}
	return nil
}

func (c *Catalog) validateStory() error {
	for id, q := range c.Quests {
		if (q.Kind == StoryKind) != (q.Story != nil) {
			return fmt.Errorf("quest %s: kind story và phần story phải đi cùng nhau", id)
		}
		if q.Story == nil {
			continue
		}
		if q.Giver != "" || len(q.Story.Steps) == 0 {
			return fmt.Errorf("quest truyện %s: phải có bước và không có giver", id)
		}
		if n := q.Story.NewOnly; n != "" {
			if _, ok := c.Quests[n]; !ok {
				return fmt.Errorf("quest truyện %s: new_only %q không tồn tại", id, n)
			}
		}
		for i, s := range q.Story.Steps {
			if err := c.validateStoryStep(s); err != nil {
				return fmt.Errorf("quest truyện %s bước %d: %w", id, i, err)
			}
		}
		for n := range q.Story.After {
			if _, ok := c.NPCs[n]; !ok {
				return fmt.Errorf("quest truyện %s: after nhắc NPC lạ %q", id, n)
			}
		}
		if n := q.Story.Needs; n != "" && c.Quests[n].Count == 0 {
			return fmt.Errorf("quest truyện %s: needs %q không tồn tại", id, n)
		}
		for i, p := range q.Story.Props {
			if _, ok := c.Maps[p.Map]; !ok || p.kinds() != 1 || p.From < 0 || p.To < 0 || p.To >= q.Count+1 {
				return fmt.Errorf("quest truyện %s vật %d không hợp lệ", id, i)
			}
			if _, ok := c.Species[p.Pet]; p.Pet != "" && !ok {
				return fmt.Errorf("quest truyện %s vật %d: loài %q không tồn tại", id, i, p.Pet)
			}
			if _, ok := c.Quests[p.Until]; p.Until != "" && !ok {
				return fmt.Errorf("quest truyện %s vật %d: until %q không tồn tại", id, i, p.Until)
			}
		}
	}
	for id, s := range c.StoryScenes {
		if len(s.Lines) == 0 {
			return fmt.Errorf("cảnh %s không có câu nào", id)
		}
		for i, l := range s.Lines {
			if l.Who != "" && l.Who != "pet" && l.Name == "" {
				if _, ok := c.NPCs[l.Who]; !ok {
					return fmt.Errorf("cảnh %s câu %d: %q không phải NPC và thiếu name", id, i, l.Who)
				}
			}
			if l.Show < 0 || l.Show > len(s.Pictures) || (l.Do == "order" && len(s.Pictures) < 2) {
				return fmt.Errorf("cảnh %s câu %d: thiếu tranh", id, i)
			}
			if l.Text == "" && l.FX == "" && l.Do == "" && l.Pause == 0 {
				return fmt.Errorf("cảnh %s câu %d rỗng", id, i)
			}
		}
	}
	return nil
}

func (c *Catalog) validateStoryStep(s StoryStep) error {
	if _, ok := c.StoryScenes[s.Scene]; !ok {
		return fmt.Errorf("thiếu cảnh %q", s.Scene)
	}
	if s.Hint == "" {
		return fmt.Errorf("thiếu hint")
	}
	if (s.Kind == "talk") != (s.NPC != "") || (s.Kind == "battle") != (s.Battle != nil) {
		return fmt.Errorf("kind %q không khớp npc/battle", s.Kind)
	}
	if s.NPC != "" {
		if n, ok := c.NPCs[s.NPC]; !ok || n.MapID == "" {
			return fmt.Errorf("NPC %q chưa đứng ở map nào", s.NPC)
		}
		return nil
	}
	if !contains([]string{"scene", "inspect", "whistle", "battle"}, s.Kind) || s.R < 1 {
		return fmt.Errorf("kind %q hoặc bán kính %d không hợp lệ", s.Kind, s.R)
	}
	m, ok := c.Maps[s.Map]
	if !ok {
		return fmt.Errorf("map %q không tồn tại", s.Map)
	}
	reach := false
	for dy := -s.R; dy <= s.R; dy++ {
		for dx := -s.R; dx <= s.R; dx++ {
			reach = reach || m.Grid().Walkable(s.X+dx, s.Y+dy)
		}
	}
	if !reach {
		return fmt.Errorf("không có ô đi được quanh (%d,%d)", s.X, s.Y)
	}
	if b := s.Battle; b != nil {
		if _, ok := c.Species[b.Species]; !ok || b.Level < 1 || b.Name == "" {
			return fmt.Errorf("trận truyện không hợp lệ")
		}
	}
	return nil
}
