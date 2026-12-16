# HDP B1 · Vòng 2

16 texture riêng, 128 px/đơn vị. Mỗi thư mục có ảnh nguồn, prompt, PNG thành phẩm và bản lặp 2×2. Mở [bảng duyệt](review/contact.png), [tổng hợp 2×2](seam-check.png) hoặc [16 bản lặp 3×2](review/). Bản vòng trước nằm trong `round1/`.

`tools/draw_tiles.py` tìm chu kỳ vật liệu, dịch nửa chu kỳ và ghép lại vùng giao theo đường có sai khác màu thấp nhất. Mặt bậc và hai mái lặp theo cả X và Y. Các mặt đứng và dải mép lặp theo X. Hai hàng trong ảnh duyệt của mặt đứng cho thấy hai lần đặt từ đỉnh tới chân vách.

## Duyệt hình

Đã xem từng bản lặp 3×2, chỉnh vữa sát mép, sắc rêu, kích thước đá lát và chân bờ đất. `earth-bank-face` có cụm rễ dễ nhận ra khi lặp dài. `cliff-forest-face-tall` có khe dương xỉ nổi bật, dễ thấy chu kỳ trên vách rộng.

Các số bên dưới là sai khác RGBA trung bình tại mối nối / giữa hai cột hoặc hàng trung tâm. Script kiểm thêm trung bình các cặp liền kề trong nửa giữa ảnh và độ sáng bốn dải biên rộng 4 px trên phần có hình.

## Tạo lại từ gốc repo

```sh
python3 -B art/src/hd2d/hdp-diorama/tools/draw_tiles.py
python3 -B art/src/hd2d/hdp-ui-oc/tools/review.py
python3 -B art/src/hd2d/hdp-ui-oc/tools/check.py
```

## Tự kiểm §0.8

```text
LỖI 0
```

## Tự kiểm mở rộng vòng 2

```text
cliff-forest-face x 3.94/4.59
cliff-forest-face-tall x 4.84/9.62
cliff-forest-face-deep x 2.17/8.45
cliff-forest-ledge x 2.79/4.83
earth-bank-face x 0.39/1.04
forest-step-face x 0.29/3.09
forest-step-top x 0.58/5.17 y 1.02/6.00
city-wall-stone-face x 1.08/7.36
city-wall-plaster-face x 2.87/12.17
city-plinth-face x 0.65/1.29
city-wall-cap x 0.23/0.39
city-roof-tiles x 1.06/4.98 y 0.93/17.90
city-roof-tiles-slate x 1.19/1.74 y 1.54/21.72
city-roof-ridge x 0.12/4.13
city-step-face x 0.41/0.50
city-step-top x 1.14/9.02 y 1.46/8.81
hdp-diorama 16 asset
LỖI 0
```
