# P17-07 — Lore 160 loài

- **Ngày:** 2026-12-24. **Trạng thái:** chờ owner duyệt.
- **Cột loài, tộc, hệ, sao, nơi sống, dung hợp** sinh từ `data/pets/species.json`, `data/world/levels.json`, `data/pets/special_recipes.json`. **Cột tập tính và chuyện kể** viết tay.
- Không đổi chỉ số, bãi quái hay công thức nào.

## 1. Ba điều chung

1. **Phần lớn chỉ là hàng xóm.** Chưa tới bốn phần mười số loài có dính tới tuyến chính. Số còn lại ăn, ngủ, cắp bánh.
2. **Cả 17 loài 4★ thường đều mang nửa dòng máu của một thần thú tứ tượng.** Đây là dữ liệu công thức đang có, truyện chỉ gọi tên nó ra.
3. **Cả 20 loài 5★ thường đều là cha mẹ của 15 thần thú 5★.** Vì vậy lời của Haru, "có khi tổ tiên của nó đang ngủ trong vườn nhà con", đúng theo nghĩa đen.

**Bất tử không phải xác sống đáng sợ.** Chúng là linh thú sinh từ chỗ ký ức đọng lâu, mang thói quen của người xưa. **Ác ma** là linh thú sinh ở nơi nhiều cảm xúc mạnh. Cả hai đều nuôi được, bình thường như mọi loài.

## 2. Nhóm vai trò

| Mã | Nhóm | Số loài |
|---|---|---|
| 1 | Phổ biến | 58 |
| 2 | Gắn đời sống NPC | 18 |
| 3 | Gắn lịch sử vùng | 23 |
| 4 | Bị tiếng gọi ảnh hưởng rõ | 6 |
| 5 | Giữ ký ức cổ | 9 |
| 6 | Văn minh đã mất | 1 |
| 7 | Mang nửa dòng máu tứ tượng | 17 |
| 8 | Hiếm, cha mẹ của thần thú 5★ | 20 |
| 9 | Huyền thoại | 36 |
| 10 | Có cá thể đặc biệt trong truyện | 14 |

Một loài có thể thuộc nhiều nhóm.

## 3. Quan hệ sinh thái đáng dùng

- **Rừng:** Hoa Tinh và Xích Linh Chi mọc theo bầy; Hoa Loa ăn hoa rụng; Sơn Chu bắt côn trùng nhỏ; Lam Lang đứng đầu, giữ cho bầy nào cũng không quá đông.
- **Biển:** Dực Long và Dạ Kiêu ăn cá; Phú Quý Quy chở san hô; Lôi Điểu báo mưa.
- **Sa mạc:** Xuyên Sơn Giáp đào hang dẫn nước, xương rồng và Sa Hạt sống nhờ, Kiếm Xỉ Hổ giữ chỗ.
- **Núi:** Miên Dương ăn cỏ gió; Đao Ba Hùng đánh dấu đất; Tê Điểu báo tuyết cho tất cả.
- **Cây Thế Giới:** Ách Vận Trùng ăn lá mục, Thạch Thứ Trùng đục phòng, hoa mọc trong phòng trống. Lá không rụng thì cả chuỗi kẹt.
- **Nhà Chờ:** Dung Nham Cự Nhân nấu, Thạch Khôi Lỗi lau, Ma Tướng gác, Ma Cơ diễn. Một quán trọ vẫn đang mở.

## 4. Toàn bộ roster

Cột *Truyện* ghi chương của [02](P17-02-main-story.md); trống là chỉ có trong đời sống thế giới.

### Thú — 23 loài

| ID | Loài | Hệ, sao | Nơi sống theo data | Tập tính, vai trò | Với con người, chuyện kể | Dung hợp | Nhóm | Truyện |
|---|---|---|---|---|---|---|---|---|
| 0070 | Kim Chủy Thú | Thổ, 1★ | Phong Ấn Cổ Địa 16–17; Cầu Thiên Thạch 20–21 | Mổ đá tìm khoáng, mỏ mòn thì mọc lại | Thợ mỏ theo nó, chia nó phần quặng vụn |  | 1 |  |
| 0071 | Xích Ưng | Hoả, 1★ | Bộ Lạc Hồ Lô 17–18 | Lượn vòng trên cột khí nóng cả ngày | Một trong ba linh thú khởi đầu; trẻ Hồ Lô ngắm nó để biết gió |  | 1,2 | Mở đầu |
| 0072 | Lâm Yêu | Thổ, 1★ | Bộ Lạc Hồ Lô 17–18; Cầu Thiên Thạch 20–21 | Ném quả vào người lạ, trúng thì vỗ tay | Fenwick đội nón sắt khi đi hái bầu |  | 1 |  |
| 0073 | Phú Quý Quy | Thuỷ, 1★ | Bờ Đông Ngọc Bích 10–12 | Mang san hô trên mai, sống rất lâu | Rinka tin gặp nó đầu ngày thì cả ngày may |  | 2 |  |
| 0074 | Lam Lang | Thổ, 1★ | Rừng Sâu Lục Bảo 5–10; Hoang Sa Vô Tận 18–19 | Săn theo đàn, có tiếng tru riêng cho từng việc | Người gác rừng học tiếng tru để báo tin |  | 1,4 | C1 |
| 0075 | Xuyên Sơn Giáp | Thổ, 1★ | Hoang Sa Vô Tận 18–19 | Đào hang dẫn nước, cuộn tròn khi sợ | Edda đi theo hang nó là gặp đất ẩm |  | 2 | C4: xoay đĩa đá |
| 0076 | Kiếm Xỉ Hổ | Thổ, 1★ | Hoang Sa Vô Tận 18–19 | Sống một mình, giữ đúng một chỗ suốt đời | Dân sa mạc tránh chỗ nó nằm, coi như nhà có chủ |  | 3,4 | C4 trận Lv20 |
| 0077 | Cực Băng Nga | Thuỷ, 2★ | *chưa có bãi* | Trượt bụng trên băng, đi đâu cũng xếp hàng | Trẻ núi mùa đông trượt theo sau |  | 2 |  |
| 0078 | Miên Dương | Thổ, 2★ | Dãy Phong Lĩnh 22–23; Tận Điện Cổ Tích 57–60 | Thích gió, nghe tiếng gọi quen là chạy | Kestra lấy lông dệt áo cho cả trại |  | 2,4 | C5 |
| 0079 | Mặc Ngư | Thuỷ, 2★ | *chưa có bãi* | Phun mực vẽ lên đá khi buồn chán | Sen mua mực của nó, thề là nó vẽ đẹp hơn mình |  | 1 |  |
| 0080 | Đao Ba Hùng | Thổ, 2★ | Dãy Phong Lĩnh 22–23; Tận Điện Cổ Tích 57–60 | Cào cây đánh dấu, ngủ cả mùa đông | Mirel đọc vết cào như đọc thư |  | 1 |  |
| 0081 | Nham Quy | Hoả, 3★ | Phòng Tinh Thạch 45–48; Tận Điện Cổ Tích 57–60 | Lưng nóng như bếp, rùa con ngủ trên đó | Người xưa nướng bánh trên mai |  | 3 | C10A |
| 0082 | Cự Nhĩ Tượng | Thổ, 3★ | Hành Lang Thạch Vệ 49–52 | Nhớ mọi con đường từng đi | Chở đá xây Di Tích Cổ, vẫn đi đúng tuyến cũ |  | 3 | C10A |
| 0083 | Cửu Vĩ Hồ | Hoả, 3★ | Hành Lang Thạch Vệ 49–52 | Mỗi đuôi giữ một lời nói dối và một lời nói thật | Rue hỏi nó chữ cổ, phải hỏi chín lần |  | 5 |  |
| 0084 | Thạch Viên | Thổ, 4★ | *chưa có bãi* | Ngồi thiền trên vách đá, rêu mọc kín vai | Jorin nhận nó là sư huynh | Tới: Bạch Hổ, Huyền Vũ | 7 | Nửa dòng máu Bạch Hổ và Huyền Vũ |
| 0085 | Tuyết Mao Quái | Thuỷ, 4★ | *chưa có bãi* | Lông dày, thích ném tuyết, ghét ở một mình | Người lạc trên núi tuyết hay tỉnh dậy trong ổ của nó | Tới: Bạch Hổ | 7 | Nửa dòng máu Bạch Hổ |
| 0086 | Ma Pháp Hùng Miêu | Quang, 4★ | *chưa có bãi* | Múa gậy rất giỏi, phép thì lúc được lúc không | Gánh xiếc kinh thành mời mãi không về | Tới: Chu Tước | 7 | Nửa dòng máu Chu Tước |
| 0087 | Bạch Hổ | Phong, 4★ thần thú | *chưa có bãi* | Đi không tiếng động, cát tự lấp dấu chân | Trấn nhánh Tây; sa mạc còn thờ dấu móng trên đĩa đá | Từ: Tử Thần + Thạch Viên / Hắc Long Vương + Tuyết Mao Quái / Tuyết Mao Quái + Thạch Thứ Trùng / Liệt Phong Ưng + Tuyết Mao Quái | 9 | Nhánh Tây |
| 0088 | Xích Viêm Lang | Hoả, 5★ | *chưa có bãi* | Chạy để lại vệt lửa không cháy cỏ | Đoàn buôn thấy vệt lửa thì biết đường phía trước an toàn | Tới: Kim Kỳ Lân | 8,9 |  |
| 0147 | Viễn Cổ Tuyết Nhân | Thuỷ, 5★ | *chưa có bãi* | Còn lại từ thời núi chưa có tên | Bước chân nó là thung lũng, người núi bảo thế | Tới: Cự Linh Mộc, Thiên Đường Điểu | 8,9 |  |
| 0148 | Vân Mao Đà | Thổ, 5★ thần thú | *chưa có bãi* | Lông là mây, đi qua sa mạc thì mưa | Bộ Lạc Hồ Lô múa mời nó mỗi mùa khô | Từ: Nguyệt Đài Lộc + Bạch Cốt Nữ Vương | 9 |  |
| 0149 | Kim Kỳ Lân | Quang, 5★ thần thú | *chưa có bãi* | Bước không làm gãy ngọn cỏ | Hiện ra ở nơi vừa có người làm việc tử tế, theo lời kể | Từ: Thiết Giáp Long + Xích Viêm Lang | 9 |  |
| 0153 | Nguyệt Đài Lộc | Thổ, 5★ | *chưa có bãi* | Gạc giữ ánh trăng, đêm rằm sáng nhất | Người địa đạo mơ được thấy nó một lần | Tới: Vân Mao Đà | 8,9 |  |

### Chim — 21 loài

| ID | Loài | Hệ, sao | Nơi sống theo data | Tập tính, vai trò | Với con người, chuyện kể | Dung hợp | Nhóm | Truyện |
|---|---|---|---|---|---|---|---|---|
| 0089 | Phong Điểu | Phong, 1★ | Bờ Đông Ngọc Bích 10–12 | Bay ngược gió để tập cánh | Dân biển thả diều cùng nó |  | 1 |  |
| 0090 | Biên Bức | Ám, 1★ | *chưa có bãi* | Treo ngủ thành hàng, con cuối hàng luôn thức | Thợ hang mang theo để biết chỗ thiếu khí |  | 1 |  |
| 0091 | Hoa Quan Điểu | Phong, 1★ | Vực Hải Lam 13–14 | Khoe mào hoa, đổi bạn bằng điệu múa | Pua nhặt mào rụng cài tóc |  | 1 |  |
| 0092 | Lôi Điểu | Phong, 1★ | Vực Hải Lam 13–14 | Bay trong mưa, lông toé tia lửa nhỏ | Maro xem nó đậu là lên bờ |  | 1 |  |
| 0093 | Ma Ưng | Ám, 1★ | *chưa có bãi* | Lượm đồ rơi trên đường mang về tổ | Người mất đồ nhìn lên cây trước khi đi báo |  | 1 |  |
| 0094 | Dạ Kiêu | Phong, 1★ | Bờ Tây Hoàng Sa 12–13 | Ăn cá đêm, mắt sáng như đèn | Kuri đi hái rong đêm nhờ ánh mắt nó |  | 1 |  |
| 0095 | Thiết Ưng | Phong, 1★ | Bờ Tây Hoàng Sa 12–13 | Mài mỏ trên xác thuyền | Mẩu sắt nó mổ ra bán được cho thợ rèn |  | 1 |  |
| 0096 | Ưng Yêu | Ám, 2★ | Hốc Cổ Thụ 49–52; Tận Cùng Thời Không 57–60; Tháp Chim | Nhại giọng người, chỉ nhớ câu cuối | Lars nói chuyện với nó cho đỡ buồn |  | 1 |  |
| 0097 | Độc Nhãn Bức | Ám, 2★ | Hốc Cổ Thụ 49–52; Tận Cùng Thời Không 57–60; Tháp Chim | Nhìn một mắt nên hay đâm vào cột | Zane bọc rơm quanh cột tháp cho nó |  | 1 |  |
| 0098 | Mộ Nha | Ám, 2★ | Hốc Cổ Thụ 49–52; Tháp Chim | Đậu trên nóc nhà có người đi xa | Người ta tưởng điềm xấu; thật ra nó giữ chỗ chờ |  | 2 |  |
| 0099 | Tê Điểu | Phong, 2★ | Sơn Đạo Phong Vân 23–24; Tháp Chim | Kêu trước khi tuyết rơi | Nolan nghe nó hơn nghe người |  | 2 |  |
| 0100 | Độc Trảo Anh Vũ | Phong, 3★ | Rừng Hoàng Hôn 53–56; Tháp Chim | Nói tục nếu lỡ học phải | Yves đổ lỗi cho lữ khách |  | 1 |  |
| 0101 | Sư Thứu | Phong, 3★ | Rừng Hoàng Hôn 53–56; Tháp Chim | Ấp trứng cho loài khác nếu tổ bỏ không | Huy hiệu của đội tuần tra trời thời xưa |  | 3 |  |
| 0102 | Hồng Vũ Ưng | Hoả, 3★ | Tháp Chim | Lông rực lúc bình minh, xỉn dần tới tối | Zane tính giờ tụng kinh theo màu lông nó |  | 1 |  |
| 0103 | Đại Phúc Điểu | Phong, 4★ | **Gác Tháp Chim tầng 9**; **Gác Tháp Chim tầng 29** | Ăn nhiều, thương con, bụng làm trống báo giờ | Chim sứ mang di sản từ Cây về; người ta xoa bụng cầu may | Tới: Chu Tước | 7,10 | C14 tầng 9, 29 |
| 0104 | Liệt Phong Ưng | Phong, 4★ | **Gác Tháp Chim tầng 19** | Bay nhanh nhất đàn, già rồi vẫn không chịu nhận | Kể chuyện hay hơn mọi con chim khác | Tới: Bạch Hổ | 7,10 | C14 tầng 19 |
| 0105 | Chu Tước | Hoả, 4★ thần thú | *chưa có bãi* | Bay ngang thì mùa đổi | Trấn nhánh Nam, nơi gió bắt đầu | Từ: Đại Phúc Điểu + Sa Thi Vương / Đại Phúc Điểu + Tam Thủ Hải Long / Đại Phúc Điểu + Ma Pháp Hùng Miêu / Đại Phúc Điểu + Thủy Tinh Ma Kính | 9 | Nhánh Nam |
| 0106 | Địa Ngục Quái Điểu | Ám, 5★ | **Gác Tháp Chim tầng 39** | Săn đêm ở những vực sâu, tiếng kêu làm nến tắt | Bà con tháp doạ trẻ bằng nó; thật ra nó sợ người | Tới: Huyết Ma Vương, Ái Thần Điểu | 8,9 | Tầng 39: con thứ bảy là chim đầu đàn bị biến dạng, không thuộc loài này từ đầu |
| 0107 | Kim Sí Đại Bằng | Phong, 5★ | *chưa có bãi* | Vỗ một cái cánh là qua một dãy núi | Bản đồ đầu tiên của thế giới vẽ theo đường nó bay | Tới: Hắc Kỵ Vương, Thiên Đường Điểu | 8,9 |  |
| 0150 | Thiên Đường Điểu | Thuỷ, 5★ thần thú | *chưa có bãi* | Chỉ đậu trên nước | Thuỷ thủ thấy nó thì thôi cãi nhau | Từ: Viễn Cổ Tuyết Nhân + Kim Sí Đại Bằng | 9 |  |
| 0152 | Ái Thần Điểu | Quang, 5★ thần thú | *chưa có bãi* | Kết đôi trọn đời, bay chung một cặp cánh | Đám cưới Bến Ngư Châu treo lông vũ của nó | Từ: Địa Ngục Quái Điểu + Độc Đằng Nữ | 9 |  |

### Côn trùng — 20 loài

| ID | Loài | Hệ, sao | Nơi sống theo data | Tập tính, vai trò | Với con người, chuyện kể | Dung hợp | Nhóm | Truyện |
|---|---|---|---|---|---|---|---|---|
| 0108 | Độc Phong | Thổ, 1★ | Tai Ương Sa Mạc 19–20 | Xây tổ đất cứng như đá, giữ tổ rất dữ | Tổ bỏ hoang làm lò nướng tốt |  | 1 | C4 |
| 0109 | Sa Hạt | Thổ, 1★ | Tai Ương Sa Mạc 19–20 | Nằm dưới cát đợi mát trời | Một trong ba linh thú khởi đầu; Brisa giữ một con canh kho |  | 1,2 | Mở đầu |
| 0110 | Thiết Đường Lang | Thổ, 1★ | *chưa có bãi* | Đứng im như cành sắt, chờ | Gorun học cách rèn lưỡi hái từ càng của nó |  | 1 |  |
| 0111 | Hoa Loa | Thuỷ, 1★ | Rừng Sâu Lục Bảo 5–10; Đảo Phú Quý 14–15 | Mang hoa trên vỏ, bò tới đâu hoa rụng tới đó | Người ta ngắm vệt hoa để biết nó đi đâu |  | 1 |  |
| 0112 | Sơn Chu | Thổ, 1★ | Rừng Sâu Lục Bảo 5–10 | Giăng lưới giữa hai cây xa nhau nhất nó tìm được | Mero đi đường nào cũng cúi đầu |  | 1 |  |
| 0113 | Thiên Ngưu | Thổ, 1★ | *chưa có bãi* | Húc nhau giành mật | Trẻ quê nuôi đấu, thua thì thả về |  | 1 |  |
| 0114 | Kiếm Giáp Trùng | Thổ, 1★ | *chưa có bãi* | Càng như kiếm, dùng để tỉa cành | Oren thuê nó tỉa hàng rào |  | 1 |  |
| 0115 | Thứ Sa Trùng | Thổ, 2★ | Cây Thế Giới | Đào đường hầm trong vỏ cây | Vik lấp mỗi sáng, nó đào mỗi tối |  | 1 |  |
| 0116 | Cự Trảo Trùng | Thổ, 2★ | Cây Thế Giới | Vuốt to, ôm được cả con non của loài khác | Hay bế nhầm con nhà hàng xóm |  | 1 |  |
| 0117 | Độc Giác Trùng | Thổ, 2★ | Cây Thế Giới | Sừng rung khi có độc trong nước | Willa thả vào giếng để thử |  | 1 |  |
| 0118 | Hoa Vũ Điệp | Phong, 2★ | Cây Thế Giới | Bay thành đám, phấn làm người ta buồn ngủ | Lam Sương sợ đúng loài này |  | 2 | C10B |
| 0119 | Ký Cư Giải | Thuỷ, 3★ | Cây Thế Giới; Mật thất Cây Thế Giới | Đổi vỏ theo đàn, con lớn nhường con nhỏ | Người gốc cây để sẵn nồi cũ cho nó chọn |  | 2 |  |
| 0120 | Cự Ngao Hà | Thuỷ, 3★ | Cây Thế Giới; Mật thất Cây Thế Giới | Đánh trống bằng càng | Lễ hội dưới gốc cây lấy nhịp từ nó |  | 1 |  |
| 0121 | Thủy Bào Hải Mã | Thuỷ, 3★ | Cây Thế Giới; Mật thất Cây Thế Giới | Ở trong bọt nước, vỡ bọt là dỗi | Con đực giữ con non |  | 1 |  |
| 0122 | Ách Vận Trùng | Ám, 4★ | **Gác Cây Thế Giới tầng 29** | Ăn thứ đã mục, dọn sạch cho mầm mọc | Bị mang tiếng xấu; thiếu nó thì rừng nghẹt lá | Tới: Thanh Long | 7,10 | C13 tầng 29 |
| 0123 | Thạch Thứ Trùng | Thổ, 4★ | **Gác Cây Thế Giới tầng 39** | Đục gỗ thành phòng, mỗi phòng cất một thứ | Thợ mộc xưa học cách ghép mộng từ nó | Tới: Thanh Long, Bạch Hổ | 7,10 | C13 tầng 39 |
| 0124 | Địa Huyệt Ma Trùng | Thổ, 5★ | *chưa có bãi* | Đào sâu nhất trong các loài, chưa ai biết để tìm gì | Elric nghe tiếng nó dưới chân vào ngày lặng gió | Tới: Thần Tướng Cự Ma, Độc Hạt Vương | 8,9 |  |
| 0125 | Điệp Hậu | Quang, 5★ | *chưa có bãi* | Cánh phủ kín một khoảng trời khi di cư | Nghe nói mơ thấy nó thì sáng dậy hết giận | Tới: Kim Quan Chu Hậu, Linh Tiên Hoa Hương | 8,9 |  |
| 0126 | Kim Quan Chu Hậu | Thổ, 5★ thần thú | *chưa có bãi* | Cai quản một đàn bằng mùi hương | Vương miện của các nữ hoàng cổ phỏng theo đầu nó | Từ: Điệp Hậu + Thượng Cổ Đồ Đằng | 9 |  |
| 0151 | Độc Hạt Vương | Thổ, 5★ thần thú | *chưa có bãi* | Ông tổ sa mạc, lột xác thành cồn cát | Sa Hạt con được kể là cháu mấy trăm đời của nó | Từ: Địa Huyệt Ma Trùng + Đao Ma Huyết Giáp | 9 |  |

### Thực vật — 20 loài

| ID | Loài | Hệ, sao | Nơi sống theo data | Tập tính, vai trò | Với con người, chuyện kể | Dung hợp | Nhóm | Truyện |
|---|---|---|---|---|---|---|---|---|
| 0021 | Tiên Chưởng | Thổ, 1★ | Hành Lang Rêu Biếc 35–36 | Trữ nước trong thân, thích đứng giữa trưa | Một trong ba linh thú khởi đầu; Edda uống nhờ nước của nó khi đi lạc |  | 1,2 | Mở đầu |
| 0022 | Hoa Tinh | Quang, 1★ | Bìa Rừng Lục Bảo 1–5; Hành Lang Rêu Biếc 35–36 | Nhảy nhót theo bầy, ngủ khi trời râm | Trẻ kinh thành đuổi theo vì nó hay cắp bánh |  | 1 | C1, C2 |
| 0023 | Xích Linh Chi | Thổ, 1★ | Bìa Rừng Lục Bảo 1–5; Hốc San Hô Tím 36–37 | Mọc thành vòng quanh gốc cây già, đụng vào là cả vòng chạy | Tuli dùng nó để biết đất tốt; Willa làm thuốc từ mũ rụng |  | 1 | C1 |
| 0024 | Bích Hồ Thảo | Thổ, 1★ | Hốc San Hô Tím 36–37 | Bám trần hang, thả rễ hứng nước | Fara trồng quanh lều cho mát |  | 1 |  |
| 0025 | Hải Quỳ | Thuỷ, 1★ | Đoạn Thủy Quang 37–38 | Xoè ra theo nhịp nước, khép lại khi có tiếng động | Gwen nhìn nó để biết dòng sắp đổi |  | 1 | C8 |
| 0026 | Quỷ Mộc | Thổ, 1★ | Đoạn Thủy Quang 37–38 | Giả làm cây khô, ngáy khe khẽ | Thợ gỗ gõ ba cái trước khi chặt, phòng nhầm |  | 1 |  |
| 0027 | Quỷ Diện Quả | Ám, 1★ | Đoạn Thủy Quang 37–38 | Vỏ nứt thành mặt người, mỗi quả một nét mặt | Người địa đạo chọn quả mặt cười để treo cửa |  | 1 |  |
| 0028 | Thủy Linh | Thuỷ, 2★ | Ngã Ba Đêm Xanh 38–39; Cây Thế Giới | Chảy từ vũng này sang vũng khác, mang theo thứ người ta bỏ quên | Ai mất đồ lặt vặt thì hỏi nó trước |  | 5 | C8: con ở ngã ba giữ công thức canh |
| 0029 | Trúc Linh | Thổ, 2★ | Ngã Ba Đêm Xanh 38–39; Cây Thế Giới | Mọc thẳng nơi có người hát, cong đi nơi có tiếng cãi nhau | Làng cũ trồng quanh sân làng |  | 2 |  |
| 0030 | Thực Nhân Hoa | Thổ, 2★ | Đáy Địa Đạo 39–40; Cây Thế Giới | Ngồi một chỗ há miệng chờ, tiêu hoá rất lâu | Ines dời gốc nó sang chỗ nhiều nước, giờ nó giữ hang sạch ruồi |  | 1 | C8 trận Lv40 |
| 0031 | Kim Thứ Quả | Thổ, 2★ | Đáy Địa Đạo 39–40; Cây Thế Giới | Bắn gai khi giật mình, xin lỗi bằng cách rụng quả | Quả nướng ăn được, nhớ nhổ gai |  | 1 |  |
| 0032 | Chu Thần Hoa | Thổ, 3★ | Cây Thế Giới; Mật thất Cây Thế Giới | Hoa nở đỏ một lần trong đời, cả rừng nở theo | Vik ghi ngày nở của từng cây vào cán rìu |  | 5 |  |
| 0033 | Thái Dương Hoa | Quang, 3★ | Lối Mây Tím 41–44; Bờ Hồ Vân Ảnh 45–48; Cây Thế Giới; Mật thất Cây Thế Giới | Quay theo mặt trời; ở Tinh Không thì đứng yên một hướng | Joss dùng nó làm đồng hồ, rồi chịu thua |  | 1 | C10B |
| 0034 | Quỷ Nam Qua | Ám, 3★ | Lối Mây Tím 41–44; Tận Cùng Thời Không 57–60; Cây Thế Giới; Mật thất Cây Thế Giới | Đi thành hàng mỗi khi trời chạng vạng | Lễ hội mùa của Tử Vân Lâm rước nó đi đầu |  | 2 | C10B |
| 0035 | Mộc Trưởng Lão | Thổ, 4★ | **Gác Cây Thế Giới tầng 9**; **Gác Cây Thế Giới tầng 49** | Mỗi năm thêm một nếp nhăn, thích nghe kể chuyện hơn kể chuyện | Trẻ con leo lên râu ông ngồi, ông giả vờ ngủ | Tới: Thanh Long | 7,10 | C13 tầng 9, 49 |
| 0036 | Tam Thủ Thực Hoa | Thổ, 4★ | **Gác Cây Thế Giới tầng 19** | Ba cái đầu ba tính, chỉ đồng lòng khi bảo vệ hạt giống | Willa phải mang ba phần bằng nhau, thiếu là hỏng chuyện | Tới: Huyền Vũ | 7,10 | C13 tầng 19 |
| 0037 | Độc Đằng Nữ | Thổ, 5★ | **Gác Cây Thế Giới tầng 59** | Quấn lấy thứ nó yêu và không biết cách khác | Vườn bỏ hoang nào giữ được tường thì thường nhờ nó | Tới: Linh Tiên Hoa Hương, Ái Thần Điểu | 8,10 | C13 tầng 59 |
| 0038 | Bách Hoa Tiên Tử | Quang, 5★ | *chưa có bãi* | Đi tới đâu hoa nở tới đó, đi khỏi thì hoa vẫn ở lại | Người ta trồng một luống trống trước nhà để mời nó | Tới: Cự Linh Mộc | 8,9 |  |
| 0144 | Linh Tiên Hoa Hương | Quang, 5★ thần thú | *chưa có bãi* | Hương làm vết thương thôi đau | Y sư nào cũng treo một nhánh khô trước cửa | Từ: Độc Đằng Nữ + Điệp Hậu | 9 |  |
| 0145 | Cự Linh Mộc | Thổ, 5★ thần thú | *chưa có bãi* | Cả một khu rừng mọc trên vai | Có làng dọn tới ở mà mười năm sau mới biết | Từ: Bách Hoa Tiên Tử + Viễn Cổ Tuyết Nhân | 9 |  |

### Rồng — 17 loài

| ID | Loài | Hệ, sao | Nơi sống theo data | Tập tính, vai trò | Với con người, chuyện kể | Dung hợp | Nhóm | Truyện |
|---|---|---|---|---|---|---|---|---|
| 0039 | Dực Long | Phong, 1★ | Bờ Đông Ngọc Bích 10–12; Đảo Phú Quý 14–15 | Bay đường dài theo sao và theo đèn, nghỉ trên cột buồm | Dân biển để phần mẻ cá đầu cho nó |  | 1,4 | C3: cả đàn lạc đường |
| 0040 | Xích Quan Long | Hoả, 1★ | Phong Ấn Cổ Địa 16–17 | Phơi mào dưới nắng để doạ kẻ khác, thật ra nhát | Lái buôn mua mào rụng làm quạt |  | 1 |  |
| 0041 | Cốt Xà | Thổ, 1★ | Phong Ấn Cổ Địa 16–17; Cầu Thiên Thạch 20–21 | Lột da để lại nguyên bộ xương ngoài trong khe đá | Loren lượm về treo cửa đuổi chuột |  | 3 |  |
| 0042 | Tiểu Ma Long | Ám, 1★ | *chưa có bãi* | Nghịch ngợm, thích trộm đồ sáng, chơi chán thì trả | Mất khuyên tai thì để cửa sổ mở, vài hôm là có lại |  | 1 |  |
| 0043 | Thứ Bối Long | Thổ, 2★ | Hẻm Gió Gào 21–22; Sơn Đạo Phong Vân 23–24 | Cuộn tròn chặn đường hẹp khi có con non | Người núi thấy nó cuộn là quay đầu, không ai giận |  | 1 |  |
| 0044 | Cốt Trảo Long | Thổ, 2★ | Hẻm Gió Gào 21–22; Sơn Đạo Phong Vân 23–24 | Tiếng gầm vang trong hẻm gấp mười lần thân hình | Trẻ trại Phong Thạch tập gầm đua với nó |  | 1 | C5: Tiếng Gào Trong Hẻm |
| 0045 | Nham Long | Thổ, 2★ | Hẻm Gió Gào 21–22; Đỉnh Thiên Phong 24–25 | Đi đúng những lối cũ trên đá, lối nào mòn là lối của nó | Người ta đục cầu theo lối nó đi |  | 1,3 | C5 trận Lv25 |
| 0046 | Tiêm Nha Long | Thổ, 2★ | Dãy Phong Lĩnh 22–23; Đỉnh Thiên Phong 24–25 | Mài răng trên băng, thích gặm chuông gió | Kestra mất ba cái chuông vì nó |  | 1 |  |
| 0047 | Viêm Long | Hoả, 3★ | Phòng Tượng Cổ 41–44; Thâm Sảnh Ngọc Lục 53–56 | Ngủ trong lò đá cổ, làm ấm cả sảnh | Neth pha trà cạnh nó |  | 1 | C10A |
| 0048 | Lôi Long | Phong, 3★ | *chưa có bãi* | Bay trước cơn dông nửa ngày | Thuyền trưởng nào cũng muốn có một con đậu trên cột buồm |  | 1 |  |
| 0049 | Phỉ Thúy Long | Thổ, 3★ | Phòng Tinh Thạch 45–48; Thâm Sảnh Ngọc Lục 53–56 | Ăn đá quý, thải ra cát xanh | Thợ xưa nuôi để mài ngọc |  | 3 | C10A |
| 0050 | Tam Thủ Hải Long | Thuỷ, 4★ | *chưa có bãi* | Ba đầu thay nhau ngủ, không lúc nào nhắm hết mắt | Dân bến cúng ba bát cơm, sợ có đầu tị | Tới: Chu Tước | 7 | Nửa dòng máu Chu Tước |
| 0051 | Hắc Long Vương | Ám, 4★ | *chưa có bãi* | Bay đêm, thích nơi không có ánh đèn | Người đi đêm thấy sao tắt một khoảng là biết nó ngang qua | Tới: Bạch Hổ | 7 | Nửa dòng máu Bạch Hổ |
| 0052 | Thái Cổ Thánh Long | Quang, 5★ | *chưa có bãi* | Rất già, nói chuyện với đá | Khắc trên cột Di Tích Cổ, chỗ nào có nó thì chữ đọc dễ hơn | Tới: Long Thần Song Ấn | 8,9 |  |
| 0154 | Thiết Giáp Long | Thổ, 5★ | *chưa có bãi* | Vảy là quặng, mỗi năm thay một lớp | Gorun giữ một cái vảy, không chịu bán | Tới: Kim Kỳ Lân | 8,9 |  |
| 0155 | Tinh Vân Long | Quang, 5★ | *chưa có bãi* | Trong mình có cả bầu trời đêm | Tinh Không không có đêm, nên chỉ thấy sao trên lưng nó | Tới: Đăng Thần | 5,8 | C10B trận Lv60 |
| 0159 | Long Thần Song Ấn | Quang, 5★ thần thú | *chưa có bãi* | Hai ấn sáng tối trên trán, thay nhau thức | Khế Ước đầu tiên được cho là khắc theo dáng nó | Từ: Thái Cổ Thánh Long + Nhân Sư | 9 |  |

### Linh thể — 18 loài

| ID | Loài | Hệ, sao | Nơi sống theo data | Tập tính, vai trò | Với con người, chuyện kể | Dung hợp | Nhóm | Truyện |
|---|---|---|---|---|---|---|---|---|
| 0127 | Bảo Tương Yêu | Thổ, 1★ | Oán Linh Cổ Đạo 30–31; Thâm Cung Tịch Diệt 32–33 | Ôm chặt chiếc hòm, bên trong thường trống | Người lăng gửi đồ cho nó giữ, chưa từng mất |  | 3 | C7 |
| 0128 | Phong Xa Linh | Phong, 1★ | *chưa có bãi* | Quay theo gió, ngủ khi lặng | Cối xay của Oren có một con ở trong |  | 2 |  |
| 0129 | Nham Quái | Hoả, 1★ | *chưa có bãi* | Lăn xuống dốc cho vui rồi trèo lên lại | Người đi núi tránh giờ nó chơi |  | 3 |  |
| 0130 | Quỷ Diện Thạch | Thổ, 1★ | Oán Linh Cổ Đạo 30–31; Thâm Cung Tịch Diệt 32–33 | Đứng cạnh bia, giữ nét mặt của người nằm dưới | Con cháu tới nhìn mặt đá để nhớ mặt ông bà |  | 3 | C7 |
| 0131 | Hư Ảnh | Ám, 1★ | Oán Linh Cổ Đạo 30–31; Thần Lăng Vĩnh Miên 33–34 | Bóng của người không còn đó, làm lại việc cuối cùng họ làm | Alder chào từng cái, vài cái chào lại |  | 4,5 | C7 trận Lv35 |
| 0132 | Ma Đạo Thư | Quang, 2★ | Rừng Hoàng Hôn 53–56; Lâu Đài Ma | Tự lật trang khi có người ngồi gần | Olin mượn đọc, lần nào cũng bị nó sửa lỗi |  | 5 |  |
| 0133 | Ma Kiếm | Ám, 2★ | Tuyệt Vọng Chi Địa 31–32; Thần Lăng Vĩnh Miên 33–34; Lâu Đài Ma | Thanh kiếm tìm người cầm, tính rất kén | Vệ binh lăng xưa chôn kiếm cùng mình |  | 3 |  |
| 0134 | Thạch Khôi Lỗi | Thổ, 3★ | Lâu Đài Ma; Mật thất Lâu Đài Ma | Làm nốt việc được giao, việc xong thì đứng im | Tove giao việc lau cầu thang, nó lau ba trăm năm |  | 3 |  |
| 0135 | Tiểu Sửu Hạp | Ám, 3★ | Bờ Hồ Vân Ảnh 45–48; Lâu Đài Ma; Mật thất Lâu Đài Ma | Bật ra đúng lúc không ai ngờ | Đồ chơi của trẻ con ở Nhà Chờ |  | 2 |  |
| 0136 | Thảo Nhân Binh | Thổ, 3★ | Lâu Đài Ma; Mật thất Lâu Đài Ma | Đuổi quạ, dọn cỏ, sợ lửa | Vườn rau Nhà Chờ có một hàng |  | 2 |  |
| 0137 | Thủy Tinh Ma Kính | Quang, 4★ | **Gác Lâu Đài Ma tầng 29** | Chiếu lại điều người soi hay nghĩ tới | Người xưa soi trước khi đi xa, để nhớ mặt nhà mình | Tới: Chu Tước | 7,10 | C12 tầng 29 |
| 0138 | Dung Nham Cự Nhân | Hoả, 4★ | **Gác Lâu Đài Ma tầng 39** | Giữ lửa, buồn khi không ai ăn cơm nóng | Làng cổ nào có nó thì mùa đông không ai cảm lạnh | Tới: Huyền Vũ | 7,10 | C12 tầng 39 |
| 0139 | Huyền Vũ | Thuỷ, 4★ thần thú | *chưa có bãi* | Đi chậm tới mức người ta xây nhà trên lưng | Trấn nhánh Bắc, nơi nước ngầm đổ về | Từ: Dung Nham Cự Nhân + Tam Thủ Thực Hoa / Dung Nham Cự Nhân + Thạch Viên | 9 | Nhánh Bắc |
| 0140 | Nhân Sư | Thổ, 5★ | *chưa có bãi* | Hỏi câu đố, trả lời sai thì nó buồn thay | Phòng Tượng Cổ có tượng nó, nhìn hướng nào tuỳ ngày | Tới: Long Thần Song Ấn, Ma Chủ Song Cực | 8,9 |  |
| 0141 | Thượng Cổ Đồ Đằng | Thổ, 5★ | *chưa có bãi* | Mặt gỗ kể chuyện khi có trống | Dân Cổ Điện Tế Lễ dựng nó giữa sân | Tới: Kim Quan Chu Hậu, Đăng Thần | 8,9 |  |
| 0142 | Thần Tướng Cự Ma | Thổ, 5★ thần thú | *chưa có bãi* | Cầm vũ khí của kẻ nó từng thua, để nhớ | Tượng canh cửa của nhiều thành phỏng theo nó | Từ: Hộ Vệ Thạch Linh + Địa Huyệt Ma Trùng | 9 |  |
| 0143 | Đăng Thần | Phong, 5★ thần thú | *chưa có bãi* | Ngủ trong đèn, ghét bị đánh thức vì việc nhỏ | Ai ước điều nhỏ thì nó cho hai lần, cho xong chuyện | Từ: Thượng Cổ Đồ Đằng + Tinh Vân Long | 9 |  |
| 0158 | Hộ Vệ Thạch Linh | Thổ, 5★ | *chưa có bãi* | Làm theo lệnh khắc trên ngực | Những con ở Di Tích Cổ còn nhận lệnh từ thời vua | Tới: Thần Tướng Cự Ma | 6,8,10 | C10A trận Lv60 |

### Ác ma — 21 loài

| ID | Loài | Hệ, sao | Nơi sống theo data | Tập tính, vai trò | Với con người, chuyện kể | Dung hợp | Nhóm | Truyện |
|---|---|---|---|---|---|---|---|---|
| 0053 | Tiểu Ác Ma | Hoả, 1★ | Cổng Tai Kiếp 27–28 | Đốt đuôi nhau cho vui | Đầu bếp đảo nhờ nhóm lửa, trả công bằng ớt |  | 1 |  |
| 0054 | Hải Yêu | Thuỷ, 1★ | *chưa có bãi* | Hát để rủ cá, không phải để rủ người | Oan nhất biển: thuyền đắm vì nghe hát rồi quên lái |  | 1 |  |
| 0055 | Tiểu Ma Nhãn | Ám, 1★ | Cổng Tai Kiếp 27–28 | Nhìn chằm chằm mọi thứ mới | Quinn để một con cạnh quầy, trộm tự thấy ngượng |  | 1 |  |
| 0056 | Long Trảo Quỷ | Ám, 1★ | Oán Linh Hải Đạo 28–29 | Bơi sát đáy, thò móng lên kéo rong | Ulric gỡ rong trên móng cho nó, nó trả bằng tôm |  | 1 |  |
| 0057 | Dạ Xoa | Hoả, 1★ | Oán Linh Hải Đạo 28–29 | Chạy đua với bóng mình lúc hoàng hôn | Đưa thư trên đảo thời trước |  | 2 |  |
| 0058 | Ngục Khuyển | Hoả, 1★ | Oán Linh Hải Đạo 28–29 | Trung thành tới bướng, chọn một người là theo tới cùng | Con chó của Ulric là loài này |  | 2 | C12 tầng 19 và 39 |
| 0059 | Ma Giáp Binh | Hoả, 2★ | Tuyệt Vọng Hải Địa 29–30; Lâu Đài Ma | Áo giáp là vỏ, lớn lên thì thay | Bến cảng cũ dùng nó bốc hàng nặng |  | 3 |  |
| 0060 | Ngục Thú | Thổ, 2★ | Lâu Đài Ma | Nằm chắn cửa, ai quen thì nhấc đuôi cho qua | Tove đặt tên cho từng con theo số phòng |  | 3 |  |
| 0061 | Ma Trư | Ám, 2★ | Tuyệt Vọng Hải Địa 29–30; Lâu Đài Ma | Ủi đất tìm củ, để lại những luống thẳng tắp | Người sống sót trồng khoai theo luống nó ủi |  | 1 |  |
| 0062 | Dương Đầu Ma | Ám, 2★ | Tuyệt Vọng Hải Địa 29–30; Lâu Đài Ma | Đếm kẻ qua lại, không cho đếm thiếu | Từng soát vé ở bến Tiễn Linh |  | 3 | C6 trận Lv30 |
| 0063 | Ma Tướng | Hoả, 3★ | Lâu Đài Ma; Mật thất Lâu Đài Ma | Đi đi lại lại trong sảnh, chỉnh lại những bức tranh bị lệch | Bảo vệ của Nhà Chờ, chưa ai bảo nó hết ca |  | 3 |  |
| 0064 | Ma Cơ | Ám, 3★ | Lâu Đài Ma; Mật thất Lâu Đài Ma | Pha trò làm người ta khóc rồi cười | Diễn viên của Nhà Chờ, vẫn diễn mỗi tối |  | 3 |  |
| 0065 | Chiêm Tinh Quỷ | Ám, 3★ | Lâu Đài Ma; Mật thất Lâu Đài Ma | Đọc sao qua trần nhà, hay đúng những chuyện không ai hỏi | Khách trọ xem bói giết thời gian |  | 5 |  |
| 0066 | Đại Ác Ma | Ám, 4★ | **Gác Lâu Đài Ma tầng 9**; **Gác Lâu Đài Ma tầng 49** | Lớn lên bằng nỗi lo của người khác | Gọi đúng tên nỗi lo thì nó nhỏ lại | Tới: Thanh Long | 7,10 | C12 tầng 9, 49 |
| 0067 | Địa Ngục Ma Vương | Hoả, 4★ | **Gác Lâu Đài Ma tầng 19** | Khoá mọi cánh cửa nó đi qua | Người ta nhờ nó khoá, rồi quên nhờ mở | Tới: Thanh Long | 7,10 | C12 tầng 19 |
| 0068 | Thanh Long | Thuỷ, 4★ thần thú | *chưa có bãi* | Uốn mình theo dòng nước ngầm, chưa ai thấy trọn thân | Trấn nhánh Đông, nơi mọi mầm cây bắt đầu | Từ: Đại Ác Ma + Thạch Thứ Trùng / Địa Ngục Ma Vương + Mộc Trưởng Lão / Địa Ngục Ma Vương + Ách Vận Trùng | 9 | Nhánh Đông |
| 0069 | Đọa Thiên Sứ | Ám, 5★ | **Gác Lâu Đài Ma tầng 59** | Thiên sứ gánh nỗi đau của người khác tới khi bay không nổi | Người ta từng thắp đèn cho chúng ở mọi quảng trường | Tới: Ma Chủ Song Cực | 8,9 | Noemi là một cá thể riêng |
| 0146 | Huyết Ma Vương | Ám, 5★ thần thú | *chưa có bãi* | Uống ánh hoàng hôn, không uống máu như lời đồn | Bị oan vì cái tên | Từ: Ma Nhãn Hư Không + Địa Ngục Quái Điểu | 9 |  |
| 0156 | Đao Ma Huyết Giáp | Hoả, 5★ | *chưa có bãi* | Giáp đỏ mài từ những trận không ai nhớ | Dân Huyết Chiến Đài lấy tên nó đặt cho đội | Tới: Độc Hạt Vương | 8,9 |  |
| 0157 | Ma Nhãn Hư Không | Ám, 5★ | *chưa có bãi* | Nhìn vào chỗ không có gì và thấy thứ gì đó | Chiêm tinh gia sợ nhất ánh mắt nó | Tới: Minh Giới Nữ Đế, Huyết Ma Vương | 8,9 |  |
| 0160 | Ma Chủ Song Cực | Ám, 5★ thần thú | *chưa có bãi* | Hai mặt không bao giờ đồng ý với nhau | Người ta gọi tên nó khi phân vân, rồi tung đồng xu | Từ: Đọa Thiên Sứ + Nhân Sư | 9 |  |

### Bất tử — 20 loài

| ID | Loài | Hệ, sao | Nơi sống theo data | Tập tính, vai trò | Với con người, chuyện kể | Dung hợp | Nhóm | Truyện |
|---|---|---|---|---|---|---|---|---|
| 0001 | Âm Chu | Ám, 1★ | Đông Đảo Huyền Thuật 25–26; Tuyệt Vọng Chi Địa 31–32; Thần Lăng Vĩnh Miên 33–34 | Giăng tơ trong hốc đá tối, chỉ đi săn khi trăng khuất | Người lăng gỡ tơ của nó làm bấc đèn, cháy lâu mà không khói |  | 1 |  |
| 0002 | Cốt Binh | Thổ, 1★ | Cửa Ngõ Hoàng Mạc 15–16; Tuyệt Vọng Chi Địa 31–32; Cồn Úa Vàng 33–34 | Đi tuần thành hàng dù không còn ai chỉ huy, gặp vật cản thì đứng chờ | Xương của những con thú chiến ngày xưa; trẻ sa mạc hô "nghỉ" là nó ngồi xuống thật |  | 3 |  |
| 0003 | Hắc Giải | Ám, 1★ | Đông Đảo Huyền Thuật 25–26; Tàn Tích Tịch Diệt 31–32; Cồn Úa Vàng 33–34 | Bò ngang trên bãi bùn ban đêm, dọn sạch xác cá | Dân đảo xem nó bò về phía nào để đoán triều |  | 1 |  |
| 0004 | Triền Thi | Ám, 1★ | Đông Đảo Huyền Thuật 25–26; Tàn Tích Tịch Diệt 31–32; Bãi Gai Khô 34–35 | Quấn mình trong vải cũ, giữ hơi ấm cho lũ bọ nhỏ trú bên trong | Vải là của người xưa khâu cho; Zora nhận ra mũi khâu từng làng |  | 3 |  |
| 0005 | Cự Thi | Thổ, 1★ | Cửa Ngõ Hoàng Mạc 15–16; Tàn Tích Tịch Diệt 31–32; Bãi Gai Khô 34–35 | To xác, chậm, hay ngồi chắn gió ở cửa hang | Người sa mạc cắm trại sau lưng nó khi có bão |  | 3 |  |
| 0006 | Tử Hồn | Ám, 1★ | Trại Tàn Sinh 26–27; Bãi Vãng Sinh 32–33 | Lảng vảng quanh chỗ có lửa, thích nghe người ta nói chuyện | Pavel bảo cứ kể chuyện nhạt là nó bỏ đi |  | 4 | C6: chiều nào cũng trôi ra bến |
| 0007 | Thi Lang | Hoả, 1★ | Cửa Ngõ Hoàng Mạc 15–16 | Săn theo cặp, con đi trước con đi sau đúng một thân | Chó canh của các đoàn buôn ngày xưa; vẫn chạy kèm lạc đà một đoạn rồi thôi |  | 3 |  |
| 0008 | Quỷ Hỏa | Hoả, 2★ | Trại Tàn Sinh 26–27; Hành Lang Thạch Vệ 49–52; Mê Thành | Bập bùng theo cảm xúc của người đứng gần, sợ gió | Thợ đèn nuôi nó trong lồng kính ở nơi không dám dùng dầu |  | 1 |  |
| 0009 | Lợi Trảo Thi | Ám, 2★ | Phế Tích Cổ Thành 27–28; Bãi Vãng Sinh 32–33; Mê Thành | Cào vách đá mài móng, nghe như tiếng gõ cửa | Khách trọ Nhà Chờ hay mở cửa nhầm vì nó |  | 1 |  |
| 0010 | Cốt Ngư | Thuỷ, 2★ | Hành Lang Rêu Biếc 35–36; Mê Thành | Bơi theo dòng phát sáng dưới lòng đất, ăn rêu | Ines câu nó để lấy đường, nó luôn bơi về phía có lối ra |  | 1 |  |
| 0011 | Đồ Phu | Ám, 2★ | Phế Tích Cổ Thành 27–28; Thâm Cung Tịch Diệt 32–33; Mê Thành | Giữ một góc phế tích làm "quầy", xếp xương ngay ngắn | Từng phụ bếp ở bến cảng; đưa cá thì nó làm sạch rồi trả lại |  | 3 |  |
| 0012 | Tàn Thi | Ám, 3★ | Mê Thành | Đứng yên hàng năm, ai đi ngang mới quay đầu | Bex dùng nó làm mốc đường vì nó không bao giờ đổi chỗ |  | 3 | C15 |
| 0013 | Ma Ảnh | Ám, 3★ | Mê Thành | Bắt chước dáng người đi trước, chậm nửa nhịp | Thấy bóng mình đi sai nhịp là biết có nó |  | 5 | C15: hiện dáng những người từng lạc |
| 0014 | Phệ Hồn Thảo | Thổ, 3★ | Phòng Tượng Cổ 41–44; Thâm Sảnh Ngọc Lục 53–56; Mê Thành | Rễ hút ký ức đọng trong đá, nở hoa có mùi quen thuộc | Mỗi người ngửi ra một mùi khác: bếp nhà, áo mẹ |  | 5 | C10A |
| 0015 | Tử Thần | Ám, 4★ | **Gác Mê Thành tầng 9**; **Gác Mê Thành tầng 29** | Đứng ở ranh giới sống chết, làm việc theo sổ | Người lăng cúi chào nó như chào người đưa thư | Tới: Bạch Hổ | 7,10 | C15 tầng 9, 29 |
| 0016 | Sa Thi Vương | Ám, 4★ | **Gác Mê Thành tầng 19** | Nhớ lệnh cuối cùng nhận được, quên hết phần còn lại | Hiện thân của những vị tướng không được ai cho nghỉ | Tới: Chu Tước | 7,10 | C15 tầng 19: quỳ trước Dune |
| 0017 | Băng Cốt Long | Thuỷ, 5★ | **Gác Mê Thành tầng 39** | Sống ở nơi quanh năm băng giá, cuộn quanh thứ nó coi là quý | Dân biển tin nghe nó gầm thì sáng mai sóng lặng | Tới: Hắc Kỵ Vương | 8,9 | Tầng 39 là bóng băng; Lam Sương là cá thể khác |
| 0018 | Bạch Cốt Nữ Vương | Ám, 5★ | *chưa có bãi* | Khâu lại những bộ xương lạc nhau cho đủ đôi | Zora xin nó giúp ghép những mộ bị lẫn | Tới: Minh Giới Nữ Đế, Vân Mao Đà | 8,9 |  |
| 0019 | Minh Giới Nữ Đế | Ám, 5★ thần thú | *chưa có bãi* | Đi đâu cũng có tiếng chuông nhỏ, linh hồn theo sau rất trật tự | Tương truyền bà từng là người dẫn đường, thạo tới mức người chết cũng theo | Từ: Bạch Cốt Nữ Vương + Ma Nhãn Hư Không | 9 |  |
| 0020 | Hắc Kỵ Vương | Ám, 5★ thần thú | *chưa có bãi* | Không bao giờ rời lưng ngựa, không bao giờ đi trước người mình bảo vệ | Truyện kể về người kỵ sĩ gác một cây cầu tới khi cầu không còn | Từ: Băng Cốt Long + Kim Sí Đại Bằng | 9 |  |

## 5. Loài chưa có bãi trong tự nhiên

52 loài chưa xuất hiện ở bãi quái nào. Phần lớn là 4★–5★ và thần thú, đúng chủ ý. Riêng **12 loài 1★–3★** dưới đây người chơi cũng không gặp ngoài tự nhiên:

Tiểu Ma Long (1★), Lôi Long (3★), Hải Yêu (1★), Cực Băng Nga (2★), Mặc Ngư (2★), Biên Bức (1★), Ma Ưng (1★), Thiết Đường Lang (1★), Thiên Ngưu (1★), Kiếm Giáp Trùng (1★), Phong Xa Linh (1★), Nham Quái (1★).

Trong truyện, đó là những loài "ít gặp vài chục năm nay" vì dòng máu suy yếu, và Tam Thủ Thực Hoa giữ hạt giống của chúng (chương 13). **Đề xuất, chưa làm:** sau này mở bãi cho chúng ở hậu truyện sẽ thành phần thưởng rất đẹp. Việc này đổi data nên cần owner duyệt riêng.

## 6. Cá thể có tên riêng, đừng lẫn với loài

| Cá thể | Loài giống | Khác ở đâu |
|---|---|---|
| Lam Sương | Băng Cốt Long | Vốn là rồng lam, thành xương vì giữ cổng. Con ở tầng 39 ai cũng đánh được là bóng băng |
| Noemi | Đọa Thiên Sứ | Người giữ phong ấn. Tầng 59 có thể đánh lặp lại là bóng của cô |
| Chim thứ bảy | Địa Ngục Quái Điểu | Chim đầu đàn bị Mê Thành đổi hình |
| Con chó của Ulric | Ngục Khuyển | Không bắt được, đã có chủ |
| Con hổ già | Kiếm Xỉ Hổ | Canh Phong Ấn Cổ Địa, trả lời ở mọi lần khơi mạch sau |
| Con cừu bướng | Miên Dương | Thích gió thật |
| Con sói của Tamo | Lam Lang | Nói câu cuối cùng của truyện vùng rừng |

Nếu linh thú dẫn đội cùng loài với cá thể đang gặp, thêm một câu nhận xét ngắn cho vui.
