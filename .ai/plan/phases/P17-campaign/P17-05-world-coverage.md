# P17-05 — Toàn bộ map trong truyện

- **Ngày:** 2026-12-24. **Trạng thái:** chờ owner duyệt.
- Phủ đủ **112 file map** trong `data/maps/`: 92 dòng dưới đây, vì mỗi tháp gộp sáu tầng mẫu thành một dòng.
- Cấp, NPC và linh thú sinh từ data. Ba cột truyện viết tay.

| Loại | Nghĩa | Số dòng |
|---|---|---|
| P17 | Có việc trong chính tuyến | 68 |
| Phụ | Đi ngang trong chính tuyến | 1 |
| P18 | Để dành truyện phụ | 6 |
| Bang hội, PvP, Sự kiện | Hoạt động nhiều người | 17 |

**Chính tuyến không đi qua map bang hội, PvP hay sự kiện nào.** Thay đổi sau chính tuyến chỉ là lời thoại và vật nhỏ, riêng từng người chơi; không map nào đóng, đổi quái hay đổi cổng.

## 1. Vì sao thế giới xếp như thế này

Thứ tự vùng theo cấp cũng là **Đường Hồi Quy**: rừng → kinh thành → biển và sa mạc (hai nơi Mạch rò) → núi → đảo tiễn → lăng của người ở lại → lòng mạch → ra biển → Nhà Chờ và Cây → Tháp Chim → Mê Thành. Người chơi đi lại đúng con đường linh thú đã đi ba trăm năm trước, và chỉ nhận ra điều đó ở Đảo Tiễn Linh.

## 2. Bảng phủ

### Triệu Linh Điện

| Map | Cấp | NPC đang đứng | Linh thú | Vai trò trong thế giới | Trong chính tuyến | Sau chính tuyến | Loại |
|---|---|---|---|---|---|---|---|
| **Triệu Linh Điện**<br>`summoning_hall_main_hall` | an toàn | Mira | — | Nơi linh thú và người chọn nhau, có trước cả kinh thành | Mở và khép truyện | Vào lại được sau khi xong chính tuyến | P17 |

### Rừng Lục Bảo

| Map | Cấp | NPC đang đứng | Linh thú | Vai trò trong thế giới | Trong chính tuyến | Sau chính tuyến | Loại |
|---|---|---|---|---|---|---|---|
| **Bìa Rừng Lục Bảo**<br>`emerald_forest_main_woods` | 1–5 | Lio, Wen, Rowan, Tuli | Hoa Tinh, Xích Linh Chi | Bìa rừng hiền, nơi Mạch rò lên nông nhất phía đất liền | Ch.1 Dune lần 1; Ch.8 Lio quên | Lio nhớ lại | P17 |
| **Rừng Sâu Lục Bảo**<br>`emerald_forest_deep_woods` | 5–10 | Mero, Tamo | Lam Lang, Hoa Loa, Sơn Chu | Rừng già cuối cùng còn linh thú biết nói, tới sáu mươi năm trước | Ch.1 đàn sói, "Phải về rồi" | Sói nói nốt câu | P17 |

### Kinh thành

| Map | Cấp | NPC đang đứng | Linh thú | Vai trò trong thế giới | Trong chính tuyến | Sau chính tuyến | Loại |
|---|---|---|---|---|---|---|---|
| **Hoàng Môn**<br>`city_palace_gate` | an toàn | Karn, Ryo | — | Cổng Theron bay qua ngày lập thành | Ch.1 đích đến | Sổ Karn trống | P17 |
| **Quảng Trường Thạch Trụ**<br>`city_square` | an toàn | Elin, Selka, Doran, Hanae, Orsa, Rena, Tessa, Ketra, Odan, Hòm thư | — | Dựng quanh Trụ Thạch đầu tiên | Ch.2 tượng vua, Hanae | Hanae kể trọn | P17 |
| **Thương Phố**<br>`city_market` | an toàn | Bao, Zhen, Gorun | — | Chợ lớn dần từ một dãy lều của thợ xây thành | Ch.2 đi dạo; Gorun nhận ra mũi khâu giày | Gorun khâu giày cho Dune | Phụ |
| **Vương Cung**<br>`city_royal_palace` | an toàn | Mina | — | Sân nơi Lam Sương nằm chờ một đêm | Ch.2, 9, 11, 12 với Ezra | Ezra bị cảm | P17 |
| **Vạn Sự Hội Sảnh**<br>`city_activity_hall` | an toàn | Thalia | — | Sảnh yến tiệc cũ, nay bàn việc chung | — | — | Sự kiện |
| **Điền Trang Lục Dã**<br>`city_farm` | an toàn | Oren | — | Đồng đất vua chia cho dân, trang trại riêng của mỗi người | Ch.2 đường tới Phòng thú cưng | Thú thôi nhìn về biển | P17 |
| **Phòng thú cưng**<br>`city_pet_room` | an toàn | Haru, Nimu, Pomi | — | Chuồng rồng hoàng gia ngày xưa, vì thế trần rất cao | Ch.2, 4 Nimu, Haru | Tấm biển trống được trao | P17 |
| **Huyết Chiến Đài**<br>`city_deathmatch_arena` | an toàn | Vale | — | Bãi tập của lính ngày xưa | — | — | PvP |

### Bãi biển

| Map | Cấp | NPC đang đứng | Linh thú | Vai trò trong thế giới | Trong chính tuyến | Sau chính tuyến | Loại |
|---|---|---|---|---|---|---|---|
| **Bến Ngư Châu**<br>`treasure_beach_fishermen_beach` | an toàn | Nia, Coda, Marin, Bako | — | Làng chài lớn lên nhờ người ở lại chờ thuyền | Ch.3 cứu đàn Dực Long | Dân thay nhau thắp đèn | P17 |
| **Bờ Đông Ngọc Bích**<br>`treasure_beach_east_beach` | 10–12 | Rinka, Pua | Dực Long, Phú Quý Quy, Phong Điểu | Hải đăng xây trên đúng kẽ Mạch rò | Ch.3 đèn không người thắp | Đèn tắt, sao biển sáng | P17 |
| **Bờ Tây Hoàng Sa**<br>`treasure_beach_west_beach` | 12–13 | Kuri, Sen | Dạ Kiêu, Thiết Ưng | Thuyền mắc cạn là thuyền đưa tin chìm năm xảy ra tai hoạ | Ch.3 tranh của Sen, Dune lần 2 | Tranh mới có bóng Dune | P17 |
| **Vực Hải Lam**<br>`treasure_beach_deep_sea` | 13–14 | Maro | Hoa Quan Điểu, Lôi Điểu | Cửa sông ngầm đổ ra biển | Ch.3 ánh sáng dưới đáy | Maro xuống tới đáy | P17 |
| **Đảo Phú Quý**<br>`treasure_beach_prosperity_island` | 14–15 | Fenn | Hoa Loa, Dực Long | Đảo cất của gửi cho người thân, không phải kho báu | Ch.3 đồng vàng của cha Coda | Người ta gửi thêm vàng | P17 |

### Sa Mạc

| Map | Cấp | NPC đang đứng | Linh thú | Vai trò trong thế giới | Trong chính tuyến | Sau chính tuyến | Loại |
|---|---|---|---|---|---|---|---|
| **Sa Thạch Cổ Thành**<br>`desert_shicheng_ruins` | an toàn | Aven, Brisa, Calder, Dalia | — | Thành xây quanh bể nước chung | Ch.4 bể cạn | Bể đầy | P17 |
| **Cửa Ngõ Hoàng Mạc**<br>`desert_entrance` | 15–16 | Edda | Cốt Binh, Cự Thi, Thi Lang | Cổng đá gió đẽo, chợ nước ngày xưa | Ch.4 Edda | Hoa đỏ cả dải | P17 |
| **Phong Ấn Cổ Địa**<br>`desert_sealed_land` | 16–17 | — | Xích Quan Long, Cốt Xà, Kim Chủy Thú | Đĩa đá Bạch Hổ, nhánh Tây | Ch.4 con hổ già, khơi mạch | Con hổ ngủ | P17 |
| **Bộ Lạc Hồ Lô**<br>`desert_hulu_tribe` | 17–18 | Fenwick | Xích Ưng, Lâm Yêu | Bộ lạc giữ nước trong bầu, gọi thú cùng kéo nước | Ch.4 điệu thổi bầu, luật góp sức | Điệu có thêm đoạn cuối | P17 |
| **Hoang Sa Vô Tận**<br>`desert_barren_sands` | 18–19 | Galen | Lam Lang, Xuyên Sơn Giáp, Kiếm Xỉ Hổ | Mép bản đồ, nơi la bàn chỉ về Mê Thành | Ch.4 Galen | La bàn chỉ bắc | P17 |
| **Tai Ương Sa Mạc**<br>`desert_disaster_sands` | 19–20 | — | Độc Phong, Sa Hạt | Vùng bão thật, không dính tới Mạch | Ch.4 tìm cờ hiệu ba người bạn của Fenwick | Ba cây xương rồng | P17 |

### Mỏm Đá Gió

| Map | Cấp | NPC đang đứng | Linh thú | Vai trò trong thế giới | Trong chính tuyến | Sau chính tuyến | Loại |
|---|---|---|---|---|---|---|---|
| **Trại Phong Thạch**<br>`windrock_mountain_camp` | an toàn | Hesper, Iris, Jorin, Kestra | — | Trại nghỉ trên đường Hồi Quy | Ch.5 Kestra mất ngủ | Đàn cừu ở yên | P17 |
| **Cầu Thiên Thạch**<br>`windrock_mountain_stone_bridge` | 20–21 | Loren | Cốt Xà, Kim Chủy Thú, Lâm Yêu | Cầu xây cho thú khổng lồ đi ra biển | Ch.5 dấu chân hai chiều | Lam Sương bé tí đi qua giữa cầu | P17 |
| **Hẻm Gió Gào**<br>`windrock_mountain_howling_canyon` | 21–22 | — | Thứ Bối Long, Cốt Trảo Long, Nham Long | Hẻm làm loa cho gió | Ch.5 tiếng gào **[có]** | Gió nghe như gió | P17 |
| **Dãy Phong Lĩnh**<br>`windrock_mountain_mountain_range` | 22–23 | Mirel | Tiêm Nha Long, Miên Dương, Đao Ba Hùng | Đồng cỏ gió, đất của Miên Dương | Ch.5 Dune lần 3 **[có]** | Một con cừu vẫn ở trên | P17 |
| **Sơn Đạo Phong Vân**<br>`windrock_mountain_mountain_path` | 23–24 | Nolan | Tê Điểu, Thứ Bối Long, Cốt Trảo Long | Đường mòn cho người, song song lối cũ cho thú | Ch.5 **[có]** | Lối cũ lộ ra | P17 |
| **Đỉnh Thiên Phong**<br>`windrock_mountain_summit` | 24–25 | Orla | Nham Long, Tiêm Nha Long | Tháp đá ghi người không về | Ch.5 viên đầu tiên không tên | Đọc tên cho viên đá | P17 |

### Đảo Tiễn Linh (Đảo Ác Mộng)

| Map | Cấp | NPC đang đứng | Linh thú | Vai trò trong thế giới | Trong chính tuyến | Sau chính tuyến | Loại |
|---|---|---|---|---|---|---|---|
| **Đông Đảo Huyền Thuật**<br>`nightmare_island_east_magic_island` | 25–26 | Soren | Âm Chu, Hắc Giải, Triền Thi | Bãi neo, nay đầy tinh thể Mạch đông lại | Ch.6 Soren | Tinh thể thôi mọc | P17 |
| **Trại Tàn Sinh**<br>`nightmare_island_survivor_camp` | 26–27 | Pavel, Quinn, Rhea | Tử Hồn, Quỷ Hỏa | Trạm phát lương cho đoàn tiễn | Ch.6 Pavel, Rhea | Biển tên đảo; con chó của Ulric | P17 |
| **Cổng Tai Kiếp**<br>`nightmare_island_disaster_gate` | 27–28 | — | Tiểu Ác Ma, Tiểu Ma Nhãn | Cổng kiểm đếm linh thú trước khi xuống bến | Ch.6 đối chiếu số trên cổng với tranh của Talia | Cổng thôi rung | P17 |
| **Phế Tích Cổ Thành**<br>`nightmare_island_ruins` | 27–28 | Talia | Lợi Trảo Thi, Đồ Phu | Thị trấn bến cảng, đang tự quên hình dạng | Ch.6 xếp tranh | Đứng yên, vẽ được | P17 |
| **Oán Linh Hải Đạo**<br>`nightmare_island_resentment_path` | 28–29 | Ulric | Long Trảo Quỷ, Dạ Xoa, Ngục Khuyển | Đê dài ra bến, người nhà đứng hai bên vẫy | Ch.6 đường tới bến | Nước thôi nhìn lại | P17 |
| **Tuyệt Vọng Hải Địa**<br>`nightmare_island_despair_land` | 29–30 | Vesna | Ma Giáp Binh, Ma Trư, Dương Đầu Ma | Bến tiễn, thuyền cũ lặp lại mỗi chiều | Ch.6 Vesna, Dương Đầu Ma | Chồng Vesna về | P17 |

### Lăng Mộ

| Map | Cấp | NPC đang đứng | Linh thú | Vai trò trong thế giới | Trong chính tuyến | Sau chính tuyến | Loại |
|---|---|---|---|---|---|---|---|
| **Trạm Canh Lăng**<br>`tomb_region_camp` | an toàn | Wren, Xan, Yara, Zora | — | Trạm của người canh lăng, nơi giữ sổ tên | Ch.7 Zora, Wren | Xoá hai cái tên | P17 |
| **Oán Linh Cổ Đạo**<br>`tomb_region_resentment_path` | 30–31 | Alder | Bảo Tương Yêu, Quỷ Diện Thạch, Hư Ảnh | Đường đưa tang, đèn xanh chỉ lối | Ch.7 thắp đèn | Đèn cháy đều | P17 |
| **Tuyệt Vọng Chi Địa**<br>`tomb_region_despair_path` | 31–32 | — | Ma Kiếm, Âm Chu, Cốt Binh | Khu mộ của lính hộ vệ | Ch.7 bia cùng năm | Có người tới dọn cỏ | P17 |
| **Tàn Tích Tịch Diệt**<br>`tomb_region_dead_ruins` | 31–32 | — | Hắc Giải, Triền Thi, Cự Thi | Đền tưởng niệm sập dở | Ch.7 bia cùng năm | — | P17 |
| **Thâm Cung Tịch Diệt**<br>`tomb_region_deep_ruins` | 32–33 | — | Đồ Phu, Bảo Tương Yêu, Quỷ Diện Thạch | Phòng bia, nơi khắc sổ người mất | Ch.7 năm có hàng trăm mộ trống | Bia mới cho người ngã xuống | P17 |
| **Bãi Vãng Sinh**<br>`tomb_region_soul_cemetery` | 32–33 | Cora, Dov | Tử Hồn, Lợi Trảo Thi | Nghĩa trang người và linh thú chung một bia | Ch.7 Cora, Dov, bia "Nó cũng ngáy" | Hai chị em vẫn cãi nhau | P17 |
| **Thần Lăng Vĩnh Miên**<br>`tomb_region_gods_tomb` | 33–34 | Bram | Hư Ảnh, Ma Kiếm, Âm Chu | Lăng Theron, xây khi ông chưa chết | Ch.7 chiếc giày, Dune lần 4 | Thành đài tưởng niệm | P17 |
| **Cồn Úa Vàng**<br>`tomb_region_unnamed_area_01` | 33–34 | — | Cốt Binh, Hắc Giải | Mỏ đất vàng làm gạch lăng | Ch.7 mảnh bia bên Cora | — | P17 |
| **Bãi Gai Khô**<br>`tomb_region_unnamed_area_02` | 34–35 | — | Triền Thi, Cự Thi | Vành gai trồng để ngăn trộm mộ | Ch.7 mảnh bia bên Dov | Gai nở hoa | P17 |

### Địa Đạo Lam Dạ

| Map | Cấp | NPC đang đứng | Linh thú | Vai trò trong thế giới | Trong chính tuyến | Sau chính tuyến | Loại |
|---|---|---|---|---|---|---|---|
| **Cổng Địa Đạo Lam Dạ**<br>`crossroads_unnamed_area_01` | an toàn | Elric, Fara | — | Cửa hang thợ khoan đào khi dựng các trụ | Ch.8 Elric | — | P17 |
| **Hành Lang Rêu Biếc**<br>`crossroads_unnamed_area_02` | 35–36 | — | Cốt Ngư, Tiên Chưởng, Hoa Tinh | Hành lang rêu mọc theo nước rò | Ch.8 đường xuống | Rêu đổi màu | P17 |
| **Hốc San Hô Tím**<br>`crossroads_unnamed_area_05` | 36–37 | Ines | Xích Linh Chi, Bích Hồ Thảo | Lòng hồ cũ, san hô còn sống trên cạn | Ch.8 Ines; nơi dời gốc hoa | Nước tới gối | P17 |
| **Đoạn Thủy Quang**<br>`crossroads_unnamed_area_03` | 37–38 | Gwen | Hải Quỳ, Quỷ Mộc, Quỷ Diện Quả | Đoạn mạch lộ thiên, nước soi được ký ức | Ch.8 thấy Lio qua mắt linh thú | Soi thấy chuyến đi của mình | P17 |
| **Ngã Ba Đêm Xanh**<br>`crossroads_unnamed_area_04` | 38–39 | Hale | Thủy Linh, Trúc Linh | Ngã ba thợ khoan dùng để rẽ nhánh | Ch.8 Thủy Linh | Có người hỏi ngả trái | P17 |
| **Đáy Địa Đạo**<br>`crossroads_unnamed_area_06` | 39–40 | — | Thực Nhân Hoa, Kim Thứ Quả | Đĩa đá Huyền Vũ, nhánh Bắc | Ch.8 khơi mạch | Nước chảy | P17 |

### Biển

| Map | Cấp | NPC đang đứng | Linh thú | Vai trò trong thế giới | Trong chính tuyến | Sau chính tuyến | Loại |
|---|---|---|---|---|---|---|---|
| **Hải Tặc Hào**<br>`middle_corridor_main_hall` | an toàn | Dorn, Kael, Lilo, Zephyr, Moto, Harlo, Yuma | — | Tàu cướp biển hoàn lương, chở người tới nơi không ai dám tới | Ch.9 và các quyển sau | Mười một quả cam | P17 |

### Di Tích Cổ

| Map | Cấp | NPC đang đứng | Linh thú | Vai trò trong thế giới | Trong chính tuyến | Sau chính tuyến | Loại |
|---|---|---|---|---|---|---|---|
| **Tiền Sảnh Ngọc Lục**<br>`ancient_ruins_unnamed_area_01` | an toàn | Neth, Olin | — | Thư viện khắc trên đá của thời Khế Ước | Ch.10A | Neth ngồi ghế cuối | P17 |
| **Phòng Tượng Cổ**<br>`ancient_ruins_unnamed_area_02` | 41–44 | Perrin | Phệ Hồn Thảo, Viêm Long | Khế Ước và tượng các loài | Ch.10A | Tượng của Perrin nhìn thẳng | P17 |
| **Phòng Tinh Thạch**<br>`ancient_ruins_unnamed_area_03` | 45–48 | — | Phỉ Thúy Long, Nham Quy | Bản vẽ các Trụ Thạch | Ch.10A | Olin sửa bản dịch | P17 |
| **Hành Lang Thạch Vệ**<br>`ancient_ruins_unnamed_area_04` | 49–52 | Rue | Cự Nhĩ Tượng, Cửu Vĩ Hồ, Quỷ Hỏa | Nhật ký ngày Đại Hồi Quy | Ch.10A Dune lần 5 | Rue học chữ với Dune | P17 |
| **Thâm Sảnh Ngọc Lục**<br>`ancient_ruins_unnamed_area_05` | 53–56 | Sable | Phệ Hồn Thảo, Viêm Long, Phỉ Thúy Long | Báo cáo thợ khoan chưa kịp gửi | Ch.10A | Sable cho đọc báo cáo | P17 |
| **Tận Điện Cổ Tích**<br>`ancient_ruins_unnamed_area_06` | 57–60 | — | Miên Dương, Đao Ba Hùng, Nham Quy | Phòng làm việc cuối của vua | Ch.10A lá thư ký tên Theron | — | P17 |

### Tinh Không

| Map | Cấp | NPC đang đứng | Linh thú | Vai trò trong thế giới | Trong chính tuyến | Sau chính tuyến | Loại |
|---|---|---|---|---|---|---|---|
| **Thời Không Liệt Khích**<br>`astral_realm_spacetime_rift` | an toàn | — | — | Mép của buổi chiều, tàu cập được tới đây | Ch.10B lối vào | Thấy sao | P17 |
| **Tử Vân Lâm**<br>`astral_realm_unnamed_area_01` | an toàn | Joss, Kira | — | Vườn hoa tím nở suốt vì không có mùa | Ch.10B Joss | Hoa bắt đầu rụng | P17 |
| **Lối Mây Tím**<br>`astral_realm_unnamed_area_02` | 41–44 | Lars | Thái Dương Hoa, Quỷ Nam Qua | Ký ức băng chân cho rồng con | Ch.10B | Mây trôi | P17 |
| **Bờ Hồ Vân Ảnh**<br>`astral_realm_unnamed_area_03` | 45–48 | — | Tiểu Sửu Hạp, Thái Dương Hoa | Ký ức đi lạc, bị đứt | Ch.10B | Ký ức trọn vẹn | P17 |
| **Hốc Cổ Thụ**<br>`astral_realm_unnamed_area_04` | 49–52 | — | Ưng Yêu, Độc Nhãn Bức, Mộ Nha | Cái cây có vết khắc chiều cao | Ch.10B | Một vết mới, rất thấp | P17 |
| **Rừng Hoàng Hôn**<br>`astral_realm_unnamed_area_05` | 53–56 | Mara | Độc Trảo Anh Vũ, Sư Thứu, Ma Đạo Thư | Ký ức trốn mưa và con bướm | Ch.10B Mara | Trời tối | P17 |
| **Tận Cùng Thời Không**<br>`astral_realm_unnamed_area_06` | 57–60 | — | Quỷ Nam Qua, Ưng Yêu, Độc Nhãn Bức | Chiều chia tay | Ch.10B "trời tối là phải về" | Đêm đầu tiên | P17 |

### Lâu Đài Ma

| Map | Cấp | NPC đang đứng | Linh thú | Vai trò trong thế giới | Trong chính tuyến | Sau chính tuyến | Loại |
|---|---|---|---|---|---|---|---|
| **Cổng U Lâu**<br>`ghost_castle_gate` | an toàn | Tove, Una | — | Sảnh lễ tân Nhà Chờ | Ch.12 Tove, Una | Khách trả phòng | P17 |
| **U Linh Cổ Thành**<br>`ghost_castle_deep_woods` | 61–120 | — | Gác: Đại Ác Ma (t9), Địa Ngục Ma Vương (t19), Thủy Tinh Ma Kính (t29), Dung Nham Cự Nhân (t39), Đại Ác Ma (t49), Đọa Thiên Sứ (t59) | 60 tầng phòng trọ, tầng 9–59 có truyện | Ch.12, Dune lần 6 | Ít khách ma dần trong lời thoại | P17 |
| **Mật Thất Cổ Thành**<br>`ghost_castle_ancient_city_secret_chamber` | 190–200 | — | — | Kho hành lý khách để quên | — | Trả đồ cho người thân | P18 |

### Cây Thế Giới

| Map | Cấp | NPC đang đứng | Linh thú | Vai trò trong thế giới | Trong chính tuyến | Sau chính tuyến | Loại |
|---|---|---|---|---|---|---|---|
| **Thế Thụ Môn**<br>`world_tree_gate` | an toàn | Vik, Willa | — | Bãi tập kết của linh thú về trao ký ức | Ch.13 Vik, Willa | Lá rụng đầy sân | P17 |
| **Thế Thụ Thâm Lâm**<br>`world_tree_deep_woods` | 61–120 | — | Gác: Mộc Trưởng Lão (t9), Tam Thủ Thực Hoa (t19), Ách Vận Trùng (t29), Thạch Thứ Trùng (t39), Mộc Trưởng Lão (t49), Độc Đằng Nữ (t59) | 60 tầng thân cây, tầng 9–59 có truyện | Ch.13 khơi nhánh Đông | Chồi mới | P17 |
| **Mật Thất Thế Thụ**<br>`world_tree_secret_chamber` | 190–200 | — | — | Phòng ong giữ hạt giống những loài hiếm gặp | Ong kể cho Willa | Hợp để mở bãi loài hiếm | P18 |

### Tháp Chim

| Map | Cấp | NPC đang đứng | Linh thú | Vai trò trong thế giới | Trong chính tuyến | Sau chính tuyến | Loại |
|---|---|---|---|---|---|---|---|
| **Điểu Tháp**<br>`tower_region_main_tower` | an toàn | Yves, Zane | — | Sân đáp của chim sứ | Ch.14 Yves, Zane | Chim bay đi về | P17 |
| **Vân Tiêu Thiên Tầng**<br>`tower_region_deep_woods` | 121–160 | Aria | Gác: Đại Phúc Điểu (t9), Liệt Phong Ưng (t19), Đại Phúc Điểu (t29), Địa Ngục Quái Điểu (t39) | 40 tầng tổ, tầng 9–39 có truyện | Ch.14 Aria, Dune lần 7, khơi nhánh Nam | Đủ bảy con hót | P17 |
| **Điểu Tháp Mật Tầng**<br>`tower_region_secret_floor` | theo tầng chẵn | — | — | Tổ riêng của bảy con đầu đàn | — | — | P18 |

### Mê Thành

| Map | Cấp | NPC đang đứng | Linh thú | Vai trò trong thế giới | Trong chính tuyến | Sau chính tuyến | Loại |
|---|---|---|---|---|---|---|---|
| **Trường Sinh Mê Thành**<br>`immortal_maze_main_maze` | an toàn | Bex, Cleo | — | Vết nứt trên Đường Hồi Quy mà người ngoài tìm thấy | Ch.15 Bex, thử đưa Dune ra | Mười một người bước ra | P17 |
| **Bất Tử Mê Tầng**<br>`immortal_maze_floor` | 161–200 | Dune | Gác: Tử Thần (t9), Sa Thi Vương (t19), Tử Thần (t29), Băng Cốt Long (t39) | 40 chặng của đường về bị gãy | Ch.15, 16 | Vẫn lạc được, bản đồ thôi trắng | P17 |
| **Bất Tử Mật Tầng**<br>`immortal_maze_secret_floor` | theo tầng chẵn | — | — | Những chặng không thuộc ký ức của ai | — | — | P18 |

### Dành cho nhiều người chơi và sự kiện

| Map | Cấp | NPC đang đứng | Linh thú | Vai trò trong thế giới | Trong chính tuyến | Sau chính tuyến | Loại |
|---|---|---|---|---|---|---|---|
| **Thành Lũy Bang Hội**<br>`guild_fortress` | an toàn | — | — | Đồn cũ trên Đường Hồi Quy, vua giao cho dân tự giữ | — | — | Bang hội |
| **Kho Vật Tư Bang**<br>`guild_warehouse` | an toàn | — | — | Kho lương của đồn | — | — | Bang hội |
| **Doanh Trại Bang**<br>`guild_barracks` | an toàn | — | — | Trại ngủ của đội tiễn linh | — | — | Bang hội |
| **Ngân Khố Bang**<br>`guild_treasury` | an toàn | — | — | Quỹ chung của đồn | — | — | Bang hội |
| **Quầy Hàng Bang**<br>`guild_shop` | an toàn | — | — | Quầy đổi hàng của đồn | — | — | Bang hội |
| **Chuồng Linh Thú**<br>`guild_pet_stable` | an toàn | — | — | Chuồng nghỉ cho thú đường xa | — | — | Bang hội |
| **Chiến Địa Kết Minh**<br>`guild_battlefield_main_field` | an toàn | — | — | Bãi hội thao của các đồn | — | — | Bang hội |
| **Đấu Trường Hỗn Mang**<br>`chaos_arena_main_field` | an toàn | — | — | Sân đấu tự do, ai cũng vào được | — | — | PvP |
| **Đấu Trường Tổ Đội**<br>`team_arena_main_field` | an toàn | — | — | Sân đấu đội | — | — | PvP |
| **Sảnh Đối Quyết Lang Dương**<br>`wolf_sheep_waiting_hall` | an toàn | — | — | Hội làng Lang Dương: người chơi đóng vai sói và cừu | — | — | Sự kiện |
| **Lang Sào**<br>`wolf_sheep_wolf_house` | an toàn | — | — | Nhà của phe Sói | — | — | Sự kiện |
| **Lang Huyệt**<br>`wolf_sheep_wolf_pen` | an toàn | — | — | Hang xuất phát của phe Sói | — | — | Sự kiện |
| **Bãi Tranh Đoạt**<br>`wolf_sheep_middle_field` | an toàn | — | — | Bãi tranh cờ giữa hai phe | — | — | Sự kiện |
| **Dương Xá**<br>`wolf_sheep_sheep_house` | an toàn | — | — | Nhà của phe Cừu | — | — | Sự kiện |
| **Dương Lan**<br>`wolf_sheep_sheep_pen` | an toàn | — | — | Chuồng xuất phát của phe Cừu | — | — | Sự kiện |
| **Cổ Điện Tế Lễ · Tầng I**<br>`maya_floor_01` | an toàn | — | — | Đền của dân thờ Thượng Cổ Đồ Đằng, một nền văn minh khác hẳn | — | — | P18 |
| **Địa Lao · Tầng I**<br>`dungeon_floor_01` | an toàn | — | — | Hầm giam cũ dưới Quảng Trường, nay chỉ giam chuột | — | — | P18 |

## 3. Khu vườn ngầm

| Nơi | Vai trò | Loại |
|---|---|---|
| **Căn Mạch Linh Viên** (vườn riêng, nằm trong hệ thống vườn chứ không phải file map) | Một nhánh phụ của Linh Mạch chạy dưới nhà người chơi. Cây lớn nhanh vì rễ chạm nước Mạch. Cổng phong ấn ở tầng 10 là cổng nhỏ cùng kiểu với Cổng Hồi Quy | P18, chính tuyến không đòi |

## 4. Điều cần để ý khi dựng

- **Hốc San Hô Tím, Hẻm Gió Gào, Cổng Tai Kiếp, Bờ Hồ Vân Ảnh, Hốc Cổ Thụ, Phòng Tượng Cổ, Phòng Tinh Thạch, Cồn Úa Vàng, Bãi Gai Khô** là ngõ cụt trên đồ thị cổng. Mỗi nơi đều có một bước truyện, để không ai đi vào mà thấy trống.
- **Thần Lăng Vĩnh Miên** cần một quan tài mở được trong cảnh cá nhân.
- **Quảng Trường** cần tượng vua huýt sáo, thêm cạnh tượng thiên thần chứ không thay.
- Địa Lao và Cổ Điện Tế Lễ mới có tầng I. Lore ở đây chỉ là mầm, đợi P18.
