# P17-08 — Luồng nhiệm vụ

- **Ngày:** 2026-12-24. **Trạng thái:** chờ owner duyệt. Chưa có nhiệm vụ nào vào `data/`.
- **Quyển I:** 48 nhiệm vụ mới, viết đủ lời thoại. **Quyển II–V:** 45 nhiệm vụ, mỗi cái một dòng, viết chi tiết khi tới lượt.
- Quan hệ trước sau, cấp, NPC và map của Quyển I đã kiểm bằng script với data hiện tại.

---

## 1. Nhìn toàn tuyến

```
I    Rừng ─ Kinh thành ─ Biển ─ Sa Mạc ─ Núi ─ Đảo ─ Lăng ─ Địa Đạo ─ (Lio quên)
II   Tàu ─┬─ Di Tích Cổ ─┬─ Ezra thú nhận
          └─ Tinh Không ─┘
III  ┬─ Lâu Đài Ma ──────┬─ hai trang sổ
     └─ Cây Thế Giới ────┘
IV   Tháp Chim ─ chim thứ bảy
V    Mê Thành ─ Đại Sảnh Băng ─ Hậu truyện
```

Bốn lần khơi mạch: Lv20, Lv40, Lv120, Lv160. Lần thứ năm là đoạn kết.

## 2. Nhịp

Giờ luyện lấy từ đo đạc P15 (cấp người chơi, đánh quái đúng cấp, chưa kể đi đường và đọc truyện).

| Quyển | Cấp | Giờ luyện cộng dồn | Nhiệm vụ truyện mới | Nhận xét |
|---|---|---|---|---|
| I | 1–40 | dưới 9 | 48, cộng 17 đang có | Dày. Truyện kéo, luyện cấp theo sau |
| II | 40–60 | khoảng 9 | 14 | Vừa. Mỗi 3–4 cấp một bước, hai nhánh đổi gió |
| III | 61–120 | trên 30 | 16 | **Thưa.** Mỗi mười tầng có hai chuyện, một ở mỗi tháp |
| IV | 121–160 | — | 6 | **Rất thưa.** Mỗi chuyện phải đứng một mình được |
| V | 161–200 | khoảng 139 | 9 | Mười cấp một bước, tầng 29 trở đi liền mạch |

**Khoảng trống cần lo:** Lv121–160. Đề xuất đặt thêm truyện phụ P18 ở đây trước tiên, thay vì kéo dài chính tuyến bằng việc vặt.

## 3. Loại việc ở Quyển I

| Loại | Số | Game có chưa |
|---|---|---|
| Xem vật thể, xếp thứ tự | 17 | Chưa |
| Nói chuyện | 9 | Có |
| Trận truyện với một quái cố định | 8 | Chưa |
| Huýt sáo | 6 | Chưa |
| Cảnh gặp Dune, rình đêm | 4 | Chưa |
| Hạ quái | 3 | Có |
| Tới map | 1 | Có |

Chỉ 3 trong 48 nhiệm vụ là "hạ mấy con". Không nhiệm vụ nào đòi quá 4 con.

## 4. Mười bảy nhiệm vụ đang có

Giữ nguyên ID, mục tiêu, điều kiện, thưởng, thứ tự.

| Nhiệm vụ | Chương | Truyện cần gì thêm |
|---|---|---|
| Đòn đầu tiên (`first_battle`) | 1 | — |
| Người bạn đầu tiên (`first_capture`) | 1 | — |
| Lời mời của thợ săn (`meet_rowan`) | 1 | — |
| Học từ hoang dã (`field_training`) | 1 | — |
| Lối vào rừng sâu (`first_steps`) | 1 | — |
| Lời của Cụ Rêu (`elder_tamo`) | 1 | Tamo thêm câu chê sói tru dở |
| Sói Rừng Sâu (`wolf_hunt`) | 1 | **Đã đổi lời (24/12), giữ nguyên mục tiêu:** thắng để đàn sói dịu lại |
| Tới Hoàng Môn (`to_gate`) | 1 | — |
| Báo cáo Quản Sự (`report_tessa`) | 2 | Tessa nhắc chuyện thú lạ |
| Tiếng Gõ Trong Vỏ (`first_hatch`) | 2 | — |
| Dấu Khắc Trên Cát (`haru_blueprint`) | 4 | — |
| Rễ và cành (`next_generation`) | 4 | Lời Haru về phả hệ. P04 đang thêm linh thú tặng ở đây, truyện không ảnh hưởng |
| Cành Non (`second_generation`) | 4 | — |
| Khói Trại Trên Núi (`wind_call`) | 5 | — |
| Tiếng Gào Trong Hẻm (`wind_canyon`) | 5 | — |
| Đàn Miên Dương Đi Lạc (`wind_goat`) | 5 | Kestra: "chạy vui như được gọi về" |
| Viên Đá Cuối Cùng (`wind_summit`) | 5 | Orla nói về viên đá đầu tiên không tên |

## 5. Luật chung cho nhiệm vụ mới

- **Trả ở đâu:** NPC nhiệm vụ gần nhất, như hiện nay.
- **Thưởng:** chưa chốt số. Đề xuất vàng và kinh nghiệm ngang nhiệm vụ đang có cùng cấp; cuối mỗi chương thêm một món dùng được ngay (thuốc, phù, lá). Không tặng thần thú, không tặng bản vẽ 5★.
- **Cấp trong nhiệm vụ** là cấp người chơi, đúng cách `min_level` đang chạy.
- **Trận truyện** dùng loài đang có. Quyển I dùng cấp cố định trong bảng. Quyển V theo cấp đội ([09](P17-09-finale-scene.md)).

| Tình huống | Xử lý |
|---|---|
| Nghỉ nhiều tháng quay lại | Nhật ký "Chuyện đã qua", mỗi chương hai câu, và một nút dẫn tới việc đang dở |
| Đã vượt cấp | Nhận liền từng chương, không đòi luyện thêm |
| Đã hạ quái gác trước khi nhận | Tính là đã hạ, vào thẳng cảnh truyện |
| Đổi linh thú giữa chừng | Lời thoại thuộc về con đang dẫn đội lúc đó |
| Thua trận truyện, mất mạng | Về trước trận, giữ mọi tiến độ khác |
| Làm hai nhánh khác thứ tự | Chỉ kiểm khi mở việc chung |
| Tài khoản cũ đã xong 17 nhiệm vụ | Bắt đầu từ *Hai Ngắn Một Dài*, gặp Dune ngay lần ghé rừng kế tiếp |
| Túi đầy | Không việc nào đưa vật phẩm truyện vào túi |

---

## 6. Quyển I — đầy đủ lời thoại

### Mở đầu — Triệu Linh Điện

Không khoá người chơi trong sảnh: huýt sáo thử một lần là xong.

**Hai Ngắn Một Dài** · `p17_0_whistle` · Lv1 · sau *—*

- **Người giao, nơi làm:** Triệu Linh Sư Mira · Triệu Linh Điện
- **Việc:** Huýt sáo **[mới]**. Huýt sáo gọi linh thú vừa chọn
- **Vì sao người chơi muốn làm:** Mira không cho ai ra cửa khi chưa biết gọi bạn mình về
- **Nhận:** "Lạc nhau thì gọi nhau. Hai tiếng ngắn, một tiếng dài."
- **Đang làm:** "Cứ thử đi. Huýt hụt cũng không ai cười đâu. Ta cười thôi."
- **Xong:** "Thấy chưa? Nó chạy về liền. Đi đi, và nhớ mang nó về ăn cơm."
- **Lộ ra:** Thao tác chính của truyện
- **Chống kẹt:** Bỏ qua được sau 10 giây; tài khoản cũ coi như đã xong


### Chương 1 — Khu Rừng Đang Lắng Nghe

Chạy song song với chuỗi tân thủ đang có. Không nhiệm vụ nào ở đây chặn đường tới Hoàng Môn.

**Người Hỏi Đường** · `p17_1_lost_man` · Lv4 · sau *Học từ hoang dã*

- **Người giao, nơi làm:** Dune (bản cá nhân) · Bìa Rừng Lục Bảo
- **Việc:** Cảnh gặp **[mới]**. Chỉ đường cho người lạ ở lối vào Rừng Sâu
- **Vì sao người chơi muốn làm:** Chú ấy đang đi ngược hướng, trời lại sắp tối
- **Nhận:** "Cậu có biết đường tới kinh thành không?"
- **Đang làm:** "Đông bắc… tức là rẽ trái."
- **Xong:** "Cảm ơn cậu! *(đi thẳng vào bụi gai)*"
- **Lộ ra:** Dune, D01–D03
- **Chống kẹt:** Gặp ở lần đi qua đầu tiên từ Lv4, lỡ thì lần sau vẫn gặp

**Đàn Sói Không Săn** · `p17_1_pack_circle` · Lv6 · sau *Sói Rừng Sâu*

- **Người giao, nơi làm:** Cụ Rêu Tamo · Rừng Sâu Lục Bảo
- **Việc:** Xem vật thể **[mới]**. Xem ba dấu chân sói đi vòng quanh một chỗ
- **Vì sao người chơi muốn làm:** Tamo lạ: sói no mà vẫn thức cả đêm
- **Nhận:** "Chúng nó đi vòng vòng ba đêm rồi. Cháu ngó giúp cụ xem quanh cái gì."
- **Đang làm:** "Dấu chân chồng lên nhau, đi mòn cả cỏ. Chúng canh cái gì đấy."
- **Xong:** "Canh chứ không săn. Cụ nghi thế."
- **Lộ ra:** Sói đang bảo vệ
- **Chống kẹt:** Dấu chân luôn hiện, không phụ thuộc giờ

**Kẻ Canh Trứng Lạnh** · `p17_1_alpha` · Lv7 · sau *Đàn Sói Không Săn*

- **Người giao, nơi làm:** Cụ Rêu Tamo · Rừng Sâu Lục Bảo
- **Việc:** Trận truyện **[mới]**. Trận Lam Lang đầu đàn, Lv9
- **Vì sao người chơi muốn làm:** Nó kiệt sức vì không dám ngủ. Phải làm nó dịu lại mới xem được quả trứng
- **Nhận:** "Đừng làm nó đau quá. Cho nó mệt, để nó chịu nằm xuống."
- **Đang làm:** "Nó không ghét cháu đâu. Nó sợ cháu lấy trứng."
- **Xong:** "Trứng này không phải trứng sói. Lạnh ngắt. Mà cả đàn ủ."
- **Lộ ra:** Trứng lạnh
- **Chống kẹt:** Thua đánh lại ngay; chữa thương ở chỗ Lio, map liền kề

**Rừng Im Bặt** · `p17_1_listen` · Lv7 · sau *Kẻ Canh Trứng Lạnh*

- **Người giao, nơi làm:** Cụ Rêu Tamo · Rừng Sâu Lục Bảo
- **Việc:** Huýt sáo **[mới]**. Huýt sáo giữa rừng đang im
- **Vì sao người chơi muốn làm:** Linh thú của bạn vừa quay lưng lại với bạn
- **Nhận:** "Cháu gọi nó thử xem."
- **Đang làm:** "…Nó nghe thấy. Mà nó nhìn đi đâu thế kia?"
- **Xong:** "Sáu mươi năm rồi. Mang quả trứng tới kinh thành đi cháu, tìm người hiểu chuyện này."
- **Lộ ra:** "Phải về rồi." F03, C01
- **Chống kẹt:** Trứng là cờ nhiệm vụ, không chiếm ô túi


### Chương 2 — Kinh Thành Của Những Nhà Thuần Linh

Mở khi tới kinh thành và đã xong *Rừng Im Bặt*. Bốn cuộc gặp, thứ tự tự do trừ cuối cùng.

**Quả Trứng Thứ Chín** · `p17_2_ninth_egg` · Lv8 · sau *Rừng Im Bặt*

- **Người giao, nơi làm:** Ấp Sư Nimu · Phòng thú cưng
- **Việc:** Nói chuyện. Đưa quả trứng cho Nimu
- **Vì sao người chơi muốn làm:** Hỏi người ấp trứng giỏi nhất thành
- **Nhận:** "Nó không chết. Nó đang nghe."
- **Đang làm:** "Khẽ thôi… đấy, rung rồi. Cả chín quả cùng lúc."
- **Xong:** "Con nào nở ra cũng nhìn về biển trước khi nhìn chủ. Đi báo Vương Cung đi."
- **Lộ ra:** Trứng rung mỗi chiều
- **Chống kẹt:** Phòng thú cưng luôn vào được

**Xương Cá** · `p17_2_king_story` · Lv8 · sau *Rừng Im Bặt*

- **Người giao, nơi làm:** Người Kể Chuyện Hanae · Quảng Trường Thạch Trụ
- **Việc:** Xem vật thể **[mới]**. Nghe Hanae kể chuyện và xem tượng vua
- **Vì sao người chơi muốn làm:** Đám trẻ kéo bạn lại nghe
- **Nhận:** "Ngày ấy nhà vua cưỡi rồng tới đây, và tên ngài là… là…"
- **Đang làm:** "Nhìn tượng đi. Con đoán ngài đang làm gì?"
- **Xong:** "Ta thì thấy giống mắc xương cá."
- **Lộ ra:** F04
- **Chống kẹt:** Tuỳ chọn, bỏ qua không kẹt

**Tấm Biển Trống** · `p17_2_blank_sign` · Lv8 · sau *Rừng Im Bặt*

- **Người giao, nơi làm:** Lão Sư Thuần Linh Haru · Phòng thú cưng
- **Việc:** Nói chuyện. Hỏi Haru về danh hiệu Đại Thuần Linh Sư
- **Vì sao người chơi muốn làm:** Đây là ước mơ của bạn
- **Nhận:** "Danh ấy người không phong được. Linh thú gọi thì mới tính."
- **Đang làm:** "Con cứ nhìn cho kỹ. Có chữ nào không?"
- **Xong:** "Thầy của thầy ta treo nó. Tới giờ vẫn sạch như mới."
- **Lộ ra:** Đích riêng của người chơi
- **Chống kẹt:** Tuỳ chọn

**Khảo Sát Viên** · `p17_2_surveyor` · Lv8 (đổi từ Lv10 sau lượt chơi 2026-12-25) · sau *Quả Trứng Thứ Chín*

- **Người giao, nơi làm:** Đại Thần Cố Vấn Ezra · Vương Cung
- **Việc:** Nói chuyện. Báo cáo với Ezra và nhận giấy thông hành
- **Vì sao người chơi muốn làm:** Cung đang gom mọi chuyện lạ về linh thú
- **Nhận:** "Ta cần người đi hỏi chuyện. Không cần giỏi, cần chịu nghe."
- **Đang làm:** "Viết tên ngươi vào đây. Ta hay quên."
- **Xong:** "Bãi biển. Có con gì to hơn ngươi thì chạy."
- **Lộ ra:** Ezra ghi sổ
- **Chống kẹt:** Cần đặt Ezra vào map


### Chương 3 — Ngọn Đèn Không Người Thắp

**Đàn Rồng Trên Cát** · `p17_3_fallen` · Lv10 · sau *Khảo Sát Viên*

- **Người giao, nơi làm:** Hoa Tiêu Nia · Bờ Đông Ngọc Bích
- **Việc:** Hạ quái. Làm dịu 3 Dực Long hoảng loạn ở Bờ Đông
- **Vì sao người chơi muốn làm:** Chúng tự lao vào đá vì kiệt sức
- **Nhận:** "Con nào quẫy quá thì cậu giữ giúp, tôi đắp khăn."
- **Đang làm:** "Nhẹ tay. Cánh chúng mỏng hơn trông thấy đấy."
- **Xong:** "Mười hai con. Hôm qua có bảy."
- **Lộ ra:** Chim bay ra khơi rồi quay về
- **Chống kẹt:** Dực Long có sẵn ở map

**Hải Đăng Cũ** · `p17_3_lighthouse` · Lv11 · sau *Đàn Rồng Trên Cát*

- **Người giao, nơi làm:** Người Nhặt Vỏ Sò Pua · Bờ Đông Ngọc Bích
- **Việc:** Xem vật thể **[mới]**. Trèo lên xem ngọn đèn
- **Vì sao người chơi muốn làm:** Đàn rồng cứ nhắm ngọn đèn này mà bay
- **Nhận:** "Tối nào nó cũng sáng. Ai thắp thì tôi chịu."
- **Đang làm:** "Có dầu không? Không à? Thế thì cái gì cháy?"
- **Xong:** "Từ kẽ đá à… Tôi ngồi đây ba năm mà không biết dưới mông mình có đèn."
- **Lộ ra:** F05
- **Chống kẹt:** Xem được cả ban ngày

**Hai Trăm Bức Tranh** · `p17_3_paintings` · Lv12 · sau *Hải Đăng Cũ*

- **Người giao, nơi làm:** Họa Sĩ Bãi Cát Sen · Bờ Tây Hoàng Sa
- **Việc:** Xếp thứ tự **[mới]**. Xếp năm bức tranh theo thời gian
- **Vì sao người chơi muốn làm:** Sen có bằng chứng mà không biết
- **Nhận:** "Tôi vẽ con thuyền thôi. Chim là tiện tay."
- **Đang làm:** "Bức nào cũ hơn? Nhìn chim ấy, đừng nhìn thuyền."
- **Xong:** "Trời. Con nào cũng quay về một phía."
- **Lộ ra:** Hiện tượng tăng dần
- **Chống kẹt:** Xếp sai thì Sen gợi ý, không phạt

**Cây Cầu Không Có** · `p17_3_bridge` · Lv13 · sau *Hai Trăm Bức Tranh*

- **Người giao, nơi làm:** Dune (bản cá nhân) · Bờ Tây Hoàng Sa
- **Việc:** Cảnh gặp **[mới]**. Giúp Dune tìm cây cầu
- **Vì sao người chơi muốn làm:** Gặp lại người quen
- **Nhận:** "Hồi trước có cây cầu ở đây. Tôi đi qua nó suốt."
- **Đang làm:** "Hay là nó đi rồi? Cầu cũng có lúc muốn đi chứ."
- **Xong:** "Thôi, để tôi hỏi bên kia mũi thuyền."
- **Lộ ra:** D02, D04, D05
- **Chống kẹt:** Như lần gặp đầu

**Đồng Vàng Biết Mơ** · `p17_3_dream_coin` · Lv14 · sau *Hai Trăm Bức Tranh*

- **Người giao, nơi làm:** Thuyền Trưởng Đảo Fenn · Bến Ngư Châu
- **Việc:** Nói chuyện. Đưa một đồng vàng về cho Coda
- **Vì sao người chơi muốn làm:** Fenn nhận ra tên khắc trên đồng tiền
- **Nhận:** "Đồng này kêu tên một nhà ở Bến Ngư Châu. Đêm nào cũng kêu."
- **Đang làm:** "Đừng ngủ khi cầm nó. Trừ khi cậu thích canh cá."
- **Xong:** "*(Coda cầm đồng tiền rất lâu)* Ông ấy vẫn để phần cơm cho tôi."
- **Lộ ra:** Ký ức đọng được trong đồ vật
- **Chống kẹt:** Đồng tiền là cờ, không bán được

**Thứ Dưới Đáy Vực** · `p17_3_seabed` · Lv14 · sau *Hải Đăng Cũ*

- **Người giao, nơi làm:** Thợ Lặn Maro · Vực Hải Lam
- **Việc:** Nói chuyện. Hỏi Maro về ánh sáng dưới đáy
- **Vì sao người chơi muốn làm:** Màu giống hệt màu đèn
- **Nhận:** "Tôi thấy nó từ hồi mới biết lặn."
- **Đang làm:** "Nó chảy. Ánh sáng mà chảy, cậu tin không?"
- **Xong:** "Chảy từ phía sa mạc ra. Tôi cá cái mặt nạ đấy."
- **Lộ ra:** Hướng đi tiếp

**Đêm Bão** · `p17_3_storm` · Lv15 · sau *Đồng Vàng Biết Mơ*

- **Người giao, nơi làm:** Hoa Tiêu Nia · Bờ Đông Ngọc Bích
- **Việc:** Trận truyện **[mới]**. Trận Dực Long đầu đàn, Lv15
- **Vì sao người chơi muốn làm:** Nó đang dẫn cả đàn lao vào đèn
- **Nhận:** "Nó mà gãy cánh là cả đàn theo nó. Giữ nó lại!"
- **Đang làm:** "Cho nó mệt đi. Mệt thì mới nghe."
- **Xong:** "Nó nằm xuống rồi. Che đèn lại, nhanh!"
- **Chống kẹt:** Thua đánh lại ngay

**Gọi Đàn Hạ Cánh** · `p17_3_call_down` · Lv15 · sau *Đêm Bão*

- **Người giao, nơi làm:** Hoa Tiêu Nia · Bến Ngư Châu
- **Việc:** Huýt sáo **[mới]**. Huýt sáo từ bãi cát
- **Vì sao người chơi muốn làm:** Đèn đã che, đàn rồng cần một tiếng quen để hạ xuống
- **Nhận:** "Chúng không thấy gì cả. Cậu gọi đi, tiếng ai cũng biết ấy."
- **Đang làm:** "Lại đi. Con cuối hàng chưa nghe."
- **Xong:** "Từng con một. Đẹp quá. Bako, ông khóc đấy à? — Cát bay."
- **Lộ ra:** Huýt sáo dẫn đường được


### Chương 4 — Tiếng Nước Dưới Cát

Chuỗi của Haru (có sẵn) chạy song song, không chặn.

**Bể Cạn** · `p17_4_dry_basin` · Lv15 · sau *Gọi Đàn Hạ Cánh*

- **Người giao, nơi làm:** Lữ Khách Cát Vàng Dalia · Sa Thạch Cổ Thành
- **Việc:** Xem vật thể **[mới]**. Áp tai xuống đáy bể
- **Vì sao người chơi muốn làm:** Thành còn ít nước, và Dalia bị coi là lẩn thẩn
- **Nhận:** "Nằm xuống đây. Tai chạm đá. Nghe chưa?"
- **Đang làm:** "Đừng thở mạnh."
- **Xong:** "Nghe rồi chứ gì! Vậy là hai người lẩn thẩn."
- **Lộ ra:** Nước còn dưới đất

**Hoa Đỏ** · `p17_4_red_flower` · Lv15 · sau *Bể Cạn*

- **Người giao, nơi làm:** Người Tìm Nước Edda · Cửa Ngõ Hoàng Mạc
- **Việc:** Xem vật thể **[mới]**. Tìm ba bụi xương rồng nở hoa đỏ
- **Vì sao người chơi muốn làm:** Hoa đỏ mọc theo mạch ngầm
- **Nhận:** "Hoa đỏ là có nước. Đánh dấu giúp tôi ba bụi."
- **Đang làm:** "Bụi hồng không tính. Bụi hồng là nó làm màu thôi."
- **Xong:** "Nối ba điểm lại… nó chạy thẳng tới Phong Ấn."
- **Lộ ra:** Hướng mạch

**Điệu Thổi Bầu** · `p17_4_gourds` · Lv17 · sau *Hoa Đỏ*

- **Người giao, nơi làm:** Người Tìm Nước Fenwick · Bộ Lạc Hồ Lô
- **Việc:** Nói chuyện. Hỏi Fenwick cách bộ lạc kéo nước
- **Vì sao người chơi muốn làm:** Một linh thú không mở nổi phong ấn
- **Nhận:** "Bọn tôi không kéo nước. Bọn tôi gọi, ai rảnh thì tới kéo."
- **Đang làm:** "Đám trẻ thổi điệu gì ấy à? Học của nước đấy."
- **Xong:** "Đông thì nhẹ. Có vậy thôi mà lắm người không tin."
- **Lộ ra:** Luật góp sức. F06

**Ba Lá Cờ** · `p17_4_three_flags` · Lv19 · sau *Điệu Thổi Bầu*

- **Người giao, nơi làm:** Người Tìm Nước Fenwick · Tai Ương Sa Mạc
- **Việc:** Xem vật thể **[mới]**. Tìm ba cờ hiệu ở Tai Ương Sa Mạc
- **Vì sao người chơi muốn làm:** Fenwick muốn biết bạn mình đi tới đâu thì dừng
- **Nhận:** "Tôi không đi lối đó. Nhưng cậu thì đi, tôi biết. Để ý giúp tôi ba lá cờ."
- **Đang làm:** "Cờ xanh, vá một góc."
- **Xong:** "Ở cạnh nhau à? …Tốt. Vậy là không ai đi một mình."
- **Lộ ra:** Chuyện địa phương, không dính Mạch
- **Chống kẹt:** Tuỳ chọn

**La Bàn Nói Dối** · `p17_4_compass` · Lv18 · sau *Điệu Thổi Bầu*

- **Người giao, nơi làm:** Người Tìm Nước Galen · Hoang Sa Vô Tận
- **Việc:** Xem vật thể **[mới]**. Xem phiến đá la bàn
- **Vì sao người chơi muốn làm:** Galen nghi la bàn hỏng
- **Nhận:** "Bão sắp tới là nó quay. Mà lần nào cũng quay về một chỗ."
- **Đang làm:** "Đấy, không phải bắc."
- **Xong:** "Ngoài đó chỉ có biển thôi mà."
- **Lộ ra:** Hướng Mê Thành
- **Chống kẹt:** Tuỳ chọn

**Con Hổ Không Ngủ** · `p17_4_old_tiger` · Lv20 · sau *Điệu Thổi Bầu*

- **Người giao, nơi làm:** Trạm Trưởng Sa Thạch Aven · Phong Ấn Cổ Địa
- **Việc:** Trận truyện **[mới]**. Trận Kiếm Xỉ Hổ già, Lv20
- **Vì sao người chơi muốn làm:** Nó chắn đĩa đá, không cho ai tới gần
- **Nhận:** "Nó nằm đó từ trước khi có thành. Chưa ăn thịt ai. Nhưng cũng chưa cho ai qua."
- **Đang làm:** "Nó gầy lắm. Đánh vừa thôi."
- **Xong:** "Nó… đang lấy thân bịt vết nứt. Bao lâu rồi, trời ơi."
- **Lộ ra:** Dấu Bạch Hổ

**Xoay Đĩa Đá** · `p17_4_turn_seal` · Lv20 · sau *Con Hổ Không Ngủ*

- **Người giao, nơi làm:** Haru (bản cá nhân) · Phong Ấn Cổ Địa
- **Việc:** Huýt sáo **[mới]**. Huýt sáo gọi linh thú quanh vùng cùng xoay
- **Vì sao người chơi muốn làm:** Một con không xoay nổi
- **Nhận:** "Con làm như người Hồ Lô ấy. Gọi, rồi xem ai rảnh."
- **Đang làm:** "Xuyên Sơn Giáp tới rồi. Đợi đàn sói chút, chúng nó đi bộ."
- **Xong:** "Nước! Nghe tiếng nước chưa? Kìa, linh thú của con nhìn con kìa."
- **Lộ ra:** **Khơi nhánh Tây.** Linh thú gọi tên bạn


### Chương 5 — Đàn Thú Đi Ngược Gió

Xen giữa bốn nhiệm vụ núi đang có.

**Rình Trộm Cừu** · `p17_5_night_watch` · Lv22 · sau *Đàn Miên Dương Đi Lạc*

- **Người giao, nơi làm:** Người Chăn Dê Núi Kestra · Dãy Phong Lĩnh
- **Việc:** Cảnh gặp **[mới]**. Nằm rình một đêm với đàn cừu
- **Vì sao người chơi muốn làm:** Kestra tin có trộm
- **Nhận:** "Có đứa gọi trộm cừu của tôi! Cậu nằm trong bụi này, tôi nằm bụi kia."
- **Đang làm:** "Suỵt. Ai ngáy đấy? …Tôi à?"
- **Xong:** "Không có ai? Vậy chúng nó chạy theo cái gì?"
- **Lộ ra:** F07. Gặp Dune, D06, D07
- **Chống kẹt:** Cảnh tự chuyển sang đêm, không chờ giờ thật

**Dấu Chân Trên Cầu** · `p17_5_giant_steps` · Lv23 · sau *Rình Trộm Cừu*

- **Người giao, nơi làm:** Thợ Săn Núi Loren · Cầu Thiên Thạch
- **Việc:** Xem vật thể **[mới]**. Đo dấu chân hằn trên cầu
- **Vì sao người chơi muốn làm:** Loren muốn biết ai xây cầu rộng thế
- **Nhận:** "Đặt chân vào đó thử đi. Vừa không?"
- **Đang làm:** "Có dấu đi ra, có dấu đi về. Dấu về ít hơn."
- **Xong:** "Vậy là cầu xây cho chúng, không phải cho mình."
- **Lộ ra:** Đường Hồi Quy

**Đường Xuống Bị Chặn** · `p17_5_cliff` · Lv25 · sau *Viên Đá Cuối Cùng*

- **Người giao, nơi làm:** Thợ Săn Núi Orla · Đỉnh Thiên Phong
- **Việc:** Trận truyện **[mới]**. Trận Nham Long, Lv25
- **Vì sao người chơi muốn làm:** Đàn cừu kẹt trên đỉnh, sát vực
- **Nhận:** "Con kia sợ quá nên chặn đường. Nó mà lùi là đẩy cả đàn xuống vực."
- **Đang làm:** "Dụ nó vào trong. Đừng để nó quay đuôi."
- **Xong:** "Nó nằm xuống rồi. Giờ thì đàn cừu."

**Về Trại Thôi** · `p17_5_bring_home` · Lv25 · sau *Đường Xuống Bị Chặn*

- **Người giao, nơi làm:** Người Chăn Dê Núi Kestra · Đỉnh Thiên Phong
- **Việc:** Huýt sáo **[mới]**. Huýt sáo dẫn đàn xuống núi
- **Vì sao người chơi muốn làm:** Kestra khản giọng rồi
- **Nhận:** "Tôi gọi hết hơi mà chúng không thèm nhìn. Cậu thử xem."
- **Đang làm:** "Chúng ngoảnh lại rồi! Sao mặt đứa nào cũng thất vọng thế?"
- **Xong:** "Về đủ. Khoan, ngoài khơi kia… hôm qua làm gì có đảo?"
- **Lộ ra:** Thấy Đảo Ác Mộng


### Chương 6 — Hòn Đảo Mất Tên

**Còn Thở Là Còn Trong Đội** · `p17_6_camp` · Lv25 · sau *Về Trại Thôi*

- **Người giao, nơi làm:** Đội Trưởng Tàn Sinh Pavel · Đông Đảo Huyền Thuật
- **Việc:** Hạ quái. Dọn đường về trại: hạ 4 linh thú bất kỳ ở Đông Đảo
- **Vì sao người chơi muốn làm:** Đội của Pavel không ra lấy nước được
- **Nhận:** "Còn thở không? Tốt. Đi mở đường lấy nước."
- **Đang làm:** "Đừng lấy tinh thể tím. Nó mọc lại ngay, phí công."
- **Xong:** "Vào đội rồi nhé. Củi ở đằng kia."

**Phế Tích Tự Quên** · `p17_6_sketches` · Lv27 · sau *Còn Thở Là Còn Trong Đội*

- **Người giao, nơi làm:** Người Sống Sót Talia · Phế Tích Cổ Thành
- **Việc:** Xếp thứ tự **[mới]**. Xếp sáu bức vẽ theo ngày
- **Vì sao người chơi muốn làm:** Talia tưởng mình vẽ sai
- **Nhận:** "Hôm qua có cái cửa sổ ở đây. Tôi thề."
- **Đang làm:** "Cái nào còn đủ cửa sổ là cũ nhất."
- **Xong:** "Nó không đổ. Nó quên mình trông thế nào."
- **Lộ ra:** Ký ức giữ hình dạng

**Cổng Kiểm Đếm** · `p17_6_tally_gate` · Lv28 · sau *Phế Tích Tự Quên*

- **Người giao, nơi làm:** Người Sống Sót Talia · Cổng Tai Kiếp
- **Việc:** Xem vật thể **[mới]**. Chép con số khắc trên Cổng Tai Kiếp
- **Vì sao người chơi muốn làm:** Con số khớp với bức vẽ máng nước
- **Nhận:** "Ở cổng có khắc số. Đọc giúp tôi, tay tôi run."
- **Đang làm:** "Vạn mấy? Đọc lại xem."
- **Xong:** "Từng ấy linh thú đi qua đây trong một tuần?"
- **Lộ ra:** Quy mô cuộc di cư

**Tên Cũ Của Đảo** · `p17_6_true_name` · Lv28 · sau *Cổng Kiểm Đếm*

- **Người giao, nơi làm:** Người Kể Chuyện Đảo Rhea · Trại Tàn Sinh
- **Việc:** Nói chuyện. Hỏi Rhea tên cũ của đảo
- **Vì sao người chơi muốn làm:** Bà là người duy nhất còn biết
- **Nhận:** "Người ta hỏi đường ra khỏi đảo. Có ai hỏi tên nó đâu."
- **Đang làm:** "Cậu hỏi thật à? Ngồi xuống đi."
- **Xong:** "Đảo Tiễn Linh. Nhớ lấy, để có người thứ hai nhớ."
- **Lộ ra:** Đại Hồi Quy lần trước

**Thuyền Không Người** · `p17_6_empty_boats` · Lv29 · sau *Tên Cũ Của Đảo*

- **Người giao, nơi làm:** Người Sống Sót Vesna · Tuyệt Vọng Hải Địa
- **Việc:** Xem vật thể **[mới]**. Cùng Vesna đón một chuyến thuyền
- **Vì sao người chơi muốn làm:** Cô không muốn đón một mình
- **Nhận:** "Chiếc này chắc cũng trống. Cậu đứng với tôi một lát được không?"
- **Đang làm:** "Đừng nhìn mạn thuyền. Nhìn cầu ván ấy."
- **Xong:** "Trống. Không sao, mai lại có chiếc khác."
- **Lộ ra:** C02

**Người Soát Bến** · `p17_6_ticket_keeper` · Lv30 · sau *Thuyền Không Người*

- **Người giao, nơi làm:** Người Sống Sót Vesna · Tuyệt Vọng Hải Địa
- **Việc:** Trận truyện **[mới]**. Trận Dương Đầu Ma, Lv30, rồi cho nó xem sổ bến
- **Vì sao người chơi muốn làm:** Nó chặn cầu ván, thuyền nào cũng bị đuổi
- **Nhận:** "Có lần tôi tưởng thấy ai trên thuyền. Nó quát quay ra mất."
- **Đang làm:** "Nó đang đếm. Nghe không? Nó đếm mãi không đủ."
- **Xong:** ""Đã tiễn hết." …Nó đọc rồi. Nó tránh sang bên rồi."
- **Lộ ra:** Người ở lại đều được ghi tên ở Lăng Mộ


### Chương 7 — Những Ngôi Mộ Trống

**Theo Đèn Xanh** · `p17_7_green_lamps` · Lv30 · sau *Người Soát Bến*

- **Người giao, nơi làm:** Người Thắp Đèn Mộ Alder · Oán Linh Cổ Đạo
- **Việc:** Hạ quái. Hạ 4 linh thú chắn đèn trên Oán Linh Cổ Đạo
- **Vì sao người chơi muốn làm:** Đèn tắt thì người viếng lạc
- **Nhận:** "Đèn xanh là đi. Đèn tắt là đứng. Dễ hơn qua đường."
- **Đang làm:** "Con Hư Ảnh kia cứ thổi đèn. Nó tưởng sinh nhật."
- **Xong:** "Sáng đủ rồi. Trạm Canh Lăng ở phía trước."

**Cùng Một Năm** · `p17_7_same_year` · Lv31 · sau *Theo Đèn Xanh*

- **Người giao, nơi làm:** Người Giữ Mộ Zora · Tuyệt Vọng Chi Địa
- **Việc:** Xem vật thể **[mới]**. Tìm bốn tấm bia cùng năm ở Tuyệt Vọng Chi Địa và Tàn Tích
- **Vì sao người chơi muốn làm:** Zora thấy sổ có một năm dày bất thường
- **Nhận:** "Năm này tôi ghi hết cả một quyển. Đi xem bia giúp tôi."
- **Đang làm:** "Tìm tấm nào khắc hai tên, mà dưới không có ai."
- **Xong:** "Không ai có thi hài. Cả năm ấy."
- **Lộ ra:** Tai hoạ ba trăm năm trước
- **Chống kẹt:** Bia có ở cả hai map, tìm map nào trước cũng được

**Quyển Sổ Bằng Đá** · `p17_7_record_hall` · Lv32 · sau *Cùng Một Năm*

- **Người giao, nơi làm:** Người Giữ Mộ Zora · Thâm Cung Tịch Diệt
- **Việc:** Xem vật thể **[mới]**. Chép phòng bia ở Thâm Cung Tịch Diệt
- **Vì sao người chơi muốn làm:** Sổ của Zora thiếu trang đầu
- **Nhận:** "Trang đầu của sổ khắc trên tường ở dưới đó. Nặng quá không ai bê về."
- **Đang làm:** "Đọc từ trái qua. À không, từ dưới lên."
- **Xong:** "Hàng đầu tiên bị mòn. Tên người thì mòn, chữ "Bạn của Ngài" thì còn."
- **Lộ ra:** Mộ thứ hai là của linh thú

**Mảnh Bia Vỡ Đôi** · `p17_7_twins` · Lv33 · sau *Quyển Sổ Bằng Đá*

- **Người giao, nơi làm:** Người Thắp Đèn Mộ Cora · Cồn Úa Vàng
- **Việc:** Xem vật thể **[mới]**. Tìm mảnh bia ở Cồn Úa Vàng hoặc Bãi Gai Khô
- **Vì sao người chơi muốn làm:** Hai chị em cá nhau xem mảnh ở bên nào
- **Nhận:** "Ở Cồn Úa Vàng. Dov nói ở Bãi Gai. Dov sai."
- **Đang làm:** "Nếu là bên Dov thì đừng nói nó biết vội."
- **Xong:** "Mỗi bên một nửa?! …Vậy hoà."
- **Lộ ra:** Chữ "Đức Vua"
- **Chống kẹt:** Tìm được một nửa là đủ, nửa kia tự có

**Ngồi Chơi Với Người Lạ** · `p17_7_doorstep` · Lv33 · sau *Mảnh Bia Vỡ Đôi*

- **Người giao, nơi làm:** Dune (bản cá nhân) · Thần Lăng Vĩnh Miên
- **Việc:** Cảnh gặp **[mới]**. Ngồi với Dune trước cổng lăng
- **Vì sao người chơi muốn làm:** Chú đang ngồi một mình
- **Nhận:** "Nhà ai mà to thế này?"
- **Đang làm:** "Chắc ông này nhiều bạn lắm."
- **Xong:** "Thôi tôi đi. Ông ở lại nhé, ông gì ơi."
- **Lộ ra:** D08

**Một Chiếc Giày** · `p17_7_empty_coffin` · Lv35 · sau *Ngồi Chơi Với Người Lạ*

- **Người giao, nơi làm:** Người Thắp Đèn Mộ Bram · Thần Lăng Vĩnh Miên
- **Việc:** Trận truyện **[mới]**. Trận Hư Ảnh vệ sĩ, Lv35, rồi cùng Zora mở quan tài
- **Vì sao người chơi muốn làm:** Zora cần ghi vật chôn theo
- **Nhận:** "Có người gác trong đó. Gác từ trước khi tôi sinh ra."
- **Đang làm:** "Nó chào theo lối cung đình kìa. Chào lại đi rồi hẵng đánh."
- **Xong:** "Vua mà chỉ có một chiếc giày. Lại còn bị chó gặm."
- **Lộ ra:** D09, F08

**Thư Của Ezra** · `p17_7_letter` · Lv35 · sau *Một Chiếc Giày*

- **Người giao, nơi làm:** Quản Trạm Canh Lăng Wren · Trạm Canh Lăng
- **Việc:** Nói chuyện. Nhận thư ở Trạm Canh Lăng
- **Vì sao người chơi muốn làm:** Vương Cung gửi gấp
- **Nhận:** "Có thư. Người đưa thư chạy không kịp thở."
- **Đang làm:** "Đọc đi. Tôi quay mặt đi rồi."
- **Xong:** ""Hãy ghi lại tên những người ngươi thương." Nghe không giống lệnh."
- **Lộ ra:** Mạch làm người quên


### Chương 8 — Dòng Nước Nhớ Trăng

**Xuống Lòng Đất** · `p17_8_descend` · Lv35 · sau *Thư Của Ezra*

- **Người giao, nơi làm:** Trưởng Cổng Địa Đạo Elric · Hành Lang Rêu Biếc
- **Việc:** Tới map. Tới Hành Lang Rêu Biếc
- **Vì sao người chơi muốn làm:** Tiếng nước dưới lăng chảy về đây
- **Nhận:** "Cung bảo dừng, bạn thì xuống. Tôi chỉ đếm người thôi, không hỏi."
- **Đang làm:** "Xuống mấy người thì lên mấy người. Luật có vậy."
- **Xong:** "Mang thêm đèn. Fara ép bạn mua thì cứ mua."

**San Hô Trên Cạn** · `p17_8_dry_coral` · Lv36 · sau *Xuống Lòng Đất*

- **Người giao, nơi làm:** Người Dò Đường Ines · Hốc San Hô Tím
- **Việc:** Xem vật thể **[mới]**. Xem vạch nước cũ trên vách
- **Vì sao người chơi muốn làm:** Ines muốn biết nước đã rút bao lâu
- **Nhận:** "Tôi thôi hỏi vì sao từ lâu rồi. Nhưng cậu hỏi hộ cũng được."
- **Đang làm:** "Vạch cao hơn đầu tôi. Mà tôi lùn, đừng tính."
- **Xong:** "Ba trăm vạch. Mỗi năm một vạch."
- **Lộ ra:** Mạch tắc ba trăm năm

**Nhìn Từ Dưới Lên** · `p17_8_water_memory` · Lv37 · sau *San Hô Trên Cạn*

- **Người giao, nơi làm:** Người Dò Đường Gwen · Đoạn Thủy Quang
- **Việc:** Xem vật thể **[mới]**. Chạm vào dòng nước sáng
- **Vì sao người chơi muốn làm:** Gwen bảo nước nhớ được
- **Nhận:** "Bà tôi bảo nó nhớ trăng. Tôi thì thấy nó nhớ đủ thứ."
- **Đang làm:** "Đừng rút tay ra vội."
- **Xong:** "Là bìa rừng à? Sao thấp thế? …À. Mắt của nó."
- **Lộ ra:** Ký ức linh thú nhìn từ thấp
- **Chống kẹt:** Dùng ký ức chung nếu không có dữ liệu pet

**Kẻ Giữ Đồ Bỏ Quên** · `p17_8_fork` · Lv39 · sau *Nhìn Từ Dưới Lên*

- **Người giao, nơi làm:** Người Dò Đường Hale · Ngã Ba Đêm Xanh
- **Việc:** Trận truyện **[mới]**. Trận Thủy Linh, Lv39
- **Vì sao người chơi muốn làm:** Nó chặn ngả xuống
- **Nhận:** "Ai cũng hỏi ngả đó. Chẳng ai hỏi hai ngả kia cho nó vui."
- **Đang làm:** "Nó ôm một đống đồ người ta quên. Coi chừng dẫm."
- **Xong:** "Nó trả lại tờ giấy này. Công thức canh? Của nhà Gwen!"

**Rễ Đói** · `p17_8_root` · Lv40 · sau *Kẻ Giữ Đồ Bỏ Quên*

- **Người giao, nơi làm:** Người Dò Đường Hale · Đáy Địa Đạo
- **Việc:** Trận truyện **[mới]**. Trận Thực Nhân Hoa, Lv40, rồi dời gốc sang Hốc San Hô
- **Vì sao người chơi muốn làm:** Rễ nó quấn kín đĩa đá
- **Nhận:** "Nó sống nhờ nước đọng. Nước chảy là nó đói."
- **Đang làm:** "Đừng chặt. Ines có chỗ cho nó."
- **Xong:** "Nhổ được cả bầu đất. Nặng bằng con bò."
- **Lộ ra:** Dấu Huyền Vũ

**Tiếng Đáp Từ Xa** · `p17_8_open_north` · Lv40 · sau *Rễ Đói*

- **Người giao, nơi làm:** Trưởng Cổng Địa Đạo Elric · Đáy Địa Đạo
- **Việc:** Huýt sáo **[mới]**. Huýt sáo xoay đĩa đá Huyền Vũ
- **Vì sao người chơi muốn làm:** Lần này gọi được nhiều hơn
- **Nhận:** "Gọi đi. Dưới này vang lắm."
- **Đang làm:** "Nghe không? Có con gì gầm. Xa lắm."
- **Xong:** "Nước chảy rồi! …Linh thú của bạn vừa nói gì thế?"
- **Lộ ra:** **Khơi nhánh Bắc.** F09 "Có người đi lạc"

**Người Lạ Ở Bìa Rừng** · `p17_8_stranger` · Lv40 · sau *Tiếng Đáp Từ Xa*

- **Người giao, nơi làm:** Kiểm Lâm Lio · Bìa Rừng Lục Bảo
- **Việc:** Nói chuyện. Về kể cho Lio nghe
- **Vì sao người chơi muốn làm:** Anh là người đầu tiên giúp bạn
- **Nhận:** "Rừng Lục Bảo hiền hòa ở bìa, nhưng càng vào sâu thú càng dữ."
- **Đang làm:** "Mệt thì quay lại đây, ta chữa cho linh thú của bạn."
- **Xong:** "Xin lỗi… chúng ta gặp nhau rồi à?"
- **Lộ ra:** **Hết Quyển I**
- **Chống kẹt:** Lio vẫn chữa thương như thường

---

## 7. Quyển II tới V

### Quyển II — Lv40–60

| ID | Tên | Lv | Sau | Người giao | Việc | Lộ ra |
|---|---|---|---|---|---|---|
| `p17_9_report` | Báo Cáo Về Lio | 40 | `p17_8_stranger` | Ezra | Nói chuyện | Vì sao người quên khi khơi mạch |
| `p17_9_ship` | Mười Một Quả Cam | 40 | `p17_9_report` | Dorn | Nói chuyện | F10 ông già mù |
| `p17_9_deck` | Nhìn Lệch Sang Phải | 40 | `p17_9_ship` | Yuma | Huýt sáo | Tiếng gọi từ Mê Thành, không từ Cây |
| `p17_10a_pact` | Đọc Từ Dưới Lên | 41 | `p17_9_deck` | Olin | Xem | Khế Ước |
| `p17_10a_plans` | Không Ai Phải Đi Bộ Một Tháng | 45 | `p17_10a_pact` | Neth | Xem | Bản vẽ Trụ Thạch |
| `p17_10a_diary` | Hai Hôm Sau Chữ Khác | 49 | `p17_10a_plans` | Rue | Xem, cảnh Dune lần 5 | Linh thú có quay lại. D10 |
| `p17_10a_report` | Báo Cáo Chưa Gửi | 53 | `p17_10a_diary` | Sable | Xem | Mạch đã rỗng |
| `p17_10a_letter` | Để Ta Giữ Cửa | 60 | `p17_10a_report` | Neth | Trận truyện Hộ Vệ Thạch Linh | Tên Theron |
| `p17_10b_boots` | Con Rồng Gặm Giày | 41 | `p17_9_deck` | Lars | Xem | C03 |
| `p17_10b_lost` | Đứt Đúng Lúc | 45 | `p17_10b_boots` | Joss | Xem | F11 |
| `p17_10b_height` | Thôi, Hết Cây | 49 | `p17_10b_lost` | Kira | Xếp thứ tự vết khắc | Rồng lớn lên |
| `p17_10b_butterfly` | Sợ Bướm | 53 | `p17_10b_height` | Mara | Xem | Khớp D06 |
| `p17_10b_afternoon` | Trời Tối Thì Về | 60 | `p17_10b_butterfly` | Mara | Trận truyện Tinh Vân Long, huýt sáo | C04. Tên Lam Sương, tiếng huýt sáo |
| `p17_11_confession` | Đêm Của Ezra | 60 | `p17_10a_letter` và `p17_10b_afternoon` | Ezra | Nói chuyện, chọn câu đáp | Vua còn sống. C05, C06. **Hết Quyển II** |

### Quyển III — Lv61–120

| ID | Tên | Lv | Sau | Người giao | Việc | Lộ ra |
|---|---|---|---|---|---|---|
| `p17_12_checkin` | Quý Khách Đặt Mấy Đêm | 61 | `p17_11_confession` | Tove | Nói chuyện | Lâu đài là Nhà Chờ |
| `p17_12_f9` | Lỡ Nó Không Về Thì Sao | 71 | `p17_12_checkin` | Una | Hạ gác tầng 9 | Quái là nỗi lo |
| `p17_12_f19` | Hai Người Chờ Hai Nơi | 81 | `p17_12_f9` | Tove | Hạ gác tầng 19, đưa Ulric về trại | C07 |
| `p17_12_f29` | Phòng Gương | 91 | `p17_12_f19` | Una | Hạ gác tầng 29 | Phả hệ của người chơi |
| `p17_12_f39` | Cháo Nóng | 101 | `p17_12_f29` | Una | Hạ gác tầng 39, cảnh Dune lần 6 | D11 |
| `p17_12_f49` | Sổ Khách | 111 | `p17_12_f39` | Tove | Hạ gác tầng 49, xem sổ | C08 |
| `p17_12_noemi` | Người Giữ Cửa | 120 | `p17_12_f49` | Tove | Trận truyện Noemi | F12 |
| `p17_12_sealed_page` | Hai Trang Dán Kín | 120 | `p17_12_noemi` | Ezra | Nói chuyện | Lam Sương đã về nhà đêm ấy |
| `p17_13_axe` | Cái Rìu Không Chặt | 61 | `p17_11_confession` | Vik | Nói chuyện | Dây leo giữ và siết |
| `p17_13_f9` | Ngươi Đã Nuôi Ai | 71 | `p17_13_axe` | Vik | Hạ gác tầng 9, chọn câu đáp |  |
| `p17_13_f19` | Ba Cái Đầu Một Bông Hoa | 81 | `p17_13_f9` | Willa | Hạ gác tầng 19 | Hạt giống loài hiếm |
| `p17_13_f29` | Sâu Ăn Cháo | 91 | `p17_13_f19` | Willa | Hạ gác tầng 29, xin cháo của Una | Lá không rụng |
| `p17_13_f39` | Lá Hai Gân | 101 | `p17_13_f29` | Vik | Hạ gác tầng 39, xem lá | Lá của dung hợp |
| `p17_13_f49` | Ông Lão Leo Cây | 111 | `p17_13_f39` | Haru | Hạ gác tầng 49 | Bốn thần thú chia đôi dòng máu |
| `p17_13_f59` | Để Tôi Đỡ Một Tay | 120 | `p17_13_f49` | Vik | Trận truyện Độc Đằng Nữ, huýt sáo | **Khơi nhánh Đông** |
| `p17_13_ditch` | Cái Mương | 120 | `p17_13_f59` | Lio | Nói chuyện | Lio nhớ một chút. **Hết Quyển III** |

### Quyển IV — Lv121–160

| ID | Tên | Lv | Sau | Người giao | Việc | Lộ ra |
|---|---|---|---|---|---|---|
| `p17_14_seventh` | Con Thứ Bảy Sắp Hót | 121 | `p17_12_sealed_page` và `p17_13_f59` | Aria | Nói chuyện | Aria chờ ông |
| `p17_14_f9` | Tập Bay Buổi Sáng | 131 | `p17_14_seventh` | Zane | Hạ gác tầng 9 |  |
| `p17_14_f19` | Con Dũng Cảm Nhất Đàn | 141 | `p17_14_f9` | Yves | Hạ gác tầng 19 | Chim thứ bảy do Ezra nhờ |
| `p17_14_f29` | Nửa Tổ Trống | 151 | `p17_14_f19` | Yves | Hạ gác tầng 29, cảnh Dune lần 7 | F14 |
| `p17_14_f39` | Hót Đi | 160 | `p17_14_f29` | Aria | Trận truyện chim thứ bảy, huýt sáo | **Khơi nhánh Nam.** F13 |
| `p17_14_question` | Nếu Bạn Đi Lạc | 160 | `p17_14_f39` | Linh thú dẫn đội | Chọn câu đáp | Lưu cho đoạn kết. **Hết Quyển IV** |

### Quyển V — Lv161–200

| ID | Tên | Lv | Sau | Người giao | Việc | Lộ ra |
|---|---|---|---|---|---|---|
| `p17_15_thread` | Sau Cửa Thì Bạn Dẫn Tôi | 161 | `p17_14_question` | Bex | Nói chuyện |  |
| `p17_15_orange` | Không Làm Rơi | 161 | `p17_15_thread` | Dune | Đưa quả cam | D12 |
| `p17_15_exit` | Ơ, Cậu Đi Đâu Đấy | 161 | `p17_15_orange` | Bex | Thử đưa Dune qua cổng và Bia | Luật "chỉ về nơi còn nhớ" |
| `p17_15_f9` | Không Có Trong Sổ | 171 | `p17_15_exit` | Dune | Trận truyện Tử Thần | C09 |
| `p17_15_f19` | Đau Gối Đấy | 181 | `p17_15_f9` | Dune | Trận truyện Sa Thi Vương | Vị tướng quỳ |
| `p17_15_f29` | Bệ Hạ | 191 | `p17_15_f19` | Dune | Trận truyện Tử Thần, Ezra tới | Dune là Theron. C10 |
| `p17_16_ice` | Đại Sảnh Băng | 191 | `p17_15_f29` | Dune | Chuỗi cảnh cuối | Xem [09](P17-09-finale-scene.md) |
| `p17_17_epilogue` | Trời Sáng Rồi | 191 | `p17_16_ice` | — | Đi thăm, thứ tự tự do | Mười tám cảnh, xem bao nhiêu cũng được |
| `p17_17_last_whistle` | Có Một Người Biết Đấy | 191 | `p17_17_epilogue` | Mira | Nói chuyện | **Hết chính tuyến**. Mở sau khi xem ít nhất năm cảnh |
