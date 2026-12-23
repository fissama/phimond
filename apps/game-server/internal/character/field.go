package character

// Field là trạng thái bãi quái dùng chung cho mọi người chơi (owner 2026-12-23: ai chạm trước thì được, quái biến mất với
// mọi người rồi hiện lại sau RespawnS giây kể từ lúc chạm). Server giữ trong bộ nhớ vì chỉ chạy một bản sao; engine không
// có Field (test, công cụ mô phỏng) thì quái là của riêng từng nhân vật như cũ.
type Field interface {
	// Claim giành điểm quái tới until (Unix ms); false nếu người khác đang giữ.
	Claim(mapID, spawnID, owner, battleID string, now, until int64) bool
	// Release trả điểm quái về bãi ngay (bỏ chạy), chỉ khi vẫn đúng lượt giành của trận đó.
	Release(mapID, spawnID, owner, battleID string)
	// Hidden: các điểm quái đang ẩn trên map → thời điểm hiện lại, kèm số phiên bản tăng dần để client bỏ tin đến trễ.
	Hidden(mapID string, now int64) (map[string]int64, int64)
}

const privateSpawnLevel = 5

// SharesField: nhân vật dùng bãi quái chung. Người mới chưa thắng trận dạy đánh thì quái vẫn là của riêng họ, không ai
// giành được. Giới hạn cấp để không ai bỏ ngỏ nhiệm vụ đầu nhằm giữ bãi riêng.
func (e *Engine) SharesField(c *Character) bool {
	return e.Field != nil && (e.tutorialPack(c) == 0 || c.Level > privateSpawnLevel)
}

// SpawnHiddenView gộp phần ẩn riêng của nhân vật với bãi chung của map đang đứng.
func (e *Engine) SpawnHiddenView(c *Character) (map[string]int64, int64) {
	now := e.nowMS()
	out := map[string]int64{}
	for id, until := range c.SpawnHidden {
		if until > now {
			out[id] = until
		}
	}
	if e.SharesField(c) {
		shared, rev := e.Field.Hidden(c.MapID, now)
		for id, until := range shared {
			out[id] = max(out[id], until)
		}
		return out, rev
	}
	return out, 0
}
