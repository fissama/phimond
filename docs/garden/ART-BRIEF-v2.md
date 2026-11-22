# Căn Mạch Linh Viên — đề bài art vòng 2 (gửi Codex)

> Bối cảnh: vườn ngầm đã chơi được (art vòng 1 = lô `garden-a` → `garden-d`, Claude đã duyệt). Người chơi thử khó tính chê:
> khó nhìn ra cây **chín**, nhầm **sâu** với cây khác, **biển tầng** không đọc được, **tầng khóa** lặp 10 ụ đất,
> trên tầng 1 **trống trơn**, **cổng phong ấn** quá nhỏ, chuyển vùng **gắt**. Lô này sửa những chỗ đó.
>
> Code đã chờ sẵn: chưa có ảnh thì game vẽ tạm bằng canvas; ảnh nào được duyệt thì chạy
> `python3 tools/garden/install_garden_art.py` là game tự dùng (không cần sửa code). Vì vậy **kích thước, lưới khung và
> điểm neo phải đúng y như dưới đây**, lệch là ảnh bị cắt sai.

## Luật chung (áp cho mọi asset)

1. **Phong cách:** pixel art giống hệt lô đã duyệt (`art/src/hd2d/garden-a..d`): viền tối 1 px, đổ bóng 2–3 bậc, ánh sáng
   từ trên-trái, bảng màu ấm (đất nâu/cam, rễ, đèn lồng vàng) ở vùng nông; xanh rêu/xám đá ở vùng sâu; lam tím ở vùng vực.
   Mở `art/src/hd2d/garden-c/bubble-thirsty/final.png` và `garden-d/gd-tier-plaque-blank-shallow/final.png` để so.
2. **Nền trong suốt** (RGBA), không khử răng cưa ra nền (không viền mờ trắng/đen), không bóng đổ ra ngoài khung.
3. **Không vẽ chữ** vào ảnh (game tự viết chữ tiếng Việt lên). Không logo, không số.
4. **Đúng kích thước pixel** ghi trong bảng. Ảnh nhiều khung: khung xếp **ngang từ trái sang phải**, hàng từ trên xuống,
   mỗi khung cùng cỡ ô; nội dung không tràn sang ô bên cạnh.
5. **Đọc được khi nhỏ:** trên điện thoại cảnh vườn chỉ còn **~0,4 lần**. Một bong bóng vẽ 80 px hiện ra ~32 px. Hình phải
   đậm, khối rõ, nhìn hình bóng (silhouette) là hiểu.
6. **Giao nộp:** `art/src/hd2d/garden-e/<id>/final.png` + mục trong `art/src/hd2d/garden-e/manifest.json` (cùng cấu trúc
   manifest `garden-c`: `id`, `category`, `file`, `px`, `cell_px`, `anchor`, `approved: false`, `status`, `notes`), kèm
   `<id>/preview.png` (ghép ảnh trên nền tường vườn thật, phóng 2×) để Claude duyệt. **Codex không tự đặt `approved: true`.**
7. Mỗi asset tự kiểm trước khi nộp: đúng `px`, alpha sạch (pixel nửa trong suốt ≤ 2%), các khung animation khác nhau
   nhưng khối chính không nhảy vị trí quá 2 px, đặt thử lên `gd-wall-*` không lộ viền.

## P0 — làm trước (ảnh hưởng chơi trực tiếp)

| id | px | lưới | Nội dung | Hiển thị trong game |
|---|---|---|---|---|
| `bubble-ripe` | 256×64 | 4 khung 64×64, neo (32,60) | Bong bóng **"đã chín"**: viền vàng kim dày, lòng kem sáng; giữa là **giỏ nhỏ đầy quả** (hoặc liềm + bó lúa). Đuôi nhọn chỉ xuống. 4 khung: nhịp nảy nhẹ + 1–2 đốm sáng lấp lánh chạy quanh viền. | Vẽ 80×80 phía trên cây chín. Phải **nổi hơn hẳn** bong bóng khát (xanh) và khác hẳn bong bóng sâu (đỏ). |
| `bubble-pest` | 256×64 | 4 khung 64×64, neo (32,60) | Bong bóng **"có sâu"**: viền đỏ cam, lòng kem; giữa là **con sâu xanh béo dễ thương** nhìn nghiêng + vết cắn hình răng cưa trên một chiếc lá nhỏ. 4 khung: sâu ngọ nguậy (đầu/thân nhấp nhô). | Vẽ 80×80 phía trên cây có sâu. Không được giống lá cây/cây mới (lỗi của `bug-bite-overlay` cũ, đã bỏ). |
| `gd-tier-plaque-v2-shallow` | 192×64 | 1 ảnh | Biển gỗ khắc "Tầng N" **không chữ**: khung gỗ/rễ vàng đồng ở viền, **lòng biển tối** (nâu sẫm ≤ #3a2614) để chữ màu kem nổi lên. Vùng trống cho chữ: 140×36 ở giữa. Hai đầu có đinh/rễ quấn. | Vẽ ở góc trái mỗi tầng; game viết "Tầng 1" cỡ 26 px màu kem viền tối. |
| `gd-tier-plaque-v2-deep` | 192×64 | 1 ảnh | Như trên, chất liệu đá rêu + đồng xanh. | Tầng 4–6. |
| `gd-tier-plaque-v2-abyss` | 192×64 | 1 ảnh | Như trên, đá lam tím + đường linh mạch phát sáng mảnh ở viền (không chói vào lòng biển). | Tầng 7–10. |

## P1 — không khí và cảm giác "đi xuống"

| id | px | lưới | Nội dung | Hiển thị trong game |
|---|---|---|---|---|
| `gd-well-mouth` | 640×240 | 1 ảnh | **Đáy giếng nhìn từ dưới lên**: vòng đá giếng ở mép trên (bị cắt bởi mép ảnh), dây thừng + gàu gỗ thả xuống giữa, vài rễ rủ, **cột sáng ấm** rọi xéo xuống (vẽ bằng pixel, mép tan dần vào trong suốt). Nửa dưới ảnh phải trong suốt dần để không che cây tầng 1. | Đặt giữa, sát mép trên cảnh (x 640–1280, y 0–240), sau chậu/cây tầng 1. Nối vườn với giếng ở Điền Trang. |
| `gd-lock-roots` | 384×300 | 1 ô, **lát ngang liền** (mép trái khớp mép phải) | **Bức rễ cổ thụ chằng chịt** che kín một tầng chưa mở: rễ to bện chéo, đất vụn rơi, vài nhánh có gai, ít rêu. Không có ổ khóa (khóa là ý của tầng, game viết điều kiện lên bảng). Nền đục ở giữa, mép trên/dưới tan dần. | Lát 5 ô ngang hết tầng khóa kế tiếp (thay 10 ụ đất có khóa). Game tự đổi tông theo vùng → vẽ **tông nâu trung tính**. |
| `gd-lock-board` | 560×120 | 1 ảnh | **Tấm bảng gỗ treo bằng dây/rễ**, lòng bảng tối phẳng (để game viết "Tầng 2 · cấp vườn 8 · 300◈"), vùng chữ 480×52 ở giữa. Góc có đinh đồng, một nhánh lá nhỏ. | Treo giữa tầng khóa. |
| `gd-band-shallow-deep` | 512×128 | 1 ô lát ngang | **Dải chuyển** từ đất nâu (trên) sang đá rêu xanh (dưới): rễ lớn chạy ngang, mạch đá lộ ra, vài viên đá rơi. Mép trên và dưới tan dần vào trong suốt. | Dưới bệ tầng 3, che đường nối màu gắt giữa vùng nông và vùng sâu. |
| `gd-band-deep-abyss` | 512×128 | 1 ô lát ngang | Như trên, đá rêu (trên) → đá lam tím có mạch linh khí phát sáng mảnh (dưới). | Dưới bệ tầng 6. |
| `gd-seal-gate-v2` | 2560×960 | 4 cột × 3 hàng, ô **640×320**, neo đáy giữa (320,316) | **Cổng phong ấn lớn** (rộng gấp 2,5 lần bản cũ): vòm đá cổ khắc linh văn, cánh cửa tròn ở giữa có ấn phát sáng, rễ cổ thụ ôm hai bên vòm. Hàng 1: 4 khung **chờ** (ấn thở sáng/tối, đốm linh khí bay). Hàng 2–3: 8 khung **vỡ ấn** (nứt → ánh sáng xuyên kẽ → mảnh ấn vỡ bay ra → cửa mở tối bên trong). | Giữa tầng 10 khi còn khóa; chạy 8 khung vỡ khi mở tầng. Bảng điều kiện treo dưới chân cổng. |

## P2 — hoàn thiện giao diện

| id | px | Nội dung | Ghi chú |
|---|---|---|---|
| `icon-tend` | 48×48 | Icon nút **"Chăm vườn"**: bình tưới nghiêng + liềm nhỏ + 3 đốm sáng (một chạm làm hết). Cùng phong cách `icons.png`. | Thay icon bình tưới tạm. |
| *(kit khung UI, làm sau khi P0–P1 xong)* | | Khung bảng 9-slice 96×96 (góc 32), nút 3 trạng thái 192×64, nền nút cạnh 80×80, nền thẻ hạt 9-slice. Chất liệu gỗ + rễ + đinh đồng như biển tầng v2. | Claude sẽ ra đề chi tiết riêng khi tới lượt; code chưa có chỗ cắm. |

## Không cần vẽ lại

- 60 cây, 10 chậu, tường/bệ/trụ/đèn, sâu bọ (`bugs`), hào quang biến dị, hạt giống, FX: giữ nguyên.
- `bug-bite-overlay`: **đã bỏ khỏi game**, không cần sửa.

## Quy trình duyệt (để "ép" tới khi đạt)

1. Codex nộp từng asset (hoặc cả P0) vào `garden-e` với `approved: false` + `preview.png`.
2. Gửi lại cho Claude: Claude đo (kích thước, alpha, lưới khung, độ đọc ở 0,4×) và xem ảnh ghép trong cảnh thật.
3. Chưa đạt → Claude ghi lý do cụ thể vào `notes` của asset, Codex vẽ lại. Đạt → Claude đặt `approved: true`.
4. Chạy `python3 tools/garden/install_garden_art.py` → ảnh vào `apps/client/public/hd2d/garden/`, id vào
   `apps/client/src/garden/art-v2.gen.ts`, game dùng ngay. `sh tools/check.sh` báo lệch nếu quên chạy lại.
