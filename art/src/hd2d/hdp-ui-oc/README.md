# HDP B2–B6 · Vòng 2

52 PNG riêng ở cỡ logic ×3. Mở [bảng duyệt](review/contact.png), [icon](review/icons.png) và [17 phần tử co giãn ở ba cỡ](review/frames-stretched.png). Cỡ trong ngoặc trên bảng duyệt là cỡ logic.

`tools/draw_ui.py` vẽ 35 phần tử hình học bằng Pillow. `tools/pixel_icons.py` tách nền phẳng, thu nearest, giới hạn bảng màu và chỉnh nét nhỏ cho 17 hình còn lại từ 15 nguồn riêng. Hai cặp `mark-quest-new-*` và `mark-quest-done-*` dùng cùng hình trong mỗi cặp, khung thứ hai dịch lên 1 px logic. Mỗi nguồn có `raw-01.png` và `prompt.md`. Bản vòng trước nằm trong `round1/`.

## Duyệt hình

Đã xem cả hai nền và ba cỡ co giãn. Đã sửa nét dấu chân, cuộn giấy, dấu nhiệm vụ, cổng, dấu cộng và độ phủ của góc rời. `mm-portal` và `mm-npc-shop` khó phân biệt chi tiết nhất ở cỡ logic vì vùng vẽ chỉ còn 6×6. Khe tên của `oc-dialog-frame` rộng 40 px ở cỡ gốc và giãn theo cạnh trên khi dùng 9-slice thông thường. Hình thoi giữa thanh phân cách và tab đang chọn cũng giãn theo cạnh.

Kiểm độ phủ và lề áp dụng cho icon, gồm nút và mũi tên. Khung chân dung và minimap để rỗng theo B3/B5. Kiểm tra khung dựa trên phạm vi có alpha ở bốn cạnh, màu và alpha của lòng. Khung chung có chỉ ngà lùi 2 px, khung chat chỉ có hai vạch dọc. Đường kẻ, thanh cuộn và dòng lựa chọn được kiểm theo trục và chức năng riêng.

## Tạo lại từ gốc repo

```sh
python3 -B art/src/hd2d/hdp-ui-oc/tools/draw_ui.py
python3 -B art/src/hd2d/hdp-ui-oc/tools/pixel_icons.py
python3 -B art/src/hd2d/hdp-ui-oc/tools/review.py
python3 -B art/src/hd2d/hdp-ui-oc/tools/check.py
```

## Tự kiểm §0.8

```text
LỖI 0
```

## Tự kiểm mở rộng vòng 2

```text
hdp-ui-oc 52 asset
LỖI 0
```
