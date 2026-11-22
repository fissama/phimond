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
| G14 | Chạm một ô làm việc hiển nhiên (bắt sâu > thu > tưới > gieo hạt vừa dùng). **v2:** thêm **Chăm vườn** (`garden.tend`, mở ở cấp vườn 5): một lệnh làm việc đó cho mọi chậu ở mọi tầng đã mở, chậu không làm được (kho đầy, hết hạt) thì bỏ qua; vẫn có **Bán hết kho**. | Bản đầu cần ~100 chạm mỗi vụ khi mở 3 tầng. Khóa tới cấp 5 để người mới học nhịp chạm từng chậu trước. |
| G15 | Vườn là màn phủ kín (canvas 2D theo bố cục đã duyệt `tools/garden_scene`), không vẽ bằng Three.js của world. World tạm dừng khi ở trong vườn; HUD world ẩn, chỉ giữ thông báo nổi. | Port thẳng cảnh đã duyệt, nhẹ, không đụng engine world. |
| G16 | Túi hạt/Sách dùng một tấm ảnh thu nhỏ `crop-thumbs.png` (sinh từ khung chín của 60 atlas) thay vì tải 60 atlas. | Mở Sách không phải tải ~13 MB. |
| G17 | Chỉ devserver: `GAME_GARDEN_TIME_SCALE=N` làm cây chín nhanh N lần (e2e dùng 12; chia cả `moist_full_from_s`). | Thử vòng chơi không phải chờ hàng phút. |
| G18 | Ngoài vườn: chấm đỏ ở nút Menu và số chậu cần chăm (chín/khát/có sâu) trên nút Linh Viên, tính theo giờ server mỗi 15 s, không cần server đẩy. | Người chơi biết lúc nào nên xuống vườn. |
| G19 | Bong bóng trạng thái phía trên cây: có sâu (viền đỏ) > chín (viền vàng, có quầng sáng) > khát; trùng thứ tự việc một chạm sẽ làm. Bỏ lá cắn `bug-bite-overlay` (bị nhầm là cây khác). | Nhìn cả tầng biết chạm vào đâu. |
| G20 | Art vòng 2 là **tùy chọn**: client chỉ tải id có trong `art-v2.gen.ts` (do `install_garden_art.py` ghi từ lô `garden-e` đã duyệt), chưa có thì vẽ tạm bằng canvas. | Codex vẽ và duyệt dần mà không phải sửa code hay chờ đủ lô. |

## Cân bằng bản nháp (chờ chủ dự án duyệt)

Mọi số nằm trong `tools/garden/garden_balance.py`; chạy lại để sinh `data/garden/*.json` và in bảng kiểm.

- Thời gian chín: 2 phút (Lv1) → 10 giờ (Lv100), tăng đều theo hàm mũ.
- Lãi mỗi lần thu tăng 5,5% mỗi cây mới (1 → ~24 vàng). Lãi **mỗi giờ** của cây sau thấp hơn cây trước: cây ngắn cho người online nhiều, cây dài cho người vào ít.
- Mô phỏng: 3 phiên/ngày lên Lv12 ngày 2, Lv20 ngày 6, Lv50 ngày 29, Lv100 ngày 60; 1 phiên/ngày lên Lv100 ngày 164.
- **Điểm cần chủ dự án quyết:** 15 cây đầu đều lãi 1,5 vàng/lần (giá 1 vàng làm tròn); lãi/giờ một ô lúc đầu khoảng 45 vàng khi chăm liên tục, so với 12 vàng mỗi quái đánh được. Có thể muốn giảm hoặc chuyển phần thưởng sang EXP/vật phẩm. Có **Chăm vườn** thì người cày càng dễ đạt mức này; xem [PLAN-v2.md](PLAN-v2.md) giai đoạn 3.
- Mô phỏng "1 phiên/ngày" của bản đầu giả định cây lớn trọn khi vắng nhà, điều luật cũ không cho; từ v2 (G9) giả định này mới đúng.
