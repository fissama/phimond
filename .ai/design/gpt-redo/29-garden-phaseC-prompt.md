# Phase C — vẽ nốt asset còn thiếu của Căn Mạch Linh Viên (2026-11-18)

Gửi lần lượt CHẶNG 0 → 1 → 2 → 3 (mỗi chặng một lượt). Quy tắc chung đặt ở đầu mỗi khối; Claude là người duyệt, Codex không tự approved.

## CHẶNG 0 — sửa cảnh (code, không cần ImageGen) + nit
```
TIẾP TỤC GARDEN PHASE C chặng 0. Đọc garden-a/PROGRESS-CODEX.md, tools/garden_scene/*, garden-a/REVIEW-CLAUDE-20261109.md (mục 2026-11-18). KHÔNG ĐƯỢC DỪNG GIỮA CHỪNG, không hỏi lại; sau mỗi mục ghi 1 dòng vào PROGRESS-CODEX.md. Không sửa asset đã approved. Gặp 429 thì làm tiếp phần code.
Người chơi khó tính nhận xét cảnh G2 hiện tại; sửa bằng cấu hình/engine cảnh, đo và chụp trước/sau:
 0.1 Nền: các khoảng giữa hai bệ gần như đen đặc, bệ trông lơ lửng trong hư không. Phủ wall-soil (01–03, tile theo hợp đồng) làm tường sau MỌI tầng, tối hơn ~35% so với bệ, color grade ấm, vignette giữ nguyên; luminance tường phải thấp hơn bệ và cây (C8) nhưng KHÔNG đen: trung bình luminance vùng tường >= 22/255, ghi số đo.
 0.2 Ánh sáng: chỉ tầng trên có đèn lồng nên tầng 2–3 phẳng. Thêm đèn lồng (unlit/lit theo trạng thái) ở hai đầu MỖI tầng, ánh sáng cộng màu + nhấp nháy nhẹ theo từng đèn lệch pha.
 0.3 Khoảng cách: chậu rộng (Thúng Tre, Sành Nâu, Căn Mộc) gần chạm chậu bên cạnh. Đo khe giữa bbox chậu kề nhau, yêu cầu >= 6 px ở mọi cặp chậu; nếu không đạt, tăng slot_pitch hoặc scale chung và cập nhật config (kèm số đo trước/sau).
 0.4 Mẩu nâu thừa sau chậu (tầng trên, quanh x~1130 và vài chỗ khác trong ảnh Lv100): tìm nguồn (roots/cap legacy/decor), loại bỏ; kiểm tra tự động: không có pixel asset nào nằm ngoài bbox của đối tượng sở hữu nó trong vùng 8 px quanh chậu.
 0.5 Chậu rỗng của Căn Mộc đang trông như gốc cây cụt: kiểm tra có miệng chậu đọc được ở 1x; nếu thiếu thì thêm soil-collar M mặc định cho chậu rỗng.
 0.6 Nit art (không vẽ lại): đo lại wall-soil-01 sau color grade (hơi xám), ghi số; soil-collar S/L còn rời rạc: nếu thấy ở 4x thì ghi vào PHASE-C-NOTES.md làm nợ cho chặng 3.
BÁO CUỐI: bảng mục x đạt/không + số đo, ảnh trước/sau (docs/garden/screens-g2/after-phaseC0.png), file sửa.
```

## CHẶNG 1 — Sâu bọ + biến dị (art)
```
TIẾP TỤC GARDEN PHASE C chặng 1. Đọc 26-garden-cohesion-prompt.md, garden-a/DECISIONS-G2.md, PALETTE-G2.md, PROGRESS-CODEX.md. KHÔNG ĐƯỢC DỪNG GIỮA CHỪNG: làm tuần tự; SAU MỖI asset (đạt hoặc hết 8 lượt) ghi ngay 1 dòng vào garden-a/PROGRESS-CODEX.md (id, lượt, số đo, trạng thái) rồi sang asset kế. Chỉ báo xong khi mọi mục ở trạng thái ready_for_claude_review hoặc blocked-có-số-đo. Không hỏi lại. 429 thì ghi trạng thái, làm phần code/đo, rồi quay lại vẽ.
PIPELINE (như Đơn 16 / G2): ImageGen nền #FF00FF; pack_atlas.py (pivot từng khung, nearest); defringe.py; alpha nhị phân, RGB=0 khi alpha=0; không sửa pixel tay; tối đa 8 lượt/asset; palette tối đa 60 màu/atlas (aura 16 màu); viền tối cùng loại như crop; mật độ pixel trong dải C1 (0.879–2.051 quanh 1.4649); kiểm tra 4x nền (30,30,35) và 3x3. status ready_for_claude_review, approved:false. Giữ before-version khi thay.
Thư mục mới: art/src/hd2d/garden-d/ (manifest.json, qa.json từng asset, contact-sheet.png, README ngắn).

1A. SÂU BỌ — 6 loài, sprite 64x64, pivot (32,56), phong cách chibi dễ thương-hơi-đáng-ghét, cùng bảng màu cảnh:
  bug-sau-xanh (thường), bug-bo-rua (thường), bug-oc-sen (hiếm vừa), bug-buom-dem (hiếm vừa), bug-dom-dom (hiếm, phát sáng nhẹ, dùng dither), bug-ve-linh (rất hiếm, ánh vàng).
  Atlas bugs.png 256x1152: mỗi loài 3 hàng x 4 khung: idle (loop), crawl (loop), caught (một lần, loop:false; bị bắt/bị tưới trôi đi). bugs.anim.json fps idle 4, crawl 6, caught 8.
  Đo: bbox khung ổn định (lệch pivot <= 2 px), loop IoU >= 0.85, đọc được ở 1x trên nền chậu và nền lá.
1B. DẤU CẮN: bug-bite-overlay 2 biến thể 96x96 pivot (48,84), mảnh lá bị cắn/lỗ nhỏ có viền tối, đặt chồng lên cây để báo "đang bị sâu".
1C. ICON RƠI RA: bug-drop-icon 6 cái 32x32 (xác/vảy/kén... mỗi loài một vật phẩm khác nhau, ảnh đọc rõ ở 1x), atlas 192x32.
1D. BIẾN DỊ (aura): 3 cấp: mutation-1 (ánh nhẹ), mutation-2 (lấp lánh), mutation-3 (hào quang rực). Mỗi cấp 2 lớp: back (vẽ sau cây) và front (chồng trên cây, thưa, KHÔNG che mặt cây). Cell 192x192, pivot (96,168), 4 khung loop; atlas mutation-aura.png 768x1152 (6 hàng). Alpha nhị phân bằng dither; tông vàng/tím/trắng, ≤16 màu. Kiểm tra: chồng lên 6 cây đại diện (nhỏ nhất/lớn nhất mỗi họ) trong chậu Thổ Đào, ảnh 4x đính vào review; phần front che <= 12% diện tích cây.
1E. Cập nhật tools/garden_scene: nút xem thử sâu bọ (bò trên chậu/cây), dấu cắn, aura từng cấp.
BÁO CUỐI: bảng asset x cổng (số đo), file tạo/sửa, blocked + số đo + đề xuất. KHÔNG tự hạ tiêu chí.
```

## CHẶNG 2 — Độ sâu + cổng phong ấn + cửa vào (art)
```
TIẾP TỤC GARDEN PHASE C chặng 2. Đọc PROGRESS-CODEX.md, garden-d/README, garden-a manifest (kích thước wall-soil/ledge/pillar thật), 15b-garden-crops-roster-v2.md (mốc tầng). KHÔNG ĐƯỢC DỪNG GIỮA CHỪNG: tuần tự; sau MỖI asset ghi 1 dòng vào PROGRESS-CODEX.md; chỉ báo xong khi tất cả ready_for_claude_review hoặc blocked-có-số-đo. Không hỏi lại. Cùng pipeline và cổng như chặng 1. Thư mục: art/src/hd2d/garden-d/.
2A. ĐỘ SÂU: cảnh có 10 tầng chia 3 vùng (tầng 1–3 nông = G2 hiện tại; 4–6 sâu; 7–10 rất sâu). Vẽ cho vùng sâu và rất sâu: gd-wall-deep-01..03 và gd-wall-abyss-01..03 (cùng kích thước, hợp đồng tile, seam <= 6 như wall-soil), vùng sâu: đất tối lạnh hơn, rễ cổ thụ, khoáng xanh; rất sâu: đá linh mạch, tinh thể phát sáng, dithering tối. Mỗi vùng thêm gd-ledge-deep-01..02 và gd-ledge-abyss-01..02 (cùng profile bệ mid, seam <= 8.0 kèm 3x3 + lệch nửa ô sạch), gd-backdrop-far-deep/abyss (lớp xa tile ngang: bóng nhũ đá/rễ, tối, parallax). Giữ độ tương phản: tường < bệ < chậu < cây (C8), cây vẫn nổi bật. Bảng màu mỗi vùng <= 48 màu.
2B. BIỂN TẦNG: gd-tier-plaque-blank 128x48 (khung gỗ/đá trống để engine in số "Tầng N"), 3 biến thể theo vùng.
2C. KHÓA: gd-slot-locked 3 biến thể (160x200, mô đất bị rễ/gai phủ, báo ô chưa mở) và gd-slot-dig-spot (160x200, chỗ đất đào sẵn chờ đặt chậu mới), cộng gd-tier-lock-cover (1 tấm rèm rễ phủ hết một tầng chưa mở, tile ngang 192 px).
2D. CỔNG PHONG ẤN TẦNG 10: gd-seal-gate cell 256x256, pivot (128,240), 3 hàng: sealed (4 khung loop, rune đỏ nhấp nháy), breaking (8 khung một lần, loop:false), open (4 khung loop, ánh vàng). atlas 1024x768, fps 4/8/4.
2E. CỬA VÀO: gd-entrance-well: giếng Linh Mạch 256x256 pivot (128,240), 4 khung loop phát sáng, và gd-entrance-backdrop 960x540 (cảnh lối xuống vườn, cùng style, ≤48 màu) kèm gd-transition-roots (8 khung 960x540 rễ khép lại, một lần, loop:false) cho chuyển cảnh.
2F. Cập nhật garden_scene: tab xem thử 3 vùng sâu (config tint/ledge/wall/backdrop theo vùng), tầng khóa, cổng phong ấn (3 trạng thái), lối vào. Chạy measure_cohesion (C1–C8) cho từng vùng sâu, xuất docs/garden/screens-g2/depth-{shallow,deep,abyss}.png.
BÁO CUỐI: bảng asset x cổng, ảnh 3 vùng, blocked + số đo.
```

## CHẶNG 3 — FX lớn + icon nhỏ + dọn nợ (art)
```
TIẾP TỤC GARDEN PHASE C chặng 3. Đọc PROGRESS-CODEX.md, PHASE-C-NOTES.md (nợ chặng 0), garden-c/fx-seat. KHÔNG ĐƯỢC DỪNG GIỮA CHỪNG: tuần tự; sau MỖI asset ghi 1 dòng vào PROGRESS-CODEX.md; chỉ báo xong khi tất cả ready_for_claude_review hoặc blocked-có-số-đo; không hỏi lại; 429 thì làm tiếp phần code rồi quay lại vẽ. Cùng pipeline/cổng. Thư mục: art/src/hd2d/garden-c/ (FX) và garden-d/ (icon).
3A. fx-big atlas, cell 192x192, mỗi hàng một lần trừ ghi chú: water-rain (6 khung, mưa linh khí đổ lên chậu, pivot (96,112)), harvest-glow (8 khung, pivot (96,168)), pot-upgrade-flare (8 khung, pivot (96,112)), level-up-ring (8 khung, pivot (96,168)), spirit-motes (8 khung LOOP 192x192 hạt linh khí bay lơ lửng, tile được theo x để rải nền). Tông ấm vàng/xanh lục nhạt, ≤32 màu, alpha nhị phân (dither cho độ mờ), loop:false cho các hàng một lần. Test trên Thổ Đào + 3 cây (nhỏ/vừa/lớn) ảnh 4x.
3B. ICON UI (48x48 trừ khi ghi khác): seed-bag-H/F/D/R/N/T (6 túi hạt theo họ), produce-H/F/D/R/N/T (6 nông sản đại diện họ), tool-watering-can, tool-shovel, tool-glove, pot-locked-icon, mutation-badge-1/2/3, bug-badge. Atlas icons.png, cell 48x48 theo hàng/anim.json mô tả id->ô. Viền tối + 3 mức tô sáng, ≤40 màu, đọc được ở 1x.
3C. NỢ: nếu PHASE-C-NOTES.md ghi soil-collar S/L rời rạc ở 4x thì vẽ lại hàng soil-collar (chỉ 2 biến thể đó) theo tiêu chí cũ (mô đất liền khối, rộng 56/128, đáy khít miệng chậu).
3D. Hoàn tất tools/measure_cohesion.py chạy cho garden-a/b/c/d: bảng C1–C8, qa JSON toàn bộ; garden_scene thêm nút xem thử mọi FX lớn; contact-sheet từng thư mục.
3E. Soạn art/src/hd2d/garden-d/ASSET-INDEX.md: bảng id, file, cell, pivot, fps, loop, họ/cấp, trạng thái (để Phase B đọc).
BÁO CUỐI: bảng asset x cổng, danh sách mục chưa đạt kèm số đo, file tạo/sửa. KHÔNG tự hạ tiêu chí.
```
