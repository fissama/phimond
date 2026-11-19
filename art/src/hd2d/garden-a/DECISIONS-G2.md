# Quyết định G2 — 2026-11-17

- Bản sinh mới được giữ dưới tên `raw-g2-NN.png`; bản thử xử lý nằm ở `candidate-g2-NN.png`. Không thay final hoặc trạng thái duyệt trước khi đầy đủ kiểm định.
- Đo độ sáng bằng trọng số RGB 0.2126/0.7152/0.0722 và saturation HSV; baseline tạm dùng toàn bộ pixel đục của atlas garden-b đã duyệt. Vì chưa tách thân, kết quả này chỉ phục vụ phát hiện sớm, không phải nghiệm thu C3.
- Tường 02 lượt 2 có cùng bố cục tường 01 nên bị loại theo luật variant độc lập.
- FX lượt 1 chứa hình chậu nên bị loại; FX chỉ được chứa lớp hiệu ứng độc lập.
- Preview trong `tools/garden_scene` đang là bản nháp dùng asset hiện hành, không phải bằng chứng đạt C5, C7b hoặc C8.


## Ngưỡng/luật Claude công bố 2026-11-17

- C1 pixel-run chấp nhận ±40% quanh median 1.4649: 0.879–2.051.
- C4 seam theo X cho `gd-ledge-mid-*` chấp nhận mean absolute RGB edge difference ≤8.0; tường giữ ≤6.0. Bắt buộc kiểm 3×3, lệch nửa ô, và 4× tối để không thấy seam/magenta.
- D3: không vẽ lại chỉ để sửa magenta; dùng `garden-b/tools/defringe.py`, đo trước/sau và tự xem nền tối.
- Không áp ngưỡng mới nào khác.
