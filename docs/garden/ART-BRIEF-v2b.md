# Căn Mạch Linh Viên — đề bài art cuối (gửi Codex)

> Đây là lượt vẽ cuối cho vườn: **(A) vẽ lại 2 dải chuyển vùng** của lô `garden-e`, **(B) kit khung giao diện riêng
> của vườn** (lô mới `garden-f`). Sau lượt này vườn không cần thêm art (trừ khi có tính năng mới).
> Luật chung giống [ART-BRIEF-v2.md](ART-BRIEF-v2.md): pixel art cùng phong cách lô `garden-a..e`, nền trong suốt,
> **alpha nhị phân** (không pixel bán trong suốt), không chữ/số/logo trong ảnh, đúng px tuyệt đối, ánh sáng trên-trái.
> Giao nộp: `<lô>/<id>/final.png` + `preview.png` + mục trong `<lô>/manifest.json` với `approved: false`,
> `status: ready_for_claude_review`. **Không tự duyệt, không chạy installer, không sửa lô a–d và 10 asset đã duyệt của e.**

## A. Vẽ lại 2 dải chuyển vùng (lô `art/src/hd2d/garden-e/`)

Đọc `claude_review` của 2 asset này trong `garden-e/manifest.json`. Lỗi: ảnh gần như đục toàn phần, mép dưới là đường
thẳng, nên khi lát 4 ô ngang dưới bệ tầng thì thành một vạch kẻ cắt ngang màn hình.

| id | px | Giữ nguyên | Sửa |
|---|---|---|---|
| `gd-band-shallow-deep` | 512×128, lát ngang liền | Nội dung giữa: đất nâu (trên) → đá rêu xanh (dưới), rễ to chạy ngang, mạch đá | Mép dưới 24–32 px **răng cưa không đều** bằng alpha nhị phân: rễ con thòng xuống, đá vụn, cục đất rơi lơ lửng; không đoạn thẳng nào dài quá 24 px. Mép trên 12–16 px răng cưa nhẹ. Đục toàn ảnh khoảng 70–80%. |
| `gd-band-deep-abyss` | 512×128, lát ngang liền | Đá rêu (trên) → đá lam tím có mạch linh khí phát sáng mảnh (dưới) | Như trên; mép dưới dùng thạch nhũ nhỏ thòng xuống, đá vụn, đốm linh khí lơ lửng. |

- Phần răng cưa ở mép trái phải khớp với mép phải (lát liền cả phần răng cưa).
- `preview.png`: lát 4 ô (2048×128) đặt trên nền `garden-a/gd-wall-soil-01` (dải nông→sâu) hoặc
  `garden-d/gd-wall-deep-01` (dải sâu→vực), phóng 1×, để thấy không còn vạch kẻ.
- Cập nhật mục cũ trong manifest (giữ id, đổi `status`, xóa `claude_review` cũ không cần thiết — Claude sẽ ghi lại).

## B. Kit khung giao diện vườn (lô mới `art/src/hd2d/garden-f/`)

Chất liệu chung: **gỗ sẫm + rễ cây quấn + đinh/viền đồng**, góc có mấu rễ hoặc lá nhỏ, giống biển tầng và bảng treo đã
duyệt (`garden-e/gd-tier-plaque-v2-shallow`, `garden-e/gd-lock-board`). Lòng khung **tối, phẳng, ít chi tiết** để chữ màu
kem (#f4ecd6) đọc rõ. Ảnh 9-slice: 4 góc giữ nguyên, 4 cạnh và lòng giữa **kéo giãn được** (cạnh là hoa văn lặp
đều hoặc trơn, không có chi tiết nằm giữa cạnh). Ghi `slice: [trái, trên, phải, dưới]` (px) vào manifest cho mọi ảnh 9-slice.

| id | px | Kiểu | slice | Dùng cho | Ghi chú |
|---|---|---|---|---|---|
| `gd-ui-sheet` | 192×192 | 9-slice | [56,56,56,56] | Khung bảng lớn: Túi hạt, Kho, Sách, Đơn hàng, Mở tầng | Hiển thị cạnh ~26 px. Góc trên trái/phải có mấu rễ to; lòng gỗ sẫm gần đen nâu. |
| `gd-ui-sheet-title` | 384×64 | 3-slice ngang | [96,0,96,0] | Dải tiêu đề đặt trên mép bảng lớn | Thanh gỗ ngang, hai đầu cuộn rễ/lá; lòng phẳng sáng hơn khung một bậc (chữ tối hoặc sáng đều đọc được). |
| `gd-ui-panel` | 128×128 | 9-slice | [40,40,40,40] | Bảng nhỏ khi chạm một chậu (tiến độ, nâng/đổi chậu) | Như `gd-ui-sheet` nhưng mảnh hơn, ít rễ. |
| `gd-ui-card` | 128×128 | 9-slice | [32,32,32,32] | Thẻ hạt, dòng kho, dòng đơn hàng, thẻ sách | Tấm ván gỗ sáng hơn lòng bảng 2 bậc, viền đồng mảnh. |
| `gd-ui-card-ready` | 128×128 | 9-slice | [32,32,32,32] | Thẻ/đơn đủ điều kiện (giao được, mua được) | Như `gd-ui-card` + viền vàng kim và 2–4 đốm sáng ở góc. |
| `gd-ui-card-locked` | 128×128 | 9-slice | [32,32,32,32] | Hạt chưa mở, cây chưa thu trong sách | Đá xám xỉn, rễ khô; không màu ấm. |
| `gd-ui-btn` | 192×64 | 9-slice | [40,24,40,24] | Nút thường (Mua, Bán, Đổi chậu…) | Thanh gỗ có đinh hai đầu. **3 khung xếp dọc → ảnh 192×192**: thường / ấn xuống (lún 2 px, tối hơn) / khóa (xám, mất màu). |
| `gd-ui-btn-primary` | 192×64 | 9-slice | [40,24,40,24] | Nút chính (Gieo, Giao, Thu hoạch, Mở tầng) | Ngọc bích xanh lá/lá cây bọc khung đồng. **3 khung dọc → 192×192** như trên. |
| `gd-ui-side` | 96×96 | sprite | — | Nền nút cạnh phải (Túi hạt, Chăm vườn, Đơn hàng, Kho, Sách, Mở tầng) | Ô gỗ vuông bo góc, mấu rễ một góc. **3 khung ngang → 288×96**: thường / đang mở (sáng, viền đồng sáng) / có việc (viền vàng kim + đốm sáng). Lòng trống để đặt icon 34 px + chữ 10–12 px. |
| `gd-ui-topbar` | 384×80 | 9-slice | [96,40,96,40] | Biển tên vườn trên cùng ("Căn Mạch Linh Viên · Tầng N · vùng") và ô cấp vườn | Biển gỗ ngang, hai đầu có rễ quấn; lòng tối. |
| `gd-ui-xpbar` | 256×32 | 9-slice | [24,16,24,16] | Khung thanh EXP vườn | Rãnh gỗ khoét, lòng **trong suốt** (game vẽ phần đầy bên dưới). |
| `gd-ui-xpbar-fill` | 16×16 | tile ngang | — | Phần đầy thanh EXP | Nhựa cây xanh-vàng phát sáng nhẹ, lát ngang liền. |
| `gd-ui-hint` | 256×56 | 9-slice | [28,28,28,28] | Dòng gợi ý nổi | Dải giấy dó/lá chuối khô viền dây leo, lòng tối vừa. |
| `gd-ui-badge` | 32×32 | sprite | — | Số đếm trên nút (việc đang chờ, đơn đủ hàng) | Hạt đỏ cam bóng; lòng trống cho số trắng 11 px. |
| `gd-ui-close` | 48×48 | sprite | — | Nút đóng bảng | Chữ X bằng 2 cành gỗ buộc dây, lá nhỏ; **2 khung ngang → 96×48**: thường / ấn. |

`preview.png` cho kit: một ảnh 1280×720 dựng giả màn vườn (dùng ảnh chụp hoặc tường `garden-a`) với 1 bảng lớn có tiêu
đề, 3 thẻ (thường/ready/locked), 2 hàng nút (thường + chính, đủ 3 trạng thái), cột 6 nút cạnh (đủ 3 trạng thái),
biển trên cùng + thanh EXP đang đầy 60%, dòng gợi ý, huy hiệu số, nút đóng — kéo giãn đúng 9-slice ở kích thước
hiển thị thật (cạnh bảng lớn ~26 px, thẻ ~16 px, nút ~20 px) để thấy góc không méo, cạnh không lộ vết lặp.

## Kiểm trước khi nộp (cả A và B)

- Đúng px; alpha nhị phân; palette ≤ 48 màu mỗi ảnh; không chữ/số.
- 9-slice: góc nằm trọn trong vùng slice; cạnh kéo giãn 4× không lộ chi tiết bị kéo méo.
- Ảnh nhiều khung: các khung cùng kích thước, khối chính lệch ≤ 2 px giữa các trạng thái (trừ "ấn xuống" lún 2 px).
- Ghi `qa.json` + `review.md` cho từng asset như lô `garden-e`, và một `contact-sheet.png` cho mỗi lô.
