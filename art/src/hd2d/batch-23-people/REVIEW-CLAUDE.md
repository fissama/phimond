# batch-23-people — Claude duyệt 2026-12-28

**Vòng 2 (cùng ngày): 74/74 duyệt và đã cài.** Sáu hình vẽ lại đều đúng người, đúng đạo cụ. Phần dưới là biên bản vòng 1.

Xem mắt từng hình cạnh ảnh đứng của đúng người, trên nền tối và nền xanh. **68/74 duyệt và đã cài. 6 hình vẽ lại.**
`check.py` báo 74/74, LỖI 0 trước khi duyệt: script không nhận ra vẽ nhầm người, đừng dùng nó thay cho mắt.

## Món bị vẽ hai lần: lấy bản nào

| Món | Lấy | Bỏ (ở `rejected/`) | Vì sao |
|---|---|---|---|
| `bust-ancient_olin` | lượt sau (`raw/batch23-new-01-raw.png`) | lượt đầu | Có kính một mắt và vết mực đúng hồ sơ; bản đầu thiếu cả hai |
| `bust-ancient_perrin` | lượt sau (`raw/batch23-new-02-raw.png`) | lượt đầu | Cầm kính lúp như ảnh đứng; bản đầu chỉ vịn mũ |
| `bust-ghost_una` | lượt đầu (`raw/batch23-new-09-raw.png`) | lượt sau | Đúng tay xoè và hoa cài như ảnh đứng, đầu to đúng khổ; bản sau vẽ gần cả người |
| `bust-astral_joss` | lượt sau (đang ở `final`) | lượt đầu (`raw/batch23-new-04-raw.png`) | Bản đầu quay sang trái, chân dung phải nhìn sang phải |
| `npc-fish_free`, `bust-fish_free` (Bako) | `batch-24-p17-ch3` | hình đang dùng trong game | Hình cũ là võ sĩ trẻ tóc đỏ, Bako là ông lão câu cá |

## Vẽ lại (6)

| Món | Lỗi |
|---|---|
| `bust-desert_aven`, `bust-desert_brisa`, `bust-desert_calder`, `bust-desert_edda` | **Vẽ theo người CŨ.** Phải theo `npc-desert_*.png` mới trong thư mục này |
| `bust-ancient_neth` | Ảnh đứng là phụ nữ cạo đầu, xăm hoa văn; chân dung lại có tóc vàng ngắn và ra dáng đàn ông |
| `skill_quake_advanced` | Hai nắm tay quá nhỏ, ở 32 px chỉ còn một vệt nâu |

Trong lúc chờ: năm người kia dùng khung cắt từ ảnh đứng, icon mượn hình Thuật nứt đất.

## Đã sửa bằng `finish.py`
- Viền hồng còn sót ở mép tóc, lưới và quần áo.
- Chữ thập đỏ trên túi của Nia đổi sang xanh lá.
- Dải đứng thở 4 khung cho 8 người mới và Bako (dải cũ là của người khác).
- Gom mỗi chân dung còn 160 màu cho nhẹ tải.
