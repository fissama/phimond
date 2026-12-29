# Cân bằng vườn v3: nhịp phiên và kinh tế (Task 12)

Tạo bởi `python3 tools/garden/sim_sessions.py` (chạy lại sau mỗi lần đổi `garden_balance.py`). Báo cáo đầy đủ ở cuối file. **Đây là mô phỏng với giả định**, không phải số đo từ người chơi thật; số kinh tế chưa đối chiếu với P15 (chưa có bản P15 để so).

## Kết luận chính

1. **Cấp vườn chạy trước vàng.** Người ngồi 30 phút liền lên cấp 8 sau 20 phút, nhưng mở tầng 2 (300 vàng) phải tới ngày 3 (kiểu C), ngày 5 (kiểu A), ngày 8 (kiểu B). Cổng "cấp vườn 8" của tầng 2 thực tế không chặn ai; cổng thật là vàng. Tầng 3 (cấp 16, 1.200 vàng) tới ngày 19 đến 28 với người ghé thường xuyên, và người ghé 1 lần/ngày không mở được trong 30 ngày.
2. **Ba phút đầu quá đầy, rồi thưa.** Trong phiên đầu có 7 lần mở hạt mới trong 20 phút, nhưng 5 lần dồn vào 4 phút đầu (Rau Má, Mộc Nhĩ, Khoai Lang, Cúc Hoa, Tía Tô) rồi mới tới giây 525 và 915. Nguyên nhân: `level_exp` các cấp đầu rất nhỏ (2, 9, 20, 37, ...) và đơn hàng cho EXP lớn so với đó. Đường hứng thú lặp theo chu kỳ khoảng 4 phút (gieo, chờ, thu, giao đơn), đỉnh sau không cao hơn đỉnh trước.
3. **Không có quãng chờ dài khi đang online.** Quãng chờ dài nhất giữa hai lần chạm trong 20 phút đầu chỉ 48 giây (một chạm = 3 giây), 24 giây nếu chạm chậm (24 giây/lần). Điểm hứng thú ≥ 6 đầu tiên ở giây 45, nhờ cây đầu chín sau 45 giây.
4. **Đơn hàng khó với người ghé ít.** Tỉ lệ đơn giao xong: khoảng 46% (3 lần/ngày), 30% (1 lần/ngày), 59% (ngồi 30 phút). Đơn đòi cây trong 6 cây mở gần nhất nên người ghé ít không kịp chuẩn bị đúng loại.
5. **Đổi số lần thu của đơn thành [2,3,4] làm tỉ lệ giao xong giảm** khoảng 4 đến 7 điểm so với [2,2,3] (bảng dưới), vì đơn to hơn; đổi lại ba đơn đầu game không còn giống nhau về số lượng.
6. **Kết quả rất nhạy với tốc độ chạm.** Giả định mỗi chạm 3 giây. Nếu 24 giây (mức mô phỏng cũ trong `garden_balance.py`, 150 chạm/giờ) thì mở tầng 2 chậm hơn nhiều (ngày 10 đến 25 thay vì 3 đến 8) và vàng/giờ giảm còn khoảng một phần ba.

### So với [2,2,3] (cùng mô phỏng, chỉ đổi số lần thu của đơn)

| Kiểu | Cấp vườn ngày 1 / 3 / 7 / 14 / cuối | Mở tầng 2 / 3 / 4 (ngày) | Đơn giao xong | Vàng thu về / giờ chơi (đã trừ hạt) | Đã chi mở tầng |
|---|---|---|---|---|---|
| A. 3 lần/ngày × 5 phút | 8 / 11 / 16 / 19 / 24 | 5 / 28 / - | 50% | 214 | 1,500 |
| B. 1 lần/ngày × 10 phút | 6 / 9 / 13 / 16 / 20 | 8 / - / - | 35% | 191 | 300 |
| C. ngồi 30 phút liền | 9 / 14 / 18 / 23 / 29 | 3 / 18 / - | 66% | 161 | 1,500 |

### Chạm 24 giây thay vì 3 giây

| Kiểu | Cấp vườn ngày 1 / 3 / 7 / 14 / cuối | Mở tầng 2 / 3 / 4 (ngày) | Đơn giao xong | Vàng thu về / giờ chơi (đã trừ hạt) | Đã chi mở tầng |
|---|---|---|---|---|---|
| A. 3 lần/ngày × 5 phút | 5 / 7 / 9 / 12 / 16 | 17 / - / - | 26% | 57 | 300 |
| B. 1 lần/ngày × 10 phút | 4 / 6 / 8 / 10 / 14 | 25 / - / - | 19% | 54 | 300 |
| C. ngồi 30 phút liền | 6 / 9 / 12 / 16 / 23 | 10 / - / - | 50% | 59 | 300 |

## Phương án để owner chọn (chưa áp dụng, mọi số đều là đề xuất)

| Việc | Phương án | Được | Mất |
|---|---|---|---|
| Ba phút đầu dồn quá nhiều mở hạt | **a.** Nhân đôi `level_exp` cấp 2 đến 8 | Mở hạt rải đều hơn qua 20 phút, cấp 8 chậm hơn | Phiên đầu bớt "bùng nổ", người chơi chờ lâu hơn để thấy hạt mới |
| | **b.** Giữ `level_exp`, giảm EXP đơn hàng khi cấp vườn < 8 | Chỉ làm chậm giai đoạn đầu | Thêm một luật đặc biệt vào đơn hàng |
| | **c.** Giữ nguyên | Phiên đầu rất thưởng | Phút 5 đến 15 thưa, đường hứng thú phẳng |
| Cổng cấp 8 của tầng 2 không chặn ai | **a.** Đổi cổng thành cấp 12 | Cổng có nghĩa | Người giàu vàng sớm vẫn phải chờ cấp |
| | **b.** Giảm giá tầng 2 xuống 200 vàng | Mở tầng 2 ngay ngày 1 đến 2 | Nhanh hơn dự định, tầng 3 vẫn 1.200 |
| | **c.** Giữ nguyên | Tầng 2 là mục tiêu vàng đầu tiên (3 đến 8 ngày) | Cấp 8 vô nghĩa |
| Số lần thu của đơn | **a.** Giữ [2,3,4] | Ba đơn đầu khác nhau | Giao xong ít hơn 4 đến 7 điểm |
| | **b.** Quay lại [2,2,3] | Dễ giao hơn | Ba đơn đầu game đều là Bạc Hà, giống nhau |

## Giới hạn của mô phỏng

- Một chạm = 3 giây (giả định); người chơi luôn làm việc tham lam, không dừng giữa chừng.
- Bỏ qua: chậu hạng cao, sâu bọ, vật phẩm rơi, quest, hạt rơi từ quái, thị trường.
- Biến dị tính theo kỳ vọng nên không có may rủi; chỉ việc chọn đơn là ngẫu nhiên (5 lần chạy, seed cố định).
- Trọng số hứng thú là ước lượng thiết kế, chỉ dùng để so sánh nhịp, không đo cảm xúc thật.
- Chưa có mô phỏng cho nhiều người chơi (thăm vườn, trộm, quà): thuộc Giai đoạn 4.

---

# Mô phỏng nhịp phiên và kinh tế vườn (30 ngày, một chạm = 3.0 giây)

Số lấy từ `data/garden/*.json` hiện tại. Bảng tóm tắt là trung bình 5 lần chạy với bộ đơn ngẫu nhiên khác nhau. Giả định và giới hạn: xem đầu `tools/garden/sim_sessions.py`.

## Tóm tắt từng kiểu người chơi

| Kiểu | Cấp vườn ngày 1 / 3 / 7 / 14 / cuối | Mở tầng 2 / 3 / 4 (ngày) | Đơn giao xong | Vàng thu về / giờ chơi (đã trừ hạt) | Đã chi mở tầng |
|---|---|---|---|---|---|
| A. 3 lần/ngày × 5 phút | 7 / 12 / 15 / 19 / 25 | 5 / 28 / - | 46% | 211 | 1,500 |
| B. 1 lần/ngày × 10 phút | 7 / 9 / 13 / 16 / 20 | 8 / - / - | 30% | 185 | 300 |
| C. ngồi 30 phút liền | 9 / 14 / 19 / 23 / 29 | 3 / 19 / - | 59% | 155 | 1,500 |

## 20 phút đầu của phiên đầu tiên (kiểu C)

- Số lần chạm trong 20 phút đầu: 213.
- Quãng chờ dài nhất giữa hai lần chạm: **48 giây** (bắt đầu ở giây 1038). Năm quãng dài nhất: 48s@1038, 48s@801, 48s@564, 42s@957, 42s@720.

### Beat list và đường hứng thú

| Giây | Khoảnh khắc | Điểm (trọng số thiết kế) |
|---|---|---|
| 0 | vào vườn | 3 |
| 0 | gieo Bạc Hà | 4 |
| 3 | gieo Bạc Hà | 4 |
| 6 | gieo Bạc Hà | 4 |
| 7 | nảy mầm | 5 |
| 9 | gieo Bạc Hà | 4 |
| 12 | gieo Bạc Hà | 4 |
| 15 | gieo Bạc Hà | 4 |
| 18 | gieo Bạc Hà | 4 |
| 21 | gieo Bạc Hà | 4 |
| 24 | gieo Bạc Hà | 4 |
| 27 | gieo Bạc Hà | 4 |
| 30 | nảy mầm | 5 |
| 33 | nảy mầm | 5 |
| 36 | nảy mầm | 5 |
| 39 | nảy mầm | 5 |
| 42 | nảy mầm | 5 |
| 45 | thu Bạc Hà | 7 |
| 45 | Vườn lên cấp 2 | 8 |
| 45 | chín | 6 |
| 45 | mở hạt Rau Má | 9 |
| 183 | thu Bạc Hà | 7 |
| 183 | Vườn lên cấp 3 | 8 |
| 183 | chín | 6 |
| 183 | mở hạt Mộc Nhĩ | 9 |
| 186 | thu Bạc Hà | 7 |
| 186 | chín | 6 |
| 189 | thu Bạc Hà | 7 |
| 189 | chín | 6 |
| 192 | thu Bạc Hà | 7 |
| 192 | chín | 6 |
| 195 | thu Bạc Hà | 7 |
| 195 | Vườn lên cấp 4 | 8 |
| 195 | chín | 6 |
| 195 | mở hạt Khoai Lang | 9 |
| 198 | thu Bạc Hà | 7 |
| 198 | chín | 6 |
| 201 | thu Bạc Hà | 7 |
| 201 | chín | 6 |
| 204 | thu Bạc Hà | 7 |
| 204 | chín | 6 |
| 207 | thu Bạc Hà | 7 |
| 207 | chín | 6 |
| 210 | Vườn lên cấp 5 | 8 |
| 210 | giao đơn 1 | 8 |
| 210 | mở hạt Cúc Hoa | 9 |
| 213 | giao đơn 2 | 8 |
| 216 | Vườn lên cấp 6 | 8 |
| 216 | giao đơn 3 | 8 |
| 216 | mở hạt Tía Tô | 9 |
| 228 | chín | 6 |
| 282 | thu Bạc Hà | 7 |
| 429 | thu Mộc Nhĩ | 7 |
| 429 | chín | 6 |
| 432 | thu Mộc Nhĩ | 7 |
| 432 | chín | 6 |
| 435 | thu Mộc Nhĩ | 7 |
| 435 | chín | 6 |
| 438 | thu Mộc Nhĩ | 7 |
| 438 | chín | 6 |
| 441 | thu Mộc Nhĩ | 7 |
| 441 | chín | 6 |
| 444 | thu Mộc Nhĩ | 7 |
| 444 | chín | 6 |
| 447 | thu Mộc Nhĩ | 7 |
| 447 | chín | 6 |
| 450 | thu Mộc Nhĩ | 7 |
| 450 | chín | 6 |
| 453 | thu Mộc Nhĩ | 7 |
| 453 | chín | 6 |
| 495 | chín | 6 |
| 525 | thu Mộc Nhĩ | 7 |
| 525 | Vườn lên cấp 7 | 8 |
| 525 | mở hạt Cà Chua | 9 |
| 666 | thu Mộc Nhĩ | 7 |
| 666 | chín | 6 |
| 669 | thu Mộc Nhĩ | 7 |
| 669 | chín | 6 |
| 672 | thu Mộc Nhĩ | 7 |
| 672 | chín | 6 |
| 675 | thu Mộc Nhĩ | 7 |
| 675 | chín | 6 |
| 678 | thu Mộc Nhĩ | 7 |
| 678 | chín | 6 |
| 681 | thu Mộc Nhĩ | 7 |
| 681 | chín | 6 |
| 684 | thu Mộc Nhĩ | 7 |
| 684 | chín | 6 |
| 687 | thu Mộc Nhĩ | 7 |
| 687 | chín | 6 |
| 690 | thu Mộc Nhĩ | 7 |
| 690 | chín | 6 |
| 738 | chín | 6 |
| 762 | thu Mộc Nhĩ | 7 |
| 903 | thu Mộc Nhĩ | 7 |
| 903 | chín | 6 |
| 906 | thu Mộc Nhĩ | 7 |
| 906 | chín | 6 |
| 909 | thu Mộc Nhĩ | 7 |
| 909 | chín | 6 |
| 912 | thu Mộc Nhĩ | 7 |
| 912 | chín | 6 |
| 915 | thu Mộc Nhĩ | 7 |
| 915 | Vườn lên cấp 8 | 8 |
| 915 | chín | 6 |
| 915 | mở hạt Củ Mài | 9 |
| 918 | thu Mộc Nhĩ | 7 |
| 918 | chín | 6 |
| 921 | thu Mộc Nhĩ | 7 |
| 921 | chín | 6 |
| 924 | thu Mộc Nhĩ | 7 |
| 924 | chín | 6 |
| 927 | thu Mộc Nhĩ | 7 |
| 927 | chín | 6 |
| 975 | chín | 6 |
| 999 | thu Mộc Nhĩ | 7 |
| 1140 | thu Mộc Nhĩ | 7 |
| 1140 | chín | 6 |
| 1143 | thu Mộc Nhĩ | 7 |
| 1143 | chín | 6 |
| 1146 | thu Mộc Nhĩ | 7 |
| 1146 | chín | 6 |
| 1149 | thu Mộc Nhĩ | 7 |
| 1149 | chín | 6 |
| 1152 | thu Mộc Nhĩ | 7 |
| 1152 | chín | 6 |
| 1155 | thu Mộc Nhĩ | 7 |
| 1155 | chín | 6 |
| 1158 | thu Mộc Nhĩ | 7 |
| 1158 | chín | 6 |
| 1161 | thu Mộc Nhĩ | 7 |
| 1161 | chín | 6 |
| 1164 | thu Mộc Nhĩ | 7 |
| 1164 | chín | 6 |

Đường cong theo phút (điểm cao nhất trong phút):

```
phút  0 #########  9
phút  1 #####      5
phút  2 ###        3
phút  3 #########  9
phút  4 #######    7
phút  5 #####      5
phút  6 ###        3
phút  7 #######    7
phút  8 #########  9
phút  9 #####      5
phút 10 ###        3
phút 11 #######    7
phút 12 #######    7
phút 13 #####      5
phút 14 ###        3
phút 15 #########  9
phút 16 #######    7
phút 17 #####      5
phút 18 ###        3
phút 19 #######    7
```

- Điểm ≥ 6 đầu tiên ở giây 45 (mục tiêu: trước 120 giây): ĐẠT.
- Đỉnh (chuỗi phút liền có điểm ≥ 7): 6, ở phút 0 (cao 9), 3 (cao 9), 7 (cao 9), 11 (cao 7), 15 (cao 9), 19 (cao 7).
- Có điểm giảm tải (≤ 4) giữa hai đỉnh liên tiếp: CÓ. Đỉnh sau cao hơn đỉnh trước: KHÔNG.
- Lần mở hạt mới trong 20 phút (giây: hạt): 45: Rau Má, 183: Mộc Nhĩ, 195: Khoai Lang, 210: Cúc Hoa, 216: Tía Tô, 525: Cà Chua, 915: Củ Mài.
- Cấp vườn sau 20 phút: 8.

## Theo ngày (cấp vườn, tầng, vàng, đơn đã giao/đã ra)

- **A. 3 lần/ngày × 5 phút**: n1: Lv7 T1 146◈ 3/3 | n2: Lv10 T1 195◈ 6/6 | n3: Lv12 T1 222◈ 7/9 | n5: Lv14 T1 301◈ 11/15 | n7: Lv15 T2 99◈ 15/21 | n10: Lv17 T2 217◈ 20/30 | n14: Lv20 T2 430◈ 28/42 | n21: Lv22 T2 820◈ 37/63 | n30: Lv25 T3 74◈ 49/90
- **B. 1 lần/ngày × 10 phút**: n1: Lv7 T1 123◈ 3/3 | n2: Lv8 T1 141◈ 3/6 | n3: Lv9 T1 167◈ 5/9 | n5: Lv12 T1 242◈ 8/15 | n7: Lv13 T1 291◈ 11/21 | n10: Lv14 T2 84◈ 14/30 | n14: Lv16 T2 221◈ 18/42 | n21: Lv19 T2 433◈ 25/63 | n30: Lv21 T2 713◈ 31/90
- **C. ngồi 30 phút liền**: n1: Lv9 T1 219◈ 3/3 | n2: Lv12 T1 327◈ 6/6 | n3: Lv14 T2 123◈ 9/9 | n5: Lv17 T2 263◈ 14/15 | n7: Lv19 T2 390◈ 17/21 | n10: Lv20 T2 645◈ 22/30 | n14: Lv23 T2 942◈ 29/42 | n21: Lv26 T3 173◈ 37/63 | n30: Lv29 T3 834◈ 51/90

