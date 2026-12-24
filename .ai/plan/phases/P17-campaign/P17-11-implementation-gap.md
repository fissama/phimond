# P17-11 — Game đang có gì, còn thiếu gì

- **Ngày:** 2026-12-24. **Trạng thái:** phân tích, chưa làm gì. Đối chiếu `apps/game-server/internal/content/content.go` và `data/` trên `main`.
- Việc ở đây chỉ bắt đầu khi owner duyệt mở phần làm P17.

## 1. Đang có, dùng lại được

| Hệ thống | Truyện dùng cho |
|---|---|
| Nhiệm vụ: đánh, bắt, nói chuyện, tới map, ấp, dung hợp | 13 trong 48 việc của Quyển I |
| `min_level`, `requires`, `giver` | Thứ tự và cấp mở |
| Trả nhiệm vụ ở NPC gần nhất, dẫn đường qua map khác (P04 vừa làm) | Mọi chương |
| Phả hệ lưu bố mẹ sau dung hợp | Phòng gương, bóng sáng ở đoạn kết |
| Trạng thái đã hạ quái gác tháp (`TowerCleared`) | Quyển III, IV |
| Chỉnh màu theo giờ, sương, hậu kỳ | Chiều xuống, Tinh Không |
| Nhạc và hiệu ứng âm thanh theo map, trận | Tiếng huýt sáo |

## 2. Còn thiếu

| # | Hệ thống | Mức | Cần cho | Ghi chú |
|---|---|---|---|---|
| G1 | **Huýt sáo**: loại việc mới và nút theo ngữ cảnh | Vừa | Quyển I | Nút chỉ hiện ở điểm truyện, nằm trong vùng nút hành động đang có. HUD đã khoá vị trí nên không thêm nút cố định |
| G2 | **Lời thoại theo tiến độ**: trước, đang, sau | Vừa | Quyển I | P04 mục 2.8 đang làm cho mười nhiệm vụ đầu. **Nên dùng chung một định dạng**, tránh làm hai lần |
| G3 | **NPC và vật thể riêng từng người chơi** | Vừa | Quyển I | Dune, Haru đi theo, dấu chân sói, quan tài |
| G4 | **Xem vật thể** và **xếp thứ tự** | Nhỏ | Quyển I | 17 việc dùng tới, đáng làm nhất |
| G5 | **Trận truyện**: loài, cấp, tên hiển thị cố định | Vừa | Quyển I | Không cho bắt, không rơi đồ thường |
| G6 | **Cảnh thoại nhiều bước**, có lựa chọn, khoảng lặng, hình tĩnh | Vừa | Quyển I nhẹ, Quyển V nặng | |
| G7 | `requires` nhận **nhiều** nhiệm vụ | Nhỏ | Quyển II, IV | Hiện chỉ nhận một ID |
| G8 | Hạ quái gác tầng N tính vào nhiệm vụ, kể cả đã hạ trước | Nhỏ | Quyển III | |
| G9 | Lưu lựa chọn của người chơi | Nhỏ | Quyển IV | Một câu trả lời duy nhất cần lưu |
| G10 | Trận truyện theo cấp đội | Vừa | Quyển V | P15 chốt số |
| G11 | Nhật ký "Chuyện đã qua" | Nhỏ | Nên có từ Quyển I | |
| G12 | Vào lại Triệu Linh Điện sau chính tuyến | Nhỏ | Hậu truyện | Map đang là loại chỉ vào một lần |

## 3. Art và âm thanh

| Quyển | Art cần | Âm thanh |
|---|---|---|
| I | Tượng vua huýt sáo cạnh rồng; đĩa phong ấn dùng chung; trứng lạnh; năm tranh của Sen và sáu tranh của Talia (có thể là ảnh nhỏ); quan tài mở; icon chiếc giày; vòng sáng huýt sáo | Huýt sáo của Mira; tiếng thú đáp gần và xa |
| II | Khoảng mười hình ký ức tĩnh góc nhìn thấp; vết khắc trên cây | Huýt sáo trẻ con; đoạn đứt |
| III | Noemi một cánh; lá hai gân | Tiếng lá đầu tiên rơi |
| IV | Chim thứ bảy lúc hồi tỉnh | Tiếng hót thứ bảy |
| V | Đại Sảnh Băng, cổng vỡ, Lam Sương nhỏ, hai hoặc ba người đi đường | Tiếng Lam Sương bắt chước; tiếng cả thế giới đáp |

Hình Dune, Ezra và 100 NPC đang có. Codex hoặc ChatGPT vẽ, prompt viết khi mở từng quyển.

## 4. Phụ thuộc

| Phase | Liên quan |
|---|---|
| **P04** | Đang sửa cùng chỗ: lời thoại NPC, đoạn mở đầu. Nên xong Đợt 2 rồi mới bắt đầu G1–G3 |
| **P15** | Cấp trận truyện Quyển V, và độ khó quái gác Tháp Chim, Cây Thế Giới. Chưa giải thì Quyển III, IV không mở được |
| **P16** | Không cần gì thêm |
| **P18** | Truyện phụ nên lấp Lv121–160 trước |

## 5. Thứ tự đề xuất

1. **Nền:** G4, G2, G3, G1. Thử bằng đúng một chương: Chương 1.
2. **Chương 1–2**, chơi thử từ tài khoản mới. Đây là điểm dừng để owner xem có hay không trước khi làm tiếp.
3. **G5, G6 bản nhẹ, G11**, rồi chương 3–8, mỗi chương một đợt.
4. **Quyển II** với G7.
5. Khi P15 xong phần tháp: Quyển III, IV, rồi G10 và Quyển V.

Mỗi quyển phát hành được riêng, vì quyển nào cũng có kết.
