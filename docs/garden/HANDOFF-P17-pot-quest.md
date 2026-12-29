# Giao P17: quest "Nâng chậu" (Task 10b của PLAN-v3)

Owner chốt 2026-12-25: ai cũng bắt đầu với 10 chậu Thổ Đào giống nhau. Khi vườn đạt cấp 10 (mở chậu hạng 2, giá 400 vàng), Quản Trang Oren giao một quest dạy nâng chậu. Phần vườn (server) đã xong; phần việc dưới đây thuộc P17 vì quest và NPC do phase này sở hữu.

## Phần vườn đã làm sẵn

- `garden.upgrade_pot` gọi `progress("garden_pot_upgrade", <id chậu mới>)` khi nâng thành công. Đổi kiểu chậu (`garden.set_pot`), gieo, thu không tính.
- Quest có thêm trường `min_garden_level` (mặc định 0): chưa đủ cấp vườn thì `quest.accept` trả lỗi "Cần vườn cấp N".
- Ai đã nâng chậu trước khi nhận quest vẫn được tính 1 lần lúc nhận.
- Lời nhắc trong sổ nhiệm vụ: "Vào Căn Mạch Linh Viên, chạm một chậu rồi chọn Nâng chậu, 0/1" (`apps/client/src/game/quests.ts`).
- Quest không đổi giá hay luật nâng chậu (có test `TestGardenPotUpgradeCountsForQuest`).

## Việc của P17

1. Cho `ranch_keeper` (Oren) vai trò `quest` trong `data/npcs/npcs.json` (hiện chỉ có `free`) và chọn giao diện nhận quest.
2. Khai báo quest trong `data/quests/quests.json`, mẫu:

```json
"garden_pot_upgrade_1": {
  "id": "garden_pot_upgrade_1",
  "name": "Chậu thứ hai",
  "description": "Vườn đã đủ cấp để nâng chậu. Vào Căn Mạch Linh Viên, nâng một chậu lên hạng 2 rồi thử đổi kiểu chậu.",
  "kind": "garden_pot_upgrade",
  "target": "",
  "count": 1,
  "min_garden_level": 10,
  "giver": "ranch_keeper",
  "gold": 100,
  "xp": 0,
  "items": {}
}
```

3. Thoại Oren theo giọng ở [LORE.md](LORE.md) mục 4 (ngắn, hơi ngại). Gợi ý ba dòng: nhận quest ("Chậu cũ ấy, đất trong đó mệt rồi. Cậu thử nâng một cái xem."), đang làm ("Chậu tốt thì cây chín nhanh hơn. Hơi nhanh thôi, đừng mong nhiều."), xong ("Thấy chưa. Chậu khác thì cây khác.").

## Cần owner chốt trước khi đưa số vào data

- Phần thưởng đề xuất: 100 vàng, cộng thêm 3 hạt của cây mở mới nhất, không Tinh Thạch. `payQuest` hiện chỉ trả vật phẩm trong `items`, chưa trả hạt vườn, nên phần hạt cần mở rộng `payQuest`; nếu owner chỉ muốn vàng thì mẫu trên đủ dùng.
- Số vàng 100 so với giá nâng chậu 400: quest hoàn lại một phần tư chi phí.
