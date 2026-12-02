# UXR — Đánh giá giao diện kiểu "người chơi khó tính" và plan cải thiện

Ngày: 2026-12-02. Trạng thái: **owner duyệt 2026-12-02 — gộp vào P03, bắt buộc hoàn thành trong P03** (P03-R07 trong master spec). Q2–Q4 chốt ở sprint spec S00 của P03.
Bằng chứng: ảnh chụp thật trong `review-20261202/` (máy tính 1280×720 `pc-*`, điện thoại 390×844 `mb-*`), chụp từ bản repo HEAD `1afa46807` với bộ ảnh `public/` mới nhất.

## 1. Chấm điểm nhanh (người chơi khó tính, thang 10)

| Màn | Điểm | Một câu |
|---|---|---|
| Đăng nhập | **8** | Đẹp nhất game: nền, logo, khung có chủ đích. Là chuẩn để các màn khác theo |
| Bản đồ + HUD (máy tính) | **5** | Cảnh đẹp nhưng HUD lắp ghép: tay cầm cảm ứng hiện trên máy tính, thanh máu không số, đáy màn mất 20% cho khung chat/tay cầm |
| Trận đấu | **4** | Sprite đẹp nhưng thiếu thông tin cơ bản (tên, cấp, HP số, hệ, trạng thái) và bảng lệnh/hộp nhật ký trông như web |
| Túi đồ (lưới mới) | **6** | Đúng hướng; còn lẫn khung CSS phẳng với khung pixel, thiếu giếng lưới, độ hiếm mờ |
| Tiệm NPC | **4** | Hàng dọc cao, icon 16 px, chữ nhồi; điện thoại vỡ chữ một từ/dòng |
| Linh thú (danh sách + chi tiết) | **4** | Chân dung bị cắt, các "pill" xếp chồng lộn xộn, nút ▲▼ Gỡ khó hiểu, khoảng trống lớn |
| Nhiệm vụ | **4** | Một hàng chữ trong khung to; không có phần thưởng, tiến độ, theo dõi |
| Điện thoại nói chung | **3** | Có lỗi tràn/vỡ thật (thanh lệnh trận bị cắt hai đầu, tên NPC xuống dòng từng chữ) |

**Trung bình ~4,7/10.** Art (bản đồ, sprite, icon) đã ở mức sản phẩm; phần **giao diện** chưa theo kịp art. Đây là lý do tổng thể "nhìn tạm bợ".

## 2. Nguyên nhân gốc (áp cho mọi màn)

1. **Không có hệ thống thiết kế.** Mỗi màn dựng riêng khi làm tính năng: cỡ chữ 11–18 px xen lẫn, khoảng cách tùy chỗ, nút cao 30/36/40 px tùy màn.
2. **Hai ngôn ngữ hình ảnh trộn nhau.** Khung, nút, ô túi là pixel art có hoa văn; nhưng tab, nhãn, hộp nhật ký trận, thanh "Lượt 1 / ×1", huy hiệu "Ra trận", ô tiêu đề tên nhân vật là hình CSS phẳng bo tròn. Mắt người chơi thấy ngay "hai bộ đồ khác nhau".
3. **Một khung cho mọi bảng.** Mọi bảng dùng chung khung `dialogue` xanh phẳng (quyết định P1 trước đây để thống nhất), nên túi, tiệm, pet, nhiệm vụ trông giống hệt nhau và trống trải. Game đã có sẵn khung riêng đã duyệt (`inventory-panel`, `npc-shop-panel`, `pet-management-panel`, `quest-log-panel`, `tab-normal/selected`, `tooltip`, `stat-block`) nhưng không dùng.
4. **Dựng cho cảm ứng rồi đem lên máy tính.** Tay cầm, nút "Trở về/Chọn", khung chat cố định chiếm đáy màn ở cả máy tính.
5. **Thiếu thông tin và phản hồi.** Thanh HP/MP không có số; trận không hiện tên/cấp/hệ khi chưa chọn mục tiêu; bấm nút không có trạng thái nhấn; dùng đồ, nhận đồ không có hiệu ứng tại chỗ.
6. **Không có cổng kiểm giao diện.** Test chỉ kiểm chức năng; không có ảnh chụp so sánh trên 3 cỡ màn nên lỗi tràn ở điện thoại lọt qua.

## 3. Phát hiện theo màn

### 3.1 Trận đấu (`pc-20`, `pc-21`, `mb-20`, `mb-22`)
- **Thiếu thông tin:** không tên, cấp, sao, hệ, HP/MP bằng số trên đơn vị khi chưa chọn mục tiêu; không biểu tượng trạng thái cạnh thanh máu; không thứ tự lượt (tốc độ).
- **Không biết đâu là pet của mình:** không có khung chân dung/khung trạng thái riêng cho phe mình như mọi JRPG.
- **Bảng lệnh:** 7 nút tròn cùng cỡ, "Tấn công" không nổi bật; Vật phẩm bị giấu trong "Thêm"; không gợi ý phím tắt trên máy tính.
- **Menu kỹ năng:** chỉ là nút chữ "Linh kích Địa · 10 MP" nổi giữa sân, đè lên thanh máu quái; không icon, hệ, uy lực, hồi chiêu, mục tiêu.
- **Hộp nhật ký:** khung xanh nhạt sáng chói chiếm 100 px đáy cho một dòng chữ; lạc tông với cảnh tối.
- **"Lượt 1" và "×1":** hai nhãn khác phong cách đặt cạnh nhau.
- **Điện thoại — LỖI:** thanh lệnh tràn, bị cắt hai đầu ("…g", "Chạy" sát mép, "Thêm" mất). Quái 3 con xếp không cân, thanh máu phe mình không tên.

### 3.2 HUD bản đồ (`pc-06`, `mb-06`)
- Tay cầm và nút "Trở về / Chọn" hiện trên **máy tính** (nên ẩn khi có chuột/bàn phím, giữ cho cảm ứng).
- Khung chat + tay cầm chiếm ~20% chiều cao màn ở máy tính; chat không thu gọn được.
- Khung tên nhân vật trông như ô nhập liệu; thanh HP/MP/EXP của pet không có số.
- Nhãn tên NPC lẫn lộn: chữ trắng đậm, chữ xám mờ, cỡ khác nhau (Kiểm Lâm Lio / Người Hái Nấm Tuli).
- Ô theo dõi nhiệm vụ là hộp đen CSS, không cùng bộ khung; chữ cắt "…" trên điện thoại.
- Menu dọc bên phải: nút cuối (cài đặt) không có nhãn.

### 3.3 Túi đồ (`pc-12`)
Đã đổi sang lưới; còn: tab CSS phẳng, nhãn hiệu ứng CSS, thiếu giếng lưới, độ hiếm mờ, nút "Trở về menu" thừa, bảng chi tiết không cao bằng lưới (chi tiết ở bản đánh giá trong chat 2026-12-02).

### 3.4 Tiệm NPC (`pc-08`, `mb-08`)
- Hàng cao ~110 px cho mỗi món, icon 16 px, mô tả 4 dòng nhồi; mua phải cuộn nhiều.
- "Ô túi 4/48" trôi lơ lửng cạnh tab; vàng hiện ở đâu không thấy khi đang mua.
- Không có số lượng tùy chọn (chỉ 1 và 5), không có tổng tiền trước khi mua.
- **Điện thoại — LỖI:** tên và lời NPC xuống dòng từng chữ vì ảnh NPC chiếm cột trái.

### 3.5 Linh thú (`pc-13`, `pc-14`)
- **LỖI:** chân dung pet bị cắt mất nửa (cả danh sách và chi tiết).
- Chi tiết: 7 "pill" (Lv, ★, Hệ, Tộc, Giới tính, Đã giám định, Con chính) xếp 5 hàng lệch tâm; chỉ số đẹp nhưng nửa dưới bảng trống.
- Danh sách: nút ▲ ▼ Gỡ không có chữ giải thích; "Ra trận" là pill CSS.

### 3.6 Nhiệm vụ, menu (`pc-15`)
- Một dòng chữ trong khung lớn; không phần thưởng, không tiến độ, không nút "Đi tới".
- Mọi bảng có nút "Trở về menu" ở đáy trùng chức năng với nút X.

### 3.7 Điểm tốt (giữ nguyên hướng)
Màn đăng nhập; bản đồ HD-2D; sprite pet trong trận; bộ icon vật phẩm; nút pixel 9-slice; minimap; khung chân dung ring + huy hiệu cấp.

## 4. Plan cải thiện (UXR — thuộc **P03**, P03-R07)

Thứ tự theo "người chơi thấy nhiều nhất trước", mỗi bước có ảnh trước/sau trên 3 cỡ màn.

### UXR-0 — Nền tảng hệ thống thiết kế (bắt buộc làm trước)
- Thang khoảng cách 4/8/12/16/24; thang chữ 4 cỡ (12 phụ, 14 thân, 16 tên, 20 tiêu đề); phông tiêu đề kiểu game (kiểm art đã có chưa; chưa có thì đặt).
- Bộ thành phần dùng chung (Preact): `Panel` (chọn khung theo loại bảng), `TitleBar` (bảng tên + nút X), `Tabs` (ảnh `tab-*`), `Slot` (icon + số lượng + độ hiếm), `ItemTooltip`, `ActionBar` (nút đều nhau ở đáy), `Chip/Badge` pixel, `StatBar` (thanh có số), `Currency` (vàng/Tinh Thạch).
- Bỏ hết hình CSS phẳng bo tròn trong bảng; bỏ "Trở về menu" khi đã có X (giữ phím Esc / nút Trở về của tay cầm).
- **Cổng kiểm:** script Playwright chụp mọi màn ở 1280×720, 1024×768, 390×844 + kiểm tràn ngang/chữ một từ/dòng; chạy trong `check` trước khi nhận một màn.

### UXR-1 — Trận đấu
- Khung trạng thái phe mình (chân dung, tên, cấp, HP/MP số, EXP) cố định góc; quái hiện tên + cấp + sao + icon hệ + trạng thái thường trực trên đầu.
- Thanh thứ tự lượt nhỏ (theo tốc độ) ở trên.
- Bảng lệnh: "Tấn công" và "Kỹ năng" nút lớn chính; Bắt/Vật phẩm/Phòng thủ/Chạy nút phụ; Vật phẩm ra khỏi "Thêm"; phím tắt 1–6 hiện trên máy tính.
- Menu kỹ năng dạng thẻ có icon hệ, MP, uy lực, hồi chiêu, mục tiêu; menu vật phẩm/phù dạng lưới ô như túi.
- Nhật ký trận: dải mờ 2–3 dòng, mở rộng khi bấm; bỏ khung xanh chói.
- Sửa lỗi tràn thanh lệnh điện thoại (2 hàng hoặc cuộn ngang có mũi tên).

### UXR-2 — HUD và bố cục máy tính
- Phát hiện chuột/bàn phím: ẩn tay cầm và "Trở về/Chọn"; WASD/click di chuyển; chat thu gọn thành dải 1 dòng, mở bằng Enter.
- Khung nhân vật/pet có số HP/MP; nhãn tên NPC một kiểu (màu theo vai trò: tiệm, nhiệm vụ, hồi máu) + dấu "!" nhiệm vụ.
- Ô theo dõi nhiệm vụ dùng khung pixel, bấm để mở bảng nhiệm vụ.

### UXR-3 — Túi, tiệm, Tiệm Tinh Thạch, hòm thư
- Túi: khung `inventory-panel`, giếng lưới, tab ảnh, độ hiếm rõ (viền màu cả ô hoặc ngọc góc — cần art 5 biến thể ô), tooltip khi rê chuột, nháy ô khi số lượng đổi, nút Sắp xếp.
- Tiệm: lưới ô hàng hoá + bảng chi tiết bên phải có ô số lượng (−/+/tối đa), tổng tiền, số vàng hiện có; dùng khung `npc-shop-panel`; điện thoại: NPC thu gọn thành dải trên.
- Tiệm Tinh Thạch, hòm thư: cùng khuôn (thư: danh sách bên trái, nội dung + đồ đính kèm dạng ô bên phải).

### UXR-4 — Linh thú và nhiệm vụ
- Chi tiết pet: chân dung đầy đủ (sửa cắt), thông tin danh tính một dòng có icon (sao, hệ, tộc, giới tính), chỉ số trong `stat-block`, kỹ năng dạng thẻ, tab Chỉ số/Kỹ năng/Kháng/Trang bị (chừa chỗ P14).
- Danh sách pet: thẻ có chân dung, sao, cấp, thanh HP; kéo hoặc nút có chữ để đổi thứ tự.
- Nhiệm vụ: danh sách trái + chi tiết phải (mô tả, mục tiêu có tiến độ, phần thưởng dạng ô, nút "Đi tới" dùng tìm đường đã có).

### UXR-5 — Phản hồi và cảm giác
Trạng thái nhấn/rê cho mọi nút và ô; mở/đóng bảng có chuyển động 120–180 ms; số bay khi nhận vàng/EXP/đồ; âm thanh UI đã có gắn đủ chỗ.

### UXR-6 — Điện thoại
Một lượt riêng sau mỗi bước trên: bảng toàn màn hình có thanh tiêu đề cố định, chi tiết dạng trượt từ đáy có nền mờ, tab cuộn ngang một hàng, vùng chạm ≥ 44 px.

## 5. Art cần đặt (Codex)
1. 5 biến thể ô túi theo độ hiếm (khung màu) + ô "mới nhận".
2. Icon hệ (6) và tộc (8) cỡ nhỏ cho trận/pet nếu bộ hiện có chưa đủ rõ ở 16 px.
3. Khung trạng thái phe mình trong trận (chân dung + thanh).
4. Phông tiêu đề (nếu chưa có) hoặc bảng tên tiêu đề dạng ảnh.

## 6. Owner cần chốt
- ~~Q1. Đặt UXR thành phase riêng hay rải vào P03?~~ → **Rải vào P03, bắt buộc hoàn thành trong P03** (owner 2026-12-02).
- Q2. Máy tính có ẩn tay cầm/nút cảm ứng và dùng bàn phím (WASD, phím 1–6 trong trận, Esc, I mở túi) không?
- Q3. Bỏ quyết định "một khung cho mọi bảng" (P1) để dùng khung riêng đã duyệt cho từng loại bảng?
- Q4. Thứ tự: đề xuất UXR-0 → UXR-1 (trận) → UXR-2 (HUD) → UXR-3 → UXR-4 → UXR-5/6.

## 7. Tiêu chí nhận mỗi bước
- Ảnh trước/sau ở 3 cỡ màn, không tràn ngang, không chữ một từ/dòng, vùng chạm ≥ 44 px trên điện thoại.
- Không còn hình CSS phẳng trong màn đó; mọi chữ theo thang 4 cỡ.
- Test chức năng cũ vẫn đạt (`npm run check`, e2e).
- Owner xem ảnh và chấm ≥ 7/10 trước khi sang bước sau.
