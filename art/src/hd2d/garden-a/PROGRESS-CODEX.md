# G-COHESION — tiến độ 2026-11-17

Trạng thái: ĐANG LÀM; `gd-ledge-mid-01` đã cập nhật final theo quyết định D1, seeds v2 đã defringe và đạt lại QA. 70 asset garden-b giữ nguyên.

## Các lượt đã sinh

- `gd-wall-soil-01/raw-g2-01.png`: lượt 1/8. Bản đóng gói `candidate-g2-01.png` (512×512, 48 màu). Sai khác mép RGB trung bình ngang 3.745, dọc 4.430; độ sáng trung bình 72.65; độ dài đoạn ngang cùng màu 1.491. Đã mở preview 3×3: không thấy đường cắt rõ nhưng nhịp đá lặp; cần kiểm tra toàn bộ C1–C6 và ghép lệch.
- `gd-wall-soil-02/raw-g2-01.png`: lượt 1/8. Candidate 48 màu; sai khác mép ngang 1.501, dọc 2.052; sáng 39.85; đoạn ngang 1.315. Đã mở preview 3×3; texture tối và lặp rõ tại các mảnh rễ. Chưa nghiệm thu.
- `gd-wall-soil-03/raw-g2-01.png`: lượt 1/8. Candidate 48 màu; sai khác mép ngang 1.426, dọc 1.530; sáng 54.52; đoạn ngang 1.443. Đã mở preview 3×3; họa tiết rễ lặp, chưa nghiệm thu.
- `gd-ledge-mid-01/raw-g2-01.png`: lượt 1/8, chưa đóng gói hoặc đo.
- `garden-c/seeds/raw-g2-01.png`: lượt 1/8, 6×4 sheet, chưa đóng gói hoặc đo.

Thước đo tạm: 70 atlas garden-b đã duyệt, đo toàn bộ pixel đục (không tách thân), trung vị độ sáng 129.41 và độ dài đoạn ngang 1.450. Đây là phép đo sơ bộ, chưa thay thế C1/C3.

## Còn làm

Hoàn thiện palette chung A0; kiểm C1–C6 và kiểm hình các tường trước khi thay final; A2–A7 còn lại; rà 10 chậu; dựng cảnh B và ảnh; script C đầy đủ; QA, manifest, contact sheet. Không đánh dấu PASS cho hạng mục chưa đo.

## Bổ sung cùng ngày

- `gd-wall-soil-01/raw-g2-02.png` (2/8): bản 512×512 `candidate-g2-02.png` có 48 màu, HSV saturation trung bình 0.2692, sáng 67.19, đoạn màu ngang 1.395, sai khác mép 1.842/1.783. Chưa chạy đủ cổng hoặc tự nhìn lát ghép.
- `gd-wall-soil-02/raw-g2-02.png` (2/8) bị loại vì bố cục quá giống bản thử tường 01. `raw-g2-03.png` là lượt 3/8, chưa đóng gói/đo.
- `garden-c/fx-seat/raw-g2-01.png` (1/8): loại vì vẽ sẵn chậu vào FX. `raw-g2-02.png` (2/8) chỉ chứa hiệu ứng, nhưng chưa đóng gói/đo độ che gốc.
- `tools/measure_cohesion.py` và `qa-cohesion-baseline-g2.json` là bản sơ bộ: chỉ đo một phần tường, chưa tách thân cây/chậu và chưa có đủ C1–C8; script cố ý trả trạng thái INCOMPLETE. Với baseline tạm, ba candidate đầu của tường đều không đạt phần độ bão hòa C3.
- `tools/garden_scene/` là bản nháp dựa trên preview v1, có HTTP server đọc đường dẫn từ manifest và một lớp ánh sáng thử. Chrome mở được canvas; các lớp tiếp xúc, FX, tint và xuất ảnh theo yêu cầu vẫn chưa xong.

## Seeds G2 và bản nháp cảnh

- `garden-c/seeds`: đóng gói `raw-g2-01.png` từ 24 thành phần; final 384×576, ô 96×96, pivot (48,84); rộng 74–76 px; 52 màu tổng, mỗi hàng 22–24 màu; IoU liền kề thấp nhất 0.9527, 24 khung khác nhau, alpha nhị phân và vùng an toàn đạt. Đã mở ảnh atlas và lưu bản trước trong `final-before-g2.png`; manifest `ready_for_claude_review`, `approved:false`. Breaking change: ô 64→96; pivot (32,56)→(48,84).
- `gd-wall-soil-03/raw-g2-02.png` (2/8) và `gd-ledge-mid-02/raw-g2-01.png` (1/8) đã lưu, chưa đóng gói/đo.
- Preview G2 đọc kích thước và pivot hạt từ manifest lúc khởi động server; vẫn là bản nháp, các lớp cảnh và bốn ảnh yêu cầu chưa hoàn thành.

## Cảnh và kiểm tra bổ sung

- `gd-ledge-mid-01/02` và `gd-ledge-cap-l/r`: lượt 1/8, đã có candidate cắt/key/quantize 48 màu. Đo chênh pixel mép cap và mid: 33.33–39.29% trong 168 pixel, vượt ngưỡng 2%; chưa thay final.
- `gd-roots-hang-01..04/raw-g2-01.png`: một sheet dùng chung, mỗi asset 1/8, chưa tách/đo.
- `gd-shadow-pot/raw-g2-01.png`, `gd-shadow-crop-small/raw-g2-01.png`: 1/8 mỗi asset, chưa đóng gói/đo.
- `PALETTE-G2.md`: 23 màu trích từ atlas đã duyệt; bảng chỉ là nháp, chưa áp dụng/đo toàn bộ.
- `node tools/garden_scene/shot.mjs` đã tạo ba ảnh draft 1920×1190 (random, Lv1–12, Lv100), chưa có before và crop 4×. Đã mở `draft-random.png`: vẫn dùng asset cũ, đường ghép bệ còn rõ; không phải bằng chứng hoàn thành.


## Tường G2 — lượt tiếp theo

- `gd-wall-soil-01/candidate-g2-02.png`: sáng 67.19, saturation 0.269, run 1.395, mép 1.842/1.783.
- `gd-wall-soil-02/candidate-g2-03.png`: sáng 36.61, saturation 0.367, run 1.439, mép 2.997/3.324.
- `gd-wall-soil-03/candidate-g2-02.png`: sáng 44.74, saturation 0.310, run 1.294, mép 1.785/3.889.
- Đã mở ba lát ghép lệch; không thấy đường cắt rõ ở kích thước xem, vẫn thấy nhịp lặp của rễ. Các số so baseline toàn bộ pixel chỉ là sơ bộ, chưa thay final hoặc xét duyệt.
- `gd-pillar-01/raw-g2-01.png`: lượt 1/8, chưa đóng gói. Một sheet trang trí nấm/tinh thể đã lưu trong thư mục `gd-g2-mushroom` và `gd-g2-crystal`, lượt 1/8 mỗi asset, chưa tách và đo.


- Mốc đo mới: lấy thành phần liên thông lớn nhất ở ripe f1 cho 60 cây và idle f1 cho 10 chậu. Trung vị run của cả hai nhóm 1.4649; trung vị thân cây sáng 141.6305 và HSV saturation 0.6588. Ba tường candidate gần nhất đều đạt phần số đo C1/C3, mép C4 và phần C6 đã triển khai; các phần khác vẫn `INCOMPLETE`.
- `gd-ledge-mid-01/raw-g2-02.png`: lượt 2/8, bị loại trực quan vì hai đầu thuôn kín, không nối ngang.

## Tiếp tục G2 — 2026-11-17

- `garden-c/seeds`: raw-g2-02 đã đóng gói lại và tự kiểm bằng measure_atlas; 8/8 đạt (384×576, 58 màu, 24/24 ô khác nhau/đủ nội dung, rộng 76–77 px, pivot x sai số tối đa 0.50 px/y=84, min IoU 0.9601, vùng an toàn đạt). Mở `review-g2-02-4x-dark.png`; viền nâu đỏ, không thấy magenta rời rạc. Manifest `needs_claude_review`, `approved:false`; breaking change 64→96 px được ghi trong review.
- Đã cập nhật `garden-c/tools/measure_atlas.py` cho contract seeds 96×96/pivot (48,84), thêm gate rộng ≥70 px, giữ packing meta trong qa.json. Đã tạo row PNG/GIF, dark 4×, pivot 4× và `garden-c/contact-sheet.png`; đã mở kiểm contact sheet.
- `gd-ledge-mid-01`: lượt 5–8 đã dùng. Raw-05 bị loại vì chất liệu mềm/nhiễu. Candidate từ raw-06: 37 màu, run 1.315, mép RGB 4.093; tự nhìn thấy speck magenta, loại. Candidate raw-07: 37 màu, run 1.748, mép 8.444 (>6), loại. Candidate raw-08: 38 màu, run 2.039 (giới hạn C1 0.952–1.978), mép 0, alpha nhị phân và không có magenta rời ở preview; preview 3×3 nhìn liền theo X, nhưng nhịp lặp còn rõ và C1 vượt ngưỡng 4.1%. Đã dùng đủ 8/8 lượt của asset này; **BLOCKED** vì không đạt C1. Candidate và raw giữ lại, chưa ghi đè final.
- `gd-ledge-mid-02`: repack thăm dò raw-g2-01 cho 27 màu (<28), raw-g2-02 39 màu/run 1.390 nhưng mép 6.063 (>6) và có speck magenta; raw-g2-03 34 màu/run 1.407, mép 7.573; raw-g2-04 35 màu/run 1.412, mép 12.970; raw-g2-05 38 màu/run 1.445, mép 10.968; raw-g2-06 35 màu/run 1.423, mép 5.385 nhưng xem 4× thấy magenta dọc viền; raw-g2-07 36 màu/run 1.637, mép 6.726; raw-g2-08 36 màu/run 1.428, mép 7.841. Đã dùng đủ 8 lượt (raw-01..08); **BLOCKED**: không candidate nào vừa đạt mép ≤6 vừa sạch magenta trong ảnh 4×. Final cũ giữ nguyên.

## Tiếp tục theo Claude D1–D3 — 2026-11-17

- `garden-c/seeds`: defringe đúng pixel biên trên final đóng gói; tím cạnh 358→22, thay 347 px, màu 58→58. measure_atlas chạy lại PASS 8/8. Mở preview 4× nền tối sau xử lý; viền đọc là nâu đỏ, không còn vệt magenta rời. Manifest `ready_for_claude_review`, `approved:false`; ghi breaking change 64→96 px và pivot (48,84) trong README/anim/manifest.
- `gd-ledge-mid-01`: Claude D1 chấp nhận candidate-g2-08; sao lưu final cũ thành `final-before-g2.png`, defringe (0 pixel cần đổi), áp candidate làm final. Run 2.039 trong dải mới 0.879–2.051; 38 màu; seam-x/y=0; alpha nhị phân; hidden RGB=0. Manifest `ready_for_claude_review`, `approved:false`. Đã xuất và mở 3×3 cùng 4× tối.
- `gd-ledge-mid-02`: các ứng viên G2 trước đây (1–8) sẽ được đánh giá lại theo D2=8.0 và D3=defringe trước khi kết luận blocker; tối đa hai lượt tạo thêm theo chỉ dẫn mới.
- `gd-ledge-mid-02` — 8/8 lượt, DONE/ready_for_claude_review theo D2: chọn raw-g2-08 sau defringe. Màu 36; C1 run 1.4289/giới hạn 0.879–2.051; seam-x 7.8413/≤8.0; tím cạnh 42→1; alpha nhị phân, hidden RGB 0. Đã xem 3×3, offset 3×3 và 4× tối, không thấy đường ghép hoặc viền magenta. Final cũ lưu `final-before-g2.png`; approved:false.
- `gd-ledge-mid-01` — 8/8 lượt, DONE/ready_for_claude_review theo D1: áp candidate-g2-08. C1 run 2.039/0.879–2.051; 38 màu; seam-x/y 0; defringe 0 pixel; Claude đã duyệt preview 3×3. Final cũ lưu `final-before-g2.png`; approved:false.
- `garden-c/seeds` — 2 lượt tạo, DONE/ready_for_claude_review: defringe sau đóng gói; tím cạnh 358→22, thay 347; màu 58 giữ nguyên; measure_atlas 8/8 PASS; breaking change được ghi trong README.

- Đính chính seeds G2: preview 4× nền tối cho thấy viền tím ở mép mô đất, nên trạng thái hiện là `blocked`, không phải ready. Đã dùng 1/8 lượt; cần vẽ lại, đo lại và tự nhìn trước khi gửi Claude.

- `gd-ledge-cap-l` — 8/8 lượt G2, **BLOCKED**. Raw-08 packaged 256×176; 45 colors, binary alpha, margins [9,13,9,14]; defringe purple edge 23→0. Cap x=246 vs mid-01 x=8 best profile mismatch 33.93% (offset -8 px), >2%; 4× dark inspected. Kept old final unchanged; qa/review record candidate fail.

- `gd-ledge-cap-r` — 8/8 lượt G2, **BLOCKED**. Best raw-07 packed 256×176: 48 colors, binary alpha, margins [8,14,8,14], defringe 0→0; left join profile vs mid-01 mismatch 9.93% at offset +27 px (>2%). Raw-08 also retained; final unchanged. 4× preview reviewed.

- `gd-wall-soil-01` — 2/8 lượt, **ready_for_claude_review**. Candidate candidate-g2-02-defringe.png D3 defringe 0→0; C1 run 1.3951, C3 luma/sat 67.19/0.2692, C4 seam X/Y 1.842/1.783 (≤6). 3×3 and offset previews inspected; no clear seam. Saved previous final.

- `gd-wall-soil-02` — 3/8 lượt, **ready_for_claude_review**. Candidate candidate-g2-03-defringe.png D3 defringe 0→0; C1 run 1.4391, C3 luma/sat 36.61/0.3674, C4 seam X/Y 2.997/3.324 (≤6). 3×3 and offset previews inspected; no clear seam. Saved previous final.

- `gd-wall-soil-03` — 2/8 lượt, **ready_for_claude_review**. Candidate candidate-g2-02-defringe.png D3 defringe 0→0; C1 run 1.2939, C3 luma/sat 44.74/0.3096, C4 seam X/Y 1.785/3.889 (≤6). 3×3 and offset previews inspected; no clear seam. Saved previous final.


## G-COHESION Chặng 1 — cập nhật 2026-11-18 (trạng thái hiện hành)

D1–D3 áp dụng: C1 run 0.879–2.051; seam X bệ-mid ≤8.0; tường ≤6.0; màu tím xử lý bằng shared defringe + kiểm 4× nền tối. `garden-b` không bị sửa.

### Đính chính trạng thái đèn lồng — 2026-11-18

- `gd-lantern-unlit` và `gd-lantern-lit`: candidate `candidate-g2-key-edge.png` đã được nhìn ở preview 4× nền tối, promote thành `final.png`; bản trước giữ ở `final-before-g2.png`. Số đo chạy lại từ final: 47 màu, alpha nhị phân, RGB ẩn 0, lề [12,8,13,9], run 1.2978 / 1.3749, C2 tối 89.83% / 90.92%, tím cạnh 0 / 0. C1/C2/C6 đạt. QA, review và hash manifest đồng bộ.
- Asset blockers có số đo hiện tại: `gd-ledge-cap-l` và `gd-ledge-cap-r`: profile mismatch 33.93% và 9.93% (ngưỡng ≤2%). Các final đã duyệt cũ được giữ nguyên; candidate G2 không promote.
- Contact sheet garden-a được dựng lại sau khi cập nhật đèn lồng và mở xem để xác nhận bố cục 33 asset.
- Đã tạo các preview `review-4x-dark.png` và `review-4x-pivot.png` còn thiếu cho 33 asset garden-a bằng nearest-neighbor + lớp hướng dẫn hiển thị; không sửa pixel final. Đã mở kiểm preview bệ-mid-01.
- Cập nhật `PALETTE-G2.md` bằng baseline thân đã tách (median luma 133.4766, saturation 0.6696), ngưỡng A0 suy ra, số đo tường/bệ/đèn và phạm vi áp dụng.
- A6 pot review chưa được đánh dấu hoàn tất: đã tạo `pot-a6-inspection.png`, đo saturation và khoảng cách Lab màu chủ đạo. Chưa có phép tách/fit biên ellipse đủ tin cậy để công bố số đo tỉ lệ miệng chậu; báo cáo ghi rõ phần này là pending, không coi proxy alpha silhouette là kết quả.
- Chặng 1 chưa đóng: còn A6 ellipse ratio cần đo trực tiếp và cap-l/r mismatch. Chặng 2 (scene + C1–C8 tổng hợp) chưa bắt đầu theo yêu cầu gửi chặng 1 trước.
- Cap crop/composite experiment: thay dải nối 16 px bằng strip wrap từ mid-01 tạo vạch chữ nhật nhìn thấy rõ; 82/83 màu trước giảm palette, C2=37.23%/48.51% (<85%). Candidate bị loại, final không đổi; số đo và ảnh nằm trong từng qa/review cap.

| Asset | Lượt ImageGen G2 | Số đo chính | Trạng thái |
|---|---:|---|---|
| garden-c/seeds | 2 + defringe | 8/8 gate; 58 màu; 24/24 khung; min IoU 0.9601; tím cạnh 358→22 trước khi chốt review | ready_for_claude_review |
| gd-ledge-mid-01 | 8/8 | 38 màu; run 2.0391; seam X/Y 0/0 | ready_for_claude_review (D1) |
| gd-ledge-mid-02 | 8/8 | 36 màu; run 1.4289; seam X 7.8413/8.0; tím cạnh 42→1; đã xem 3×3, lệch nửa ô, 4× tối | ready_for_claude_review (D2) |
| gd-ledge-cap-l | 8/8 | profile mismatch 33.93%/≤2%; candidate giữ riêng, final cũ không đổi | blocked |
| gd-ledge-cap-r | 8/8 | profile mismatch 9.93%/≤2%; candidate giữ riêng, final cũ không đổi | blocked |
| gd-wall-soil-01 | 2/8 | run 1.3951; luma/sat 67.19/0.2692; seam X/Y 1.842/1.783 | ready_for_claude_review |
| gd-wall-soil-02 | 3/8 | run 1.4391; luma/sat 36.61/0.3674; seam X/Y 2.997/3.324 | ready_for_claude_review |
| gd-wall-soil-03 | 2/8 | run 1.2939; luma/sat 44.74/0.3096; seam X/Y 1.785/3.889 | ready_for_claude_review |
| gd-roots-hang-01 | 0 new | run 1.076; C2 95.2%; 47 màu; alpha nhị phân/RGB ẩn=0 | ready_for_claude_review |
| gd-roots-hang-02 | 2/8 | run 1.2172; C2 96.1%; 45 màu; margins 19/8/20/8 | ready_for_claude_review |
| gd-roots-hang-03 | 0 new | run 1.052; C2 96.3%; 47 màu; alpha nhị phân/RGB ẩn=0 | ready_for_claude_review |
| gd-roots-hang-04 | 0 new | run 1.037; C2 89.6%; 47 màu; alpha nhị phân/RGB ẩn=0 | ready_for_claude_review |
| gd-shadow-pot | 2/8 | 2 màu; run 1.4265; alpha nhị phân; defringe 0→0 | ready_for_claude_review |
| gd-shadow-crop-small | 2/8 | 2 màu; run 2.0000; alpha nhị phân; defringe 0→0 | ready_for_claude_review |
| gd-lantern-unlit/lit | 0 new | run 1.244/1.318; 48 màu; C2 95.1%; hidden RGB chuẩn hóa về 0 | ready_for_claude_review |
| gd-pillar-01/02 | 0 new | run 1.309/1.207; 48 màu; C2 99.7%/99.2%; hidden RGB=0 | ready_for_claude_review |
| gd-pillar-vein-01/02 | 0 new | run 1.072/1.013; 33/47 màu; C2 N/A (overlay trong mask trụ) | ready_for_claude_review |
| gd-decor-07 | 4 | run 1.4826; C2 100%; 47 màu; margins 12/8/12/8; tím cạnh 0 | ready_for_claude_review |
| gd-decor-08 | 5 | run 2.0293; C2 100%; 46 màu; margins 16/11/16/8; tím cạnh 0 | ready_for_claude_review |
| garden-c/fx-seat | 2 raw attempts (raw-01 loại) | C7b: 4/4 rows, 4 frames/row, 3 collars S/M/L; colors 3/4/3/3 and 5/4/6; all alpha/safe-region checks pass | ready_for_claude_review |

Seeds: bản QA và manifest hiện cùng `ready_for_claude_review`, `approved:false`; breaking change cell 64→96 px, pivot (32,56)→(48,84).

FX seat: `final.png`, `anim.json`, `prompt.md`, `review.md`, `qa.json`, preview từng row PNG/GIF, `review-4x-dark.png`, `review-4x-pivot.png` đã tạo. Garden-a/c contact sheets được dựng lại.

Blockers còn trong Chặng 1: chỉ cap-l/cap-r. Thử đóng strip 1px bằng code để kiểm tra seam cho kết quả nội bộ C1/C2 không đạt (C2 dark boundary 57.6%/83.7%; không promote). Candidate composed được giữ làm evidence; cần một hướng vẽ/đóng gói mới, không nới C4.


## G-COHESION CHặng 2 — trạng thái cập nhật 2026-11-18

Đính chính: A6 ellipse đo trực tiếp đã xong; Chặng 2 đã chạy hết C1–C8. Các dòng tiến độ cũ nói A6 còn pending / scene chưa bắt đầu đã được thay bằng số đo hiện hành bên dưới. Không sửa pixel garden-b, garden-a G2 đã Claude duyệt, hoặc garden-c/seeds đã duyệt. Không gặp 429.

- `garden-a/A6`: median H/W **0.3757**. Outlier theo đúng mask A6: Thúng Tre **+30.3%**, Sành Nâu **−38.3%**. Không vẽ lại; đề xuất tint theo tầng và giữ hai outlier để Claude xem góc.
- `garden-c/fx-seat/pot-seat`: **5/8 lượt**; 4 khung khác nhau, 24 màu/khung tối đa; độ rộng 68/102/112/88 px, hai khung tỏa ngang đạt ≥100 px; biên trong safe x=8..119; `loop:false`.
- `garden-c/fx-seat/harvest-dirt`: **5/8 lượt**; đất nâu và sợi rễ kem, 23 màu/frame tối đa, frame cuối còn vụn; `loop:false`.
- `garden-c/fx-seat/soil-collar`: **6/8 lượt**; mô đất liên tục, S/M/L lần lượt 56×14, 92×18, 128×20 px; 23/23/24 màu; pivot (64,96). Độ phủ chân cây tại Thổ Đào: Cà Chua S 6/6, Bạc Hà M 42/42, Thanh Long L 65/65 = **100%** cả ba. Bóng gốc lệch tâm 0 px.
- FX C7b đạt: alpha nhị phân, hidden RGB 0, tím biên 0, 4 khung riêng cho mỗi hàng, các pivot lệch tối đa 1 px, toàn bộ hàng một lần `loop:false`. `plant-dirt` và `water-splash` pixel-identical. Manifest `ready_for_claude_review`, `approved:false`; final trước đó được lưu `final-before-v2.png`.
- Scene tool: dùng garden-a G2 đã duyệt, seeds 96×96/pivot (48,84), FX v2, contact_y=175, bóng chậu và bóng gốc, soil-collar theo bề rộng gốc, FX theo hành động/nút thử, lantern additive/flicker, tint tầng, vignette, warm grade. Ledge không dùng cap; pillar che đầu. Renderer overlap 2 px để triệt khe do cột alpha rìa trong suốt, không sửa pixel asset. Tỉ lệ S/M/L và ngưỡng gốc đọc từ config.
- `node tools/garden_scene/shot.mjs`: đã xuất và mở xem `g2-random.png`, `g2-lv1-12.png`, `g2-lv100.png`, crop 4× `g2-crop-ledge-pot-lantern-4x.png` (2560×1600), `before-after-g2.png`. Crop đã căn theo bounding box scene, không còn chụp vùng UI. Contact sheet garden-c mới đã mở xem.

### Tổng hợp tools/measure_cohesion.py — PASS C1–C8

| Cổng | Số đo cuối | Kết quả |
|---|---|---|
| C1 | Median foreground 1.4649; dải 0.8789–2.0508; 13/13 asset nền, min/max 1.0368/2.0391 | PASS |
| C2 | 18/18 asset viền đạt; thấp nhất 89.83% (ngưỡng 85%) | PASS |
| C3 | Wall01 luma/sat 67.19/0.2692; giới hạn 92.24/0.4648; wall02 36.61/0.3674; wall03 44.74/0.3096; bệ dưới median tâm cây 141.91 | PASS |
| C4 | Wall seam X/Y: 1.842/1.783, 2.997/3.324, 1.785/3.889 (≤6); mid seam X: 0.000/7.841 (≤8); đã mở repeat 3×3 + half-offset; cap deprecated theo Claude, pillar che đầu | PASS |
| C5 | 10/10 đáy chậu y=175, delta 0; tâm shadow-pot delta −0.5 px | PASS |
| C6 | 29/29 asset nền qua palette/alpha/hidden-RGB/safe-margin | PASS |
| C7 | Seeds: 6 hàng; max 10 màu/frame, rộng 76–77 px, min adjacent IoU 0.9601; pivot (48,84) | PASS |
| C7b | FX: 0 purple edge, ≤24 màu/frame, safe area, alpha nhị phân, pivots lệch ≤1 px, collars 100%, crop-shadow center delta 0, rows one-shot | PASS |
| C8 | Contrast ratio 6.4669×; vùng đen 0.9217% | PASS |

QA đầy đủ ở `docs/garden/screens-g2/cohesion-qa-g2.json`; trạng thái tổng `PASS`. Cap-l/r là asset legacy/deprecated, không còn là blocker C4. Không có blocker Chặng 2.

### Recheck sau yêu cầu tiếp tục — 2026-11-18

- `garden-c/fx-seat` — 5/8 + 5/8 + 6/8 lượt theo từng phần; C7b vẫn đạt: 4 hàng one-shot, ≤24 màu/hàng, collar S/M/L 56×14 / 92×18 / 128×20 px, phủ chân cây 100%, tím biên 0; `ready_for_claude_review`, `approved:false`.
- `garden-a/A6` — 0 lượt vẽ; median H/W 0.3757, Thúng Tre +30.3%, Sành Nâu −38.3%; ghi nhận outlier và đề xuất tint, không redraw.
- `garden_scene` + shot outputs — 0 lượt ImageGen; xuất lại đủ random, Lv1–12, Lv100, crop 4× và before/after; đã mở xem ảnh.
- `measure_cohesion.py` — 0 lượt ImageGen; C1–C8/C7b PASS, C8 contrast 6.4669×, vùng đen 0.9217%; QA mới ghi tại `docs/garden/screens-g2/cohesion-qa-g2.json`.

### Sửa scene theo phản hồi Claude — 2026-11-18

- `garden_scene/shot` — 0 lượt ImageGen; nguyên nhân crop là `.wrap` max-width 1500 px và screenshot node con bị clip bởi overflow. Chụp trực tiếp bitmap canvas sau khi ép layout export full width; random/Lv1–12/Lv100 đều 1920×1190, 10 slot mỗi tầng, flat edge band trái/phải 0/0 px (ngưỡng ≤16). Trụ phải nằm tại x=1760 trong canvas 1920 px.
- `garden_scene/decor` — 0 lượt ImageGen; bốn mảnh decor chuyển về dải mép bệ cạnh trụ. Đo alpha bbox toàn bộ 60 crop (5 hàng × 4 khung), ở 30 vị trí tầng/ô = 1,800 bbox cây: giao = 0; cả 4 đáy chạm mặt bệ tại x giữa với delta 0 px, đều ngoài hàng cây và tại chân trụ.
- `measure_cohesion.py` — 0 lượt ImageGen; C1–C8 và kiểm tra scene mới PASS. 3/3 cảnh đúng 1920×1190, flat band 0/0; decor 4/4 hợp lệ. C8 contrast 6.3779×, vùng đen 1.2358%. Đã xuất và mở xem random, Lv1–12, Lv100, crop 4×, before/after. Không sửa pixel asset, không gặp 429.

## Garden Phase C — chặng 0 (2026-11-18)

- `C0.1 nền` — 0 lượt ImageGen; wall-soil 01/02/03 được ghép vào bốn dải sau các tầng. Luma vùng tường sau grade trung bình **58.52/255**, thấp nhất mẫu 0.00 (pixel tối lẻ trong texture); bệ trung bình **97.18/255**, cây trung vị **141.91/255**, tỉ lệ tường/bệ **0.602** (39.8% tối hơn). Mean tường >22 và tối hơn cả bệ/cây. PASS. Vignette giữ nguyên.
- `C0.2 đèn` — 0 lượt ImageGen; 2 đèn ở mỗi tầng, trạng thái lit/unlit theo config; 4 đèn lit, pha dao động khác nhau (0.0/1.7, 0.8/2.4, 1.1/2.9 rad). PASS.
- `C0.3 khe chậu` — 0 lượt ImageGen; trước pitch 160 px, khe bbox nhỏ nhất **1 px**; sau pitch 165 px, khe tối thiểu **6 px** trên 100 cặp kiểu chậu. PASS tại đúng ngưỡng.
- `C0.4 mẩu nâu` — 0 lượt ImageGen; bỏ mọi vị trí rễ treo tự do (`root_draw_count=0`); 3 decor đều chạm ledge, không giao bbox cây; clearance nhỏ nhất khỏi bbox chậu/cây **28 px** (yêu cầu ≥8). PASS.
- `C0.5 chậu rỗng Căn Mộc` — 0 lượt ImageGen; xem `g2-lv1-12.png` ở 1×: vành xanh và lòng đất của chậu rỗng vẫn rõ, không cần soil-collar mặc định. PASS.
- `C0.6 ghi nhận nit art` — 0 lượt ImageGen; wall-soil-01 sau grade: luma trung bình **56.38/255**, saturation trung bình **0.4556**; collar S bị rời rạc khi xem 4×, ghi nợ ở `PHASE-C-NOTES.md` cho chặng 3. PASS + debt.
- QA cuối: `tools/measure_cohesion.py --visual-checks-reviewed` → **PASS C1–C8 + Phase C0**. 3 cảnh đều 1920×1190, 10/10/10 chậu, flat edge 0/0 px. Ảnh trước/sau và crop 4× đã được mở kiểm; không sửa pixel asset đã duyệt, không gặp 429.
- `garden-d/bugs` — 4 ImageGen lượt tối đa cho từng loài (Sâu Xanh 3, Bọ Rùa 2, Ốc Sên 3, Bướm Đêm 1, Đom Đóm 1, Ve Linh 4); 72/72 khung, 60 màu, alpha nhị phân, hidden RGB=0, pivot max lệch 0.83 px, loop IoU min 0.8622; PASS cơ học, visual 4× đã mở; status `ready_for_claude_review` (còn fringe lẻ sau defringe: 5,983 trước → 1,703 sau (được QA thống kê, không dùng làm cổng số học).
- `garden-d/bug-bite-overlay` — 1 ImageGen lượt; 2 biến thể, atlas 192×96, 60 màu, alpha {0,255}, RGB trong suốt=0, pivot (48,84), QA PASS; đã mở ảnh 4× nền tối; `ready_for_claude_review`, approved:false.
- `garden-d/bug-drop-icon` — 1 ImageGen lượt; atlas 192×32, 6/6 icon khác nhau và có nội dung, 60 màu, alpha nhị phân, hidden RGB=0; xem 4× nền tối; `ready_for_claude_review`, approved:false.
- `garden-d/mutation-aura` — 1 ImageGen lượt; 768×1152, 24/24 khung, 16/16 màu, alpha nhị phân, không clip; lớp front che tối đa 1.2664% cây trong 6 mẫu (≤12%); đã mở ảnh 4× nền tối + composite; `ready_for_claude_review`, approved:false.
- `garden-d/preview integration` — 0 lượt ImageGen; thêm nút Thử sâu bò / Dấu cắn / Aura 1–3 / Tắt FX và chọn 6 loài; scene server phục vụ manifest garden-d. Kiểm tra cú pháp JS và mở UI tại localhost:4187; route atlas trả 200, nút Aura hiển thị hạt sáng trên scene. PASS.

- `garden-d/gd-wall-deep-01` — ImageGen 2 lượt (sheet raw-02 không đạt seam; raw-03 đạt); seam X/Y 3.029/4.539 ≤6, run 1.6461 trong C1, 48 màu, alpha nhị phân/hidden RGB=0; xem 3×3 và 4× nền tối, ghép lặp liền; `ready_for_claude_review`, `approved:false`.
- `garden-d/gd-wall-deep-02` — ImageGen 1 lượt; seam X/Y 2.682/1.613 ≤6, run 1.5467 trong C1, 48 màu, alpha nhị phân/hidden RGB=0; xem 3×3 và 4× nền tối, repeat sạch; `ready_for_claude_review`, `approved:false`.
- `garden-d/gd-wall-deep-03` — ImageGen 1 lượt; seam X/Y 1.576/2.196 ≤6, run 1.5874 trong C1, 48 màu, alpha nhị phân/hidden RGB=0; xem 3×3 và 4× nền tối, repeat sạch; `ready_for_claude_review`, `approved:false`.
- `garden-d/gd-wall-abyss-01` — ImageGen 2 lượt; seam X/Y 2.354/4.026 ≤6, run 1.4592 trong C1, 48 màu, alpha nhị phân/hidden RGB=0; xem 3×3 và 4× nền tối, lặp liền; `ready_for_claude_review`, `approved:false`.
- `garden-d/gd-wall-abyss-02` — ImageGen 1 lượt; seam X/Y 3.826/3.983 ≤6, run 1.4965 trong C1, 48 màu, alpha nhị phân/hidden RGB=0; xem 3×3 và 4× nền tối, lặp liền; `ready_for_claude_review`, `approved:false`.
- `garden-d/gd-wall-abyss-03` — ImageGen 1 lượt; seam X/Y 4.567/4.595 ≤6, run 1.4301 trong C1, 48 màu, alpha nhị phân/hidden RGB=0; xem 3×3 và 4× nền tối, repeat sạch; luma 15.20 sẽ cần kiểm C8 trong scene; `ready_for_claude_review`, `approved:false`.
- `garden-d/gd-ledge-deep-01` — ImageGen 1 sheet; seam X 3.230/8, run 1.4370 within C1, 48/48 colors; alpha binary/hidden RGB=0, tile repeat preview reviewed; `ready_for_claude_review`, `approved:false`.\n- `garden-d/gd-ledge-deep-02` — ImageGen 1 sheet; seam X 1.548/8, run 1.4568 within C1, 48/48 colors; alpha binary/hidden RGB=0, tile repeat preview reviewed; `ready_for_claude_review`, `approved:false`.\n- `garden-d/gd-ledge-abyss-01` — ImageGen 1 sheet; seam X 1.956/8, run 1.3679 within C1, 48/48 colors; alpha binary/hidden RGB=0, tile repeat preview reviewed; `ready_for_claude_review`, `approved:false`.\n- `garden-d/gd-ledge-abyss-02` — ImageGen 1 sheet; seam X 0.718/8, run 1.3244 within C1, 48/48 colors; alpha binary/hidden RGB=0, tile repeat preview reviewed; `ready_for_claude_review`, `approved:false`.\n- `garden-d/gd-backdrop-far-deep` — ImageGen 3 lượt; seam X 3.582/6, run mean 2.1214 vs C1 0.879–2.051, 48/48 màu; `blocked` (C1 vượt ngưỡng); preview tối đã mở.\n- `garden-d/gd-backdrop-far-abyss` — ImageGen 3 lượt; seam X 5.914/6, run mean 1.8478 vs C1 0.879–2.051, 48/48 màu; `ready_for_claude_review`; preview tối đã mở.\n- `garden-d/gd-backdrop-far-deep` — ImageGen 7 lượt deep, 3 lượt abyss; deep run 2.0076 (0.879–2.051), abyss run 1.8478; seam X 5.845/6, palette 48/48; `ready_for_claude_review`; ảnh 2× nền tối đã xem.\n- `garden-d/gd-backdrop-far-abyss` — ImageGen 7 lượt deep, 3 lượt abyss; deep run 1.8478 (0.879–2.051), abyss run 1.8478; seam X 5.914/6, palette 48/48; `ready_for_claude_review`; ảnh 2× nền tối đã xem.\n- `garden-d/gd-tier-plaque-blank-shallow` — ImageGen 1 lượt; 128×48, 28/48 màu, run 2.7942 (C1 0.879–2.051); blocked C1, vẽ lại tiếp; giữ lòng biển trống.\n- `garden-d/gd-tier-plaque-blank-deep` — ImageGen 1 lượt; 128×48, 47/48 màu, run 1.2656 (C1 0.879–2.051); ready_for_claude_review; giữ lòng biển trống.\n- `garden-d/gd-tier-plaque-blank-abyss` — ImageGen 1 lượt; 128×48, 34/48 màu, run 2.8904 (C1 0.879–2.051); blocked C1, vẽ lại tiếp; giữ lòng biển trống.\n- `garden-d/gd-slot-locked-shallow` — ImageGen 1 sheet; 160×200, 48/48 colors, run 1.5324 (C1 0.879–2.051); ready_for_claude_review; reviewed 4×.\n- `garden-d/gd-slot-locked-deep` — ImageGen 1 sheet; 160×200, 48/48 colors, run 1.6850 (C1 0.879–2.051); ready_for_claude_review; reviewed 4×.\n- `garden-d/gd-slot-locked-abyss` — ImageGen 1 sheet; 160×200, 43/48 colors, run 2.5224 (C1 0.879–2.051); blocked C1; redraw queued; reviewed 4×.\n- `garden-d/gd-slot-dig-spot` — ImageGen 1 sheet; 160×200, 48/48 colors, run 1.4957 (C1 0.879–2.051); ready_for_claude_review; reviewed 4×.\n- `garden-d/gd-slot-locked-shallow` — ImageGen 2 sheet attempts; re-pack from raw-02: 160×200, 48/48 colors, run 1.4840, alpha binary/hidden RGB=0; 4× reviewed; `ready_for_claude_review`, `approved:false`.\n- `garden-d/gd-slot-locked-deep` — ImageGen 2 sheet attempts; re-pack from raw-02: 160×200, 48/48 colors, run 1.4575, alpha binary/hidden RGB=0; 4× reviewed; `ready_for_claude_review`, `approved:false`.\n- `garden-d/gd-slot-locked-abyss` — ImageGen 2 sheet attempts; re-pack from raw-02: 160×200, 48/48 colors, run 1.5009, alpha binary/hidden RGB=0; 4× reviewed; `ready_for_claude_review`, `approved:false`.\n- `garden-d/gd-slot-dig-spot` — ImageGen 2 sheet attempts; re-pack from raw-02: 160×200, 48/48 colors, run 1.4616, alpha binary/hidden RGB=0; 4× reviewed; `ready_for_claude_review`, `approved:false`.\n- `garden-d/gd-tier-lock-cover` — ImageGen 1 lượt; 192×512, seam X 7.974/6 (FAIL), run 1.1257 PASS, 48/48 colors; blocked tạm, tiếp tục vẽ lại theo seam.\n- `garden-d/gd-tier-lock-cover` — ImageGen 4 lượt; raw-04 đạt, seam X 0.000/6, run 1.5281, 48/48 colors, alpha binary/hidden RGB=0; 3×1 repeat xem liền; `ready_for_claude_review`, `approved:false`.\n- `garden-d/gd-seal-gate` — 0 lượt; blocker hợp đồng: 1024×768 / 256² = 12 ô nhưng cần 4+8+4=16 frame, thiếu 4 ô; chưa thể đóng gói đúng cả kích thước và frame count. Đề xuất atlas 1024×1024 hoặc tách breaking; không tự đổi spec.
- `garden-d/gd-entrance-well` — ImageGen 1 lượt; 4×256² cells, pivot (128,240), 48 colors, run 1.4649, loop IoU min 0.9871, alpha binary/hidden RGB=0; 2×2 dark preview xem; `ready_for_claude_review`, `approved:false`.\n- `garden-d/gd-entrance-backdrop` — ImageGen 2 lượt; 960×540, 48/48 màu, run 1.6720 trong C1, alpha opaque; 2× preview đã xem; `ready_for_claude_review`, `approved:false`.\n- `garden-d/gd-transition-roots` — ImageGen 3 lượt; atlas 7680×540, 8 frame 960×540, 48 màu, run 1.9530 trong C1, 8/8 frame khác, alpha binary/hidden RGB=0, `loop:false`; 4×2 preview đã mở; `ready_for_claude_review`, `approved:false`.\n- `garden-d/gd-tier-plaque-blank-shallow` — ImageGen 2 lượt; raw-02 đạt C1, run 1.4590, 48/48 colors, 128×48; 4× dark review nhìn rõ khung, lòng biển trống; `ready_for_claude_review`, `approved:false`.\n- `garden-d/gd-tier-plaque-blank-deep` — ImageGen 2 lượt; raw-02 đạt C1, run 1.3388, 45/48 colors, 128×48; 4× dark review nhìn rõ khung, lòng biển trống; `ready_for_claude_review`, `approved:false`.\n- `garden-d/gd-tier-plaque-blank-abyss` — ImageGen 2 lượt; raw-02 đạt C1, run 1.4387, 48/48 colors, 128×48; 4× dark review nhìn rõ khung, lòng biển trống; `ready_for_claude_review`, `approved:false`.\n
## Garden Phase C — chặng 2 asset checkpoints (2026-11-19)

- `garden-d/bugs` — 14 lượt ImageGen; 256×1152, 60 màu, RGB ẩn 0, alpha=[0, 255]; QA PASS; `ready_for_claude_review`, `approved:false`.
- `garden-d/bug-bite-overlay` — 1 lượt ImageGen; 192×96, 60 màu, RGB ẩn 0, alpha=[0, 255]; QA PASS; `ready_for_claude_review`, `approved:false`.
- `garden-d/bug-drop-icon` — 1 lượt ImageGen; 192×32, 60 màu, RGB ẩn 0, alpha=[0, 255]; QA PASS; `ready_for_claude_review`, `approved:false`.
- `garden-d/mutation-aura` — 1 lượt ImageGen; 768×1152, 16 màu, RGB ẩn 0, alpha=[0, 255]; QA PASS; `ready_for_claude_review`, `approved:false`.
- `garden-d/gd-wall-deep-01` — 2 lượt ImageGen; 512×512, 48 màu, run 1.646, seam X/Y 3.03/4.54, RGB ẩn 0, alpha=[255]; QA PASS; `ready_for_claude_review`, `approved:false`.
- `garden-d/gd-wall-deep-02` — 1 lượt ImageGen; 512×512, 48 màu, run 1.547, seam X/Y 2.68/1.61, RGB ẩn 0, alpha=[255]; QA PASS; `ready_for_claude_review`, `approved:false`.
- `garden-d/gd-wall-deep-03` — 1 lượt ImageGen; 512×512, 48 màu, run 1.587, seam X/Y 1.58/2.20, RGB ẩn 0, alpha=[255]; QA PASS; `ready_for_claude_review`, `approved:false`.
- `garden-d/gd-wall-abyss-01` — 2 lượt ImageGen; 512×512, 48 màu, run 1.459, seam X/Y 2.35/4.03, RGB ẩn 0, alpha=[255]; QA PASS; `ready_for_claude_review`, `approved:false`.
- `garden-d/gd-wall-abyss-02` — 1 lượt ImageGen; 512×512, 48 màu, run 1.496, seam X/Y 3.83/3.98, RGB ẩn 0, alpha=[255]; QA PASS; `ready_for_claude_review`, `approved:false`.
- `garden-d/gd-wall-abyss-03` — 1 lượt ImageGen; 512×512, 48 màu, run 1.430, seam X/Y 4.57/4.60, RGB ẩn 0, alpha=[255]; QA PASS; `ready_for_claude_review`, `approved:false`.
- `garden-d/gd-ledge-deep-01` — 1 lượt ImageGen; 512×168, 48 màu, run 1.437, seam X 3.23, RGB ẩn 0, alpha=[0, 255]; QA PASS; `ready_for_claude_review`, `approved:false`.
- `garden-d/gd-ledge-deep-02` — 1 lượt ImageGen; 512×168, 48 màu, run 1.457, seam X 1.55, RGB ẩn 0, alpha=[0, 255]; QA PASS; `ready_for_claude_review`, `approved:false`.
- `garden-d/gd-ledge-abyss-01` — 2 lượt ImageGen; 512×168, 48 màu, run 1.318, seam X/Y 0.56/0.07, C2 outline 0.996, RGB ẩn 0, alpha=[0, 255]; QA PASS; `ready_for_claude_review`, `approved:false`.
- `garden-d/gd-ledge-abyss-02` — 2 lượt ImageGen; 512×168, 48 màu, run 1.238, seam X/Y 0.12/0.05, C2 outline 0.936, RGB ẩn 0, alpha=[0, 255]; QA PASS; `ready_for_claude_review`, `approved:false`.
- `garden-d/gd-backdrop-far-deep` — 7 lượt ImageGen; 1280×384, 48 màu, run 2.008, seam X 5.84, RGB ẩn 0, alpha=[0, 255]; QA PASS; `ready_for_claude_review`, `approved:false`.
- `garden-d/gd-backdrop-far-abyss` — 3 lượt ImageGen; 1280×384, 48 màu, run 1.848, seam X 5.91, RGB ẩn 0, alpha=[0, 255]; QA PASS; `ready_for_claude_review`, `approved:false`.
- `garden-d/gd-tier-plaque-blank-shallow` — 2 lượt ImageGen; 128×48, 48 màu, run 1.459, RGB ẩn 0, alpha=[0, 255]; QA PASS; `ready_for_claude_review`, `approved:false`.
- `garden-d/gd-tier-plaque-blank-deep` — 2 lượt ImageGen; 128×48, 45 màu, run 1.339, RGB ẩn 0, alpha=[0, 255]; QA PASS; `ready_for_claude_review`, `approved:false`.
- `garden-d/gd-tier-plaque-blank-abyss` — 2 lượt ImageGen; 128×48, 48 màu, run 1.439, RGB ẩn 0, alpha=[0, 255]; QA PASS; `ready_for_claude_review`, `approved:false`.
- `garden-d/gd-slot-locked-shallow` — 2 lượt ImageGen; 160×200, 48 màu, run 1.484, RGB ẩn 0, alpha=[0, 255]; QA PASS; `ready_for_claude_review`, `approved:false`.
- `garden-d/gd-slot-locked-deep` — 2 lượt ImageGen; 160×200, 48 màu, run 1.458, RGB ẩn 0, alpha=[0, 255]; QA PASS; `ready_for_claude_review`, `approved:false`.
- `garden-d/gd-slot-locked-abyss` — 2 lượt ImageGen; 160×200, 48 màu, run 1.501, RGB ẩn 0, alpha=[0, 255]; QA PASS; `ready_for_claude_review`, `approved:false`.
- `garden-d/gd-slot-dig-spot` — 2 lượt ImageGen; 160×200, 48 màu, run 1.462, RGB ẩn 0, alpha=[0, 255]; QA PASS; `ready_for_claude_review`, `approved:false`.
- `garden-d/gd-tier-lock-cover` — 4 lượt ImageGen; 192×512, 48 màu, run 1.528, seam X 0.00, RGB ẩn 0, alpha=[0, 255]; QA PASS; `ready_for_claude_review`, `approved:false`.
- `garden-d/gd-seal-gate` — 0 lượt ImageGen; capacity 12/16 khung; thiếu 4 (1024×768 atlas chỉ có 12 ô, cần 16); `blocked`, `approved:false`.
- `garden-d/gd-entrance-well` — 1 lượt ImageGen; 512×512, 48 màu, run 1.465, loop IoU min 0.9871, RGB ẩn 0, alpha=[0, 255]; QA PASS; `ready_for_claude_review`, `approved:false`.
- `garden-d/gd-entrance-backdrop` — 2 lượt ImageGen; 960×540, 48 màu, run 1.672, RGB ẩn 0, alpha=[255]; QA PASS; `ready_for_claude_review`, `approved:false`.
- `garden-d/gd-transition-roots` — 3 lượt ImageGen; 7680×540, 48 màu, run 1.953, RGB ẩn 0, alpha=[0, 255]; QA PASS; `ready_for_claude_review`, `approved:false`.
- `depth scene shallow` — C1–C8 all PASS; wall band luma 48.49/255 (min required 22), plant/wall 3.08×, near-black 1.81%, gates {'C1': True, 'C2': True, 'C3': True, 'C4': True, 'C5': True, 'C6': True, 'C7': True, 'C7b': True, 'C8': True}.
- `depth scene deep` — C1–C8 all PASS; wall band luma 24.35/255 (min required 22), plant/wall 8.77×, near-black 0.48%, gates {'C1': True, 'C2': True, 'C3': True, 'C4': True, 'C5': True, 'C6': True, 'C7': True, 'C7b': True, 'C8': True}.
- `depth scene abyss` — C1–C8 all PASS; wall band luma 23.36/255 (min required 22), plant/wall 4.94×, near-black 0.77%, gates {'C1': True, 'C2': True, 'C3': True, 'C4': True, 'C5': True, 'C6': True, 'C7': True, 'C7b': True, 'C8': True}.

## Garden Phase C — chặng 3 checkpoints (2026-11-19)

- `garden-c/fx-big` — ImageGen 1 lượt; raw 1586×992; packed atlas 1536×960, cell 192×192; palette 32, alpha {0,255}, hidden RGB=0, 38/38 frame masks khác nhau. Đã mở preview 4× nền tối; row layouts/pivots/loops ghi trong anim.json. Đang hoàn tất test composite và preview engine trước status cuối.
- `garden-d/icons` — ImageGen 2 lượt (lượt 1 thiếu ô; giữ raw-icons-01; lượt 2 dùng raw-icons-02); 192×240, 20/20 ô có nội dung và khác nhau, 40 màu, alpha {0,255}, hidden RGB=0. Đã mở ảnh 4× nền tối; sẵn sàng Claude nghiệm thu.
- `garden-c/fx-seat/soil-collar S/L v3 candidate` — 3 lượt ImageGen; S=56×13 px/14 màu, L=128×15 px/16 màu; purple edge defringe 3→0 và 18→0; alpha {0,255}, hidden RGB=0, M pixel-identical. Đã mở preview 4× tối và ghép Cà Chua/Bạc Hà/Thanh Long; pass candidate, giữ nguyên `fx-seat/final.png` approved.
- `garden-c/fx-big` — test ghép 4× Thổ Đào × Bạc Hà/Cà Chua/Thanh Long đã mở; spirit-motes seam X=0; palette 32; alpha binary, hidden RGB=0. Status `ready_for_claude_review`, `approved:false`.
- `garden-d/icons` — qa full pass; status `ready_for_claude_review`, `approved:false`.
- `garden-c/fx-seat/soil-collar S/L v3 candidate` — cập nhật pack QA theo đúng D16/C7b: S=56×19, L=128×15, lần lượt 18/15 màu; M giữ pixel nguyên, purple edge 9→0 và 12→0. Lấy S từ lượt 1, L từ lượt 4; tổng 4 lượt ImageGen; preview 4× tối và ghép đúng cỡ gốc Cà Chua/Bạc Hà/Thanh Long đã xuất.
- `garden-d/icons` — bản sửa sau palette: edge purple 931→305, thay 857 pixel bằng màu viền ổn định sẵn có; palette 40 không đổi, 20/20 ô, alpha binary, hidden RGB=0.

## Garden Phase C — chặng 3 final verification (2026-11-19)

- `garden-d/ASSET-INDEX.md` — 0 lượt ImageGen; sửa generator fallback về `manifest.px` cho asset tĩnh, tái tạo index: 29/29 asset có kích thước thực; icons `[48,48]`, background/ledge/backdrop/slot/plaque ghi đúng cell; gate vẫn `blocked` theo manifest. PASS.
- `garden-c/fx-big` — 1 lượt ImageGen (đã dùng ở checkpoint trên); test ghép 4× trên Thổ Đào với Bạc Hà/Cà Chua/Thanh Long đã mở và rà: 5 hàng/38 khung, 32 màu, alpha nhị phân, hidden RGB=0; spirit-motes seam X=0. Manifest SHA khớp; `ready_for_claude_review`, `approved:false`. PASS.
- `garden-d/icons` — 2 lượt ImageGen (đã dùng ở checkpoint trên); 20/20 icon, 40 màu, alpha nhị phân, hidden RGB=0; manifest SHA khớp; `ready_for_claude_review`, `approved:false`. PASS.
- `garden-c/fx-seat soil-collar S/L candidate v3` — 4 lượt ImageGen (đã dùng ở checkpoint trên); candidate S 56×19/18 màu, L 128×15/15 màu; M giữ nguyên; alpha nhị phân, hidden RGB=0, defringe 9→0 và 12→0, coverage chân cây 100%; QA riêng PASS, candidate review-only. Không thay final `fx-seat` đã duyệt.
- `tools/measure_cohesion.py` — 0 lượt ImageGen; candidate flag nay chọn asset variant chưa duyệt khai báo trong garden-c manifest thay vì hard-code `candidate-v2.png`. Chạy tổng thể trên garden-a/b/c/d: status `PASS`; C1–C8 và scene checks PASS. Ba depth zones PASS; contact sheet garden-c/d mới dựng; SHA của fx-big, collar candidate, icons đều khớp manifest.
- `tools/garden_scene/shot.mjs` — 0 lượt ImageGen; chạy bằng Node; 3 shot chính 1920×1190, 10 slot mỗi tầng, flat edge band 0/0; depth previews shallow/deep/abyss đủ. Các nút thử FX lớn có mặt cho water-rain, harvest-glow, pot-upgrade-flare, level-up-ring, spirit-motes; server nạp atlas và anim metadata.
- `garden-d/gd-seal-gate` — blocker hợp đồng còn tồn tại, không thuộc asset mới của chặng này: atlas 1024×768 chỉ chứa 12 cell 256² nhưng cần 16 frame (4 sealed + 8 breaking + 4 open); không tự đổi kích thước spec.
- Candidate collar S/L v3 khi đo bằng `--candidate-fx` có mọi phép đo riêng đạt nhưng trường C7b tổng giữ `false` có chủ đích vì đây là candidate chưa duyệt; lần đo tổng chính thức không bật cờ candidate và dùng fx-seat final đã duyệt nên C7b PASS.

## Garden Phase C — post-review pass (2026-11-19)

- `garden-d/gd-seal-gate` — ImageGen 1/8; 1024×1024 4×4, 16/16 distinct nonempty cells, 48 colors, alpha {0,255}, hidden RGB=0; loop IoU min 0.9327, pivot max delta 1 px, defringe purple edge 0→0. Dark 4× preview opened; all checks PASS; `ready_for_claude_review`, `approved:false`.
- `garden-d/icons` — ImageGen 1/8 for the two T cells (2 earlier atlas attempts retained); 20/20 distinct nonempty cells, 40 colors, alpha {0,255}, hidden RGB=0. seed-bag-T and produce-T redrawn; other 14 cells pixel-identical. D/R mapping now D=berries, R=roots in icons.anim.json and the manifest-target mirror anim.json. 4× dark preview opened; QA PASS; `ready_for_claude_review`, `approved:false`.

## Garden Phase C — vòng sau duyệt (2026-11-19, final recheck)

- `garden-d/gd-seal-gate` — 1/8 lượt ImageGen; đóng gói 1024×1024, 16/16 khung khác và có nội dung, 48 màu, alpha {0,255}, hidden RGB=0, loop IoU min 0.9327, pivot lệch tối đa 1 px; 4× nền tối đã mở; manifest `ready_for_claude_review`, `approved:false`. PASS.
- `garden-d/icons` — 1 lượt ImageGen cho seed-bag-T/produce-T; D=berries và R=roots; 14 icon còn lại giữ nguyên pixel. 20/20 ô, 40 màu, alpha nhị phân, hidden RGB=0; preview 4× tối đã mở; manifest `ready_for_claude_review`, `approved:false`. PASS.
- `garden-c/fx-seat soil-collar S/L v3` — áp candidate đã Claude duyệt; final cũ lưu `final-before-collar-v3.png`; S 56×19/18 màu, M giữ nguyên, L 128×15/15 màu; QA alpha/hidden RGB/palette PASS.
- `garden_scene post-review` — 0 lượt ImageGen; dời seal gate vào vùng lock-cover, xóa shadow ellipse chẩn đoán slot 2/5/8, sửa nhãn blocker cũ; render 1920×1190, 10/10/10 chậu, mép phẳng trái/phải 0/0 px. Kiểm brown accessory ngoài bbox chậu +6 px: shallow/deep/abyss = 0/0/0; đã gắn kiểm tra này vào `measure_cohesion.py` và QA.
- `measure_cohesion.py` — C1–C8, C7b, frame/decor/phase-C0 và depth-zone checks PASS; shallow/deep/abyss PASS. C8 wall-band mean 48.49/24.35/22.51 (ngưỡng ≥22); contrast 3.08×/8.77×/4.94×; black area 1.98%/0.52%/0.87%. QA: `docs/garden/screens-g2/cohesion-qa-phaseC3-postreview.json`.
- `screenshots/contact sheets` — xuất lại random/Lv1–12/Lv100, depth shallow/deep/abyss và 4 ảnh so sánh before/after; đã mở xem abyss before/after và ảnh abyss/deep sau sửa. Contact sheet garden-d cập nhật hiển thị đủ 16 khung seal gate, không còn nhãn blocker; garden-c/d contact sheets được rebuild.
- `garden-c/fx-seat soil-collar M polish` — ImageGen 1/8; candidate atlas 512×640, M=92×16 px / 24 colors / 1 connected component, alpha {0,255}, hidden RGB=0, purple edge 0; S/L and all other rows pixel-identical; `final-before-polish.png` preserved. 4× dark preview opened; composite with Cà Chua/Bạc Hà/Thanh Long opened, root coverage 100% for S/M/L. Candidate PASS, `ready_for_claude_review`, `approved:false`; approved final untouched.

- `garden-d/mutation-aura L1/L2 polish` — ImageGen 8/8; selected `raw-polish-08.png`; candidate 768×1152, 16 colors, alpha {0,255}, hidden RGB=0, no clipping; L3 pixel-identical; bright pixels L1/L2/L3 = 1856/5273/2605 (ratios 2.841×/0.494×); changed-row loop IoU min 0.2932; front overlap max 0%; 4× dark preview opened. **BLOCKED**: progression L2→L3 and changed-row loop IoU fail after all 8 attempts; original approved atlas untouched.
- `garden_scene pillar cold tint` — 0 lượt ImageGen; deep hue rotate 80° / abyss 135°; rendered shallow/deep/abyss at 1920px wide; scene count 10/10/10 pots, flat edge columns 0/0, owned brown spill 0 each zone; `measure_cohesion.py --depth-zones --visual-checks-reviewed` PASS C1–C8 and Phase C0. Deep/abyss screenshots opened; before/after composite exported.
- `gd-wall-deep-02..03 optional recolor` — not attempted; optional item deferred. Existing approved deep-wall tiles remain untouched; see the separate first attempt for deep-01 below.
- `gd-wall-deep-01 optional recolor` — ImageGen 1/8; retained `garden-d/gd-wall-deep-01/raw-polish-01.png` (SHA-256 `86c6580f5ebf7b43d8183f10a3cd8f80dd4387f836fdb2e80da59f5ee9b30d70`). Raw mean luma 67.33 vs approved tile 23.83 (allowed max 26.21); failed preliminary brightness constraint, not packed. Approved final remains unchanged; optional item deferred after this unsuitable attempt.
