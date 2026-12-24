# P17-10 — Soát logic

- **Ngày:** 2026-12-24. **Đối chiếu:** `data/` trên `main` tại `18506c9e3`, Story Bible, Cốt truyện chính, Kịch bản kết.
- **Kết luận:** không còn lỗi Critical trong nội dung truyện. Còn **3 việc Critical về game** phải làm trước khi truyện chạy được, và 6 điểm Major cần owner hoặc phase khác quyết.

---

## 1. Việc còn mở, xếp theo mức nặng

### Critical — thiếu thì truyện không chạy

| # | Vấn đề | Cách xử lý |
|---|---|---|
| C1 | Game chưa có thao tác **Huýt sáo**. Cả cú chốt cuối dựa vào nó | Nút theo ngữ cảnh, chỉ hiện ở điểm truyện, không thêm nút cố định vào HUD đã khoá vị trí. Làm cùng Quyển I |
| C2 | Trận Lv200 cố định ngầm đòi pet 5★ độ cộng +99 | Bản truyện theo cấp đội, kẹp Lv161–200 ([09](P17-09-finale-scene.md) mục 2). P15 chốt số |
| C3 | NPC chưa đổi lời theo tiến độ truyện, chưa hiện riêng cho từng người chơi. Thiếu cái này thì không có Dune, không có Lio quên | Lời thoại có điều kiện và NPC cá nhân. P04 đang làm phần đầu (mục 2.8 của P04) |

### Major — ảnh hưởng lớn, cần quyết

| # | Vấn đề | Đề xuất |
|---|---|---|
| M1 | **P04 mục 2.1 vừa chốt cho ba thần thú trên bệ nói lời trao hậu duệ.** Truyện thì nói linh thú mất tiếng từ sáu mươi năm trước, và khoảnh khắc linh thú nói ở Lv10 là một cú bất ngờ | Để **Mira nói thay** lời trên bệ, như bản 02. Cần báo session đang làm P04 trước khi họ viết xong |
| M2 | Triệu Linh Điện hiện chỉ vào được một lần. Cảnh cuối cùng của truyện diễn ra ở đó | Mở lại cho người đã xong chính tuyến |
| M3 | Ezra chưa có trong `npcs.json` và chưa đứng ở map nào, dù đã có hình | Thêm khi làm chương 2 |
| M4 | Ảnh tượng đang có là người trùm mũ cầm giáo, khiên. Hanae gọi tượng ở góc quảng trường là "thiên thần" | Vẽ thêm tượng vua huýt sáo cạnh rồng. Tượng thiên thần giữ nguyên, đó là Noemi |
| M5 | Lv61–120 mất nhiều giờ luyện hơn hẳn các quyển trước mà mỗi mười tầng mới có một chuyện | Chấp nhận nhịp thưa, mỗi chuyện phải trọn vẹn một mình. Đo lại khi chơi thử |
| M6 | Lần đo trước, đội linh thú thua gần hết các trận gác Tháp Chim và thua 10/10 ở tầng 39 Cây Thế Giới | Quyển III, IV phải chờ cân bằng tháp, hoặc cho quái gác ở đó cũng có bản truyện |

### Minor

| # | Vấn đề | Xử lý |
|---|---|---|
| m1 | Tên "Lam Sương" và loài "Lam Lang" dễ lẫn khi đọc nhanh | Giữ. Hai con khác hẳn hình dáng |
| m2 | Haru, Ulric, Ezra xuất hiện ở nơi khác chỗ đứng thường ngày | Bản sao cá nhân, bản gốc vẫn đứng yên phục vụ |
| m3 | Người chơi đã cấp cao trước khi P17 ra mắt sẽ chơi truyện đầu game quá dễ | Bình thường. Cho nhận liền các chương dưới cấp, không bắt cày |
| m4 | "Mười một ngày nước" ở sa mạc gợi cảm giác hối hả | Chỉ là lời thoại, không đếm giờ |

---

## 2. Lỗi đã tìm thấy và sửa ngay trong lúc viết

| Lỗi | Sửa |
|---|---|
| Dune có thể đi ra bằng cổng trước hoặc bằng Bia | Luật 3, và cảnh người chơi thử cả hai cách |
| Lam Sương mới qua cổng đã quay lại, nên "tôi về rồi" không đúng | Nó về tới kinh thành, chờ một đêm |
| Ezra thấy con rồng đêm đó thì phải đoán ra ngay từ Lv60 | Anh dán kín trang sổ và quên, theo Luật 2. Người chơi thấy trang dán ở Lv60, mở ở Lv121 |
| Ông già mù nghe được tiếng gọi dù con người không nghe được | Ông áp tai vào thành tàu đang rung ngay trên dòng chính |
| Bốn mươi người chết mà mười một người sau lại sống | Năm đầu Mê Thành còn đang sập. Sau này người vào chỉ lạc, không chết |
| Theron giữ cổng rồi ai giữ khi ông quên | Ông buông tay khi quên, Lam Sương kịp đỡ. Hai người lỡ nhau đúng lúc đó |
| Chim thứ bảy nói thẳng "nó nhờ ta tìm một người" làm lộ kết ở Lv160 | Đổi thành câu hỏi "Trời tối chưa?" |
| Kestra nói "giống hệt tiếng tôi dùng" ở Lv22 | Đổi thành "chạy vui như được gọi về. Mà tôi có gọi đâu" |
| Theron nhớ lại toàn bộ thì trái Luật 2 | Chỉ nhớ phần có trong ký ức của Lam Sương |

---

## 3. Bốn mươi câu hỏi

| # | Câu hỏi | Trả lời |
|---|---|---|
| 1 | Vì sao có Đại Hồi Quy? | Ký ức đọng quá nhiều, Cây gọi linh thú về trao bớt, khoảng nghìn năm một lần |
| 2 | Vì sao đường sập đúng lúc ấy? | Trụ dịch chuyển khoan rỗng mạch suốt mười hai năm, rồi dòng chảy mạnh nhất đi qua |
| 3 | Vì sao Theron phải ở lại? | Cổng cần người giữ đầu trong. Trụ do ông dựng nên ông nhận |
| 4 | Vì sao Noemi không thay, không mở lại? | Thân cô là phong ấn, phải ở ngoài. Mở khi bốn nhánh còn tắc là lụt |
| 5 | Vì sao Lam Sương vào được mà không ra được? | Vào trước khi đóng. Sau đó nó phải đỡ cổng |
| 6 | Vì sao ba trăm năm không gặp nhau? | Đường chỉ dẫn tới thứ ta còn nhớ, mà Theron đã quên nó |
| 7 | Vì sao nó không rời cổng đi tìm? | Buông ra là mất lối duy nhất ông đi được |
| 8 | Vì sao nó còn nhớ, ông thì không? | Linh thú có rễ, con người thì không. Đổi lại thân nó mòn, thân ông thì không |
| 9 | Vì sao trước đây không ai nghe thấy? | Phong ấn còn chắc, và con người vốn không nghe được |
| 10 | Vì sao mạnh lên đúng lúc này? | Phong ấn mòn, Noemi kiệt sức, Lam Sương dồn sức cuối. Người chơi chỉ tình cờ bắt đầu lúc đó |
| 11 | Vì sao mọi linh thú đều nghe? | Con nào cũng nối với Mạch |
| 12 | Vì sao người ta không nhận ra tiếng huýt sáo? | Họ chỉ thấy tác động đã méo. Khi Ezra nghe người chơi huýt lại, anh nhận ra ngay |
| 13 | Vì sao tác động tới cả loài khác rồng? | Ba trăm năm ai cũng dạy linh thú tiếng ấy nghĩa là "về với chủ", phản xạ truyền theo dòng máu |
| 14 | Vì sao trứng vẫn nở? | Chỉ dòng chính bị sập, nhánh phụ vẫn chảy |
| 15 | Vì sao NPC quên khi khơi mạch? | Cửa sông thông mà nguồn tắc, nước cũ tràn ngược |
| 16 | Vì sao là Lio, và sao nhớ lại được? | Anh đứng ngay chỗ rò. Ký ức còn đọng quanh đó, nước rút thì về |
| 17 | Vì sao Ezra không cứu vua? | Đã thử ba lần: bốn mươi người, chính anh, con chim thứ bảy. Lần nào cũng thêm người mất |
| 18 | Vì sao Ezra, Noemi không biết hết? | Cô chỉ thấy nó ra. Anh chỉ thấy nó bay đi, rồi tự quên. Hai người ba trăm năm không gặp nhau |
| 19 | Vì sao sử quên vua? | Ezra xoá để không ai vào tìm nữa. Tượng còn, tên mòn |
| 20 | Vì sao Dune ở nhiều nơi mà không về được? | Ông vẫn ở trong Mê Thành. Hai nơi chồng lên nhau ở chỗ Mạch rò |
| 21 | Vì sao không đưa ông ra sớm? | Người ngoài chỉ gặp một nửa ông. Đồ vật còn không đi qua được |
| 22 | Vì sao phải đánh Lam Sương? | Đánh lớp băng, không đánh nó. Băng làm nó không nhận ra ai và không buông tay được |
| 23 | Vì sao nó nhỏ lại? | Như linh thú trả về trứng rồi nở lại, đúng cơ chế đang có |
| 24 | Vì sao Theron không chết già? | Luật 2 |
| 25 | Cái giá? | Nó mất sức cổ long vĩnh viễn. Ông mất cả đời làm vua, kể cả Ezra |
| 26 | Vì sao không hồi sinh ai khác? | Hai người chưa từng chết. Người đã mất thì ký ức đã tan vào dòng máu của những con khác |
| 27 | Vì sao người trước thất bại? | Họ không biết tên Lam Sương nên đường không dẫn tới. Bốn nhánh chưa thông. Và ai cũng định giữ cổng một mình |
| 28 | Người chơi đã đổi được gì? | Khơi bốn nhánh, thuyết phục Noemi, đem cái tên vào cho Dune, và có bốn vùng từng được giúp để trả lời |
| 29 | Người chơi có là nhân vật chính? | Có. Mở được cổng là nhờ họ, câu hỏi về linh thú của họ được trả lời, và có đích riêng là Đại Thuần Linh Sư. Đây vẫn là điểm **cần theo dõi nhất** khi viết nhiệm vụ |
| 30 | Vì sao đủ bốn nhánh, đúng thứ tự? | Thông cửa sông trước, nguồn sau, cổng cuối cùng. Sai thứ tự một chút là có chuyện của Lio |
| 31 | Cây sau chính tuyến? | Rụng lá, ra chồi bình thường |
| 32 | Còn Đại Hồi Quy nữa không? | Còn, khoảng bảy trăm năm nữa |
| 33 | Vì sao vẫn luyện cấp, đánh boss? | Ứ đọng ba trăm năm tan chậm. Quái gác vẫn gác, thú hoang vẫn là thú hoang |
| 34 | Người xong và chưa xong ở chung thế nào? | Tiến độ cá nhân. Không gì biến mất khỏi thế giới chung |
| 35 | Có cảm giác hành hạ linh thú không? | Trận truyện là làm bình tĩnh, giải thoát, thử thách. Bắt là lời mời, dung hợp giữ tên trong phả hệ và tách lại được. **Còn gợn:** nhiệm vụ *Sói Rừng Sâu* là đánh sói rồi mới biết chúng canh trứng. Lời Mero cần nói rõ là "làm chúng dịu lại" |
| 36 | Có lộ sớm không? | Xem mục 4 |
| 37 | Có gì chỉ để phục vụ cú lật không? | Trang sổ dán kín hơi tiện tay. Đỡ hơn nhờ người chơi thấy nó từ Lv60 và nó đúng Luật 2 |
| 38 | Người tắt tiếng có hiểu không? | Có. Vòng sáng hai nhỏ một lớn, và cử chỉ hai ngón tay |
| 39 | Đổi đội hình liên tục thì sao? | Linh thú chỉ nói điều con nào cũng biết (02, phụ lục C) |
| 40 | Bỏ tiên tri và phép lạ thì còn đứng không? | Còn. Mọi thứ suy ra từ bốn luật, không có lời tiên tri nào |

---

## 4. Người chơi đoán ra lúc nào

| Bí mật | Người tinh ý | Số đông | Đánh giá |
|---|---|---|---|
| Dune là vua | Lv33 (chiếc giày) tới Lv60 | Lv150–190 | Ổn. Đây là cú lật mồi, đoán được thì càng thấy mình giỏi |
| Tiếng gọi là tiếng huýt sáo | Lv10 (sói) | Lv60 | Ổn. Truyện chủ động nói ra ở Lv60 |
| Con quái canh cửa là Lam Sương | Lv160 ("Trời tối chưa?") | Lv190–200 | Ổn. Loài của nó là rồng băng nên khó giấu hơn nữa |
| **Lam Sương về nhà rồi quay lại** | Lv121 nếu ghép chiếc giày với cuốn sổ | Lv200 | **Bí mật cần giữ nhất.** Không ai được nói thẳng trước cảnh 3 |
| Ai gọi ai | Lv190, khi Ezra hỏi | Lv200 | Cố ý đặt câu hỏi mười cấp trước đáp án |

Kể cả người đoán đúng hết vẫn còn câu "Nhưng ở nhà không có ngài". Cảnh này sống bằng câu nói, không sống bằng bất ngờ.

---

## 5. Game cần thêm gì, theo từng quyển

| Quyển | Cần thêm | Phụ thuộc |
|---|---|---|
| I | Huýt sáo (C1), lời thoại và NPC cá nhân (C3), chạm vật thể để xem, trận với một quái cố định, đặt Ezra vào map, tượng vua | P04 |
| II | Xem ký ức bằng hình tĩnh, hai nhánh song song, nhật ký "Chuyện đã qua" | Quyển I |
| III | Hạ quái gác tính vào nhiệm vụ, kể cả đã hạ từ trước; đọc phả hệ cho phòng gương | M6 |
| IV | Lưu câu trả lời của người chơi | M6 |
| V | Trận bản truyện (C2), chuỗi cảnh cuối, Đại Sảnh Băng, rồng con | P15 |

**Chống kẹt đã bảo đảm trên giấy:** không đòi pet khởi đầu, pet 5★, thần thú, phả hệ, vật phẩm trong túi, tổ đội, bang, PvP hay giờ thật. Nhẫn, giày, sổ, cam đều là cờ nhiệm vụ.

**17 nhiệm vụ đang có:** giữ nguyên ID, mục tiêu, thưởng, thứ tự. Truyện chỉ thêm lời thoại và chèn nhiệm vụ mới vào giữa.

---

## 6. Owner cần quyết

1. **Tám chi tiết Claude thêm** (Story Bible mục 13, N1–N8), nhất là **N3**: Theron không bao giờ nhớ lại Ezra. Đây là mất mát lớn nhất của đoạn kết. Phương án khác là ông nhớ lại lờ mờ, ấm hơn nhưng kết sẽ êm.
2. **M1:** đổi mục P04 2.1 để Mira nói thay ba thần thú.
3. **C2:** đồng ý nguyên tắc trận bản truyện theo cấp đội. Con số để P15 tính.

Đợt 2 sau khi duyệt: ma trận manh mối, map, NPC, 160 loài, luồng nhiệm vụ chi tiết.
