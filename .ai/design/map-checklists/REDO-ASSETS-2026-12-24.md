# REDO-ASSETS — 2026-12-24

Đã vẽ lại 6 order trong bảng “Cần vẽ lại” của `REVIEW-ASSETS-2026-12-24.md`. Mỗi candidate là PNG 1280×384, RGB palette 48 màu, alpha opaque trừ order 20 có alpha nhị phân. Đã mở triptych 3× ở 1× và xem mép lặp ở 4×; QA từng asset nằm cạnh candidate.

| Order | Asset | Candidate | Lượt ImageGen | Lỗi còn lại |
|---:|---|---|---:|---|
| 23 | tower-backdrop-mid | `.ai/design/map-checklists/handoffs/art-submit-2026-11-12/tower/NEW-tower-backdrop-mid/assets-2026-12-24-r01/candidate.png` | 2 | Không thấy vạch nối dọc trong preview 3×. |
| 24 | tower-backdrop-near | `.ai/design/map-checklists/handoffs/art-submit-2026-11-12/tower/NEW-tower-backdrop-near/assets-2026-12-24-r01/candidate.png` | 1 | Không thấy vạch nối dọc trong preview 3×. |
| 25 | tower-backdrop-far-01 | `.ai/design/map-checklists/handoffs/art-submit-2026-11-12/tower/NEW-tower-backdrop-far-01/assets-2026-12-24-r01/candidate.png` | 2 | Mép trái/phải đã cân sáng và màu; không thấy vạch nối dọc trong preview 3×. |
| 20 | city-roofline-mid | `.ai/design/map-checklists/handoffs/art-submit-2026-11-12/p01/REDRAW-city-roofline-mid/assets-2026-12-24-r01/candidate.png` | 1 | Trời alpha 0; không thấy vạch nối dọc trong preview 3×. |
| 49 | guild-backdrop-near | `.ai/design/map-checklists/handoffs/art-submit-2026-11-12/guild/NEW-guild-backdrop-near/assets-2026-12-24-r01/candidate.png` | 1 | Nền đất phủ tới mép dưới; không thấy vạch nối dọc trong preview 3×. |
| 108 | arena2-backdrop-mid | `.ai/design/map-checklists/handoffs/art-submit-2026-11-12/arena2/NEW-arena2-backdrop-mid/assets-2026-12-24-r01/candidate.png` | 1 | Không còn dải đen mép trên; không thấy vạch nối dọc trong preview 3×. |

## Ghi chú QA

- Candidate, prompt và qa.json được lưu vào thư mục `assets-2026-12-24-r01/` cạnh bản cũ; bản cũ không bị ghi đè.
- Hậu kỳ: crop/resize nearest theo spec, giảm bảng màu, alpha nhị phân cho order 20, và khép mép trong dải 32 px bằng xử lý pixel. Không vẽ hình bằng code.
- Đã mở order 20 trên nền sáng/tối; trời rỗng alpha 0, không có mảng trời đen. Order 49 chạm nền ở hàng pixel cuối. Order 108 không có pixel đen ở mép trên.
- Lỗi còn lại: không ghi nhận trong các tiêu chí được yêu cầu.
