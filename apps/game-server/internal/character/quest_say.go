package character

import (
	"slices"

	"phimond/server/internal/content"
)

// questLine: câu NPC nói theo việc người chơi đang làm với chính NPC đó (P04, owner 2026-12-24): vừa làm xong, vừa gặp
// đúng người, đang làm dở, hoặc nhắc lại việc cũ. Rỗng = dùng lời chào thường.
func (e *Engine) questLine(c *Character, n content.NPC) string {
	ids := make([]string, 0, len(c.Quests))
	for id := range c.Quests {
		ids = append(ids, id)
	}
	slices.Sort(ids) // duyệt map không có thứ tự
	active, after, depth := "", "", 0
	for _, id := range ids {
		q, st := e.Data.Quests[id], c.Quests[id]
		if q.Story != nil && st.Claimed && q.Story.After[n.ID] != "" {
			if d := e.questDepth(id); d > depth {
				after, depth = q.Story.After[n.ID], d
			}
		}
		if q.Say == nil {
			continue
		}
		ready := !st.Claimed && st.Progress >= q.Count
		switch {
		case ready && q.Giver == n.ID && q.Say.Done != "":
			return q.Say.Done
		case ready && q.Say.Met != "" && (q.Target == n.ID || (q.Kind == "reach_map" && q.Target == n.MapID && slices.Contains(n.Roles, "quest"))):
			return q.Say.Met
		case !st.Claimed && !ready && q.Giver == n.ID && q.Say.Active != "":
			active = q.Say.Active
		case st.Claimed && q.Giver == n.ID && q.Say.After != "":
			if d := e.questDepth(id); d > depth {
				after, depth = q.Say.After, d
			}
		}
	}
	if active != "" {
		return active
	}
	// Việc đã xong: xen kẽ với lời chào thường, để những lần ghé sau vẫn nghe được câu khác.
	if c.Talks[n.ID]%2 == 1 {
		return after
	}
	return ""
}

// questDepth: vị trí trong chuỗi (1 = đầu chuỗi), để chọn việc gần nhất của một NPC.
func (e *Engine) questDepth(id string) int {
	d := 0
	for id != "" && d <= len(e.Data.Quests) {
		d++
		id = e.Data.Quests[id].Requires
	}
	return d
}

// meetNext: việc kế tiếp chỉ là "tới gặp" đúng người mình đang đứng cạnh thì coi như đã gặp, không bắt chạy đi tìm người
// giao rồi quay lại đây (Tessa trả thưởng "Tới Hoàng Môn", trong khi Karn chỉ nhờ xuống báo cáo Tessa).
func (e *Engine) meetNext(c *Character, done string) []Event {
	var ids []string
	for id, q := range e.Data.Quests {
		if q.Requires == done && q.Kind == "talk_npc" && q.Story == nil && c.Quests[id] == nil && c.Level >= q.MinLevel {
			ids = append(ids, id)
		}
	}
	slices.Sort(ids)
	var ev []Event
	for _, id := range ids {
		q := e.Data.Quests[id]
		if _, err := e.npcNear(c, q.Target); err != nil {
			continue
		}
		c.Quests[id] = &QuestState{Progress: q.Count}
		ev = append(ev, event("quest_accept", q.Name))
	}
	return ev
}
