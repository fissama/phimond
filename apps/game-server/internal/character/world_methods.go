package character

import (
	"fmt"
	"phimond/server/internal/content"
	"phimond/server/internal/world"
)

// Tầm tương tác hai trục (P01-R04, ADR-P01-01): đứng kề NPC/bệ/trụ, kể cả chéo.
const interactRange = 1

// Thông điệp từ chối dùng tiếng Việt vì client hiển thị nguyên văn.
var (
	errBlocked      = fmt.Errorf("Không đi được vào đó")
	errNotOpen      = fmt.Errorf("Khu vực này chưa mở")
	errNoPortal     = fmt.Errorf("Không có cổng ở gần")
	errNotNearNPC   = fmt.Errorf("Hãy đến gần NPC hơn")
	errNeedStarter  = fmt.Errorf("Hãy chọn linh thú khởi đầu trước")
	errHasStarter   = fmt.Errorf("Bạn đã có linh thú khởi đầu")
	errBeastHidden  = fmt.Errorf("Thú hoang đã rời đi, chờ một lát")
	errBeastTaken   = battleErr("beast_taken", "Người khác vừa giành con này")
	errBeastFar     = fmt.Errorf("Thú hoang không ở gần")
	errUnknownPlace = fmt.Errorf("Không có điểm đến này")
)

// placeAt đưa nhân vật tới map/ô mới và ghi nhận đã ghé thăm.
func (e *Engine) placeAt(c *Character, mapID string, p world.Point) []Event {
	c.MapID, c.X, c.Y = mapID, p.X, p.Y
	if !has(c.Visited, mapID) {
		c.Visited = append(c.Visited, mapID)
	}
	e.progress(c, "reach_map", mapID)
	return []Event{event("map_enter", e.Data.Maps[mapID].Name)}
}

// normalizeLocation đưa nhân vật về chỗ hợp lệ nếu map/ô cũ không còn (vd dữ liệu trước P01).
// NormalizeLocation là normalizeLocation cho tầng transport: sửa vị trí ngay khi nạp nhân vật để
// snapshot đầu tiên gửi client đã hợp lệ. Trả true nếu có thay đổi.
func (e *Engine) NormalizeLocation(c *Character) bool {
	before := [3]any{c.MapID, c.X, c.Y}
	left := e.leaveGardenOnLoad(c)
	e.normalizeLocation(c)
	return left || before != [3]any{c.MapID, c.X, c.Y}
}

func (e *Engine) normalizeLocation(c *Character) {
	m, ok := e.Data.Maps[c.MapID]
	if ok && m.Grid().Walkable(c.X, c.Y) {
		return
	}
	if !ok {
		c.MapID = StartMap
		if c.started() {
			c.MapID = "city_square"
		}
		m = e.Data.Maps[c.MapID]
	}
	c.X, c.Y = m.SpawnDefault.X, m.SpawnDefault.Y
}

func (e *Engine) move(c *Character, dir string) ([]Event, error) {
	dx, dy := 0, 0
	switch dir {
	case "left":
		dx = -1
	case "right":
		dx = 1
	case "up":
		dy = -1
	case "down":
		dy = 1
	default:
		return nil, fmt.Errorf("invalid direction")
	}
	if !e.Data.Maps[c.MapID].Grid().Walkable(c.X+dx, c.Y+dy) {
		return nil, errBlocked
	}
	c.X += dx
	c.Y += dy
	return []Event{}, nil
}

// mapGate: khóa vào map theo cấp NGƯỜI CHƠI (min_level của map; cấp linh thú không tính — owner chốt 2026-12-23).
// Mọi đường vào chủ động đều qua đây: cổng, trụ đá, cuộn dịch chuyển. Hồi sinh sau khi thua thì không chặn.
func (e *Engine) mapGate(c *Character, dest content.Map) error {
	if c.Level < dest.MinLevel {
		return fmt.Errorf("Cần nhân vật cấp %d để vào %s (bạn đang cấp %d)", dest.MinLevel, dest.Name, c.Level)
	}
	if c.ArenaTier < dest.ArenaRequired {
		return fmt.Errorf("Chưa đủ bậc đấu trường để vào %s", dest.Name)
	}
	return e.floorGate(c, dest)
}

// floorGate: tầng tháp chỉ mở khi nhân vật đã từng hạ quái gác của mốc trước (tầng 9, 19, 29…). Mật tầng theo tháp chính.
func (e *Engine) floorGate(c *Character, dest content.Map) error {
	base, floor, ok := e.Data.SplitFloor(dest.ID)
	if !ok {
		return nil
	}
	if of := e.Data.Towers[base].SecretOf; of != "" {
		base = of
	}
	t := e.Data.Towers[base]
	if need := t.GuardFor(floor); need > c.TowerCleared[base] {
		return fmt.Errorf("Hãy hạ quái gác ở tầng %d của %s để mở tầng %d", need, t.Name, floor)
	}
	return nil
}

// clearGuard ghi mốc quái gác đã hạ (vĩnh viễn, theo nhân vật).
func (e *Engine) clearGuard(c *Character) []Event {
	base, floor, ok := e.Data.SplitFloor(c.MapID)
	if !ok || floor <= c.TowerCleared[base] {
		return nil
	}
	if c.TowerCleared == nil {
		c.TowerCleared = map[string]int{}
	}
	c.TowerCleared[base] = floor
	return []Event{event("tower_unlock", fmt.Sprintf("Đã hạ quái gác tầng %d, %s mở thêm tầng mới", floor, e.Data.Towers[base].Name))}
}

func (e *Engine) portal(c *Character, id string) ([]Event, error) {
	m := e.Data.Maps[c.MapID]
	for _, p := range m.Portals {
		if p.ID != id {
			continue
		}
		if p.Locked {
			if !p.Rect.Near(c.X, c.Y, 1) {
				return nil, errNoPortal
			}
			return nil, errNotOpen
		}
		if !p.Rect.Contains(c.X, c.Y) {
			return nil, errNoPortal
		}
		if p.Requires == "has_pet" && !c.started() {
			return nil, errNeedStarter
		}
		to, arrive := p.To, *p.Arrive
		if r := p.Redirect; r != nil && has(c.Visited, r.IfVisited) {
			to, arrive = r.To, r.Arrive
		}
		dest := e.Data.Maps[to]
		if err := e.mapGate(c, dest); err != nil {
			return nil, err
		}
		return e.placeAt(c, to, arrive), nil
	}
	return nil, errNoPortal
}

func (e *Engine) npcNear(c *Character, id string) (content.NPC, error) {
	n, ok := e.Data.NPCs[id]
	if !ok || n.MapID != c.MapID || world.Chebyshev(c.X, c.Y, n.X, n.Y) > interactRange {
		return n, errNotNearNPC
	}
	return n, nil
}

// chooseStarter: đứng kề bệ đá ở Triệu Linh Điện, nhận pet khởi đầu rồi dịch chuyển một chiều tới Bìa Rừng.
func (e *Engine) chooseStarter(c *Character, idx *int) ([]Event, error) {
	if c.started() {
		return nil, errHasStarter
	}
	m := e.Data.Maps[c.MapID]
	if idx == nil {
		return nil, fmt.Errorf("Chưa chọn bệ")
	}
	for _, p := range m.Pedestals {
		if p.Index != *idx {
			continue
		}
		if world.Chebyshev(c.X, c.Y, p.X, p.Y) > interactRange {
			return nil, fmt.Errorf("Hãy đến gần bệ đá hơn")
		}
		pt := e.GiveStarter(c, p.Species, 1)
		ev := []Event{event("starter_chosen", pt.Name+" đã chọn bạn")}
		// P02-R3 (owner chọn a, 2026-11-26): tặng đòn đầu ngay khi chọn pet, để người mới đánh quái trước khi gặp Lio
		// không bị kẹt với đòn thường (Sa Hạt chỉ thắng ~38%). Nhiệm vụ first_battle gọi lại cùng hàm, không tặng trùng.
		ev = append(ev, e.giftStarterAttack(c)...)
		for _, exit := range m.Portals {
			if exit.Requires == "has_pet" && exit.Arrive != nil {
				return append(ev, e.placeAt(c, exit.To, *exit.Arrive)...), nil
			}
		}
		return ev, nil
	}
	return nil, fmt.Errorf("Không có bệ đá này ở đây")
}

// pillarTravel: dùng trụ đá dịch chuyển khi đứng kề trụ hoặc NPC vận hành.
func (e *Engine) pillarTravel(c *Character, mapID string) ([]Event, error) {
	p := e.Data.Maps[c.MapID].Pillar
	if p == nil {
		return nil, fmt.Errorf("Không có trụ dịch chuyển ở đây")
	}
	n, staffed := e.Data.NPCs[p.NPC] // Bia Hồi Quy ở tháp không có người trông
	if world.Chebyshev(c.X, c.Y, p.X, p.Y) > interactRange && (!staffed || world.Chebyshev(c.X, c.Y, n.X, n.Y) > interactRange) {
		return nil, fmt.Errorf("Hãy đến gần trụ dịch chuyển")
	}
	for _, d := range p.Dest {
		if d.Map != mapID {
			continue
		}
		if d.Locked {
			return nil, errNotOpen
		}
		if c.Level < d.MinLevel {
			return nil, fmt.Errorf("Cần cấp %d", d.MinLevel)
		}
		if err := e.mapGate(c, e.Data.Maps[d.Map]); err != nil {
			return nil, err
		}
		return append([]Event{event("teleport", "Thủy tinh dịch chuyển phát sáng")}, e.placeAt(c, d.Map, *d.Arrive)...), nil
	}
	return nil, errUnknownPlace
}

// encounter: chạm quái hiện trên map (P01-R05). Bãi chung (Field): ai chạm trước thì được, đếm giờ hiện lại từ lúc chạm;
// quái riêng (người mới, engine không có Field) thì ẩn sau trận.
func (e *Engine) encounter(c *Character, spawnID string) ([]Event, error) {
	if spawnID == "" {
		// Gặp ngẫu nhiên kiểu cũ (protocol: client cũ bỏ spawn_id) — chỉ ở map có quái.
		return e.startBattle(c, false)
	}
	for _, s := range e.Data.Maps[c.MapID].WildSpawns {
		if s.ID != spawnID {
			continue
		}
		if world.Chebyshev(c.X, c.Y, s.X, s.Y) > interactRange {
			return nil, errBeastFar
		}
		if c.SpawnHidden[s.ID] > e.nowMS() {
			return nil, errBeastHidden
		}
		ev, err := e.startBattleIn(c, false, s.Zone, s.SpeciesID)
		if err != nil {
			return nil, err
		}
		c.Battle.SpawnID = s.ID
		if e.SharesField(c) {
			now := e.nowMS()
			if !e.Field.Claim(c.MapID, s.ID, c.ID, c.Battle.ID, now, now+int64(s.RespawnS)*1000) {
				return nil, errBeastTaken
			}
			c.Battle.Shared = true
		}
		return ev, nil
	}
	return nil, errBeastFar
}

// afterWildBattle: quái riêng ẩn một lúc sau mọi kết quả. Quái chung đã đếm giờ từ lúc chạm; bỏ chạy thì trả về bãi ngay
// cho người khác, chỉ người vừa bỏ chạy phải chờ. Thua thì về điểm hồi sinh và hồi phục.
func (e *Engine) afterWildBattle(c *Character, b *Battle, emit func(Event)) {
	now := e.nowMS()
	if b.Shared && b.Result == "flee" && e.Field != nil {
		e.Field.Release(c.MapID, b.SpawnID, c.ID, b.ID)
	}
	if b.SpawnID != "" && (!b.Shared || b.Result == "flee") {
		for _, s := range e.Data.Maps[c.MapID].WildSpawns {
			if s.ID == b.SpawnID {
				if c.SpawnHidden == nil {
					c.SpawnHidden = map[string]int64{}
				}
				c.SpawnHidden[s.ID] = now + int64(s.RespawnS)*1000
			}
		}
	}
	for id, until := range c.SpawnHidden {
		if until <= now {
			delete(c.SpawnHidden, id)
		}
	}
	if b.Result != "loss" || b.Arena {
		return
	}
	for _, p := range c.Pets {
		if !p.Retired {
			p.HP, p.MP = p.MaxHP, p.MaxMP
		}
	}
	to := e.Data.Maps[c.MapID].RespawnTo
	for _, ev := range e.placeAt(c, to, e.Data.Maps[to].SpawnDefault) {
		emit(ev)
	}
	emit(event("respawn", "Bạn được đưa về "+e.Data.Maps[to].Name+", linh thú đã hồi phục"))
}
