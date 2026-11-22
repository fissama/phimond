// Package inventory chứa luật túi đồ P19: đếm ô, chồng, kiểm còn chỗ.
//
// Túi vẫn là `map[string]int` trong save (không đổi định dạng). Mỗi id có n > 0 chiếm
// ceil(n / stack_limit) ô, nên save cũ có số lượng vượt chồng chỉ chiếm nhiều ô hơn, không mất đồ.
// Thiết kế: .ai/plan/phases/P19-items/P19-design.md §6.
package inventory

import (
	"fmt"
	"phimond/server/internal/content"
	"sort"
)

// LegacyStack là chồng dùng cho id không còn trong catalog (vẫn chiếm ô, không bị xóa).
const LegacyStack = 99

// Stack trả trần chồng của một id.
func Stack(items map[string]content.Item, id string) int {
	if it, ok := items[id]; ok && it.StackLimit > 0 {
		return it.StackLimit
	}
	return LegacyStack
}

func slotsFor(n, stack int) int {
	if n <= 0 {
		return 0
	}
	return (n + stack - 1) / stack
}

// SlotsUsed đếm số ô đang dùng. extra: số ô thêm do instance không chồng (trang bị P14).
func SlotsUsed(inv map[string]int, items map[string]content.Item, extra int) int {
	used := extra
	for id, n := range inv {
		used += slotsFor(n, Stack(items, id))
	}
	return used
}

// Capacity trả số ô tối đa: bag_slots của nhân vật (đã mở rộng) hoặc mặc định của rules.
func Capacity(bagSlots int, rules content.Rules) int {
	if bagSlots > 0 {
		// Trần cứng: save hỏng/sửa tay không được vượt số ô tối đa của luật.
		if rules.BagSlotsMax > 0 && bagSlots > rules.BagSlotsMax {
			return rules.BagSlotsMax
		}
		return bagSlots
	}
	return rules.BagSlotsBase
}

// Need trả số ô còn thiếu nếu thêm add vào inv (0 = vừa).
func Need(inv map[string]int, items map[string]content.Item, add map[string]int, capacity, extra int) int {
	after := SlotsUsed(inv, items, extra)
	for id, n := range add {
		if n <= 0 {
			continue
		}
		s := Stack(items, id)
		after += slotsFor(inv[id]+n, s) - slotsFor(inv[id], s)
	}
	if after <= capacity {
		return 0
	}
	return after - capacity
}

// Fit chia add thành phần vừa túi và phần dư (theo thứ tự id ổn định). Dùng cho đồ rơi/quest
// không được mất: phần dư đi vào hòm thư.
func Fit(inv map[string]int, items map[string]content.Item, add map[string]int, capacity, extra int) (fits, rest map[string]int) {
	fits, rest = map[string]int{}, map[string]int{}
	ids := make([]string, 0, len(add))
	for id, n := range add {
		if n > 0 {
			ids = append(ids, id)
		}
	}
	sort.Strings(ids)
	used := SlotsUsed(inv, items, extra)
	for _, id := range ids {
		n, s := add[id], Stack(items, id)
		have := inv[id]
		// Lấp phần còn trống của chồng đang có trước, rồi mở ô mới khi còn chỗ.
		room := 0
		if r := have % s; r != 0 {
			room = s - r
		}
		free := capacity - used
		if free > 0 {
			room += free * s
		}
		take := min(n, room)
		if take > 0 {
			used += slotsFor(have+take, s) - slotsFor(have, s)
			fits[id] = take
		}
		if n-take > 0 {
			rest[id] = n - take
		}
	}
	return fits, rest
}

// Add cộng add vào inv (không kiểm ô; gọi sau Need/Fit).
func Add(inv map[string]int, add map[string]int) {
	for id, n := range add {
		if n > 0 {
			inv[id] += n
		}
	}
}

// Remove trừ n món; lỗi nếu không đủ. Xóa khóa khi về 0 để túi gọn.
func Remove(inv map[string]int, id string, n int) error {
	if n < 1 || inv[id] < n {
		return fmt.Errorf("Không đủ vật phẩm")
	}
	inv[id] -= n
	if inv[id] == 0 {
		delete(inv, id)
	}
	return nil
}
