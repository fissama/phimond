# Căn Mạch Linh Viên — đề bài art lô `garden-g` (gửi Codex)

> Lượt vẽ cuối cho đợt refactor vườn v3 ([PLAN-v3.md](PLAN-v3.md)). **18 asset**, vẽ **hết trong một lượt**, không chia đợt.
> Luật chung giống [ART-BRIEF-v2b.md](ART-BRIEF-v2b.md): pixel art cùng phong cách lô `garden-a..f`, nền trong suốt, **alpha nhị phân**, không chữ/số/logo trong ảnh, đúng px tuyệt đối, ánh sáng trên-trái, palette ≤ 48 màu mỗi ảnh.
> Bối cảnh thế giới: đọc [LORE.md](LORE.md) mục 1 và 3 (vườn là nhánh Linh Mạch dưới giếng, cây nghe được Mạch, bảng gỗ và giấy là đồ của trang trại).
> Giao nộp: `art/src/hd2d/garden-g/<id>/final.png` + `preview.png` + `qa.json` + `review.md`, và mục trong `garden-g/manifest.json` với `approved: false`, `status: ready_for_claude_review`. Thêm `contact-sheet.png` cho cả lô. **Không tự duyệt, không chạy installer, không sửa lô a–f.**

Chất liệu chung: **gỗ sẫm, rễ cây quấn, đinh và viền đồng, giấy dó/lá chuối khô**, giống kit `garden-f` (`gd-ui-sheet`, `gd-ui-hint`, `gd-tier-plaque-v2-*`). Lòng các tấm bảng **tối và phẳng, ít chi tiết** để game viết chữ kem (#f4ecd6) lên trên. Không vẽ chữ, số, ký hiệu giống chữ.

## A. Bảng đơn treo trong cảnh (dùng cho màn rộng, thay một nút bên)

| id | px | Kiểu | Nội dung |
|---|---|---|---|
| `gd-board-orders` | 288×224 | sprite | Tấm ván gỗ treo bằng hai sợi rễ, ghim **3 mảnh giấy trắng trống** xếp so le, mỗi mảnh bằng một chiếc đinh đồng. Giấy để trống hoàn toàn (game vẽ biểu tượng đơn lên). Một góc ván có lá nhỏ mọc. |
| `gd-board-slip` | 128×80 | sprite 2 khung ngang (64×80 mỗi khung) | Mảnh giấy đơn lẻ: khung 1 thường, khung 2 "đã đủ hàng" với viền vàng kim và 2–3 đốm sáng góc. Cùng kích thước khung và vị trí giấy giữa hai khung. |
| `gd-stamp-done` | 64×48 | sprite | Con dấu "đã giao" **không chữ**: hình dấu lá + vòng tròn đỏ son, nét sơn hơi lem (bằng pixel nhị phân). Đặt chồng lên mảnh giấy. |

## B. Triều Mạch (con nước hàng tuần, mỗi tuần dâng về một họ cây)

| id | px | Kiểu | Nội dung |
|---|---|---|---|
| `gd-tide-plaque` | 256×64 | 9-slice, slice [48,24,48,24] | Tấm biển nhỏ treo ở giếng, rễ quấn hai đầu, thêm một vệt sóng xanh lục ngọc nhạt chạy dọc đáy biển (sóng Mạch). Lòng tối trống để đặt chữ + biểu tượng. |
| `gd-tide-emblem-H` | 32×32 | sprite | Họ **Thảo**: chiếc lá dài có gân sáng |
| `gd-tide-emblem-F` | 32×32 | sprite | Họ **Hoa**: bông hoa năm cánh |
| `gd-tide-emblem-D` | 32×32 | sprite | Họ **Quả**: quả tròn có cuống và một lá |
| `gd-tide-emblem-R` | 32×32 | sprite | Họ **Củ**: củ có rễ râu |
| `gd-tide-emblem-N` | 32×32 | sprite | Họ **Nấm**: cây nấm có chấm trên mũ |
| `gd-tide-emblem-T` | 32×32 | sprite | Họ **Tinh thể**: cụm tinh thể nhọn phát sáng |
| `fx-tide-pot` | 576×96 | sprite 6 khung ngang (96×96) | Gợn sóng linh khí quanh miệng chậu, xanh lục ngọc → trắng, lan ra rồi tan; **khung 1 và 6 gần giống nhau để lặp liền**. Phần giữa trống để thấy cây phía sau. |

Sáu biểu tượng cùng một kiểu nét: viền tối 1 px, đổ khối 2–3 tông, đọc rõ ở 24 px, **không dùng cùng một màu chủ đạo cho hai họ** (Thảo xanh lá, Hoa hồng cam, Quả đỏ, Củ nâu vàng, Nấm tím nhạt, Tinh thể xanh lam).

## C. Bảng gỗ ở giếng (xếp hạng bạn bè theo tuần)

| id | px | Kiểu | Nội dung |
|---|---|---|---|
| `gd-board-ranking` | 224×192 | sprite | Tấm ván đóng cạnh miệng giếng, nghiêng nhẹ, có 5 rãnh ngang khắc chìm để dòng chữ nằm lên, đỉnh có vòng rễ. Lòng tối phẳng. |
| `gd-rank-medal` | 96×32 | sprite 3 khung ngang (32×32) | Ba huy hiệu lá: hạng 1 vàng, hạng 2 bạc, hạng 3 đồng. Không số. |

## D. Biểu tượng xã hội (thăm "nhánh bạn", giúp, tặng)

Cùng kiểu nút `gd-ui-side` (nét viền tối, 2–3 tông, đọc rõ ở 28 px). Mỗi biểu tượng 32×32.

| id | Nội dung |
|---|---|
| `gd-ico-neighbors` | Hai sợi rễ nối vào nhau thành vòng, một chấm sáng ở chỗ nối (nhánh bạn) |
| `gd-ico-visit-water` | Gáo gỗ nghiêng đổ giọt nước (tưới giúp) |
| `gd-ico-visit-pest` | Chiếc kẹp tre kẹp con sâu nhỏ (bắt sâu giúp) |
| `gd-ico-visit-grab` | Bàn tay làm bằng rễ đang nắm một quả nhỏ đang rơi (vớt quả chín quá). **Không** vẽ mặt nạ, túi, hay dáng ăn trộm |
| `gd-ico-gift` | Gói hạt buộc dây với một chiếc lá làm nơ |

## Kiểm trước khi nộp

- Đúng px; alpha nhị phân; palette ≤ 48 màu; không chữ/số.
- 9-slice (`gd-tide-plaque`): góc nằm trọn trong vùng slice, kéo giãn 4× không lộ vết; ghi `slice` vào manifest.
- Ảnh nhiều khung: các khung cùng kích thước, khối chính lệch ≤ 2 px giữa các khung (`fx-tide-pot` lặp liền).
- Mọi icon đọc rõ khi thu nhỏ còn 24 px (ghi ảnh thử vào `review.md`).
- `preview.png` cho từng nhóm A–D: dựng giả cảnh trên nền `garden-a/gd-wall-soil-01`, đặt đúng kích thước hiển thị thật.
- Ghi `qa.json` + `review.md` cho từng asset như lô `garden-f`; `contact-sheet.png` cho cả lô.
