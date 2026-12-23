# UXR — 2 icon menu còn thiếu

Người vẽ: **Codex**. Duyệt và cài: Claude. Làm sau lô `nonmap-fin`, cùng cách làm (mục 3 của `HDP-nonmap-prompt.md`).

Menu trên HUD có 7 nơi đến. Năm nơi đã có hình tròn riêng; Hòm thư và Linh Viên đang mượn icon hộp quà và túi hạt trên nền xanh trơn.

Nộp vào `art/src/hd2d/menu-icons/`:

| File | Vẽ gì |
| --- | --- |
| `menu-mail.png` | Phong thư da giấy ngả vàng, dấu sáp đỏ hình móng thú, dây buộc; hơi nghiêng như `menu-quest` |
| `menu-garden.png` | Chậu đất nung nứt có mầm linh thảo hai lá, rễ vàng cam ôm chân chậu; đúng chậu trong Căn Mạch Linh Viên |

- 204×204 RGBA, đúng khung: vành vàng hoa văn và lòng xanh đêm **giống hệt** `apps/client/public/ui/menu-quest.png`. Đính kèm
  `menu-quest`, `menu-inventory`, `menu-shop` làm tham chiếu; `menu-garden` thêm ảnh chậu trong `apps/client/public/hd2d/garden/`.
- Hình chính nằm trong vòng tròn bán kính 72 px quanh tâm (game cắt bỏ vành ngoài). Đọc được ở 48 px.
- Không chữ, không số, không đổi màu một hình có sẵn để nộp thành hình mới.
