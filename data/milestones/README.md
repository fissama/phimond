# Mốc Tinh Thạch (P19, D29)

`milestones.json`: `id → {kind, value, title, body?, crystals?, gold?, items?}`. Mỗi mốc thưởng **một lần mỗi nhân vật**, gửi vào hòm thư (thư bắt buộc nhận).
`kind`: `trainer_level` (cấp nhân vật ≥ value), `pet_generation` (có pet thế hệ ≥ value), `pet_star` (có pet sao ≥ value), `pets_owned` (số pet ≥ value).
Item thưởng phải có nguồn `milestone` trong `items/items.json`.

Danh sách mốc và lượng Tinh Thạch do P04/P15 chốt; hiện để trống. Ví dụ:

```json
{ "first_fusion": { "kind": "pet_generation", "value": 2, "title": "Thế hệ mới đầu tiên", "crystals": 10 } }
```
