# Prompt G-COHESION — Thống nhất bộ nền vườn + dựng cảnh ghép có ánh sáng
Copy khối dưới gửi Codex. Bản tham chiếu preview của Claude: `.ai/design/gpt-redo/ref/garden-preview-v1.html` (+ ảnh chụp lỗi đi kèm nếu có).

```
NHIỆM VỤ: Sửa toàn bộ lỗi "không liên kết giữa các asset" của khu vườn ngầm (Căn Mạch Linh Viên). 70 asset garden-b (60 cây + 10 chậu), seeds/bubble garden-c đã duyệt về nhân vật nên KHÔNG vẽ lại cây/chậu (trừ seeds ở mục A5). Việc cần làm: (A) vẽ lại/bổ sung bộ nền garden-a cho cùng độ nét, cùng kiểu viền, cùng palette với cây và chậu; (B) dựng công cụ ghép cảnh có ánh sáng/bóng/chiều sâu làm chuẩn để duyệt; (C) có số đo chứng minh đã liên kết. KHÔNG ĐƯỢC DỪNG GIỮA CHỪNG: chỉ báo xong khi mọi mục trong "ĐỊNH NGHĨA XONG" đạt kèm số đo và ảnh, hoặc có số đo chứng minh bất khả sau khi dùng hết lượt ImageGen cho phép. Không hỏi lại, tự quyết trong phạm vi tài liệu, ghi quyết định vào art/src/hd2d/garden-a/DECISIONS-G2.md.

ĐỌC TRƯỚC: AGENTS.md, .ai/design/gpt-redo/16-garden-atlas-pipeline-v3.md, 00-master-v2.md, art/src/hd2d/garden-a/manifest.json + từng review.md/qa.json, art/src/hd2d/garden-b (xem contact-sheet, vài cây + chậu ở 4x), .ai/design/gpt-redo/ref/garden-preview-v1.html (cảnh 3 tầng × 10 chậu hiện tại). Đường dẫn thật lấy theo cấu trúc repo hiện tại (đã dọn), không tin đường dẫn cũ trong prompt.

CÁC LỖI CẦN SỬA (đã nhìn thấy trong cảnh ghép):
 L1. Nền và cây như hai game khác nhau: cây sáng, bão hòa, viền đậm; nền tối, nhòe, thô.
 L2. Mật độ pixel lệch: ô nâu trên tường đất to gấp 2–3 lần chi tiết cây/chậu; dải bệ rễ chi tiết hơn chậu nhưng không có viền tối như chậu/cây.
 L3. Không có ánh sáng liên kết: đèn lồng không hắt sáng, cây/chậu không bóng tiếp xúc, chậu không "chạm" bệ, không có chiều sâu giữa nền và tiền cảnh.
 L4. Điểm nối lộ: đầu bệ trái/phải (gd-ledge-cap-l/r) có cạnh cắt thẳng so với dải giữa; tường đất lộ đường ghép ô; rễ treo và đèn lồng rời rạc, không gắn vào gì.
 L5. Cỡ/góc nhìn: các chậu nhìn từ góc hơi khác nhau (tỉ lệ ellipse miệng chậu), mặt bệ không có "đường tiếp xúc" xác định nên chậu như đặt lơ lửng; hạt (garden-c/seeds) quá nhỏ so với miệng chậu.
 L6. Palette chậu hơi giống nhau (nâu cam) trong khi cây rực; chưa có nhịp/điểm nhấn theo tầng.

A. ART (pipeline Đơn 16: image_gen nền #FF00FF, code chỉ cắt/tách nền/giảm palette/đóng gói/đo; không sửa pixel tay; mỗi asset tối đa 8 lượt ImageGen; hết lượt còn fail thì ghi số đo + đề xuất, KHÔNG nới ngưỡng; không tự đặt approved:true; giữ bản cũ thành final-before-g2.png):
 A0. Tài liệu palette nền: tạo garden-a/PALETTE-G2.md: palette nền chung ≤48 màu rút từ cây/chậu đã duyệt (cùng họ màu, nền trầm hơn: độ sáng nền thấp hơn thân cây ≥35%, độ bão hòa nền ≤70% của thân cây), viền tối cùng màu viền cây/chậu (đo màu viền thật rồi dùng lại), quy tắc ánh sáng: nguồn sáng ấm từ đèn lồng phía trên giữa, bóng rơi xuống dưới-phải 2–3 px.
 A1. Tường đất (gd-wall-soil-01..03, 512x512 tileable xy): vẽ lại cùng mật độ pixel với cây (chi tiết 1–3 px, không ô to), palette trầm theo A0, KHÔNG viền; thêm vài mảnh rễ/đá/lấp lánh tinh thể nhỏ rất thưa. Tileable thật: diff mép trái-phải và trên-dưới ≤ ngưỡng nêu ở C, thử ghép 3x3 và 3x3 lệch nửa ô không thấy đường ghép.
 A2. Bệ rễ (gd-ledge-mid-01/02, 512x168, tileable x) + đầu bệ (gd-ledge-cap-l/r): vẽ lại có viền tối 1 px cùng kiểu viền chậu, mặt trên phẳng đọc được như "mặt bàn" nơi đặt chậu với đường tiếp xúc cố định: quy ước đáy chậu y=175 trong ô chậu sẽ đặt đúng lên đường tiếp xúc (ghi tọa độ tiếp xúc trong anim/manifest: contact_y). Cap-l/r nối liền khớp mép với ledge-mid: pixel mép khớp (diff = 0 hoặc ≤ ngưỡng C), không cạnh cắt thẳng, cùng vân rễ, cùng palette. Mặt dưới bệ có rễ nhỏ rủ xuống (liền khối, thuộc bệ).
 A3. Bóng tiếp xúc: tạo gd-shadow-pot (oval ngang 150x28, alpha nhị phân kiểu dither 2 mức, màu = màu viền tối của palette nền, KHÔNG alpha mềm, KHÔNG glow) dùng đặt dưới đáy chậu; gd-shadow-crop-small (cây nhỏ) nếu cần cho cảnh trên bệ. Anchor/pivot ghi rõ.
 A4. Đèn lồng + rễ treo + trụ: gd-lantern-unlit/lit vẽ lại hoặc xác nhận cùng viền/mật độ với bộ mới (đo, nếu fail thì vẽ lại); có dây/xích bám vào mặt trên (anchor điểm treo). gd-roots-hang-01..04: sửa để bám liền vào đáy bệ (đầu rễ khớp mặt dưới bệ), bỏ kiểu thả rời. gd-pillar-01/02 + vein: cùng viền/palette mới. Thêm ít nhất 2 mảnh trang trí nhỏ hợp nhịp (nấm phát sáng nhỏ hoặc tinh thể nhỏ mọc từ bệ) để ngắt nhịp dãy 10 chậu, cùng quy ước viền.
 A5. Hạt (garden-c/seeds): vẽ lại lớn hơn để đọc được khi đặt vào miệng chậu: ô 96x96, mô đất + hạt rộng ≥70 px (miệng chậu ~130 px), 6 họ x 4 khung như cũ, pivot (48,84) (đáy mô đất), thân hạt đứng yên (IoU ≥0.90). Cập nhật manifest/anim.json (cell, pivot) và ghi rõ breaking change cho client. Bong bóng giữ nguyên trừ khi đo cho thấy lệch viền/độ nét.
 A7. Hiệu ứng "gắn kết" (garden-c/fx-seat, atlas ô 128x128, 4 khung/hiệu ứng, alpha nhị phân, ≤24 màu/hiệu ứng, viền/palette theo A0, KHÔNG glow/alpha mềm, mỗi hiệu ứng một hàng, một lần): (1) pot-seat: chậu được đặt xuống bệ/đổi chậu: bụi đất + vụn đất bắn nhẹ hai bên đáy chậu, pivot tâm đáy chậu; (2) plant-dirt: gieo hạt/cây mọc: đất bật lên quanh miệng chậu, hạt đất rơi lại, pivot tâm miệng chậu; (3) harvest-dirt: nhổ cây: đất tơi và vài sợi rễ nhỏ bật lên; (4) water-splash: giọt nước tóe trên mặt đất (bổ sung cho hàng water của chậu, không thay thế); (5) soil-collar: vòng đất/mô đất nhỏ quanh gốc cây (1 khung tĩnh, ba cỡ S/M/L theo độ rộng gốc cây 40/70/100 px) đặt giữa cây và thành chậu trước để gốc cây trông "cắm" vào đất thay vì dán lên; kèm bóng gốc cây dither nhỏ (gd-shadow-crop-small ở A3). Ghi pivot và thứ tự vẽ (z-order) đề xuất: bệ < bóng chậu < chậu < cây < soil-collar < nửa trước chậu < FX.
 A6. Rà chậu: đo tỉ lệ ellipse miệng (cao/rộng) và độ bão hòa của 10 chậu; nếu chậu nào lệch >20% so với trung vị (góc nhìn) hoặc quá sát màu chậu khác (khoảng cách màu chủ đạo trong Lab <12), liệt kê trong báo cáo và đề xuất tint theo tầng ở engine; chỉ vẽ lại chậu khi lệch góc nhìn rõ (và phải qua lại toàn bộ cổng pot của Đơn 16).

B. CÔNG CỤ GHÉP CẢNH (code, không cần ImageGen): tạo tools/garden_scene (Node hoặc Python + Playwright/Chromium có sẵn) và trang xem thử art/build/garden-preview/index.html (git-ignored phần ảnh nặng; chỉ track mã nguồn). Dựa trên ref/garden-preview-v1.html (3 tầng × 10 chậu, mọi cây/chậu/hạt/bong bóng chạy đúng hàng atlas theo vòng đời) nhưng bổ sung lớp "ánh sáng + chiều sâu" làm chuẩn cho engine sau này:
 B1. Bóng tiếp xúc dưới mỗi chậu (gd-shadow-pot), đáy chậu đặt đúng contact_y của bệ.
 B2. Ánh sáng đèn lồng: gradient tròn ấm cộng màu (screen/add) hắt lên bệ/chậu quanh mỗi đèn, nhấp nháy rất nhẹ; vignette tối viền; hệ màu chung (color grade) phủ tiền cảnh để cây hòa với nền.
 B3. Chiều sâu: tường lùi (tối + hơi mờ bằng chính màu, không blur sprite), bệ/chậu/cây tiền cảnh; tint nhẹ theo tầng (tầng sâu tối và lạnh hơn) và tham số hóa trong file cấu hình JSON (garden_scene.config.json).
 B3b. Tiếp xúc: dùng fx-seat (A7): khi đổi/nâng cấp chậu phát pot-seat; gieo thì plant-dirt + plant row; thu hoạch thì harvest-dirt sau harvest row; tưới thì water-splash cùng hàng water; mọi cây luôn có soil-collar + bóng gốc đúng cỡ (chọn S/M/L theo bề rộng gốc đo từ atlas). Thêm nút xem thử từng hiệu ứng trong trang preview.
 B4. Nhịp trực quan: đèn/trụ/mảnh trang trí đặt theo luật (không đè lên cây), tầng 1–3 khác nhau nhẹ; dải 10 chậu không còn giống hàng sticker.
 B5. Chế độ chụp ảnh tự động: lệnh `node tools/garden_scene/shot.mjs` xuất ảnh 1920x1190 (hoặc theo cấu hình) của (i) cảnh đầy cây ngẫu nhiên có seed cố định, (ii) cảnh Lv1–12 (12 cây, 2 chậu), (iii) cảnh Lv100, (iv) crop cận 4x một đoạn bệ có chậu + đèn. Lưu docs/garden/screens-g2/ kèm bản "trước/sau" so với v1.
 B6. Mọi hằng số (contact_y, vị trí chậu, độ sáng đèn) đọc từ manifest/config, không hard-code mù trong mã.

C. SỐ ĐO "LIÊN KẾT" (script tools/measure_cohesion.py, in bảng + qa JSON, chạy được trên toàn bộ garden-a/b/c): đạt tất cả:
 C1. Mật độ pixel: độ dài trung bình các đoạn ngang cùng màu (opaque) của mỗi asset nền (tường, bệ, đèn, rễ, trụ) nằm trong ±35% của trung vị cây+chậu.
 C2. Viền: ≥85% pixel biên ngoài của bệ/đèn/rễ/trụ/trang trí có màu tối trong nhóm viền chuẩn (như chậu/cây); tường thì không viền.
 C3. Độ sáng/độ bão hòa: độ sáng trung bình tường ≤ 65% thân cây trung vị, bão hòa tường ≤ 70% cây; không nền nào sáng hơn tâm cây.
 C4. Tileable: tường: diff mép đối (trung bình tuyệt đối RGB) ≤ 6 và không đường ghép khi ghép 3x3; bệ-mid tương tự theo trục x; cap-l/cap-r khớp ledge-mid: số pixel mép khác nhau ≤ 2%.
 C5. Chạm bệ: đáy chậu (pixel opaque thấp nhất) khớp contact_y ±1 px cho cả 10 chậu; bóng tiếp xúc căn tâm chậu ±2 px.
 C6. Palette: mỗi asset nền ≤48 màu, alpha nhị phân, RGB=0 tại alpha=0, mọi pixel trong vùng an toàn.
 C7. Hạt v2: ≥70 px rộng, ≤24 màu/hàng, IoU liền kề ≥0.90, cổng như garden-c.
 C7b. fx-seat: 5 hiệu ứng đủ khung, alpha nhị phân, ≤24 màu mỗi hiệu ứng, mọi pixel trong vùng an toàn, FX đúng pivot (lệch ≤2 px khi đặt đúng đáy chậu/miệng chậu), soil-collar S/M/L phủ kín chân cây (≥95% pixel chân cây trong dải 12 px dưới điểm neo được đất che hoặc nằm trên mô đất), bóng gốc căn tâm cây ±2 px.
 C8. Cảnh ghép: so sánh vùng nền/tiền cảnh: chênh độ sáng trung bình nền so với cây ≥ 25% (cây nổi trên nền), nhưng không có vùng "đen đặc" quá 8% diện tích khung hình.

ĐỊNH NGHĨA XONG (đạt hết):
 1. garden-a v2: mọi asset nền ở A1–A4 + trang trí mới qua C1–C6, qa.json từng asset, manifest cập nhật (status ready_for_claude_review, approved:false, kèm bản before-g2).
 2. Hạt v2 (A5) qua C7; client breaking change ghi rõ.
 2b. fx-seat (A7) qua C7b, tích hợp trong cảnh ghép (B3b).
 3. Báo cáo rà chậu A6 + đề xuất tint theo tầng.
 4. Công cụ garden_scene chạy được bằng một lệnh, ảnh docs/garden/screens-g2/ đủ 4 kiểu + trước/sau; qua C8.
 5. measure_cohesion.py chạy xanh, bảng số đo đính vào báo cáo cuối.
 6. Ảnh kiểm tra bắt buộc cho mỗi asset nền mới: preview 3x3 (tileable), 4x nền tối (30,30,35), 4x lưới pivot/contact; contact-sheet.png cập nhật.
 7. Không động vào 70 asset garden-b đã duyệt (trừ chậu nếu A6 buộc), không đổi id, không tự approved.

NHẮC: lượt ImageGen có thể chạm giới hạn (HTTP 429); nếu vậy ghi trạng thái vào garden-a/PROGRESS-CODEX.md, chờ và làm tiếp phần code (B, C) trong lúc chờ, không bỏ ngang; khi hết giới hạn chạy tiếp ngay. BÁO CUỐI: bảng asset × cổng (số đo), danh sách file tạo/sửa, điểm sát ngưỡng, ảnh trước/sau, việc còn lại nếu có kèm lý do đo được. KHÔNG tự hạ tiêu chí.
```
