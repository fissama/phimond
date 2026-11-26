# Tự đánh giá gd-ui-btn-primary v3

Bản trước phân biệt được nút chính với nút thường, nhưng lòng xanh chanh và viền đồng sáng làm nhãn cạnh tranh với nền. Cụm rễ lá lớn và đinh nằm giữa cạnh bị kéo dài khi thử 9-slice theo chiều dọc.

Bản mới dùng jade xanh ngả lam, lòng phẳng và vệt sáng mảnh sát mép trong phía trên. Đinh nằm trong hai nút rễ góc trên. Cả khung khóa chuyển sang xám rêu. Đã xem cả ba trạng thái cạnh nút thường ở 120 px và 240 px trên nền tường vườn. Chữ kem trong preview đặt trực tiếp lên nền nút, không dùng viền chữ. Đã xem thêm trạng thái thường kéo ngang và dọc 4×. Đinh và các mấu góc giữ hình, hai cạnh dọc liền mạch.

Mẫu giữa lòng nút có độ sáng 84,75/255 so với 53,48/255 của nút thường bằng gỗ. Khi ấn, độ sáng giảm còn 60,65/255 và khung hạ đúng 2 px. Tương phản thấp nhất với chữ kem trong vùng đo là 5,82:1 khi thường, 7,42:1 khi ấn, 4,36:1 khi khóa. Hàng khóa vẫn có vài đốm sáng nhỏ trên mặt xám và là hàng có tương phản thấp nhất.

QA đạt 192×192 RGBA, ba khung 192×64, 46 màu, alpha nhị phân, RGB bằng 0 dưới vùng trong suốt và slice `[40,24,40,24]`. Trạng thái `ready_for_claude_review`, `approved:false`.

## Chỉnh nhẹ ngày 2026-11-26

Lòng khung khóa dùng một màu xám rêu `#52564c`. Đã loại 103 pixel đốm sáng. Cả hai khung thường và ấn xuống giữ nguyên từng pixel. Khung viền, đinh, hình dạng và alpha của khung khóa được giữ nguyên. Lòng khóa có độ sáng 84,43/255, thấp hơn điểm tối nhất 192,77/255 của mép sáng phía trên trong đoạn giữa được đo.

| Trạng thái | RGB trung bình nút gỗ | RGB trung bình nút chính | Chênh sáng (0–255) | Tương phản chữ kem thấp nhất |
|---|---|---|---:|---:|
| Thường | 83,81 / 47,27 / 26,09 | 29 / 102 / 78 | +31,24 | 5,82:1 |
| Ấn xuống | 62 / 33 / 17 | 17,12 / 74,34 / 55,22 | +22,79 | 7,42:1 |
| Khóa | 48 / 43 / 37 | 82 / 86 / 76 | +40,80 | 6,38:1 |

Đo các vùng ở giữa, lùi ít nhất 8 px khỏi đường viền và dải tô sáng. Dùng trọng số Rec.709 trên RGB 8 bit để báo chênh sáng và công thức WCAG để tính tương phản với `#f4ecd6`. Brief không quy đổi một bậc sáng sang số nên ghi độ chênh trực tiếp. Cả ba trạng thái đạt ngưỡng tương phản 4,5:1 trong vùng mẫu và dưới hai nhãn thử.

Đã mở kiểm tra `compare.png` ở 1× và 3×, `stretch.png` ở 120/240 px với cạnh 20/12/20/12 px, và `text-test.png` với “Gieo”, “Thu hoạch” trên nút 120×34 px. Atlas cuối 192×192 RGBA, 47 màu, alpha nhị phân và không có chữ. Công thức đổi màu cục bộ được ghi trong `qa.json`.

Trạng thái `ready_for_claude_review`, `approved:false`.
