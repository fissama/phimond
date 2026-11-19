# Palette G2 — 2026-11-17, kiểm tra 2026-11-18

23 màu trích trực tiếp từ atlas garden-b đã duyệt. Không màu nào được vẽ bằng tay. Asset nền mới dùng lượng màu 38–48 tùy vật thể; màu trong suốt có RGB=0.

## Màu viền đã quan sát

#2E0002 #450F02

## Đất, gỗ và đá

#36251E #18130E #362E2C #3A2423 #211C14 #332C23 #2A211B #41322D #31271B #534A49 #2F1E1E #1C1513 #513B37 #32251F #181414 #150C0C #12120E #1C1811 #242214 #33221F #281C18

## Quy tắc

- Nguồn sáng ấm từ trên giữa; bóng cảnh lệch xuống phải 2–3 px.
- Baseline thân đã tách foreground từ atlas đã duyệt: median luma 133.4766, median HSV saturation 0.6696. Ngưỡng A0 tương ứng: luma nền ≤86.7598; saturation ≤0.4687.
- Tường G2 đo trên final: wall-01 luma/sat 67.19/0.2692; wall-02 36.61/0.3674; wall-03 44.74/0.3096. Cả ba đạt A0 và C3 của tường. Bệ-mid-01/02 luma 75.1/83.8, tương ứng thấp hơn baseline cây 43.7%/37.2%.
- Đèn lồng là điểm sáng ấm có chủ ý: unlit luma/sat 87.4/0.513; lit 95.1/0.561. Chúng nằm ngoài ngưỡng độ sáng/saturation của lớp tường; ngưỡng C3 chỉ áp tường. Không dùng các số này để khẳng định mọi asset nền đã qua C1–C6.
- Viền tham chiếu đã quan sát từ cây/chậu: `#2E0002`, `#450F02`; dùng làm màu viền tối trong family nâu-đỏ. Các bệ-mid và đèn lồng mới đã nhìn 4× nền tối.
- Palette và đo tường/bệ/đèn được ghi để làm cơ sở cho scene color grade; C1–C8 tổng thể vẫn chưa chạy đủ và chưa nghiệm thu.
