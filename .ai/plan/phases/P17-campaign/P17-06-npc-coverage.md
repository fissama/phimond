# P17-06 — Toàn bộ NPC trong truyện

- **Ngày:** 2026-12-24. **Trạng thái:** chờ owner duyệt.
- Phủ đủ **100** mục trong `data/npcs/npcs.json`, cộng Ezra và Lorne (đã có hình, chưa có trong data).
- Nhân vật lớn có hồ sơ riêng ở [03](P17-03-character-bible.md).

| Nhóm | Nghĩa | Đổi lời thoại | Số |
|---|---|---|---|
| **A** | Có cảnh trong tuyến chính | Trước, trong và sau truyện | 52 |
| **B** | Góp một chi tiết | Một lần, và sau truyện nếu có câu | 18 |
| **C** | Dịch vụ, đời thường | Giữ nguyên lời hiện có | 29 |
| **D** | Vật thể | — | 1 |

**Hai luật:** NPC có dịch vụ luôn đứng tại chỗ và phục vụ như thường ở mọi mốc truyện. Khi truyện cần họ ở nơi khác (Haru, Ulric, Ezra), đó là bản cá nhân chỉ người chơi ấy thấy.

Lời thoại đang có trong game được giữ làm câu mặc định. Cột cuối là câu thay thế sau khi xong chính tuyến.

## Triệu Linh Điện và Rừng Lục Bảo — 7

| ID | Tên | Nhóm | Mong muốn | Trong truyện | Sau chính tuyến |
|---|---|---|---|---|---|
| `summoner_mira` | Triệu Linh Sư Mira | A | Mỗi đứa trẻ chọn đúng bạn đồng hành | Mở và khép truyện; nói thay ba thần thú | "À, hình như có một người biết đấy." |
| `forest_guide` | Kiểm Lâm Lio | A | Linh thú khỏe, chủ của chúng bớt liều | Bạn đầu tiên. Quên người chơi ở Lv40, nhớ lại dần | "Đứa ngã xuống mương! Sao cậu không nhắc tôi?" |
| `bia_shop` | Tiểu Thương Wen | C | Bán hết hàng trước mùa mưa | — | — |
| `bia_skill` | Thợ Săn Rowan | B | Tìm người học trò chịu nghe hết câu | Dạy chiêu đầu; nhận xét khi thú rừng bỏ ăn | "Rừng ồn lại rồi. Tôi mất ngủ, mà vui." |
| `bia_free` | Người Hái Nấm Tuli | B | Một rổ nấm vàng đầy | Kể sói lạc ra bìa rừng, dẫn vào chuyện đàn sói | "Sói đi ngang rổ nấm của tôi, còn gật đầu!" |
| `sau_guard` | Người Gác Rừng Mero | A | Không ai bị thương trong ca trực | Giao việc đàn sói. Lời giao cần nói rõ là làm chúng dịu lại | "Sói canh rừng giúp tôi. Tôi được ngủ trưa." |
| `sau_free` | Cụ Rêu Tamo | A | Hiểu câu nói dở của bạn | Nói về thời linh thú biết nói | "Sáu mươi năm… nó chỉ nhắc ta đi ngủ." |

## Kinh thành — 22

| ID | Tên | Nhóm | Mong muốn | Trong truyện | Sau chính tuyến |
|---|---|---|---|---|---|
| `gate_captain` | Thị Vệ Trưởng Karn | A | Cổng thành yên ổn | Đón người chơi; ghi sổ đàn thú đi qua | "Sổ hôm nay: không có gì lạ. Tôi thích trang này." |
| `gate_guild` | Sứ Giả Bang Hội Ryo | C | Khu bang mở cửa | — | — |
| `trainer_elin` | Huấn Luyện Viên Elin | B | Học trò vượt mình | Thử sức trước khi vào cung; nói về thế hệ | "Giờ em dạy ta được rồi." |
| `sq_healer` | Y Sư Selka | C | Bớt người bị thương | Giữ chuyện quả trứng thứ chín cùng Nimu | — |
| `sq_skill` | Sư Phụ Kỹ Năng Doran | C | Người có căn cơ | — | — |
| `sq_free` | Người Kể Chuyện Hanae | A | Kể trọn một câu chuyện | Quên tên vua; tả tượng mắc xương cá | "Ra là huýt sáo." |
| `sq_pillar` | Trụ Sư Orsa | B | Trụ không bao giờ hỏng | Nói luật "nơi từng đặt chân". Ở Lv60 biết gốc gác các trụ | "Tôi sẽ khắc thêm một câu dưới chân trụ: đi chậm cũng được." |
| `sq_arena` | Đài Sứ Rena | C | Đấu trường đông khách | — | — |
| `sq_board` | Quản Sự Nhiệm Vụ Tessa | A | Việc trên bảng hết trước khi trời tối | Giao việc, tiếp nhận báo cáo thú lạ | "Bảng trống. Tôi không biết làm gì với hai tay." |
| `sq_exchange` | Chủ Sàn Giao Dịch Ketra | C | Thương thuyền cập bến | — | — |
| `sq_warehouse` | Thủ Kho Odan | C | Kiểm kho xong một lần cho trót | — | — |
| `sq_mailbox` | Hòm Thư Thạch Trụ | D | Vật thể | Nhận thư Ezra ở chương 7 nếu dùng hòm thư | — |
| `mk_general` | Chủ Tạp Hóa Bao | C | Giữ tiếng bán giá thật | Biết có vua, không nhớ tên | — |
| `mk_trader` | Nhà Buôn Lữ Hành Zhen | C | Tìm hàng chưa ai có | — | — |
| `pal_healer` | Ngự Y Hoàng Cung Mina | B | Ezra chịu đi ngủ sớm | Buột miệng: hồi bà học việc, Ezra đã trông y như thế | "Lần đầu tôi được kê thuốc cảm cho ngài ấy." |
| `act_events` | Sứ Quản Hoạt Động Thalia | C | Có sự kiện để treo bảng | — | — |
| `ranch_keeper` | Quản Trang Oren | C | Ngắm đồng ruộng | Thú trong trang trại nhìn về một phía mỗi chiều | "Chiều nay chúng nhìn tôi. Hơi ngại." |
| `pet_master` | Lão Sư Thuần Linh Haru | A | Không để dòng máu nào mất | Dạy dung hợp, nói nghĩa của phả hệ, leo Cây Thế Giới | Trao tấm biển trống |
| `pet_hatch` | Ấp Sư Nimu | A | Trứng nào cũng nở | Trứng rung cùng lúc mỗi chiều | "Con mới nở sáng nay nhìn mẹ nuôi trước. Đúng thứ tự rồi." |
| `pet_shop` | Chủ Tiệm Linh Thú Pomi | C | Đồ ăn đặc biệt về kịp | — | — |
| `arena_master` | Đài Chủ Vale | C | Trận đấu tử tế | — | — |
| `mk_smith` | Thợ Rèn Gorun | B | Rèn một món để đời | Nhận ra mũi khâu chỉ xanh trên giày là kiểu cổ | "Có ông cầm ngược bản đồ nhờ tôi khâu giày. Trả bằng một câu chuyện." |

## Bãi biển — 10

| ID | Tên | Nhóm | Mong muốn | Trong truyện | Sau chính tuyến |
|---|---|---|---|---|---|
| `beach_guide` | Hoa Tiêu Nia | A | Không để con Dực Long nào chết trên bãi | Giao việc chính ở bãi biển | "Chúng bay qua, hạ cánh chào, rồi đi tiếp." |
| `fish_shop` | Ngư Thương Coda | B | Trả được món nợ của cha | Nhà có đồng vàng ở Đảo Phú Quý | "Tôi treo đồng ấy trước cửa. Mơ thấy cha suốt, dễ chịu." |
| `fish_skill` | Sư Phụ Hải Kỹ Marin | C | Học trò nghe được nhịp sóng | — | — |
| `fish_free` | Lão Ngư Dân Bako | A | Câu được con cá bốn mươi năm | Cằn nhằn Dực Long mà vẫn phần cá | "Tuần này tới lượt ta thắp đèn. Đừng nói với ai là ta thích." |
| `east_camp` | Trạm Trưởng Rinka | C | Khách nghỉ đúng chỗ | — | — |
| `east_free` | Người Nhặt Vỏ Sò Pua | A | Đủ bộ màu vỏ sò | Kể hải đăng không người thắp | "Đèn tắt, tôi mới thấy sao biển phát sáng." |
| `west_healer` | Y Sư Lữ Hành Kuri | B | Rong đủ vị mặn | Đắp thuốc cho Dực Long cùng Nia | — |
| `west_free` | Họa Sĩ Bãi Cát Sen | A | Vẽ được một bức ưng ý | Hai trăm bức tranh; Dune không có bóng | "Tôi vẽ lại ông ấy rồi. Lần này có bóng." |
| `deep_diver` | Thợ Lặn Maro | A | Chạm đáy vực một lần | Thấy ánh sáng dưới đáy chảy từ sa mạc ra | "Tôi xuống tới đáy. Có một chiếc ủng." |
| `isl_captain` | Thuyền Trưởng Đảo Fenn | A | Rương vàng yên ổn | Vàng mang giấc mơ của chủ cũ | "Người ta tới xin đổi vàng của mình vào. Để khỏi bị quên." |

## Sa Mạc — 7

| ID | Tên | Nhóm | Mong muốn | Trong truyện | Sau chính tuyến |
|---|---|---|---|---|---|
| `desert_aven` | Trạm Trưởng Sa Thạch Aven | A | Thành còn đứng, khách còn chỗ nghỉ | Nhận ra dấu khắc, chỉ tới Haru **[có]** | "Bể đầy. Tôi phải học bơi." |
| `desert_brisa` | Thương Nhân Sa Mạc Brisa | C | Đủ hàng qua mùa bão | — | — |
| `desert_calder` | Sư Phụ Hoang Sa Calder | C | Học trò biết chờ | — | — |
| `desert_dalia` | Lữ Khách Cát Vàng Dalia | A | Chứng minh mình không nghe nhầm | Nghe nước dưới bể cạn | "Tôi đã bảo mà." |
| `desert_edda` | Người Tìm Nước Edda | A | Mạch nước cho làng phía đông | Tìm nước theo hoa xương rồng | "Hoa nở đỏ cả dải. Tôi thất nghiệp rồi." |
| `desert_fenwick` | Người Tìm Nước Fenwick | A | Đưa được ba người bạn về | Không đi lối bắc nữa cho tới khi tìm được cờ hiệu của bạn | "Tôi trồng ba cây xương rồng ở lối bắc." |
| `desert_galen` | Người Tìm Nước Galen | B | Vẽ nốt mép bản đồ | La bàn đá chỉ lệch về phía biển | "La bàn chỉ bắc lại rồi. Hơi tiếc." |

## Mỏm Đá Gió — 8

| ID | Tên | Nhóm | Mong muốn | Trong truyện | Sau chính tuyến |
|---|---|---|---|---|---|
| `wind_hesper` | Trại Trưởng Phong Thạch Hesper | A | Ai lên núi cũng xuống được | Giao chuỗi việc núi **[có]** | "Đêm qua cả trại ngủ. Tôi thức một mình, quen rồi." |
| `wind_iris` | Thợ Đồ Sơn Cước Iris | C | Dây không bao giờ đứt | — | — |
| `wind_jorin` | Sư Phụ Đá Gió Jorin | C | Đứng yên hơn đá | — | — |
| `wind_kestra` | Người Chăn Dê Núi Kestra | A | Đàn cừu chịu ở nhà | Đàn chạy lên núi mỗi nửa đêm | "Con đó chẳng ai gọi cả. Nó thích gió thật." |
| `wind_loren` | Thợ Săn Núi Loren | B | Giữ cây cầu cổ | Cầu xây cho thú khổng lồ; lối Dune chỉ sập từ đời ông cố | "Có con rồng lam bé tí đi qua cầu. Đi giữa, như nó biết sẵn." |
| `wind_mirel` | Thợ Săn Núi Mirel | C | Đọc đúng vết cào | — | — |
| `wind_nolan` | Thợ Săn Núi Nolan | C | Đừng lạnh nữa | — | — |
| `wind_orla` | Thợ Săn Núi Orla | A | Viên đá nào cũng có tên | Viên đầu tiên không tên | Mời người chơi đọc tên cho viên đá ấy |

## Đảo Tiễn Linh (Ác Mộng) — 7

| ID | Tên | Nhóm | Mong muốn | Trong truyện | Sau chính tuyến |
|---|---|---|---|---|---|
| `night_pavel` | Đội Trưởng Tàn Sinh Pavel | A | Đủ quân số | Cho người chơi vào đội, sai đi lấy củi | "Đảo có tên rồi. Biển hiệu tôi tự đục đấy, hơi lệch." |
| `night_quinn` | Tiểu Thương Sống Sót Quinn | C | Hết nợ | — | — |
| `night_rhea` | Người Kể Chuyện Đảo Rhea | A | Có người hỏi tên đảo | Nói tên cũ, kể chuyện ba trăm năm trước | "Tuần này có mười hai người hỏi." |
| `night_soren` | Người Sống Sót Soren | A | Mở được cửa lều | Tinh thể tím mọc qua đêm | "Sáng nay cửa mở luôn. Tôi đứng đập không khí theo thói quen." |
| `night_talia` | Người Sống Sót Talia | A | Vẽ xong phế tích trước khi nó mất | Tranh xếp theo ngày cho thấy phế tích tự quên | "Ba hôm rồi nó đứng yên. Tôi vẽ người được chưa nhỉ?" |
| `night_ulric` | Người Sống Sót Ulric | A | Tìm lại con chó | Chờ sai chỗ ở Lâu Đài Ma | Con chó ngồi cạnh, không nói gì |
| `night_vesna` | Người Sống Sót Vesna | A | Có mặt nếu thuyền có người | Đón những chiếc thuyền trống | Chồng cô về |

## Lăng Mộ — 8

| ID | Tên | Nhóm | Mong muốn | Trong truyện | Sau chính tuyến |
|---|---|---|---|---|---|
| `tomb_wren` | Quản Trạm Canh Lăng Wren | A | Không ai lạc trong lăng | Mở đường, dặn đi nhẹ | "Ca trực vắng. Đúng như phải thế." |
| `tomb_xan` | Người Bán Hương Nến Xan | C | Bán hương cho người vui vẻ hơn | Trò đùa ở chương nặng | "Giảm giá. Dạo này ít người nằm mới." |
| `tomb_yara` | Sư Phụ Linh Lăng Yara | C | Chiêu khắc sâu | — | — |
| `tomb_zora` | Người Giữ Mộ Zora | A | Sổ mộ đủ tên | Dò bia cùng năm, mở quan tài trống | "Lần đầu tiên trong nghề tôi được xoá tên người khỏi sổ." |
| `tomb_alder` | Người Thắp Đèn Mộ Alder | A | Đèn cháy hết đêm | Dạy đi theo đèn xanh | — |
| `tomb_bram` | Người Thắp Đèn Mộ Bram | A | Biết ai châm dầu | Dầu không cạn | "Đèn cạn rồi. Giờ tôi châm thật. Mỏi tay." |
| `tomb_cora` | Người Thắp Đèn Mộ Cora | B | Thắp nhanh hơn em | Nhờ tìm mảnh bia ở Cồn Úa Vàng | Vẫn cãi nhau |
| `tomb_dov` | Người Thắp Đèn Mộ Dov | B | Thắp nhanh hơn chị | Nhờ tìm mảnh bia ở Bãi Gai Khô | Vẫn cãi nhau |

## Địa Đạo Lam Dạ — 5

| ID | Tên | Nhóm | Mong muốn | Trong truyện | Sau chính tuyến |
|---|---|---|---|---|---|
| `cross_elric` | Trưởng Cổng Địa Đạo Elric | A | Đếm đủ người lên | Mở cổng xuống địa đạo | "Xuống bao nhiêu lên bấy nhiêu. Ngày đẹp." |
| `cross_fara` | Thợ Đèn Địa Đạo Fara | C | Đèn không bao giờ thiếu | Bán thêm một cái đèn | — |
| `cross_gwen` | Người Dò Đường Gwen | A | Bản đồ đúng của dòng nước | Nước giữ ký ức; nhận lại công thức canh | "Canh của bà tôi. Thiếu muối, đúng như bà nấu." |
| `cross_hale` | Người Dò Đường Hale | A | Có người hỏi về hai ngả kia | Chỉ ba ngả đường | "Hôm nay có người hỏi ngả trái! Tôi quên mất nó dẫn đi đâu." |
| `cross_ines` | Người Dò Đường Ines | A | Hiểu vì sao san hô mọc trên cạn | Nơi này từng ngập; dời gốc hoa | "Nước lên tới gối. San hô mừng lắm." |

## Hải Tặc Hào — 7

| ID | Tên | Nhóm | Mong muốn | Trong truyện | Sau chính tuyến |
|---|---|---|---|---|---|
| `ship_captain` | Thuyền Trưởng Dorn | A | Mười một người trở về | Chở người chơi; kể ông già mù | Mười một quả cam |
| `ship_pillar` | Hoa Tiêu Trụ Kael | B | Không phải ghé Mê Thành | Chỉ ra Mê Thành nằm lệch khỏi Cây | "Khách đông tuyến Mê Thành. Tôi thu thêm phí sợ." |
| `ship_healer` | Y Sư Thuyền Lilo | C | Hết say sóng | — | "Mười một người khai cùng một bệnh: nhớ nhà." |
| `ship_skill` | Sư Phụ Hải Chiến Zephyr | C | Đứng vững khi bão | — | — |
| `ship_shop` | Quản Kho Thuyền Moto | C | Sổ khớp tới đồng cuối | Hài: đếm xu | — |
| `ship_smith` | Thợ Rèn Tàu Harlo | C | Không ai để thuốc súng cạnh lò | Hài: thuốc súng | — |
| `ship_free` | Lữ Khách Tàu Yuma | B | Ngắm biển thêm chút nữa | Chỉ ngọn Cây ban đêm | "Tôi xuống tàu rồi. Năm phút." |

## Di Tích Cổ — 5

| ID | Tên | Nhóm | Mong muốn | Trong truyện | Sau chính tuyến |
|---|---|---|---|---|---|
| `ancient_neth` | Thủ Hộ Tiền Sảnh Neth | A | Đi tới cuối di tích | Mời người chơi đi cùng | "Tôi đã tới cuối. Có một cái ghế. Tôi ngồi thử." |
| `ancient_olin` | Học Giả Ngọc Lục Olin | A | Dịch hết cột chữ | Chữ đọc từ dưới lên | "Có ông khách sửa bản dịch của tôi. Sai hai mươi năm nay!" |
| `ancient_perrin` | Người Khảo Cổ Perrin | B | Bắt quả tang bức tượng | Hài: tượng quay đầu | "Hôm nay nó nhìn thẳng vào tôi. Hết muốn bắt." |
| `ancient_rue` | Người Khảo Cổ Rue | A | Đọc chữ cổ trôi chảy | Chứng kiến Dune đọc | Dune dạy cô một chữ, viết sai |
| `ancient_sable` | Người Khảo Cổ Sable | A | Giữ nước sảnh trong | Báo cáo thợ khoan dưới đáy | — |

## Tinh Không — 4

| ID | Tên | Nhóm | Mong muốn | Trong truyện | Sau chính tuyến |
|---|---|---|---|---|---|
| `astral_joss` | Tiên Sứ Tử Vân Joss | A | Khách thấy dễ chịu | Mời trà trong buổi chiều vô tận | "Tối rồi, trà đổi vị. Ngon hơn." |
| `astral_kira` | Hiền Giả Vân Ảnh Kira | B | Thấy hình đúng của mây | Dạy nhìn ký ức từ dưới thấp | — |
| `astral_lars` | Kẻ Ngắm Mây Lars | B | Không làm gì cả | Mây đứng yên bốn năm | "Đêm cũng được." |
| `astral_mara` | Kẻ Ngắm Mây Mara | A | Hoàng hôn tắt để về nhà | Xem ký ức con rồng cùng người chơi | Xách va li về nhà |

## Bốn tháp — 10

| ID | Tên | Nhóm | Mong muốn | Trong truyện | Sau chính tuyến |
|---|---|---|---|---|---|
| `ghost_tove` | Quản Cổng U Lâu Tove | A | Phục vụ tới vị khách cuối | Quản gia Nhà Chờ | Ghi sổ trả phòng |
| `ghost_una` | Du Hồn Thương Nhân Una | A | Bán hết hàng tồn | Hài, và nồi cháo tầng 39 | "Đi thì lúc nào chẳng được. Còn hàng tồn." |
| `tree_vik` | Hộ Vệ Thế Thụ Vik | A | Không phải chặt | Mài rìu hai mươi năm | Quét lá, bổ củi |
| `tree_willa` | Dược Sư Lá Xanh Willa | A | Thuốc cho cả sâu | Nuôi Ách Vận Trùng bằng cháo | "Ong kể ngọn cây có người đang hát. Tôi tin một nửa." |
| `tower_yves` | Điểu Sứ Yves | A | Chim không bị gọi là quái | Xin đừng gọi con thứ bảy là quái vật | "Nó về tổ. Nửa trống có đứa nằm rồi." |
| `tower_zane` | Tăng Nhân Điểu Tháp Zane | A | Chim bay lại | Tập bay mỗi sáng | "Chúng bay rồi mà tôi vẫn nhảy. Tốt cho khớp." |
| `tower_aria` | Người Quan Sát Chim Aria | A | Nghe con thứ bảy hót | Chờ ông | Cãi nhau với ông về một con chim |
| `maze_bex` | Dẫn Lộ Mê Thành Bex | A | Dẫn ra nhiều hơn dẫn vào | Giải thích luật Mê Thành | "Mười một người chui ra từ tường nhà tôi. Mười một!" |
| `maze_cleo` | Thương Nhân Mê Cung Cleo | B | Bán được một tấm bản đồ | Hài: bản đồ trắng | "Bản đồ thôi trắng rồi! Giảm giá vì nét hơi mờ." |
| `maze_dune` | Kẻ Lạc Lối Dune | A | Tới kinh thành | Vua Theron | Đi cùng Lam Sương, vẫn hỏi đường |

## Chưa có trong data

| ID dự kiến | Tên | Nhóm | Việc cần làm |
|---|---|---|---|
| `pal_advisor` | Đại Thần Cố Vấn Ezra | A | Thêm vào data và đặt ở Vương Cung, cần cho chương 2 |
| `pal_guild` | Quan Bang Hội Lorne | C | Để phase bang hội, truyện không dùng |
| `noemi` | Noemi | A | Chỉ hiện trong cảnh truyện, chương 12 |
| `mira_child` | Đứa trẻ ở cảnh cuối | D | Một hình trẻ em, chỉ hiện ở hậu truyện |

Chồng của Vesna, ông của Aria và chín người còn lại Dorn từng chở: có thể dùng hai hoặc ba hình người đi đường, không cần tên.

## Khối lượng thoại, ước tính

| Việc | Số câu |
|---|---|
| Quyển I, nhóm A và B | khoảng 180 |
| Quyển II tới V | khoảng 320 |
| Hậu truyện | khoảng 90 |

Đây là ước lượng thô để xếp lịch, chưa đếm từng câu.
