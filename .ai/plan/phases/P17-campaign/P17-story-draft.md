# P17 — Cốt truyện chính tuyến: "Dòng Nhớ"

- **Ngày:** 2026-12-24. **Trạng thái: ĐÃ THAY** bằng "Tiếng Gọi Ngàn Xưa" ([01](P17-01-story-bible.md), [02](P17-02-main-story.md), [09](P17-09-finale-scene.md), [10](P17-10-logic-audit.md)). Giữ lại để đối chiếu, đừng làm theo.
- **Phạm vi:** truyện chính từ Lv1 tới Lv200, đi theo đúng thứ tự vùng và cấp trong `data/world/levels.json`.
- **Nguyên liệu:** map, NPC, loài và 17 nhiệm vụ đang có trong game. Truyện không cần thêm NPC, map hay loài mới.
- **Tên mới do bản này đặt:** vua **Theron**, thiên sứ **Noemi**, rồng **Lam Sương**, **Linh Mạch**. Đổi tên nào cũng được, không ảnh hưởng cấu trúc.

---

## 1. Truyện trong một trang

**Thế giới.** Dưới mọi vùng đất có một dòng nước chảy ngầm gọi là **Linh Mạch**. Người hay thú chết đi, ký ức của họ chìm xuống dòng ấy, trôi qua lòng đất, lên Cây Thế Giới, được bầy chim ở Tháp Chim mang về và nở lại thành trứng. Nhờ vậy linh thú sinh ra đã nhớ được đôi điều của đời trước, và ngày xưa chúng biết nói.

**Chuyện đã xảy ra.** Ba trăm năm trước, vua lập thành **Theron** có một con rồng tên **Lam Sương**. Lam Sương già và sắp chết. Vua không chịu để nó đi. Ông nhờ thiên sứ **Noemi** giúp chặn Linh Mạch lại, để cái chết không tới được nữa. Lam Sương không chết, nhưng cũng không sống: nó thành bộ xương băng nằm trong Mê Thành. Dòng nước tắc, và từ đó thế giới quên dần.

**Bây giờ.** Quên lan ra rất chậm, từ vùng xa nhất về tới khu rừng đầu tiên. Linh thú thôi nói. Có hòn đảo mất tên, có ngôi mộ không ai nhớ của ai. Trong kinh thành, không còn ai nhớ nổi tên vị vua đã dựng nên nó.

**Người chơi.** Bạn không phải người được chọn. Bạn là người nuôi linh thú, và biết làm một việc Theron không làm được: khi dung hợp, bạn để hai con thú đi, rồi giữ chúng lại trong phả hệ của con chúng.

**Câu hỏi xuyên suốt, người chơi nhớ được trong một câu:** *Vua lập thành tên là gì, và vì sao không ai nhớ?*

**Đáp án.** Người ở gần chỗ tắc nhất quên nhiều nhất. Theron vẫn còn sống. Ông là **Dune**, gã lạc đường cầm ngược bản đồ trong Mê Thành, đã quên cả tên mình lẫn thứ mình đang tìm.

**Chủ đề:** nhớ một người không giống với giữ người đó lại.

### Vì sao chọn hướng này

1. **Cốt truyện chính là gameplay.** Dung hợp, phả hệ, trứng và tách trứng thành ý nghĩa của truyện, không phải hệ thống đứng ngoài.
2. **Giải thích được thế giới đang có.** Phần lớn câu bí ẩn NPC đã nói sẵn trong game đều có đáp án (mục 7).
3. **Không có trùm phản diện để ghét.** Người gây ra mọi chuyện đã quên mình là ai, nên đoạn kết là giải thoát, không phải tiêu diệt.

---

## 2. Nhân vật chính

| Nhân vật | Vai trong truyện | Điều họ giấu hoặc không biết |
|---|---|---|
| **Người chơi** | Người nuôi linh thú. Không có lời thoại dài, chỉ chọn câu đáp ngắn | Mọi linh thú đi cùng bạn đều hiện **dấu khắc cổ**: dấu của Linh Mạch, chỉ hiện với người biết buông |
| **Linh thú dẫn đội** | Con đứng đầu đội lúc đó, loài nào cũng được. Nói lại từng chút qua các chương | Truyện không gắn với một con cụ thể, nên dung hợp hay thả đi đều không kẹt |
| **Cụ Rêu Tamo** (Rừng Sâu) | Người cuối cùng nghe linh thú nói, sáu mươi năm trước | Câu cuối nó nói bị đứt giữa chừng: "Đừng giữ…" |
| **Hanae** (Quảng Trường) | Người kể chuyện. Mở ra câu hỏi về vua | Bà quên tên vua ngay giữa lúc đang kể |
| **Đại Thần Ezra** (Vương Cung) | Người giao việc, rồi người ngăn cản, rồi đồng minh | Là cậu hầu của Theron ngày xưa. Trẻ mãi ba trăm năm vì giữ nhẫn vua |
| **Haru** (Phòng thú cưng) | Thầy dạy dung hợp, nói thay chủ đề của truyện | — |
| **Thuyền Trưởng Dorn** và Kael | Đưa bạn tới nửa sau thế giới | Đã chở nhiều người đi tìm vua, chưa ai về |
| **Zora** (Lăng Mộ) | Thuộc tên mọi ngôi mộ, trừ một | Ngôi mộ ấy trống |
| **Noemi**, Đọa Thiên Sứ | Thiên sứ giúp chặn dòng. Gác tầng 59 Lâu Đài Ma | Đã nhận hết nỗi đau của Theron vào mình rồi sa ngã |
| **Dune** = vua **Theron** | Kẻ lạc đường hiền lành, hơi buồn cười, ở Mê Thành | Quên mình là vua |
| **Lam Sương** = Băng Cốt Long | Gác tầng 39 Mê Thành, Lv200 | Không muốn sống mãi. Nó chờ được nghe tên mình lần cuối |

**Ezra không phải kẻ ác.** Anh ngăn bạn vì một lý do đúng: mở một chỗ nghẽn khi nguồn vẫn tắc thì nước dồn lại, và người ta quên nhanh hơn. Tới giữa truyện, chính bạn đã làm tình hình xấu đi, nên phải đi tới cùng.

---

## 3. Khung truyện

Linh Mạch tắc ở **năm chỗ**. Bốn thần thú tứ tượng từng trấn bốn chỗ ngoài. Khi dòng tắc, chúng tan ra thành dòng máu trong muôn loài. Vì vậy ngày nay chỉ có dung hợp mới gọi chúng trở lại.

| Chỗ nghẽn | Nơi | Thần thú xưa | Mở ở |
|---|---|---|---|
| Tây | Phong Ấn Cổ Địa | Bạch Hổ | Chương 4 |
| Bắc | Đáy Địa Đạo | Huyền Vũ | Chương 8 |
| Đông | Đỉnh Thế Thụ Thâm Lâm | Thanh Long | Chương 11 |
| Nam | Đỉnh Vân Tiêu Thiên Tầng | Chu Tước | Chương 12 |
| Giữa | Bất Tử Mê Tầng | Không có. Vua tự tay đóng | Chương 13 |

> Truyện chỉ **kể** về thần thú. Không nhiệm vụ nào tặng thần thú, trứng hay bản vẽ 5★.

Ba quyển, mỗi quyển có một cái kết riêng để người chơi dừng ở đâu cũng thấy trọn:

| Quyển | Chương | Cấp | Câu hỏi | Kết quyển |
|---|---|---|---|---|
| **I. Những Thứ Bị Quên** | Mở đầu, 1–8 | 1–40 | Vì sao thế giới quên? | Mở được dòng dưới lòng đất. Về rừng thì Lio không nhận ra bạn |
| **II. Hai Nửa Sự Thật** | 9–10 | 40–60 | Ai đã làm, và vì sao? | Biết tên Theron và Lam Sương. Ezra thú nhận |
| **III. Để Dòng Chảy** | 11–13, Kết | 61–200 | Có dám buông không? | Lam Sương ra đi, linh thú nói lại |

**Linh thú nói lại, mỗi lần mở một chỗ nghẽn thì tiến một bước.** Đây là phần thưởng cảm xúc chạy suốt game:

| Lúc | Linh thú dẫn đội |
|---|---|
| Chương 1 | Quay đầu lại khi nghe gọi tên |
| Chương 4 | Nói được một tiếng: **tên của bạn** |
| Chương 8 | Nói một câu ngắn: "Tôi nhớ chỗ này." |
| Chương 11 | Kể một chuyện của đời bố mẹ nó |
| Chương 12 | Hỏi bạn: "Nếu tôi đi, bạn có giữ không?" |
| Kết | Nói chuyện bình thường, chủ yếu là đòi ăn |

---

## 4. Các chương

**Ký hiệu bước:** `Nói` gặp NPC · `Đến` tới map · `Thắng` hạ quái · `Bắt` · `Ấp` · `Ghép` dung hợp · `Xem` chạm vào vật trên map (mới) · `Trận` trận truyện với một quái cụ thể (mới).
**[đã có]** là nhiệm vụ đang chạy trong game, giữ nguyên.

### Mở đầu — Ba Bệ Đá · Triệu Linh Điện

Mira mời bạn chọn một trong ba linh thú. Khi bạn chạm vào, một dấu khắc sáng lên trên mình nó rồi tắt. Mira nói bà đứng đây đã lâu mà chưa thấy dấu đó bao giờ, rồi bỏ qua.

> **Mira:** "Người ta hay hỏi ta con nào mạnh nhất. Ít ai hỏi con nào muốn đi."

### Chương 1 — Khu Rừng Thôi Nói · Rừng Lục Bảo · Lv1–10

**Vì sao tới đây:** đường duy nhất ra khỏi Triệu Linh Điện. **Dạy:** đánh, bắt, học chiêu.

1. Lio, Rowan dạy những bước đầu. **[đã có: Đòn đầu tiên → Lối vào rừng sâu]**
2. `Nói` Tamo chỉ đường tới kinh thành. **[đã có: Lời của Cụ Rêu]**
3. `Thắng` đàn sói. **[đã có: Sói Rừng Sâu]** Hạ xong, Tamo để ý: lũ sói không săn, chúng đang canh một chỗ.
4. `Nói` Tamo kể: sáu mươi năm trước, con sói bạn ông đang nói thì đứt giọng. Câu cuối là "Đừng giữ…", sau đó chỉ còn tiếng tru. Ông coi đó là lời trăng trối và canh rừng từ ngày ấy.
5. `Trận` Lam Lang đầu đàn, Lv10. Nó canh một quả trứng lạnh đã lâu không nở.
6. Linh thú của bạn chạm vào quả trứng và dấu khắc sáng lên. Trứng ấm lại. Tamo nhờ bạn đem chuyện này tới kinh thành. **[đã có: Tới Hoàng Môn]**

**Câu hỏi để lại:** Con sói định nói gì?

### Chương 2 — Vị Vua Không Tên · Kinh thành · Lv10

**Vì sao tới đây:** báo chuyện quả trứng. **Dạy:** ấp trứng, trang bị.

1. `Nói` Karn, rồi Tessa. **[đã có: Báo cáo Quản Sự]** Ấp trứng ở chỗ Nimu. **[đã có: Tiếng Gõ Trong Vỏ]**
2. `Nói` Hanae kể chuyện lập thành: "Ngày ấy nhà vua cưỡi rồng tới đây, và tên ngài là…" Bà dừng lại, không nhớ ra.
3. `Nói` ba người quanh thành: Bao, Gorun, Karn. Ai cũng biết có vua. Không ai nhớ tên. Người nào cũng tưởng chỉ mình quên.
4. `Xem` bệ tượng ở quảng trường. Chỗ khắc tên nhẵn lì, không phải bị đục mà như chưa từng khắc.
5. `Trận` Elin thử sức đội của bạn trước khi cho vào cung.
6. `Nói` **Ezra** ở Vương Cung. Anh trẻ, lịch sự, và là người duy nhất không ngạc nhiên. Anh cấp giấy thông hành, nhờ bạn đi xem "những nơi người ta quên nhiều nhất".

> **Ezra:** "Ngươi hỏi tên vua? Lạ thật. Ba đời Quản Sự rồi chưa ai hỏi."

**Cài cắm:** Mina buột miệng rằng hồi bà còn học việc, Ezra trông đã y như bây giờ.

### Chương 3 — Ngọn Đèn Không Người Thắp · Bãi biển · Lv10–15

**Vì sao tới đây:** chim biển bay lạc vào thành. **Dạy:** hệ khắc chế với chim, bắt thú theo mục tiêu.

1. `Nói` Nia, rồi Bako ở Bến Ngư Châu: Dực Long bay thấp quá, như đang tìm chỗ đáp mà không thấy.
2. `Thắng` Dực Long ở Bờ Đông. `Nói` Pua: hải đăng cũ tối nào cũng sáng mà chẳng thấy người thắp.
3. `Xem` hải đăng. Không có dầu, không có bấc. Ánh sáng thấm lên từ dưới đất.
4. `Nói` Sen ở Bờ Tây. Trong hai trăm bức tranh con thuyền mắc cạn, ngọn đèn bức sau luôn mờ hơn bức trước.
5. `Nói` Maro ở Vực Hải Lam: dưới đáy có thứ phát sáng, cùng màu với đèn.
6. `Nói` Fenn ở Đảo Phú Quý: ai lấy vàng cũng quay lại trả. `Xem` rương vàng: mỗi đồng khắc tên một người đã mất. Ai cầm về sẽ mơ thấy người đó.
7. `Trận` Dực Long lạc đàn, Lv15. Thắng rồi, nó bay theo hướng đèn chỉ: vào sa mạc.

**Hiểu ra:** đèn, vực và vàng cùng một nguồn sáng, chạy ngầm dưới đất và đang yếu đi.

### Chương 4 — Tiếng Nước Dưới Cát · Sa Mạc · Lv15–20

**Vì sao tới đây:** đi theo hướng nguồn sáng. **Dạy:** dung hợp lần đầu.

1. `Nói` Edda ở Cửa Ngõ, rồi Dalia ở Sa Thạch Cổ Thành: bể nước cạn đã lâu mà đêm nào cũng nghe tiếng nước chảy.
2. `Nói` Fenwick ở Bộ Lạc Hồ Lô. Người bộ lạc áp tai vào bầu khô để nghe nước. Tiếng nước dừng ở một chỗ: Phong Ấn Cổ Địa.
3. `Nói` Galen ở Hoang Sa. `Xem` phiến đá la bàn: khi bão tới nó không chỉ hướng bắc mà chỉ về một nơi rất xa ngoài biển.
4. `Thắng` Độc Phong hoặc Sa Hạt ở Tai Ương Sa Mạc, dọn đường cho người bộ lạc tới nghe nước.
5. `Nói` Aven nhận ra dấu khắc, bảo bạn tìm Haru. **[đã có: Dấu Khắc Trên Cát → Rễ và cành → Cành Non]**
6. Haru giảng khi bạn dung hợp lần đầu (lời thoại thêm vào nhiệm vụ đã có).
7. Trở lại `Đến` Phong Ấn Cổ Địa. `Xem` đĩa đá: dấu trên đĩa giống dấu trên linh thú. `Trận` Kiếm Xỉ Hổ, Lv20, bóng cuối của Bạch Hổ.
8. **Chỗ nghẽn thứ nhất mở.** Bể nước của Dalia đầy trở lại. Linh thú nói tiếng đầu tiên: tên của bạn.

> **Haru:** "Nhiều người hỏi ta, hai con thú kia mất rồi phải không. Ta bảo mở phả hệ ra xem. Mất thì đâu có tên ở đó."

**Không kẹt:** trận ở bước 7 không bắt buộc đã dung hợp. Ai hoãn chuỗi của Haru vẫn đi tiếp được, và lời giảng của Haru đợi tới khi họ quay lại.

### Chương 5 — Viên Đá Cuối Cùng · Mỏm Đá Gió · Lv20–25

**Vì sao tới đây:** nước vừa về, Hesper báo núi bắt đầu gào. **Dạy:** đọc loài và chiêu, đội hình ba con.

1. `Nói` Hesper ở Trại Phong Thạch. **[đã có: Khói Trại Trên Núi]** Trên đường, Loren kể cầu này có trước cả trại, xây cho "thứ gì đó rất nặng đi qua".
2. `Thắng` Cốt Trảo Long. **[đã có: Tiếng Gào Trong Hẻm]** Tiếng gào không phải của thú. Gió thổi qua hẻm nghe như ai đó gọi một cái tên.
3. `Bắt` Miên Dương. **[đã có: Đàn Miên Dương Đi Lạc]** Kestra: chúng không lạc, chúng đi về phía tiếng gọi.
4. `Nói` Orla ở Đỉnh Thiên Phong. **[đã có: Viên Đá Cuối Cùng]** Mỗi viên đá là một người leo núi không về. Người đặt đá phải đọc to tên họ.
5. `Xem` viên đá dưới cùng, lớn nhất và không có tên. Orla: bà của bà bảo đó là viên đầu tiên, do một ông vua đặt.
6. `Trận` Nham Long, Lv25. Từ đỉnh núi nhìn thấy hòn đảo không có trên bản đồ, đúng hướng đá la bàn đã chỉ.

**Hiểu ra:** vua từng đi qua đây cùng một con thú rất nặng, và chỉ đặt đá cho nó chứ không dám đọc tên.

### Chương 6 — Hòn Đảo Mất Tên · Đảo Ác Mộng · Lv25–30

**Vì sao tới đây:** hòn đảo thấy từ đỉnh núi. **Dạy:** hiệu ứng xấu, giải trừ, hồi phục giữa chặng.

1. `Nói` Soren ở Đông Đảo: tinh thể tím mọc qua đêm. Pavel ở Trại Tàn Sinh nhận bạn vào đội.
2. `Nói` Rhea: đảo này từng có tên khác, mà người nhớ thì không ai muốn kể.
3. `Nói` Talia ở Phế Tích: mỗi ngày vẽ mỗi khác. Xếp các bức vẽ lại thì thấy phế tích đang **tự xoá**, từng viên gạch một.
4. `Xem` Cổng Tai Kiếp. Cửa mở từ phía bên kia, vì đây là chỗ hồn từng bước ra để xuống thuyền.
5. `Nói` Ulric ở Oán Linh Hải Đạo: đừng nhìn xuống nước, nó nhìn lại đấy. Dưới nước là những người không đi tiếp được.
6. `Nói` Vesna ở Tuyệt Vọng Hải Địa: thuyền có tới, nhưng không ai xuống.
7. `Trận` Dương Đầu Ma, Lv30, kẻ ăn những cái tên bị bỏ lại.
8. Rhea chịu nói tên cũ: **Đảo Tiễn Linh**, nơi người ta tiễn linh thú đi chặng cuối. "Rồi một ngày, không ai đi được nữa."

**Đổi hướng:** thế giới không bị nguyền. Người chết đang **mắc kẹt**.

### Chương 7 — Ngôi Mộ Không Chữ · Lăng Mộ · Lv30–35

**Vì sao tới đây:** Rhea bảo ai lên thuyền ở đảo cũng được khắc tên ở Lăng Mộ. **Dạy:** đánh bền, chọn đội trước khi vào sâu.

1. `Nói` Alder trên Oán Linh Cổ Đạo, rồi Wren ở Trạm Canh Lăng.
2. `Thắng` ở Tuyệt Vọng Chi Địa và Tàn Tích Tịch Diệt để thắp lại hàng đèn. Xác khô dậy vì không đi được, không phải vì ác.
3. `Nói` Zora: "Tôi thuộc hết, trừ một cái." `Xem` ngôi mộ không chữ. Mộ chưa từng chôn ai.
4. `Xem` phòng bia ở Thâm Cung Tịch Diệt: sổ người mất dừng ở một ngày, ba trăm năm trước.
5. `Nói` Cora và Dov ở Bãi Vãng Sinh. Hai chị em chia nhau hai hướng tìm thứ còn thiếu trong sổ: Cồn Úa Vàng và Bãi Gai Khô. `Thắng` ở một trong hai nơi, bạn tìm được mảnh bia ghi "…của Đức Vua".
6. `Nói` Bram ở Thần Lăng: dầu đèn chưa bao giờ cạn. Đèn cháy bằng thứ ánh sáng của hải đăng. `Xem` quan tài thần: trống. Thần chưa chết.
7. `Trận` Hư Ảnh mang giáp cung đình, Lv35.
8. Thư của Ezra tới, lệnh cho bạn **dừng lại**. Không giải thích.

**Hiểu ra:** hai ngôi mộ trống. Một của con thú của vua, một của vị thần. Cả hai đều chưa chết.

### Chương 8 — Dòng Nước Nhớ Trăng · Địa Đạo Lam Dạ · Lv35–40

**Vì sao tới đây:** dưới Thần Lăng nghe tiếng nước chảy. **Dạy:** ôn mọi thứ trước nửa sau game.

1. `Nói` Elric ở cổng. Bạn chọn câu đáp về lệnh của Ezra, câu nào cũng đi tiếp, nhưng Ezra sẽ nhắc lại ở chương 10.
2. `Nói` Ines ở Hốc San Hô Tím: san hô mọc trên cạn, vì nơi này từng ngập nước.
3. `Nói` Gwen ở Đoạn Thủy Quang: nước sáng vì nó nhớ. Bạn chạm vào và thấy ký ức của con thú bạn vừa nuôi.
4. `Nói` Hale ở Ngã Ba Đêm Xanh. Ngả đi xuống là ngả mọi người hỏi trước. `Trận` Thủy Linh, Lv39, người giữ ngả rẽ.
5. `Đến` Đáy Địa Đạo. `Trận` Thực Nhân Hoa, Lv40. Rễ nó quấn kín đĩa đá của Huyền Vũ.
6. **Chỗ nghẽn thứ hai mở.** Nước tràn qua, linh thú nói: "Tôi nhớ chỗ này."
7. `Nói` Lio ở Bìa Rừng để báo tin vui. **Lio chào bạn như chào người lạ.**

> **Lio:** "Người mới à? Rừng Lục Bảo hiền hòa ở bìa, nhưng càng vào sâu thú càng dữ."

Đó là đúng câu anh nói trong lần đầu gặp. **Kết Quyển I.**

### Chương 9 — Con Thuyền Không Cướp Ai · Hải Tặc Hào · Lv40

**Vì sao tới đây:** đường nước vừa mở, một con tàu nổi lên. Chương ngắn, để thở.

1. `Nói` Dorn. Ông biết chuyện: nước dồn lên mà nguồn vẫn tắc thì quên càng nhanh. Ezra đã đúng một nửa.
2. `Nói` Kael, Lilo, Harlo, Yuma để làm quen tàu.
3. `Nói` Dorn: muốn mở nguồn phải biết nó bị đóng **cách nào** và **vì sao**. Hai câu trả lời ở hai cõi cổ, đi cõi nào trước cũng được.

> **Dorn:** "Tôi chở mười một người đi tìm ông vua đó rồi. Cam thì tôi còn nhiều. Người quay về thì chưa có ai."

### Chương 10 — Hai Nửa Sự Thật · Di Tích Cổ và Tinh Không · Lv41–60

Hai nhánh song song, làm xen kẽ được. Cần xong **cả hai** mới có kết quyển.

**Nhánh A — CÁCH NÀO · Di Tích Cổ**

| Cấp | Bước |
|---|---|
| 41–44 | `Nói` Neth, Olin: chữ trên cột đọc từ dưới lên. `Xem` Phòng Tượng Cổ cùng Perrin: các pho tượng quay đầu mỗi đêm, tất cả đang dần nhìn về một phía |
| 45–48 | `Xem` Phòng Tinh Thạch: đọc xuôi là **Khế Ước Lập Thành** giữa vua và thiên sứ Noemi. "Người sống nhớ, người chết đi." |
| 49–52 | `Nói` Rue ở Hành Lang Thạch Vệ. Thạch vệ đứng canh không cho ai đọc ngược |
| 53–56 | `Nói` Sable ở Thâm Sảnh. Nước trong tới mức soi thấy mặt sau của chữ. Đọc ngược thành: "Người chết ở lại, người sống quên." |
| 57–60 | `Trận` Hộ Vệ Thạch Linh, Lv60, ở Tận Điện. Trên bệ có tên vua: **Theron** |

**Nhánh B — VÌ SAO · Tinh Không**

| Cấp | Bước |
|---|---|
| 41–44 | `Nói` Joss, Kira, Lars. Mây đứng yên, hoa không có mùa: cõi này là **một buổi chiều** bị giữ lại |
| 45–48 | `Xem` Bờ Hồ Vân Ảnh: bóng dưới hồ là một người ngồi cạnh một con rồng |
| 49–52 | `Xem` Hốc Cổ Thụ: vết khắc chiều cao của con rồng, từ lúc nhỏ bằng con mèo |
| 53–56 | `Nói` Mara ở Rừng Hoàng Hôn: hoàng hôn không tắt, đẹp mà nhớ nhà |
| 57–60 | `Trận` Tinh Vân Long, Lv60, ở Tận Cùng Thời Không. Bạn nghe được tên con rồng: **Lam Sương**, và lời nó nói chiều hôm ấy: "Ngài về đi, trời tối rồi." |

**Kết Quyển II.** `Nói` Ezra. Anh nhận hết: anh là cậu hầu cầm đèn buổi chiều đó. Vua vào Mê Thành ngồi cạnh con rồng, dặn anh giữ thành, rồi không ra nữa. Anh không ngăn bạn vì sợ sự thật. Anh sợ khi dòng chảy lại, vua sẽ chết. Anh trao **chiếc nhẫn** và chỉ hai nơi còn giữ những gì vua bỏ lại.

> **Ezra:** "Ta giữ thành ba trăm năm vì ngài dặn. Ngươi là người đầu tiên hỏi xem ngài có ổn không."

### Chương 11 — Nỗi Đau Và Sự Sống · Lâu Đài Ma và Cây Thế Giới · Lv61–120

Hai tháp song song. Truyện nằm ở các **tầng có quái gác**, phần còn lại là luyện cấp tự do.

**Lâu Đài Ma: nơi nỗi đau bị vứt lại.** Tove mở cửa. Una bán thuốc: "Tôi chết rồi, nhưng quầy thì vẫn mở."

| Tầng gác | Nhịp truyện |
|---|---|
| 9 — Đại Ác Ma, Lv71 | Ác ma ở đây là nỗi đau không ai chịu nhận. Con này là **cơn giận** của vua |
| 19 — Địa Ngục Ma Vương, Lv81 | **Lời chối**: "Nó chưa chết. Nó chỉ ngủ." |
| 29 — Thủy Tinh Ma Kính, Lv91 | Gương chiếu lại những linh thú bạn đã để đi trong phả hệ. Chưa dung hợp bao giờ thì chiếu ba bệ đá ở Triệu Linh Điện |
| 39 — Dung Nham Cự Nhân, Lv101 | **Lời mặc cả** giữa vua và Noemi |
| 49 — Đại Ác Ma, Lv111 | Cơn giận trở lại, lần này là của Noemi, giận chính mình |
| 59 — **Đọa Thiên Sứ Noemi**, Lv121 | Cô chặn dòng vì thương vua, rồi gánh hết nỗi đau thay ông tới khi sa ngã. Thắng xong, cô trao **lông vũ**: lời đồng ý gỡ khế ước |

**Cây Thế Giới: nơi sự sống chờ được sinh ra.** Vik: "Cây nhớ mặt từng người leo lên nó."

| Tầng gác | Nhịp truyện |
|---|---|
| 9 — Mộc Trưởng Lão, Lv71 | Hỏi: ngươi đã nuôi ai? |
| 19 — Tam Thủ Thực Hoa, Lv81 | Hoa ăn thịt vì không còn ký ức để nuôi lá |
| 29 — Ách Vận Trùng, Lv91 | Sâu đục đúng những chiếc lá không còn ai nhớ |
| 39 — Thạch Thứ Trùng, Lv101 | `Nói` Willa: lá trên cao chưa rụng suốt ba trăm năm |
| 49 — Mộc Trưởng Lão, Lv111 | Gặp lại, ông kể về Thanh Long |
| 59 — Độc Đằng Nữ, Lv121 | Dây leo siết đĩa đá Thanh Long vì sợ cây chết. **Chỗ nghẽn thứ ba mở.** Lá rụng lần đầu sau ba trăm năm, và chồi mới mọc |

Linh thú kể một chuyện của đời bố mẹ nó. Linh thú chưa có phả hệ thì kể chuyện khu rừng nơi nó nở.

### Chương 12 — Con Chim Thứ Bảy · Tháp Chim · Lv121–160

**Vì sao tới đây:** ký ức đã lên tới ngọn cây, cần chim mang về.

1. `Nói` Yves: chim xuống đây nghỉ rồi không bay tiếp nữa. Zane gói đồ cho bạn.
2. Tầng 9, Đại Phúc Điểu, Lv131: bầy chim no nê ký ức mà không có chỗ thả.
3. `Nói` bé Aria. Em đếm bốn mươi tầng, tới ba mươi chín thì quay về. Bảy con chim đầu đàn, em mới nghe sáu con hót.
4. Tầng 19, Liệt Phong Ưng, Lv141: chim đưa đường kể con thứ bảy đã bay vào Mê Thành để đón Lam Sương.
5. Tầng 29, Đại Phúc Điểu, Lv151: nó về một mình, và không còn là nó.
6. Tầng 39, **Địa Ngục Quái Điểu**, Lv161: chính là con thứ bảy. Thắng rồi, nó hót. **Chỗ nghẽn thứ tư mở.** Bầy chim cất cánh.
7. Linh thú hỏi: "Nếu tôi đi, bạn có giữ không?" Bạn chọn câu đáp. Không có câu sai, và linh thú sẽ nhắc lại câu đó ở đoạn kết.

### Chương 13 — Người Quên Đường Về · Mê Thành · Lv161–200

**Vì sao tới đây:** chỗ nghẽn cuối cùng.

1. `Nói` Bex: "Tôi dẫn được bạn tới cửa. Sau cửa thì tới lượt bạn dẫn tôi." Cleo hết bản đồ, vì bản đồ ở đây tự trắng dần.
2. `Nói` **Dune**. Gã cầm ngược bản đồ, đi hai chiếc giày khác nhau, nhờ bạn tìm giúp Bia Hồi Quy. "Tôi lạc từ năm ngoái thôi." Gã vui tính và biết đường kỳ lạ, trừ đường ra.
3. Tầng 9, Tử Thần, Lv171: Tử Thần không săn ai. Nó xếp hàng chờ ba trăm năm để làm nốt việc của mình.
4. `Nói` Dune: gã nhận ra chiếc nhẫn mà không biết vì sao. "Đẹp nhỉ. Của ai thế?"
5. Tầng 19, Sa Thi Vương, Lv181: vị tướng từng theo vua vào đây. Trước khi tan, ông quỳ xuống **trước Dune**.
6. `Nói` Dune: gã bắt đầu nhớ một buổi chiều, và xin bạn đừng đi tiếp.
7. Tầng 29, Tử Thần, Lv191: "Ta không đòi con rồng. Ta chỉ xin ông ấy thôi giữ cửa."
8. Ezra tới cổng Mê Thành, lần đầu rời cung sau ba trăm năm. Anh gọi Dune là "Bệ hạ".
9. Tầng 39, **Băng Cốt Long, Lv200**. Nó đánh vì vua từng bảo "đừng đi", và nó vẫn nghe lời. Hạ được nó thì trận dừng, nó không chết.
10. Dune, tức Theron, bước tới. Ông nhớ ra tên nó và đọc lên. Lam Sương nói lại câu của buổi chiều ấy: "Ngài về đi, trời tối rồi." Lần này ông trả lời: "Ừ. Ta về cùng ngươi."

**Chỗ nghẽn cuối mở.** Trên sàn còn lại tấm bản đồ cầm ngược.

> Trận cuối không bắt được Băng Cốt Long, và trò chơi báo trước điều đó.

### Kết — Trời Sáng Rồi · đi lại những nơi cũ

Không có trận đánh nào. Bạn đi một vòng, gặp ai trước cũng được:

- **Lăng Mộ:** Zora nhờ bạn đọc tên để khắc lên ngôi mộ không chữ. Bên cạnh có thêm một ngôi mộ mới.
- **Tinh Không:** hoàng hôn tắt, đêm đầu tiên xuống. Mara xách hành lý về nhà.
- **Đảo Tiễn Linh:** thuyền tới, và có người bước xuống tìm Vesna.
- **Bãi biển:** hải đăng tối. Không còn ai cần nó chỉ đường nữa.
- **Lâu Đài Ma:** Una vẫn mở quầy. "Đi thì lúc nào chẳng được. Còn hàng tồn."
- **Vương Cung:** Ezra hắt hơi. "Sáng nay ta bị cảm. Ba trăm năm rồi mới lại bị cảm." Anh bắt đầu già đi, và vui vì điều đó.
- **Quảng Trường:** Hanae kể trọn câu chuyện, có tên vua. Người nghe đông hơn mọi khi.
- **Bìa Rừng:** Lio nhận ra bạn. Anh đang trông một quả trứng màu xanh lạnh, ai hỏi cũng lắc đầu: "Nó chưa muốn đi đâu cả."
- **Rừng Sâu, cảnh cuối:** con sói ngồi cạnh Tamo và nói nốt câu dở dang sáu mươi năm:

> **Sói:** "Đừng giữ lửa nữa. Trời sáng rồi."

Tamo đã coi đó là lời tiên tri suốt đời. Hoá ra chỉ là một người bạn nhắc ông đi ngủ. Ông cười, rồi dập lửa.

---

## 5. Mười bảy nhiệm vụ đang có

Giữ nguyên cả 17: mục tiêu, thưởng, thứ tự không đổi. Truyện chỉ thêm lời thoại ở vài chỗ.

| Nhiệm vụ | Chương | Việc thêm |
|---|---|---|
| Đòn đầu tiên, Người bạn đầu tiên, Lời mời của thợ săn, Học từ hoang dã, Lối vào rừng sâu | 1 | Không |
| Lời của Cụ Rêu, Sói Rừng Sâu, Tới Hoàng Môn | 1 | Tamo kể chuyện con sói |
| Báo cáo Quản Sự, Tiếng Gõ Trong Vỏ | 2 | Không |
| Dấu Khắc Trên Cát, Rễ và cành, Cành Non | 4 | Haru nói về phả hệ |
| Khói Trại, Tiếng Gào, Miên Dương, Viên Đá Cuối Cùng | 5 | Hesper, Kestra, Orla thêm vài câu |

Khoảng trống cần bù là **Lv7–20** và **từ Lv25 trở đi**. Các chương 2, 3, 4, 6 lấp đúng chỗ đó.

---

## 6. Mỗi map có một lý do

| Map | Lý do trong truyện |
|---|---|
| Hai map rừng | Nơi trứng về tới. Vùng bị quên sau cùng |
| Năm map bãi biển | Ánh sáng Linh Mạch rò ra: đèn, vực, vàng |
| Sáu map sa mạc | Nơi dòng nước cạn trước, và chỗ nghẽn thứ nhất |
| Sáu map núi | Đường vua đi cùng rồng, nơi gọi tên người mất |
| Sáu map đảo | Bến tiễn linh hồn, giờ thành chỗ mắc kẹt |
| Chín map lăng | Sổ tên người mất. Hai ngôi mộ trống |
| Sáu map địa đạo | Lòng sông của Linh Mạch, chỗ nghẽn thứ hai |
| Di Tích Cổ | Khế ước, cách dòng bị đóng |
| Tinh Không | Buổi chiều vua không chịu cho qua |
| Lâu Đài Ma | Nỗi đau bị vứt lại |
| Cây Thế Giới | Nơi ký ức chờ sinh lại |
| Tháp Chim | Chặng bay về của trứng |
| Mê Thành | Chỗ nghẽn vua tự tay đóng |

**Không nằm trong tuyến chính:** ba mật thất và Bất Tử Mật Tầng, Căn Mạch Linh Viên, map bang hội, đấu trường, Cổ Điện Tế Lễ, Địa Lao, sáu map Lang Dương. Chúng để dành cho P18 và các phase nhiều người chơi.

---

## 7. Những câu bí ẩn NPC đang nói và đáp án

| Câu đang có trong game | Đáp án | Chương |
|---|---|---|
| Tamo: rừng từng có linh thú biết nói | Dòng tắc nên chúng quên tiếng | 1, Kết |
| Pua: hải đăng không ai thắp | Linh Mạch rò lên | 3 |
| Maro: dưới vực có thứ phát sáng | Cửa ra của địa đạo ngầm | 3, 8 |
| Fenn: ai lấy vàng cũng quay lại trả | Mỗi đồng mang tên một người đã mất | 3 |
| Dalia: bể cạn mà nghe tiếng nước | Nước tắc sau phong ấn | 4 |
| Galen: la bàn chỉ sai khi bão tới | Nó chỉ về Mê Thành | 4, 13 |
| Orla: tháp đá mỗi người một viên | Mỗi viên một cái tên | 5 |
| Rhea: đảo từng có tên khác | Đảo Tiễn Linh | 6 |
| Talia: phế tích mỗi ngày một khác | Nơi bị quên thì tự xoá | 6 |
| Vesna: thuyền tới mà không ai xuống | Người chết không đi tiếp được | 6, Kết |
| Zora: thuộc hết trừ một tên | Mộ trống của Lam Sương | 7, Kết |
| Bram: dầu đèn không cạn, "người ta khắc như vậy" | Mộ trống của Noemi | 7, 11 |
| Gwen: nước nhớ ánh trăng | Nước mang ký ức | 8 |
| Olin: chữ đọc từ dưới lên | Khế ước bị đảo ngược | 10 |
| Perrin: tượng quay đầu | Tượng nhìn về phía vua | 10 |
| Lars, Mara: mây đứng yên, hoàng hôn không tắt | Một buổi chiều bị giữ lại | 10, Kết |
| Una: thuốc không hết hạn, tôi cũng vậy | Chết rồi mà chưa đi được | 11, Kết |
| Aria: tầng ba mươi chín thì quay về | Con chim thứ bảy | 12 |
| Dune: tìm Bia Hồi Quy từ năm ngoái | Ông là vua Theron | 13 |

---

## 8. Hợp với gameplay tới đâu

**Dùng lại được ngay:** nói chuyện, tới map, hạ quái, bắt, ấp, dung hợp.

**Cần làm thêm, đều nhỏ, thuộc P04/P17:**

1. Lời thoại NPC đổi theo tiến độ của từng người chơi. Hiện mỗi NPC chỉ có lời cố định.
2. Bước `Xem`: chạm vào một vật trên map để đọc.
3. Bước `Trận`: gặp một quái cố định loài và cấp.
4. Hạ quái gác tầng N tính vào nhiệm vụ. Dữ liệu tầng đã qua đã có sẵn.
5. Linh thú dẫn đội nói một câu trong khung thoại, dùng tên con đang dẫn đội.
6. Màn "Chuyện đã qua" cho người lâu ngày quay lại, mỗi chương hai câu.
7. Đặt Ezra vào Vương Cung. Hình đã có, chưa đặt vào map.

**Chống kẹt:**

- Không bước nào đòi một linh thú, vật phẩm hay loài đã lỡ dùng mất.
- Nhẫn, lông vũ là dấu mốc nhiệm vụ, không nằm trong túi.
- NPC có chức năng (chữa, bán, dạy) không bao giờ rời đi. Dune chỉ biến mất với người đã xong truyện.
- Tuyến chính chơi một mình được. Không bước nào đòi tổ đội, bang hay PvP.

**Rủi ro lớn nhất là chỉ số ở hai tháp cuối.** Bản đo gần nhất cho thấy đội linh thú hiện thua gần hết các trận gác ở Tháp Chim và Mê Thành, và thua 10/10 ở tầng 39 Cây Thế Giới. Chương 11–13 **chưa mở được** nếu chưa chỉnh cân bằng. Quyển I và II không vướng chuyện này.

**Art:** 0 NPC, 0 loài và 0 map mới. Nên có thêm vài vật nhỏ: đĩa phong ấn dùng chung cho năm chỗ nghẽn, ngôi mộ không chữ, bệ tượng, tấm bản đồ, quả trứng xanh.

---

## 9. Móc cho truyện phụ (P18, chỉ ghi lại)

Mười một người Dorn từng chở đi · chồng của Vesna · Cora và Dov · bộ tranh của Sen · sáu con chim đầu đàn còn lại · mật thất ở ngọn Cây Thế Giới mà ong kể cho Willa · cổng phong ấn dưới đáy Căn Mạch Linh Viên · tung tích bốn thần thú.

---

## 10. Bốn việc cần owner chốt

**Đ1. Hướng truyện.**
- **A. "Dòng Nhớ" như bản này (khuyến nghị).** Gắn với dung hợp, có cảm xúc riêng. Đánh đổi: không có trùm ác để ghét, nên mỗi chương phải có trận hay để giữ nhịp.
- B. Giữ khung nhưng cho Ezra thành phản diện thật. Dễ hiểu, kịch tính hơn, nhưng quen thuộc hơn.
- C. Ma vương tỉnh giấc, đi diệt. Dễ viết nhất, nhưng bỏ phí những câu bí ẩn đã có và không liên quan tới dung hợp.

**Đ2. Vua chính là Dune.**
- **A. Giữ (khuyến nghị).** Cú lật mạnh nhất truyện, không tốn NPC mới.
- B. Vua là nhân vật riêng. Uy nghi hơn, nhưng cần vẽ thêm và mất cú lật.

**Đ3. Cao trào ở đâu.**
- **A. Tầng 39 Mê Thành, Lv200 (khuyến nghị).** Đúng thế giới đã xếp. Người chơi vừa vẫn có kết trọn ở Lv40 và Lv60. Đánh đổi: rất ít người tới được kết thật, và phải cân bằng lại tháp trước.
- B. Trận cuối có bản truyện riêng ở khoảng Lv100, bản Lv200 làm thử thách. Nhiều người xem được kết hơn, nhưng lệch thứ tự cấp và phải kể lại chương 11–13 cho gọn.

**Đ4. Cách ra mắt.**
- **A. Theo quyển (khuyến nghị).** Quyển I trước, vì lấp đúng khoảng trống nhiệm vụ Lv7–40. Quyển II sau. Quyển III đợi cân bằng tháp.
- B. Làm đủ rồi ra một lần. Liền mạch, nhưng người chơi phải chờ lâu.

## 11. Sau khi duyệt

1. Chốt bản này thành canon, ghi quyết định Đ1–Đ4.
2. Tách Quyển I thành bảng nhiệm vụ: người giao, điều kiện, mục tiêu, thưởng, lời thoại đầy đủ. Owner duyệt bảng đó.
3. Làm bảy phần nhỏ ở mục 8, rồi nhập Chương 1 và 2, chơi thử từ tài khoản mới.
4. Nhập dần chương 3–8, mỗi chương một đợt chơi thử.
