# Đặt vẽ: 53 NPC cho các vùng ngoài thành (Lv20–200)

Người vẽ: **Codex (image_gen)**. Người duyệt và cài: Claude. Ngày đặt: 2026-12-24.

**Vì sao vẽ lại:** 53 NPC này đang dùng hình người trong thành đổi màu (dáng trùng 100%). Riêng cô tóc búi tím đang đứng ở 10 nơi với 10 cái tên.
Người chơi đi vùng nào cũng gặp lại đúng những người ở Quảng Trường. Cần 53 **người khác nhau thật sự**: khác dáng, khác mặt, khác đồ.

## 1. Giao gì, ở đâu

- Mỗi NPC một file: `art/src/hd2d/batch-21-npc/npc-<id>/final.png`, kèm `raw-01.png` và `prompt.md` cùng thư mục.
- Lượt này **chỉ vẽ ảnh đứng**. Chưa vẽ idle, chưa vẽ chân dung hội thoại (đợi ảnh đứng được duyệt để khỏi vẽ lại).
- Không vẽ `wind_hesper` (đã có hình riêng) và NPC trong thành, Bãi biển, Sa Mạc (chân dung đã vẽ theo hình hiện tại).

## 2. Thứ tự và điểm dừng

1. **Pilot 4 hình:** `wind_loren`, `tomb_cora`, `ship_captain`, `maze_dune`. Kiểm đạt thì **DỪNG**, báo owner.
2. Owner nhắn **"DUYỆT PILOT NPC"** → làm liền `wind` → `night` → `tomb` → `cross` → `ship` → `ancient` → `astral` → `tower`, không dừng hỏi giữa chừng.
3. Hết quota thì ghi `art/src/hd2d/batch-21-npc/STATUS.md` (id xong, id còn), lần sau đọc file đó và làm tiếp. Không vẽ lại id đã đạt.

## 3. Quy cách cứng (`check.py` đo)

- 192×192 RGBA, alpha chỉ 0 hoặc 255, nền trong suốt thật.
- Đáy chân hoặc gấu váy ở **y = 183**. Hai chân canh giữa quanh x = 96. Chừa ít nhất 8 px mỗi bên.
- Cao **148–176 px** tính cả tóc, mũ và đạo cụ; người lớn thường 158–168. `tower_aria` là trẻ em: từ 116 px.
- Tối đa **48 màu** mỗi hình. Không sót màu nền tách ở mép.
- **Dáng không trùng quá 86%** với bất kỳ NPC nào đang có hoặc trong lô, kể cả khi lật gương. Đổi màu, thay đầu hay thêm mũ trên cùng một thân đều bị bắt.

## 4. Style

Ảnh tham chiếu **bắt buộc đính kèm trực tiếp** cho mỗi lần sinh (không gửi zip), lấy ở `apps/client/public/hd2d/`:
`npc-gate_captain.png`, `npc-sq_healer.png`, `npc-mk_general.png`, `npc-ranch_keeper.png`. Lấy từ đó **cỡ hạt pixel, tỉ lệ người, nét viền, cách đổ khối**.
Không lấy mặt, tóc, quần áo hay tư thế.

Khối dán đầu mỗi prompt:

```text
Single full-body standing NPC sprite for Phimond, an HD-2D pixel-art RPG in the spirit of Octopath Traveler. Match the attached references exactly in pixel density, body proportions, outline weight and shading, but design a completely different person: different silhouette, face, hair, clothing and pose. Front three-quarter view, standing on level ground, both feet (or the hem) fully visible, whole figure and every held prop inside the frame. Clean pixel clusters, dark hue-tinted outline, 3-4 tone hue-shifted ramps, warm key light from top-left-front, slightly cool shadows, muted earthy palette with one accent color. Plain flat background in a color absent from the character, for clean removal. No text, no letters, no ground shadow, no glow, no frame, no extra characters.
```

Mỗi hình phải có:
- **Dáng đọc được khi tô đen kín.** Đạo cụ và tư thế ghi trong bảng là để tạo dáng, đừng bỏ.
- Tuổi và vóc người đúng bảng. Người già có nếp má, lưng hoặc vai già; người to thì to thật. Không dùng chung một khuôn mặt.
- Màu chủ trong bảng là gợi ý. Người phải tách được khỏi nền sàn của vùng (cột "Sàn" ở đầu mỗi nhóm).

## 5. Danh sách

### `wind` — Mỏm Đá Gió (Lv20–25). Sàn đá xám sáng, tuyết. Đồ ấm: lông thú, len, da.

| id | Tên | Người | Dáng và đạo cụ |
|---|---|---|---|
| `wind_loren` | Thợ Săn Núi Loren | Nam 40, gầy dai, râu quai nón nâu đỏ, mũ lông có tai che; áo da nâu, khăn len xanh rêu | Vác nỏ gỗ ngang vai, một chân gác nhẹ lên đá nhỏ; dây thừng cuộn ở hông |
| `wind_iris` | Thợ Đồ Sơn Cước Iris | Nữ 30, tóc vàng bện hai bên, má ửng; áo khoác đỏ gạch viền lông cừu, váy len dày | Gùi đồ leo núi cao quá đầu, treo dây thừng, ủng, đinh leo; một tay kéo quai |
| `wind_jorin` | Sư Phụ Đá Gió Jorin | Nam 60, đầu cạo, râu bạc ngắn, người săn chắc; áo võ xám xanh hở một vai, dải vải bay | Thế tấn thấp, hai lòng bàn tay mở ra hai bên |
| `wind_kestra` | Người Chăn Dê Núi Kestra | Nữ 25, tóc đen ngắn; áo choàng lông dê trắng ngắn tới hông, má rám nắng | Gậy chăn đầu cong cao hơn vai, sừng thổi đeo hông, bế một chú dê con trên tay kia |
| `wind_mirel` | Thợ Săn Núi Mirel | Nữ 35, vai rộng, tóc nâu cột thấp; giáp da vá lông sói, găng dày | Cầm giáo săn dựng thẳng, thòng lọng ở thắt lưng |
| `wind_nolan` | Thợ Săn Núi Nolan | Nam 20, mảnh khảnh, tóc rơm rối, mũi đỏ vì lạnh; áo khoác xanh quá khổ, khăn quàng dài | Hai tay ôm quanh người co ro, bẫy sắt đeo lủng lẳng sau lưng |
| `wind_orla` | Thợ Săn Núi Orla | Bà 65, lưng hơi còng, tóc bạc bện vòng quanh đầu; áo choàng da gấu nâu lớn phủ vai | Chống cung dài như gậy |

### `night` — Đảo Ác Mộng (Lv25–30). Sàn nâu tím sẫm. Người sống sót: đồ vá, vải buồm, dây thừng, băng quấn.

| id | Tên | Người | Dáng và đạo cụ |
|---|---|---|---|
| `night_pavel` | Đội Trưởng Tàn Sinh Pavel | Nam 45, cao lớn, sẹo ngang mũi, tóc muối tiêu cắt sát; áo giáp chắp từ ván tàu và da | Băng vải quấn tay trái, tay phải giơ đuốc ngang ngực, hộp cứu thương ở hông |
| `night_quinn` | Tiểu Thương Sống Sót Quinn | Người trẻ 25, nhỏ người, tóc ngắn màu cát; áo khoác quá rộng may từ vải buồm kem | Mở một vạt áo khoe hàng treo bên trong: lọ thuốc, dao, dây |
| `night_rhea` | Người Kể Chuyện Đảo Rhea | Bà 70, tóc trắng xoã dài, một mắt đục; khăn choàng tím than nhiều lớp, chuỗi vỏ ốc | Ngồi trên rương gỗ thấp, tay đưa ra như đang kể |
| `night_soren` | Người Sống Sót Soren | Nam 30, tóc xanh đen buộc cao; áo ba lỗ rách, găng da thợ mỏ, quần vá | Vác cuốc chim ngang vai, tay kia cầm một mảnh tinh thể tím |
| `night_talia` | Người Sống Sót Talia | Nữ 28, đeo kính nứt, tóc đỏ cụt; áo khoác nhiều túi, ống giấy sau lưng | Ôm bảng vẽ, tay cầm bút than |
| `night_ulric` | Người Sống Sót Ulric | Nam 50, béo, râu ria rậm đen; áo len ngư phủ sọc xám, ủng cao su | Cầm mái chèo dựng cao hơn đầu |
| `night_vesna` | Người Sống Sót Vesna | Nữ 40, gầy, tóc đen ướt dính má; váy dài xanh rêu bạc màu, khoác chăn | Hai tay giữ đèn bão tắt lửa trước bụng, mắt nhìn xa |

### `tomb` — Lăng Mộ (Lv30–35). Sàn cát ô liu, bia đá. Đồ nghiêm trang, **có màu** (bộ cũ bị khử màu thành xám).

| id | Tên | Người | Dáng và đạo cụ |
|---|---|---|---|
| `tomb_wren` | Quản Trạm Canh Lăng Wren | Nam 55, cao gầy, râu chòm bạc; áo canh lăng xanh lục đậm dài tới gối, mũ quan vành phẳng | Tay cầm trượng treo chuông đồng, chùm chìa khoá lớn |
| `tomb_xan` | Người Bán Hương Nến Xan | Nam 35, thấp tròn, tươi cười, đầu trọc; áo vàng nghệ, tạp dề nâu | Đòn gánh hai đầu treo nến và bó hương |
| `tomb_yara` | Sư Phụ Linh Lăng Yara | Nữ 50, tóc búi thấp điểm bạc, nghiêm; đạo bào đỏ thẫm viền kem | Hai tay bắt ấn trước ngực, dải bùa giấy trơn bay quanh tay áo |
| `tomb_zora` | Người Giữ Mộ Zora | Nữ 25, tóc nâu xoăn ngang vai; áo vải thô xanh xám, khăn trùm tuột sau gáy | Chống chổi tre dài, chân trước chân sau đang quét |
| `tomb_alder` | Người Thắp Đèn Mộ Alder | Nam 65, râu dài vàng nhạt, lưng còng; áo choàng nâu đất | Sào thắp đèn dài cong ở đầu, treo lồng đèn xanh lục |
| `tomb_bram` | Người Thắp Đèn Mộ Bram | Nam 40, khổng lồ, vai u, một tai cụt; áo không tay màu chàm, dây xích đồng quấn ngực | Bưng chậu lửa đá bằng hai tay |
| `tomb_cora` | Người Thắp Đèn Mộ Cora | Nữ 22, chị của Dov, tóc trắng tết một bên dài; áo choàng xanh ngọc ngắn, váy xếp | Nâng lồng đèn giấy cao ngang mặt, tay kia che gió |
| `tomb_dov` | Người Thắp Đèn Mộ Dov | Nam 18, em của Cora, cùng tóc trắng nhưng cắt ngắn; cùng màu xanh ngọc, áo có mũ kéo kín | Ôm lồng đèn trước bụng bằng hai tay, vai rụt |

### `cross` — Giao Điểm (Lv35–40). Sàn đá xanh két, nấm phát sáng. Đồ thám hiểm hang động.

| id | Tên | Người | Dáng và đạo cụ |
|---|---|---|---|
| `cross_elric` | Trưởng Cổng Địa Đạo Elric | Nam 50, vạm vỡ, râu đỏ tết hai bím; giáp vảy đồng ố xanh, đèn mỏ trên mũ | Chống búa hai tay đầu to xuống đất |
| `cross_fara` | Thợ Đèn Địa Đạo Fara | Nữ 30, da ngăm, tóc xoăn bồng buộc khăn cam; yếm thợ nhiều túi, tay áo xắn | Đeo giàn năm cây đèn nhỏ sau lưng, tay cầm kìm |
| `cross_gwen` | Người Dò Đường Gwen | Nữ 27, tóc đen cắt bằng; đồ bó xám than, áo mưa ngắn vàng mù tạt | Quỳ một gối, tay thả dây dọi có quả chì |
| `cross_hale` | Người Dò Đường Hale | Nam 33, cao lêu nghêu, tóc vàng dài, râu lún phún; áo khoác nâu, dây leo núi chéo ngực | Tay chỉ sang một phía, tay kia cầm bản đồ cuộn |
| `cross_ines` | Người Dò Đường Ines | Nữ 60, nhỏ người, tóc bạc cắt ngắn; áo gi-lê san hô hồng, ủng lội tới đùi | Vợt lưới cán dài và giỏ đựng san hô |

### `ship` — Hải Tặc Hào (Lv40+). Sàn gỗ boong nâu cam. Dân tàu vui tính, màu đậm.

| id | Tên | Người | Dáng và đạo cụ |
|---|---|---|---|
| `ship_captain` | Thuyền Trưởng Dorn | Nam 55, bụng to, râu đen xoắn nhiều lọn, mũ ba góc rộng; áo khoác thuyền trưởng xanh navy khuy vàng | Một tay chống nạnh, tay kia xoè quả cam |
| `ship_pillar` | Hoa Tiêu Trụ Kael | **Là người, không phải trụ đá.** Nam 30, tóc bạc cột đuôi ngựa, da rám; áo sơ mi trắng phanh cổ, đai xanh ngọc | Cầm kính lục phân đưa lên, la bàn pha lê xanh ở thắt lưng |
| `ship_healer` | Y Sư Thuyền Lilo | Nữ 35, đầy đặn, tóc hồng san hô búi rối; áo trắng xắn tay, tạp dề kẻ sọc xanh | Ôm rổ cam, túi thuốc chéo vai |
| `ship_skill` | Sư Phụ Hải Chiến Zephyr | Nữ 45, một mắt bịt, tóc đen dài một bên cạo; áo gi-lê đỏ, quần ống rộng | Xoay ngang thương ba chĩa ngắn, chân dang rộng |
| `ship_shop` | Quản Kho Thuyền Moto | Nam 25, thấp lùn, đeo kính tròn, khăn đầu lục; áo sọc ngang, dây đeo quần | Ngồi trên thùng, gảy bàn tính lớn |
| `ship_smith` | Thợ Rèn Tàu Harlo | Nam 40, tay to quá khổ, đầu trọc, râu cháy xém; tạp dề da đen, găng thợ rèn | Vác búa tạ, tay kia kẹp thanh thép đỏ hồng |
| `ship_free` | Lữ Khách Tàu Yuma | Nữ 23, tóc nâu dài gió thổi, mũ rộng vành; váy đi biển vàng nhạt, khăn choàng mỏng | Một tay giữ mũ, vạt váy bay |

### `ancient` — Di Tích Cổ (Lv41–60). Sàn đá xanh ngọc. Dân canh giữ và nhà khảo cổ.

| id | Tên | Người | Dáng và đạo cụ |
|---|---|---|---|
| `ancient_neth` | Thủ Hộ Tiền Sảnh Neth | Nữ 45, rất cao, đầu cạo xăm hoa văn trừu tượng; giáp ngực đá trắng viền vàng, váy xẻ nâu đất | Khiên tròn lớn dựng cạnh chân, tay đặt trên khiên |
| `ancient_olin` | Học Giả Ngọc Lục Olin | Nam 70, gầy, tóc bạc xù như mây, kính một mắt; áo choàng kem dính mực | Chồng sách ôm cao tới cằm |
| `ancient_perrin` | Người Khảo Cổ Perrin | Nam 28, mũ phớt cát, tóc nâu; áo khảo cổ kaki, khăn đỏ ở cổ | Cúi soi kính lúp, chổi quét ở thắt lưng |
| `ancient_rue` | Người Khảo Cổ Rue | Nữ 32, tóc đen bím hai bên; áo xanh lá, quần ống túm, túi đeo to | Xẻng cắm đất, tựa khuỷu lên cán, ngoái nhìn sau vai |
| `ancient_sable` | Người Khảo Cổ Sable | Nữ 50, da sẫm, tóc xám cắt sát; áo khoác tím mận, găng trắng | Nâng bình cổ bằng hai tay, nghiêng đầu ngắm |

### `astral` — Tinh Không (Lv41–60). Sàn tím nhạt. Người cõi mây: vải mỏng, nhưng **không ai toàn tím** kẻo chìm vào nền.

| id | Tên | Người | Dáng và đạo cụ |
|---|---|---|---|
| `astral_joss` | Tiên Sứ Tử Vân Joss | Nam 30, tóc trắng dài thẳng; áo dài trắng vàng kim, tay áo rất rộng, vòng kim loại mỏng sau lưng | Một tay cầm cành hoa, tay áo rủ gần chạm đất |
| `astral_kira` | Hiền Giả Vân Ảnh Kira | Nữ 65, tóc xám búi cao cài trăng khuyết; áo choàng xanh đêm viền bạc | Quả cầu mây lơ lửng giữa hai lòng bàn tay |
| `astral_lars` | Kẻ Ngắm Mây Lars | Nam 40, râu nâu lười cạo, tóc rối; áo ngủ dài màu kem, khăn vàng | Ngả lưng trên ghế gấp thấp, tay gối sau đầu |
| `astral_mara` | Kẻ Ngắm Mây Mara | Nữ 26, tóc cam cắt ngang vai; váy đỏ hoàng hôn, giày cao cổ | Xách hành lý, tay che mắt nhìn xa |

### `tower` — Bốn tháp (Lv61–200)

| id | Tên, nơi đứng | Người | Dáng và đạo cụ |
|---|---|---|---|
| `ghost_tove` | Quản Cổng U Lâu Tove, Lâu Đài Ma | Nam 60, cao gầy, má hóp, tóc vuốt ngược; đồ quản gia đỏ rượu, găng trắng | Cúi nhẹ, tay đặt ngực, tay kia giơ giá nến ba nhánh |
| `ghost_una` | Du Hồn Thương Nhân Una, Lâu Đài Ma | Nữ hồn ma 20, da nhạt xanh, tóc nổi như dưới nước; váy cổ xanh bạc rách gấu, **chân mờ dần thành vạt váy chạm y=183** | Khay gỗ đeo cổ bày lọ thuốc |
| `tree_vik` | Hộ Vệ Thế Thụ Vik, Cây Thế Giới | Nam 35, giáp vỏ cây, mũ sừng nhánh gỗ; áo choàng lá thu vàng cam | Rìu cán dài chống đất, một chân bước trước |
| `tree_willa` | Dược Sư Lá Xanh Willa, Cây Thế Giới | Nữ 55, tròn trịa, tóc nâu cài lá; áo len xanh dương, tạp dề hoa | Cối giã thuốc kẹp nách, giỏ lá trên lưng |
| `tower_yves` | Điểu Sứ Yves, Tháp Chim | Nam 45, mặt nghiêm, mũi khoằm; áo choàng lông vũ nâu trắng xoè rộng hai vai | Giơ cẳng tay đeo găng da, chim ưng đậu trên tay |
| `tower_zane` | Tăng Nhân Điểu Tháp Zane, Tháp Chim | Nam 30, đầu cạo; áo tăng cam đất, chuỗi hạt lớn | Đứng một chân như hạc, tay nải hàng trên lưng |
| `tower_aria` | Người Quan Sát Chim Aria, Tháp Chim | **Bé gái 10**, tóc vàng hai chùm; áo khoác xanh lá, quần yếm ngắn, ủng | Ngón tay đặt lên môi, ống nhòm đeo cổ quá khổ |
| `maze_bex` | Dẫn Lộ Mê Thành Bex, Mê Thành | Nữ 40, tóc đen dài buộc nhiều vòng; giáp nhẹ đen đồng, khăn che nửa mặt đỏ | Cuộn chỉ lớn trong tay, sợi chỉ kéo sang bên |
| `maze_cleo` | Thương Nhân Mê Cung Cleo, Mê Thành | Nam 50, béo thấp, ria mép vểnh, mũ quả dưa; áo khoác xanh ngọc, túi khắp người | Đẩy xe tay nhỏ một bánh (gọn trong khung) |
| `maze_dune` | Kẻ Lạc Lối Dune, Mê Thành | Nam 35, râu tóc dài bù xù, quầng mắt; áo choàng cát rách, giày mòn hai chiếc khác nhau | Cầm bản đồ lộn ngược, tay gãi đầu |

## 6. Tự kiểm và báo cáo

```sh
python3 art/src/hd2d/batch-21-npc/check.py <pilot|wind|night|tomb|cross|ship|ancient|astral|tower|all> --sheet
```

- Mỗi lô chỉ xong khi dòng cuối là `LÔ <tên>: có N/N file, LỖI 0`. **Không sửa `check.py`, không nới giới hạn.**
- Mở `review/<lô>.png` (nền tối và nền sáng) đặt cạnh bốn ảnh tham chiếu. Nhìn cả lô một lượt: thấy hai người giống nhau thì vẽ lại một người.
- Phóng to 4 lần soi mép và bàn tay từng hình.
- Báo cáo: nguyên văn dòng cuối, đường dẫn bảng xem, các hình tự thấy yếu nhất kèm lý do.

**Phạm vi:** chỉ ghi trong `art/src/hd2d/batch-21-npc/` (trừ `check.py`). Không vẽ nhân vật bằng code. Không sửa `apps/`, `data/`, `.ai/`; không commit, không push, không cài vào game.
