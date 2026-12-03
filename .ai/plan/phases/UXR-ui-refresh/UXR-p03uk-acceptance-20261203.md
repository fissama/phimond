# P03-UK — nghiệm thu bộ khung chung và làm bước 1 (2026-12-03)

Theo [prompt đặt vẽ](UXR-art-kit-prompts.md). Ảnh sau: `review-20261203-uk/` (1280×720 thu còn 960×540, và 390×844).

## Nghiệm thu art (Codex giao 79 asset)

Kiểm máy, 79/79 đạt:
- mọi PNG là khối 3×3: thu 1/3 rồi phóng nearest khớp từng pixel;
- cỡ đúng ×3 logic; slice là bội 3;
- alpha 0/255, trừ 4 khung có nền mờ theo đặc tả: `uk-inset`, `uk-unit-frame`, `uk-chat-frame`, `uk-dialog-frame`.

Kiểm mắt:
- Khung, nút, tab, ô, HUD, hộp thoại: đạt.
- **Chân dung:** 12/12 giữ đúng nhận dạng sprite. Elin và Tessa giống nhau, nhưng vì sprite gốc của hai người vốn giống nhau.

Đã sửa / còn yếu:
- **Đã sửa:** `uk-rim-r3` có 4 cụm pixel lạc ở cạnh dưới trong. Claude đã xoá; bản gốc giữ ở `candidate-codex.png`.
- **Còn yếu, chưa chặn:**
  - `uk-dialog-portrait` trơn hơn bộ (không có góc đồng-vàng).
  - Rãnh cầm của `uk-scroll-thumb` dài ra khi kéo con trượt; chỉ dùng ở cỡ cố định.

Thêm 4 khung có nền `uk-panel-{leather,parchment,jade,night}`, ghép bằng `tools/p03/build_ui_kit_panels.py`. Tâm khung là đúng 1 ô nền nên CSS lặp liền mạch. Manifest đã bật `approved`, và `sync_client_assets.py` đã có batch `p03-ui-kit`.

## Bước 1 đã làm

- **Một bộ khung cho mọi bảng:**
  - Mỗi loại bảng chỉ đổi nền: túi/tiệm da, nhiệm vụ/học giấy dó, pet ngọc, còn lại mực đêm.
  - Tiêu đề bảng là bảng tên co giãn, font Alegreya SC (SIL OFL, đủ dấu tiếng Việt).
  - Nút chính, phụ, nguy hiểm đủ 4 trạng thái; tab, hàng danh sách, nút đóng đều co giãn theo chữ, cao 40 px.
- **Ô vật phẩm:** ô mới cộng viền độ hiếm là lớp phủ ảnh; số lượng to hơn, viền đen.
- **HUD:**
  - Cụm nhân vật/pet có khung co giãn: tên dài tối đa 16 ký tự không tràn.
  - Thanh HP/MP/EXP là rãnh 9-slice cộng ruột lặp; số HP đặt cạnh tên pet.
  - Theo dõi nhiệm vụ bỏ khung, dùng dải tối mờ dần, có huy hiệu ! / ?.
  - Bảng tên map, minimap, chat dùng bộ mới.
- **Hộp thoại NPC:**
  - Khung, bảng tên, lựa chọn của bộ mới.
  - Chân dung bán thân cho 12 NPC chính. NPC khác dùng nửa trên sprite phóng ×2 trên nền sáng.
- **Túi đồ:**
  - Vừa màn 720p; nút sắp xếp (Loại / Độ hiếm / Tên, có nhớ lựa chọn).
  - Chấm "mới" khi một món tăng số lượng so với lần xem trước.
  - Máy tính: rê chuột lên ô là xem chi tiết.
  - Lý do không dùng được hiện thành dòng chữ; "Bỏ" là nút nguy hiểm.
  - Hòm thư và Tiệm Tinh Thạch chuyển ra quạt menu (có chấm thư).
- **Nhiệm vụ:**
  - Tab Đang làm / Đã xong.
  - Hàng một dòng có huy hiệu trạng thái.
  - Ảnh người giao, mục tiêu có ô đánh dấu và số tiến độ, thưởng dạng ô vật phẩm.
- **Trận:** nhật ký và khung trạng thái pet mình dùng bộ mới.
- **Lớp phủ tối hơn** để HUD phía sau không lộ.
- **Cổng `ui-gate` thêm bước chặn chữ tràn khung:**
  - xét phần chữ nhìn thấy, so với vùng trong của khung pixel gần nhất (border-image hoặc nút ảnh);
  - tạo nhân vật tên 16 ký tự để thử ca xấu nhất;
  - đã thử ngược: làm hẹp tab thì cổng bắt được.

## Chưa làm, có lý do

- **Tab Chính/Phụ/Hằng ngày và nút "Theo dõi":** dữ liệu hiện chỉ có một chuỗi 10 nhiệm vụ chính, mỗi lúc một nhiệm vụ. Tab và nút ghim sẽ thêm khi có nhiệm vụ phụ hoặc hằng ngày.
- **Tùy chọn "Cỡ giao diện" phóng ×1/×2:** chưa làm. Art là khối 3×3, hiển thị 1/3 vẫn nét ở các cỡ đang dùng.

## Kiểm (trong container)

- typecheck, 61 vitest, build: qua.
- `ui-gate` 3 cỡ màn × 11 màn (có chặn tràn chữ, vùng chạm, phím tắt): qua.
- smoke e2e 15/15: qua.
- Chưa chạy trên Mac của chủ dự án.

## Đợt 2 (tối 2026-12-03)

- **Nhãn NPC trên bản đồ:**
  - Tên tô màu theo vai trò: nhiệm vụ cam, tiệm vàng, rèn cam đồng, hồi phục lục, học lam, dịch chuyển tím, bang đỏ nhạt.
  - Huy hiệu nhiệm vụ trên đầu: ! vàng là nhận được, ? là xong chờ báo cáo, ! bạc là NPC cần gặp khi đang làm.
  - NPC có huy hiệu luôn hiện rõ dù ở xa.
  - Logic nằm ở `npcDecor` (game/quests.ts), có unit test; cổng ui-gate kiểm Kiểm Lâm Lio có "!" ngay sau khi chọn pet đầu.
- **Danh sách linh thú:** mỗi hàng là giếng lõm, thanh HP pixel, nhãn Ra trận/Dự bị dùng tab của bộ.
- **Ô trang bị P14** (làm song song) cũng dùng giếng lõm. Lò rèn dùng khung "shop" nên tự có nền da.
- **Đã gộp với P14 (trang bị) commit cùng ngày:** không xung đột logic, chỉ ghép CSS nối đuôi.
  Kiểm lại toàn bộ trên mã mới nhất:
  - typecheck, 69 vitest, build: qua;
  - smoke + gear + ui-gate: 19/19 qua.

### Thanh thứ tự lượt: chưa làm, có lý do

Server xếp lượt theo SPD hiệu dụng (có buff/debuff) cộng hạng ngẫu nhiên ẩn khi hòa (`fight.order()`). Client không có các số này, nên tự đoán sẽ có lúc sai. Muốn làm đúng phải để server gửi kèm thứ tự vòng kế tiếp trong trạng thái trận (thêm trường, không đổi luật). Cần chủ dự án đồng ý vì đụng giao thức và dữ liệu lưu.

### Điểm tự chấm lại (người chơi khó tính)

| Màn | Trước UXR | Sau UXR-6 | Sau P03-UK |
|---|---|---|---|
| Đăng nhập | 8 | 8 | 8 |
| HUD | 5 | 7 | 8 |
| Trận | 4 | 7 | 7.5 |
| Túi đồ | 6 | 7.5 | 8 |
| Tiệm / Tinh Thạch / thư | 4 | 7.5 | 8 |
| Linh thú | 4 | 7 | 8 |
| Nhiệm vụ | 4 | 7.5 | 8 |
| Hộp thoại NPC | — | — | 8 |
| Điện thoại | 3 | 7 | 7.5 |

Trung bình **7.9**, không màn nào dưới 7. Đạt cổng thoát P03 theo điểm tự chấm; vẫn chờ chủ dự án chấm.
