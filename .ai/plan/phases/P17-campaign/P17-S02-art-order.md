# P17-S02 — Đơn vẽ Chương 3, Bãi biển (gửi Codex)

- **Ngày:** 2026-12-28. **10 món mới**, cộng phần còn dở của `batch-23-people`. Dùng được cho mọi bản dựng của Chương 3.
- **Nộp vào:** `art/src/hd2d/batch-24-p17-ch3/<tên>/` gồm `final.png`, `raw-01.png`, `prompt.md`. Để `approved: false`. Claude xem rồi mới cài.
- **Luật chung:** theo STYLE BIBLE trong `.ai/design/hd2d-art-master-plan.md`. Vẽ bằng công cụ tạo ảnh, **cấm dựng hình bằng code**. Alpha chỉ 0 hoặc 255, không sót màu nền tách ở mép. Đính kèm trực tiếp ảnh tham chiếu, không gửi zip.
- **Thứ tự:** LÔ 1, dừng báo. Lô 1 duyệt rồi mới tới LÔ 2, LÔ 3.

Ảnh tham chiếu nằm ở `apps/client/public/hd2d/`, trừ khi ghi khác.

## Hình nào giữ, hình nào vẽ lại

| Hình | Kết luận |
|---|---|
| Sen, Pua, Kuri, Fenn, Dune, Dực Long, hải đăng, thuyền mắc cạn | Giữ |
| Nia, Coda, Maro | Đã nằm trong `batch-23-people`, vẽ tiếp lô đó, không đặt lại ở đây |
| **Bako** | **Vẽ lại.** Tên "Lão Ngư Dân", thoại kể bốn mươi năm câu cá, hình đang là thanh niên tóc đỏ |
| **Tranh của Sen** | **Vẽ mới.** Đang ghép tạm từ hình trong game, chim trong tranh nhỏ và khó đọc |
| **Hải đăng trùm bạt** | **Vẽ mới** |

---

## LÔ 1 — Bako (2 món)

### 1. `npc-fish_free` — ảnh đứng

- 192×192. Đáy chân ở y = 183, canh giữa quanh x = 96, cao 158–168 px kể cả nón, chừa 8 px mỗi bên, tối đa 48 màu. Dáng không trùng quá 86% với NPC đang có.
- **Đính kèm:** `npc-gate_captain.png`, `npc-sq_healer.png`, `npc-wind_loren.png`, `npc-ship_captain.png`. Chỉ lấy cỡ hạt pixel, tỉ lệ người, nét viền, cách đổ khối.

```text
Single full-body standing NPC sprite for Phimond, an HD-2D pixel-art RPG. Match the attached references exactly in pixel density, body proportions, outline weight and shading, but design a completely different person. Character: Bako, a grumpy but soft-hearted fisherman of 65 who has fished the same pier for forty years. Lean and wiry, slightly stooped shoulders, deeply tanned wrinkled face, short white beard, thin grey hair under a worn conical straw hat pushed back so the face is visible. Faded indigo sleeveless cotton jacket, rolled-up undyed trousers, bare feet, a small wicker creel on the hip. He leans on a long bamboo fishing rod held upright and close to the body, other hand on his lower back, one eyebrow raised. Front three-quarter view, both feet visible, whole figure and rod inside the frame, rod tip not taller than the hat by more than a few pixels. Clean pixel clusters, dark hue-tinted outline, 3-4 tone ramps, warm key light from top-left-front, slightly cool shadows, muted earthy palette with indigo as the one accent. Plain flat #FF00FF background for clean removal. No text, no ground shadow, no glow, no frame, no extra characters.
```

**Kiểm:** tô đen vẫn ra ông già đội nón chống cần. Không giống võ sĩ, không giống nhà sư.

### 2. `bust-fish_free` — chân dung hội thoại

- 384×384. Thân chạm đáy ảnh, đỉnh nón ở y = 12–40, chừa 4 px hai bên. Đúng người ở món 1.
- **Đính kèm:** bản đứng vừa vẽ ở món 1, và hai chân dung đang dùng trong `apps/client/public/ui/`: `bust-sq_free.png`, `bust-gate_captain.png`.

```text
Dialogue portrait bust for Phimond, matching the attached portrait references exactly in pixel density, framing, outline weight and shading. Same man as the attached standing sprite: Bako, 65, tanned wrinkled face, short white beard, worn conical straw hat pushed back, faded indigo sleeveless jacket. Chest-up, three-quarter view facing slightly right. Expression: pretending to be annoyed, one eyebrow raised, eyes a little watery and kind. Body runs off the bottom edge. Plain flat #FF00FF background for clean removal. No text, no frame, no glow.
```

Ảnh thở `npc-fish_free.idle.png` (768×192, 4 khung) làm **sau khi** món 1 được duyệt.

---

## LÔ 2 — Tranh của Sen (7 món)

Mỗi bức 480×330, phủ kín, không trong suốt, **không vẽ khung** (khung do game vẽ). Trong game bức nhỏ nhất chỉ rộng khoảng 130 px, nên chim phải to và rõ hướng.

- **Đính kèm:** `treasure_beach_west_beach-landmark-01.png` (đúng con thuyền này), `apps/client/public/battle/battle-bg-beach.png` (màu biển và cát).
- Vẽ `sen-painting-0` trước, chốt bố cục, rồi **sửa từ chính bức đó** ra các bức sau. Thuyền, đường bờ, trời và chỗ đậu của năm con chim không đổi.

### 3–8. `sen-painting-0` tới `sen-painting-5`

Số trong tên là **số con chim quay đầu ra biển (sang phải)**. Còn lại quay vào bờ (sang trái).

| Tên | Con quay ra biển (đếm từ trái) |
|---|---|
| `sen-painting-0` | không con nào |
| `sen-painting-1` | con 3 |
| `sen-painting-2` | con 3, 1 |
| `sen-painting-3` | con 3, 1, 5 |
| `sen-painting-4` | con 3, 1, 5, 2 |
| `sen-painting-5` | cả năm |

```text
A small beach painting made by a travelling artist inside the world of Phimond, HD-2D pixel art with slightly looser, painterly pixel clusters and a warm sun-faded palette. Side view of a shore: pale sand on the left two thirds, calm sea on the right third, soft cream sky. The attached wrecked wooden ship ribs stand at the waterline on the right, medium small. On the sand, in one clear staggered row, stand five large identical white seabirds with long orange beaks and dark wing tips, each about one sixth of the picture width, evenly spaced, nothing overlapping them. Every bird stands in strict profile so its beak direction reads instantly at 130 pixels wide. In this picture [ALL FIVE BIRDS FACE LEFT, AWAY FROM THE SEA]. No people, no text, no signature, no frame, no border.
```

Đổi phần trong ngoặc vuông theo bảng.

**Kiểm:** thu còn 130 px ngang vẫn đếm được mấy con quay sang phải. Sáu bức chồng lên nhau chỉ khác hướng chim.

### 9. `sen-painting-dune` — bức có Dune

- **Đính kèm:** `sen-painting-0` đã chốt, `npc-west_healer.png` (Kuri), `npc-maze_dune.png` (Dune).

```text
Another painting by the same artist, same hand, palette and pixel clusters as the attached beach painting. The tide is in: a strip of still, mirror-like shallow water fills the lower third of the picture. The attached wrecked ship ribs stand in the middle at the water's edge. On the left stands the attached healer woman in a dark red robe, on the right the attached ragged bearded man in a torn sand-coloured cloak holding a map. The still water clearly reflects the ship and the woman upside down. Under the man there is NO reflection at all, only plain calm water. Nothing else hints at it: no glow, no ghost effect, he looks as solid as the others. No birds, no text, no signature, no frame.
```

**Kiểm:** thiếu bóng của Dune phải nhìn ra sau hai giây, không cần mũi tên hay ánh sáng chỉ vào.

---

## LÔ 3 — Hải đăng trùm bạt (1 món)

### 10. `lighthouse-covered`

- 264×616, **khớp từng pixel với `lighthouse.png` ở phần thân dưới lồng đèn**, để game đổi hình mà tháp không nhảy.
- **Đính kèm:** `lighthouse.png` (sửa từ chính ảnh này), `sail-cloth.png` (chất vải).

```text
Edit the attached lighthouse sprite. Keep the stone tower, windows, railing, position, size and outline exactly as they are. Only change the top: the lantern room and its roof are now completely wrapped in a big patched old canvas sail, cream and brown, pulled down tight and tied around the railing with thick fishing ropes, one loose corner hanging. No light escapes. Same pixel density, outline weight and top-left warm key light as the original. Transparent background, no glow, no text, no people.
```

**Kiểm:** chồng lên `lighthouse.png`, từ lan can trở xuống không lệch pixel nào.
