# Căn Mạch Linh Viên — quyết định triển khai

Ghi các lựa chọn khi tích hợp vườn vào Phimond v1.1.2. Chủ dự án có thể đổi; mục nào đổi thì sửa ở đây và ở code/data tương ứng.

## Đã chốt với chủ dự án (2026-11-20)

- **Vào vườn** bằng hai cách: đứng kề giếng ở Điền Trang Lục Dã rồi bấm Chọn, hoặc bấm nút "Linh Viên" trong Menu ở bất kỳ map nào (ngoài trận đấu).
- **Rời vườn** luôn về Quảng Trường Thạch Trụ (`city_square`), ô xuất hiện mặc định (15,6), dù vào từ đâu.
- Code do Claude viết; Codex chỉ vẽ asset.

## Claude tự chọn (đổi được)

| # | Quyết định | Lý do |
|---|---|---|
| G1 | Vườn là **trạng thái** `Character.Garden.Inside`, không phải map. Khi ở trong vườn, nhân vật vẫn ở vị trí cũ trên server; server từ chối `world.move`, `world.portal`, `world.encounter`, `pillar.travel`, `arena.challenge`, `starter.choose`, `npc.interact`. | Không phải dựng map ảo qua generator, kiểm map và cổng art; mọi lệnh khác (pet, túi, thư) vẫn dùng được. |
| G2 | Lưu vườn **trong save JSON của nhân vật** (`garden`), không thêm bảng SQL hay migration. | Cách repo đang lưu mọi thứ của nhân vật; giao dịch "chỉ ghi khi thành công" có sẵn chống race/retry. |
| G3 | **Giếng Linh Mạch = giếng có sẵn** ở Điền Trang (ô `W`, (21,5)). Không sửa map hay generator. | Giếng đã có art `farm-well` và đã chặn ô; khai báo điểm vào trong `data/garden/garden.json`. |
| G4 | Đăng nhập lại (hoặc mất kết nối) khi đang trong vườn: lúc nạp nhân vật, server đưa lên Quảng Trường. | Theo yêu cầu "back về Quảng Trường"; tránh kẹt trạng thái. |
| G5 | Vào từ Menu ở map ngoài rồi rời vườn = về thành miễn phí. Chấp nhận. | Muốn chặn thì thêm cooldown ở data sau. |
| G6 | Cần có linh thú (đã qua bệ đá) mới vào được vườn. | Không bỏ qua phần hướng dẫn đầu game. |
| G7 | Hạt giống và nông sản nằm trong **kho riêng của vườn** (`garden.seeds`, `garden.produce`), không chiếm ô túi đồ. | Không đụng luật túi theo ô (P19). |
| G8 | Lần đầu xuống vườn được tặng 5 hạt Bạc Hà. | Người chơi trồng được ngay mà không cần biết cửa hàng. |
| G9 | Khát nước: mỗi lần tưới giữ ẩm 40% thời gian chín (tối thiểu 60 giây, tối đa 4 giờ). Gieo hạt = tưới lần đầu. Hết ẩm thì cây **ngừng lớn** (không giảm sản lượng) cho tới khi được tưới. Tưới lúc nào cũng được, không cooldown. **v2:** cây chín từ 1 giờ trở lên (`moist_full_from_s`) thì một lần tưới giữ ẩm tới khi chín. | Cây ngắn cho người online có việc làm; cây dài thật sự "hợp lúc vắng nhà" (bản đầu bắt quay lại tưới mỗi 4 giờ). |
| G10 | Giai đoạn theo % thời gian chín đã tích lũy: hạt 0–15, mầm 15–45, lớn 45–85, lấp lánh 85–99, chín 100. | Theo thiết kế art đã duyệt. |
| G11 | Nâng chậu giữ nguyên cây đang trồng; thời gian chín tính lại theo chậu mới (rút ngắn ngay). Đổi kiểu chậu chỉ trong cùng hạng, miễn phí. | |
| G12 | Tầng 10 là tầng có cổng phong ấn; mở bằng cấp vườn 85 + vàng như các tầng khác, sự kiện `garden_seal_break` để client chạy hoạt ảnh vỡ ấn. | Chưa có vật phẩm mở ấn riêng. |
| G13 | **Biến dị** quyết định lúc gieo: Linh Quang 6% (×2 sản lượng), Huyền Quang 1,8% (×3), Thần Quang 0,4% (×5); hiện hào quang từ khi cây lớn. **Sâu bọ**: 22% lần gieo có sâu, xuất hiện khi cây đạt 30–75%; bắt được vật phẩm rơi bán ra vàng + 50% EXP của cây. Loài hiếm chỉ ở tầng sâu. **v2:** sâu **không** làm cây ngừng lớn; thu hoạch khi sâu còn bám thì mất 30% sản lượng (tối thiểu 1) và không có vật phẩm (`pest_yield_cut_pct`). | Thêm chuyện để làm và bất ngờ khi chăm vườn. Bản đầu phạt người vắng nhà hai lần (khát + sâu cùng làm cây đứng yên). |
| G14 | Chạm một ô làm việc hiển nhiên (bắt sâu > thu > tưới > gieo hạt vừa dùng). **Chốt 2026-11-26:** không có nút làm hàng loạt cho người chơi, chăm tay từng cây. Lệnh `garden.tend` (bắt sâu, thu, tưới, gieo lại ở mọi tầng) vẫn còn ở server nhưng tắt bằng `rules.tend_enabled = false` (`TEND_ENABLED` trong `garden_balance.py`); client không vẽ nút. | Chủ dự án: tự động hóa sau này do **pet trợ thủ thả theo từng tầng**, tốn **Tinh Thạch theo giờ**, không miễn phí. Khi làm pet, gọi lại logic `gardenTend` (có thể tách theo tầng) thay vì viết mới. Vẫn có **Bán hết kho**. Bản v2 đầu từng thêm nút Chăm vườn mở ở cấp 5; đã gỡ. |
| G15 | Vườn là màn phủ kín (canvas 2D theo bố cục đã duyệt `tools/garden_scene`), không vẽ bằng Three.js của world. World tạm dừng khi ở trong vườn; HUD world ẩn, chỉ giữ thông báo nổi. | Port thẳng cảnh đã duyệt, nhẹ, không đụng engine world. |
| G16 | Túi hạt/Sách dùng một tấm ảnh thu nhỏ `crop-thumbs.png` (sinh từ khung chín của 60 atlas) thay vì tải 60 atlas. | Mở Sách không phải tải ~13 MB. |
| G17 | Chỉ devserver: `GAME_GARDEN_TIME_SCALE=N` làm cây chín nhanh N lần (e2e dùng 12; chia cả `moist_full_from_s`). | Thử vòng chơi không phải chờ hàng phút. |
| G18 | Ngoài vườn: chấm đỏ ở nút Menu và số chậu cần chăm (chín/khát/có sâu) trên nút Linh Viên, tính theo giờ server mỗi 15 s, không cần server đẩy. | Người chơi biết lúc nào nên xuống vườn. |
| G19 | Bong bóng trạng thái phía trên cây: có sâu (viền đỏ) > chín (viền vàng, có quầng sáng) > khát; trùng thứ tự việc một chạm sẽ làm. Bỏ lá cắn `bug-bite-overlay` (bị nhầm là cây khác). | Nhìn cả tầng biết chạm vào đâu. |
| G20 | Art vòng 2 là **tùy chọn**: client chỉ tải id có trong `art-v2.gen.ts` (do `install_garden_art.py` ghi từ lô `garden-e` đã duyệt), chưa có thì vẽ tạm bằng canvas. | Codex vẽ và duyệt dần mà không phải sửa code hay chờ đủ lô. |
| G21 | **Bảng đơn hàng hằng ngày** (`garden.deliver`, `garden.orders`): 3 đơn/ngày, làm mới lúc 0 giờ giờ Việt Nam khi người chơi thao tác trong vườn. Đơn k lấy 1/2/3 loại cây khác nhau trong 6 cây mở gần nhất, mỗi loại bằng sản lượng trung bình 2/2/3 lần thu. Thưởng EXP vườn = 100/130/160% EXP của số lần thu đó, vàng = 60% giá bán số hàng giao. Không đổi/bỏ đơn. | Chủ dự án đã chốt (2026-11-06) bảng đơn có ở bản đầu, thưởng chủ yếu EXP vườn + ít vàng. Giao đơn = đổi một phần vàng lấy EXP để mở cây mới nhanh hơn. |
| G22 | Kho: "Bán phần dư" chừa lại hàng các đơn chưa giao cần; nút phụ "Bán cả hàng giữ cho đơn" bán sạch; bán từng dòng không bị chặn. | Không lỡ tay bán mất hàng của đơn, nhưng người cần vàng vẫn bán được. |
| G23 | Khung giao diện vườn (kit `garden-f`) áp bằng CSS `border-image` 9-slice sinh lúc chạy (`src/garden/skin.ts`, cùng cách `ui/skin.ts`), chỉ cho ảnh đã duyệt; ảnh nhiều trạng thái được script cài cắt thành `<id>-<trạng thái>.png`. Biển trên cùng và dòng gợi ý cắt slice 32/32 và 22/22 (không theo 40/40 và 28/28 của manifest) để lòng giữa kéo giãn được. | Không đổi cấu trúc DOM; thiếu ảnh nào thì phần đó giữ kiểu CSS cũ. |
| G24 | **Cây đầu game chín chậm hơn** (chốt 2026-11-27, đề xuất "giảm giá Lv1–15 còn 2/3"): giá bán Lv1–15 đều tròn 1 vàng nên không cắt được; thay vào đó thời gian chín của Lv1 nhân 1,5 rồi giảm đều về 1× ở cây mở tại cấp 16 (`EARLY_GROW_MUL`, `EARLY_GROW_UNTIL`). Cây Lv1 từ 45 xuống 30 vàng/giờ/ô (EXP/giờ cũng còn 2/3). | Cây Lv1: 3 phút (trước 2 phút). Đường cong vẫn tăng đều theo cấp. Test lõi cố định Bạc Hà 120 s để số tròn, không đổi theo cân bằng. |
| G25 | **Chậu hạng cao tăng biến dị**: `mutation_bonus_pct` mỗi chậu nhân `chance_pm` của cả 3 mức: hạng 1–2 +0%, hạng 3 +25%, hạng 4 +50%, hạng 5 +100% (hạng 5: Linh Quang 12%, Huyền Quang 3,6%, Thần Quang 0,8%). | Hiển thị ở bảng chậu ("biến dị +25%"). Chưa làm Sách ghi biến dị cao nhất mỗi cây. |
| G26 | **Đơn hàng thưởng thêm**: đơn thứ 3 (khó nhất) tặng 3 hạt của cây mở mới nhất + 1 Tinh Thạch (`ORDER_SEED_QTY`, `ORDER_CRYSTALS`); lưu trong đơn lúc tạo nên đổi cấp giữa ngày không đổi thưởng. Tinh Thạch ghi sổ `garden.order`. | Tối đa 1 Tinh Thạch/ngày vì giá Tinh Thạch chưa chốt (P15); tăng sau khi có số đo. Đơn tạo trước bản này không có thưởng thêm tới 0 giờ hôm sau. |
| G27 | **Hạt rơi từ quái** làm ở phase items (P19, bảng rơi `data/drops`), không làm trong vườn: hạt vào thẳng Kho hạt của vườn, cấp cây ≈ cấp quái, tỉ lệ thấp. Đề bài: [PROMPT-monster-seeds.md](PROMPT-monster-seeds.md). | **Đã làm 2026-11-27** (P19c): entry bảng rơi `garden_seed {window}`, 2% (20000 ppm), 1 hạt, cửa sổ 3, trần 2 hạt/trận (`garden_seed_max_per_battle`), cho Bìa Rừng Lv1–5 và Rừng Sâu Lv5–10. Vườn chưa mở (`Garden == nil`) không rơi. Không đổi luật vườn, không thêm Tinh Thạch. Test: `seed_drops_test.go`. |
| G28 | **Thăm vườn bạn bè** (tưới giúp, bắt sâu giúp, hái trộm, giới hạn lượt/ngày): thiết kế ở PLAN-v2 mục 4.3. Owner chốt 2026-11-27: bạn bè tối đa 50, kết bạn hai chiều; **hái trộm là cơ chế game, chủ vườn không tắt được**, chỉ trộm cây đã chín mà chủ chưa thu. | **Bị chặn tới P06** (bạn bè + ghi an toàn vào nhân vật khác), đã ghi vào master plan. |

