# HDP — Vẽ lại toàn bộ nhân vật người theo tỉ lệ Octopath (chr-octo)

> **ĐÃ HUỶ 2026-12-23 theo quyết định của owner. Không vẽ tiếp, không cài vào game.** Giữ bộ nhân vật gốc.
> Thông số tỉ lệ trong file này sai so với Octopath thật; lý do ở `HDP-plan-20261215.md`, mục 2026-12-23.

Người vẽ: **Codex**. Người duyệt và cài: Claude. Ngày đặt: 2026-12-23.
Owner muốn: pixel to, mặt rõ, đúng chất HD-2D Octopath Traveler, cho nhân vật chính **và mọi NPC** (đổi tỉ lệ thì phải đổi cả làng).
Style bible: `.ai/design/hd2d-art-master-plan.md`. Chỗ nào khác nhau thì file này thắng **cho riêng lô này**
(tỉ lệ cơ thể, lưới pixel ×3, chân ở y=183, được sửa tay từng pixel bằng ma trận/PIL).

## 1. Khối lượng: 49 nhân vật, 110 file

| Lô | Nhân vật | File mỗi nhân vật | Tổng |
| --- | --- | --- | --- |
| `pilot` | 4 ảnh tĩnh mẫu (nằm trong các lô dưới) | `final.png` | 4 |
| `player` | 2 | `final`, `idle` (4 khung), `run`, `run-down`, `run-up` (mỗi dải 6 khung) | 10 |
| `npc-a` | 27 NPC đang có trong game | `final`, `idle` (4) | 54 |
| `npc-b` | 14 NPC dành cho map sau | `final`, `idle` (4) | 28 |
| `walker` | 6 người đi dạo | `final`, `idle` (4), `run` (6 khung; elder và traveller 8 khung) | 18 |

Nộp tại `art/src/hd2d/chr-octo/<id>/<tên file>.png`, ví dụ `art/src/hd2d/chr-octo/player-male/run-down.png`.
`sq_mailbox` là hòm thư, không thuộc lô này.

## 2. Thứ tự và cổng duyệt

1. **Pilot:** `player-male`, `player-female`, `npc-gate_captain`, `npc-sq_skill`, chỉ `final.png`. Kiểm đạt thì **DỪNG**, báo owner.
2. Owner nhắn **"DUYỆT PILOT"** → làm liền một mạch `player` → `npc-a` → `npc-b` → `walker`, không dừng hỏi giữa chừng.
   Cả 4 ảnh pilot đã duyệt trở thành **chuẩn khoá**: mọi nhân vật sau phải cùng cỡ pixel, cùng tỉ lệ đầu/thân, cùng kiểu mắt, cùng nét viền.
3. Hết quota thì ghi `STATUS.md` (id nào xong, id nào còn), lần sau đọc nó và làm tiếp đúng chỗ. Không vẽ lại id đã đạt.

## 3. Quy cách cứng (script kiểm, sai là trả lại)

- Mỗi khung **192×192 RGBA**; dải là các khung xếp ngang, không khe hở. Alpha chỉ 0 hoặc 255.
- **Lưới nghệ thuật 64×64, phóng đúng ×3 nearest.** Mỗi pixel nghệ thuật là khối 3×3 cùng màu, canh từ (0,0).
- Đáy chân (hoặc gấu váy chạm đất) ở **y = 183** trong **mọi khung**, thân canh giữa quanh x = 96. Không chạm mép ô.
- Cao tính cả tóc/mũ, theo pixel nghệ thuật: người lớn **48–60** (thường 52–56), trẻ em **36–46**. Giáo, gậy, trâm được tính trong giới hạn này.
- Tối đa **48 màu cho cả bộ** của một nhân vật; mọi dải dùng chung một bảng màu.
- Không pixel rời lơ lửng, không đen tuyền, không viền magenta/trắng, không bóng dưới đất, không chữ.
- `final.png` = khung 0 của `idle.png`, giống từng pixel.

## 4. Chất HD-2D phải đạt (phần script không đo được, Claude chấm bằng mắt)

**Tỉ lệ:** khoảng **3–3,5 đầu**, đầu kể cả tóc 16–19 pixel nghệ thuật. Thân gọn, vai rõ, tay chân có khớp, bàn tay đọc được.
Đây là sprite JRPG nghiêm túc, không phải thú bông: không đầu tròn vo, không mắt to nửa mặt, không tay chân ống trụ.

**Mặt:** mỗi mắt 2 rộng × 3 cao pixel khi nhìn trước (1–2 rộng ở 3/4): mi trên tối, tròng có màu riêng, một chấm sáng. Có mảng bóng tóc
trên trán và bóng cằm trên cổ. Miệng 1–2 pixel hoặc bỏ. Người già phải có râu/nếp má, không dùng chung mặt với người trẻ.

**Khối và chất liệu:** mỗi chất liệu một dải 4–5 tông **đổi sắc** (bóng ngả lạnh/tím, sáng ngả vàng). Vải có nếp gấp theo trọng lực và khớp;
da thuộc có vệt sáng hẹp; kim loại tương phản gắt với 1–2 pixel gần trắng; tóc chia lọn, có dải sáng gãy khúc. Không tô phẳng một mảng lớn
hơn khoảng 6×6 pixel mà không có nếp hoặc chi tiết.

**Nét:** viền ngoài 1 pixel tối theo sắc vật, đứt/nhạt ở phía sáng (trên-trái); nét trong chỉ ở chỗ chồng khối. Cụm pixel sạch: không răng cưa
bậc đôi, không rải chấm dithering, không "gối" (tối đều quanh mép).

**Màu:** trầm, hơi ngả đất như Octopath; mỗi người 1 màu chủ, 1 màu phụ, 1 điểm nhấn. Sáng ấm từ trên-trái-trước.

**Lỗi bị trả lại chắc chắn** (đều đã xảy ra ở các vòng trước):
- Thu nhỏ ảnh cũ 192 px bằng máy rồi nộp: mặt nhoè, chi tiết thành nhiễu.
- Dựng khối 3D/hình học bằng code rồi tô màu tự động: phẳng, tròn, không có nếp vải, giống đồ chơi.
- Đổi màu hoặc thay đầu trên cùng một thân cho nhiều NPC.
- Idle/run làm bằng cách kéo giãn, dịch cả ảnh; chân trượt; đổi mặt, đổi trang phục giữa các khung.
- Tay, kiếm, giáo, tà áo bị cắt cụt hoặc đứt đoạn.

## 5. Cách làm từng nhân vật

1. Mở ảnh cũ `apps/client/public/hd2d/<id>.png`: giữ **danh tính** (kiểu tóc, màu, trang phục, đạo cụ), chỉ đổi tỉ lệ và cách vẽ.
2. Sinh ảnh gốc bằng image generation với khối style ở mục 6 + ảnh cũ + ảnh pilot đã duyệt làm tham chiếu. Lưu `raw-01.png`.
3. Đưa về lưới 64×64: mỗi ô lấy **màu chiếm đa số** (không trung bình), gom về bảng màu của nhân vật.
4. **Sửa tay từng pixel** trên lưới 64×64: mắt, viền, bàn tay, đạo cụ, nếp vải. Đây là bước bắt buộc, quyết định chất lượng.
5. Phóng ×3, xem ở cỡ thật và phóng to 4 lần trên nền tối lẫn nền sáng cạnh ảnh pilot, rồi mới vẽ chuyển động.
6. Chuyển động vẽ từ chính ảnh `final` đã đạt, từng khung có sửa tay.

**Idle 4 khung** (vòng lặp, ~6 khung/giây): hít vào – đầy – thở ra – nghỉ. Ngực/vai nhích 1 pixel, đầu tối đa 2 pixel, tóc và vải trễ một khung.
3 hàng pixel cuối (bàn chân) **đứng yên tuyệt đối**. Thêm cử động riêng theo bảng mục 7.

**Run 6 khung:** 0 chạm gót chân phải → 1 dồn trọng tâm → 2 chân sau vượt, gối cao → 3 chạm gót chân trái → 4 dồn → 5 vượt.
Tay ngược chân, người ngả tới, tóc/áo choàng bay ra sau và trễ một khung. Nửa sau vẽ thật, không lật gương nửa đầu.
- `run`: nhìn sang **phải**, góc 3/4 nghiêng nhiều về ngang. Engine tự lật khi đi trái.
- `run-down`: đi về phía camera, thấy mặt. `run-up`: quay lưng, thấy lưng áo và tóc sau, không thấy mặt.
- 8 khung (elder, traveller): dáng đi bộ chậm, gậy chống theo nhịp chân, có đủ hai bước.

## 6. Khối style dán đầu mỗi prompt sinh ảnh

```text
Production sprite for Phimond, an HD-2D pixel-art RPG in the spirit of Octopath Traveler. Single full-body character, about
3 to 3.5 heads tall, serious JRPG proportions (not a toy, not a plush chibi), standing on level ground, feet fully visible.
Large readable pixels: the whole figure must work on a 64x64 pixel grid, roughly 54 pixels tall. Hand-placed pixel clusters,
clear eyes with dark upper lash and one highlight, hue-shifted 4-5 tone ramps, cloth folds that follow gravity and joints,
narrow highlights on leather, hard contrast on metal, hair split into locks. Dark hue-tinted 1px outline, broken on the lit
side. Muted earthy palette. Warm key light from top-left-front, cool shadows. Flat solid background, no cast shadow, no
floor, no text, no glow, no blur, no gradient, no anti-aliasing. Keep the hairstyle, colours, outfit and props of the
attached reference exactly; change only proportions and pixel craft. Match pixel size, head size, eye style and outline of
the attached approved pilot sprites. Original character; do not copy any existing game's character.
```

## 7. Danh tính từng nhân vật

Hướng đứng: 3/4 nhẹ như ảnh cũ. "Idle" là cử động thêm ngoài nhịp thở.

### Nhân vật chính (`player`)

| id | Phải giữ | Idle |
| --- | --- | --- |
| `player-male` | Nam trẻ, tóc xanh lam chĩa nhọn; áo choàng dài xanh hải quân viền vàng, lót đỏ sẫm, cổ dựng; sơ mi trắng hở cổ, dây da chéo ngực; quần nâu xám, bốt nâu mũi xanh; kiếm chuôi vàng bên hông | Tà áo và ngọn tóc lay |
| `player-female` | Nữ trẻ, tóc cam đỏ dài gợn sóng tới lưng, một cọng tóc dựng; áo khoác đỏ ngắn tay viền vàng, tay áo trắng phồng, corset nâu, váy đỏ ren trắng; tất đen cao, bốt đỏ nâu; một tay đưa lên ngực | Tóc đung đưa, tay trên ngực nhích |

### `npc-a` — 27 NPC đang trong game

| id | Tên | Phải giữ | Idle |
| --- | --- | --- | --- |
| `npc-summoner_mira` | Triệu Linh Sư Mira | Nữ tóc nâu dài cài hoa trắng; áo choàng trắng ngà viền ngọc; trượng đầu ngọc xanh | Ngọc nhấp nháy, tay chìa ra nhích |
| `npc-forest_guide` | Kiểm Lâm Lio | Nữ tóc nâu búi, trâm bạc; đầm dài xanh mòng két nhiều lớp, tay chắp | Tay áo lay |
| `npc-bia_shop` | Tiểu Thương Wen | Nữ tóc xanh két búi hai bên, dây tua dài; váy trắng cam, tay áo rộng, dép | Tua tóc lay |
| `npc-bia_skill` | Thợ Săn Rowan | Nam trung niên tóc xám, râu; áo choàng lá xanh, da thú nâu; cung và ống tên sau lưng, dao | Tay kéo mép áo choàng |
| `npc-bia_free` | Người Hái Nấm Tuli | Nữ tóc nâu dài, khăn trùm trắng; áo xanh lá, tạp dề nâu; giỏ nấm | Giỏ đung đưa |
| `npc-sau_guard` | Người Gác Rừng Mero | Người trẻ trùm mũ xanh lam, khăn vàng đất; áo choàng xanh dài viền thêu | Khăn lay |
| `npc-sau_free` | Cụ Rêu Tamo | Ông lão râu trắng, mũ trùm xanh rêu phủ lá và hoa; gậy gỗ, túi thảo dược | Tựa gậy, râu nhích |
| `npc-gate_captain` | Thị Vệ Trưởng Karn | Nam râu ngắn; giáp thép ánh đồng, áo và choàng đỏ sẫm; tay đặt chuôi kiếm | Choàng lay, tay siết chuôi |
| `npc-gate_guild` | Sứ Giả Bang Hội Ryo | Đại hán hói búi tóc nhỏ, râu; giáp vai đồng lớn, quần đỏ; khoanh tay | Vai nhô theo nhịp thở sâu |
| `npc-trainer_elin` | Huấn Luyện Viên Elin | Nữ tóc tím nhạt buộc cao; váy xanh tím thêu bạc hở vai, đai đỏ | Đuôi tóc lay |
| `npc-sq_healer` | Y Sư Selka | Nữ tóc đen dài, trâm ngọc; hán phục xanh chàm viền vàng; tay đưa lên ngực | Tay áo lay |
| `npc-sq_skill` | Sư Phụ Kỹ Năng Doran | Ông lão tóc trắng buộc, râu; áo choàng đỏ cam vạt trắng, đai da; cuộn giấy sau lưng; tay vuốt cằm | Tay vuốt râu |
| `npc-sq_free` | Người Kể Chuyện Hanae | Người già hói, râu trắng dài; áo choàng đỏ rượu cổ cao thêu vàng, tay lồng ống áo | Râu nhích |
| `npc-sq_pillar` | Trụ Sư Orsa | Nam lớn tuổi tóc xám, kính; áo choàng xanh két viền vàng; gậy pha lê xanh, sách dưới tay | Pha lê nhấp nháy |
| `npc-sq_arena` | Đài Sứ Rena | Nữ tóc nâu búi cầu kỳ trâm vàng; váy nâu đen viền vàng nhiều lớp | Trâm và tà váy lay |
| `npc-sq_board` | Quản Sự Nhiệm Vụ Tessa | Nữ tóc tím dài cài hoa; váy xanh tím dài nhiều lớp | Tóc lay |
| `npc-sq_exchange` | Chủ Sàn Giao Dịch Ketra | Nam tóc nâu đeo kính; áo gi-lê xanh, sơ mi, túi da đỏ, vải xanh thêu; cân tiểu ly vàng | Hai đĩa cân lắc lệch nhau |
| `npc-sq_warehouse` | Thủ Kho Odan | Đại hán râu nâu; tạp dề da, tay áo xắn; ôm thùng gỗ, chùm chìa khoá | Xốc thùng 1 pixel |
| `npc-mk_general` | Chủ Tạp Hóa Bao | Nam mập râu đen, búi tóc; áo xanh xám, tạp dề vàng nâu; khoanh tay cười | Bụng/vai thở |
| `npc-mk_trader` | Nhà Buôn Lữ Hành Zhen | Người trẻ tóc hồng tím bện; áo choàng tím hồng; ba lô cuộn chiếu, nón rơm cầm tay | Nón đung đưa |
| `npc-mk_smith` | Thợ Rèn Gorun | Nữ kiếm sĩ tóc nâu buộc cao; áo xanh trắng thêu, đai đỏ bay; kiếm cong cầm tay | Đai đỏ lay |
| `npc-pal_healer` | Ngự Y Hoàng Cung Mina | Nữ tóc đen búi cài hoa; hán phục trắng xanh lá; túi thuốc | Tay áo lay |
| `npc-act_events` | Sứ Quản Hoạt Động Thalia | Nữ tóc đỏ ngắn trâm hoa; hán phục xanh két đai vàng; cuộn giấy cầm tay | Cuộn giấy nhích |
| `npc-ranch_keeper` | Quản Trang Oren | Nam râu bạc, nón rơm; gi-lê đỏ, quần nâu; giỏ thức ăn, tay chống hông | Giỏ đung đưa |
| `npc-pet_master` | Lão Sư Thuần Linh Haru | Ông lão râu trắng búi tóc, kính; áo xanh rêu; sách mở, gậy ngọc nhỏ | Lật nhẹ trang sách |
| `npc-pet_shop` | Chủ Tiệm Linh Thú Pomi | Nữ tóc đỏ bện, khăn trùm; váy đỏ, tạp dề trắng; túi da | Bím tóc lay |
| `npc-arena_master` | Đài Chủ Vale | Nam tóc nâu xám, râu; áo choàng đỏ mận viền vàng, gi-lê xám; một tay chống hông | Tà áo lay |

### `npc-b` — 14 NPC cho map sau

| id | Phải giữ | Idle |
| --- | --- | --- |
| `npc-act_reward` | Nữ tóc đen dài; hán phục tím nhạt; ôm sách | Tóc lay |
| `npc-arena_free` | Đấu sĩ râu xám; giáp vai da, khăn đỏ; khoanh tay | Vai thở |
| `npc-east_camp` | Nam trẻ tóc đen buộc; áo võ đỏ đen, tay áo trắng | Đuôi tóc lay |
| `npc-east_free` | Nữ tóc xanh két búi; váy vàng đất, tạp dề; giỏ bánh | Giỏ đung đưa |
| `npc-fish_free` | Nam trẻ tóc cam dựng; áo võ cam hở ngực, băng tay đỏ | Vạt đai lay |
| `npc-isl_captain` | Nam tóc tím; áo thuyền trưởng đỏ rượu cúc đồng, bốt tối | Tà áo lay |
| `npc-pal_advisor` | Nam tóc bạc dài; lễ phục xanh tím, khăn cổ trắng | Tóc lay |
| `npc-pal_guild` | Ông lão râu trắng dài, mũ quan; áo dài xanh két thêu | Râu nhích |
| `npc-pet_bless` | Nữ tóc xanh đen rất dài; lễ phục đen vàng; quyền trượng vàng | Tua trượng lay |
| `npc-pet_enhance` | Nam trẻ tóc nâu; áo dài xanh lá vạt trắng | Vạt áo lay |
| `npc-pet_fusion` | Nữ tóc xanh rêu dài; váy đỏ xanh thêu; nâng quả trứng | Trứng nhích lên xuống |
| `npc-pet_hatch` | Nữ tóc xanh két búi hai; váy nâu, tạp dề; giỏ trứng | Giỏ đung đưa |
| `npc-west_free` | Hoạ sĩ nam tóc nâu; áo xanh, tạp dề dính màu; cọ và bảng màu | Cọ nhích |
| `npc-west_healer` | Nữ tóc đen dài, trâm đỏ; hán phục đỏ rượu nhiều lớp | Dải áo lay |

### `walker` — 6 người đi dạo

| id | Phải giữ | Run |
| --- | --- | --- |
| `walker-baker` | Nữ khăn xanh lá, áo nâu, váy xanh, tạp dề; giỏ bánh rau | 6 khung, đi nhanh, giỏ giữ chắc |
| `walker-boy` | Bé trai tóc nâu rối, gi-lê nâu, quần ngắn, kiếm gỗ | 6 khung, chạy vui |
| `walker-girl` | Bé gái hai bím nâu, váy vàng, tạp dề; ôm quả táo đỏ | 6 khung, chạy lon ton |
| `walker-guard` | Lính mũ sắt vành, áo xanh hình mặt trời vàng; giáo dài | 6 khung, giáo thẳng và **liền nét** ở mọi khung (bản cũ bị đứt) |
| `walker-elder` | Ông lão mũ nâu, râu trắng, gi-lê; gậy | 8 khung đi bộ, lưng còng |
| `walker-traveller` | Lữ khách mũ đỏ lông vũ, choàng đỏ tua; ba lô to, gậy | 8 khung đi bộ |

## 8. Tự kiểm và báo cáo

```sh
python3 art/src/hd2d/chr-octo/tools/check.py <lô> --sheet
```

Chỉ được báo xong một lô khi dòng cuối là `LỖI 0` và số file đủ. **Không sửa `check.py`, không nới giới hạn.**
Script đạt chưa phải là đẹp: sau đó mở `review/<lô>.png` và các GIF, đối chiếu mục 4 cho **từng** nhân vật, tự vẽ lại con yếu nhất trước khi nộp.

Báo cáo gồm: nguyên văn dòng cuối của script, đường dẫn ảnh duyệt, 3 nhân vật tự thấy yếu nhất kèm lý do. Không viết "100%" nếu chưa đủ 110/110.
Nộp thêm `manifest.json` (mỗi id: `files`, `frames`, `approved: false`, `status: "candidate"`, `source_refs`) và `README.md` ngắn về cách làm.

**Phạm vi:** chỉ ghi trong `art/src/hd2d/chr-octo/` (trừ `tools/check.py`). Không sửa `apps/`, `data/`, `.ai/`; không commit, không push, không cài vào game.
