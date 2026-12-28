# Căn Mạch Linh Viên — đề bài art lô `garden-h` (gửi Codex): đồ trang trí cho cảnh vườn

> Vì sao: người chơi khó tính chê "nửa dưới cảnh trống, không có gì để nhìn". Ảnh hiện tại: [refs/scene-pc-before.png](refs/scene-pc-before.png). Phần trống là khối đất rễ tối dưới các tầng và gờ tầng nông.
> **9 asset**, vẽ **hết trong một lượt**. Luật chung như [ART-BRIEF-v3.md](ART-BRIEF-v3.md): pixel art cùng phong cách lô `garden-a..g`, nền trong suốt, **alpha nhị phân**, không chữ/số/logo, đúng px tuyệt đối, ánh sáng trên-trái, palette ≤ 48 màu mỗi ảnh, viền tối theo sắc vật.
> Bối cảnh: [LORE.md](LORE.md) mục 1 và 2: vườn là nhánh Linh Mạch dưới giếng; **nhân vật không bao giờ xuống đây**, chỉ thả xô dây từ miệng giếng. Đồ vật dưới sâu phải trông như thứ **bị bỏ lại hoặc mọc tự nhiên**, không có người, không có xương, không có hình dáng đáng sợ.
> Giao nộp: `art/src/hd2d/garden-h/<id>/final.png` + `preview.png` + `qa.json` + `review.md`, mục trong `garden-h/manifest.json` với `approved: false`, `status: ready_for_claude_review`, thêm `contact-sheet.png`. **Không tự duyệt, không chạy installer, không sửa lô a–g.**

Độ chi tiết: **thấp tới vừa, phẳng, ít nhiễu** để không tranh mắt với chậu cây và chữ của game. Vật nào cũng phải đọc ra hình trong một cái nhìn ở kích thước thật (game thu nhỏ khoảng 0.4 tới 0.75 lần).

## A. Đồ ở gờ tầng nông (đặt cạnh trụ, sau hàng chậu)

| id | px | Nội dung |
|---|---|---|
| `gd-prop-shallow-mushrooms` | 160×112 | Cụm 3 cây nấm phát sáng dịu (be cam), một to hai nhỏ, mọc từ khe rễ trên gờ. Có vài đốm sáng nhỏ trên mũ. |
| `gd-prop-shallow-tools` | 128×128 | Đồ làm vườn dựa vào tường: một cái cuốc nhỏ cán gỗ, một gáo gỗ, một rổ tre nhỏ, dây rễ quấn hờ. Không có người. |
| `gd-prop-shallow-dew` | 96×176 | Sợi rễ mảnh thòng từ trên xuống, ba giọt sương sáng treo ở ba độ cao khác nhau (mỗi giọt ≥ 6 px, có điểm sáng trắng). |

## B. Khối đất rễ tối bên dưới (chỗ đang trống nhất)

| id | px | Nội dung |
|---|---|---|
| `gd-vein-glow` | 512×96, **lặp liền theo chiều ngang** (cạnh trái khớp cạnh phải) | Một sợi Linh Mạch xanh lục ngọc chảy ngoằn ngoèo trong khe rễ và đất, sáng nhẹ, nhánh con tách ra rồi hút lại. Phần còn lại trong suốt. Game sẽ tự làm nhấp nháy bằng canvas nên **vẽ tĩnh**. |
| `gd-prop-deep-bucket` | 128×128 | Một cái xô gỗ cũ bị rễ nuốt một nửa, đoạn dây thừng đứt buông xuống. Gợi ý "có thứ từng được thả xuống". |
| `gd-prop-deep-lantern` | 96×128 | Đèn dầu cũ tắt, nằm nghiêng trong đất, kính nứt, rễ mảnh luồn qua. |
| `gd-prop-deep-crystal` | 128×144 | Cụm tinh thể xanh lam mọc từ rễ, 3 mũi nhọn, một mặt sáng. Hợp họ Tinh thể của vườn. |
| `gd-prop-deep-chest` | 160×96 | Góc một chiếc rương gỗ đồng gần như chôn trong đất, nắp hé, **ánh vàng nhạt lọt ra khe nắp** (không thấy bên trong). Để người chơi tò mò. |

## C. Sinh vật nền

| id | px | Nội dung |
|---|---|---|
| `gd-firefly` | 64×16, **4 khung ngang (16×16)** | Đom đóm linh khí: một chấm sáng vàng lục 3–4 px ở giữa, quầng 1–2 tông. Bốn khung nhấp nháy mượt, **khung 4 nối liền khung 1**. Không vẽ cánh chi tiết. |

---

## Prompt copy gửi Codex

```
Đọc docs/garden/ART-BRIEF-v3h.md (lô garden-h) và vẽ đủ 9 asset trong MỘT lượt.

Mục tiêu: lấp phần trống của cảnh vườn (xem docs/garden/refs/scene-pc-before.png) bằng đồ trang trí đúng thế giới: vườn là nhánh Linh Mạch dưới giếng, nhân vật không xuống đây. Đồ dưới sâu là thứ bị bỏ lại hoặc mọc tự nhiên. Không người, không xương, không hình đáng sợ, không chữ.

Ảnh tham chiếu cần đính kèm khi vẽ (cùng phong cách, cùng độ chi tiết, ĐỪNG vẽ đậm hơn): 
- apps/client/public/hd2d/garden/gd-decor-07.png và gd-decor-08.png (đồ trang trí đã có)
- apps/client/public/hd2d/garden/gd-wall-soil-01.png, gd-wall-deep-01.png (nền đất/rễ phía sau)
- apps/client/public/hd2d/garden/gd-lantern-lit.png (kiểu đèn)
- apps/client/public/hd2d/garden/gd-tier-lock-cover.png, gd-lock-roots.png (khối rễ che tầng khoá)
- docs/garden/refs/scene-pc-before.png (cảnh hiện tại, chỗ cần lấp)

Luật: pixel art, nền trong suốt, alpha NHỊ PHÂN, <= 48 màu mỗi ảnh, viền tối 1 px theo sắc vật, sáng trên-trái, đúng px từng asset trong ART-BRIEF-v3h.md. Chi tiết THẤP tới vừa, mảng màu phẳng, ít nhiễu, để không tranh mắt với chậu cây. Mỗi vật phải đọc ra hình ở kích thước 0.4x (nhìn thu nhỏ vẫn biết là gì).

Riêng:
- gd-vein-glow 512x96 phải lặp liền theo chiều ngang: cột px ngoài cùng trái và phải khớp nhau (tự kiểm bằng cách ghép 2 bản cạnh nhau, đưa vào preview).
- gd-firefly 4 khung 16x16, khung 4 nối liền khung 1, chấm sáng >= 3 px.
- gd-prop-deep-chest: ánh vàng chỉ lọt ra khe nắp, không thấy bên trong rương.

Giao nộp: art/src/hd2d/garden-h/<id>/{final.png,preview.png,qa.json,review.md} + manifest.json (approved:false, status:ready_for_claude_review) + contact-sheet.png cho cả lô, và một preview-scene.png đặt thử các vật lên ảnh scene-pc-before.png. KHÔNG tự duyệt, KHÔNG chạy installer, KHÔNG sửa các lô garden-a..g.
```
