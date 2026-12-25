# P16 — Thiết kế: dung hợp, độ cộng, trứng

- **Ngày:** 2026-12-23. **Trạng thái: owner duyệt 2026-12-23**, gồm cả các mục [đề xuất]. S01 xong code.
- **Nguồn:** [master spec P16](../../PHIMOND_MASTER_SPEC.md), P10-D06…D37, [P11 formulas](../P11-stats/P11-formulas.md), P13 behavior contract §1, P19 D30/D32, P19e D36-8/D36-10, [P20 scope](../P20-recipe/P20-scope.md).
- Mục ghi **[đề xuất]** do Claude đặt và owner đã duyệt cùng bản này; là số khởi điểm, chỉnh được sau khi chơi thử.
- Vườn Căn Mạch Linh Viên thuộc P16-R01 nhưng có tài liệu riêng ở `docs/garden/`.

## 1. Quyết định owner (2026-12-23)

| ID | Quyết định | Thay cho |
|---|---|---|
| P16-D01 | **Độ cộng con = độ cộng bố + độ cộng mẹ + thưởng luyện cấp**, tối đa +99 | P10-D09 (chưa có công thức) |
| P16-D02 | Một công thức dùng chung cho **cường hoá, nâng sao và ghép thần thú** | P10-D08, D18 "nâng sao reset +00"; P10-O01 phần độ cộng thần thú |
| P16-D03 | Thưởng luyện cấp theo sao, lớn nhất khi bố mẹ max cấp; mục tiêu 5–6 lần ghép ở max cấp là tới +99 | — |
| P16-D04 | Bắt thú hoang ra **trứng, nở Lv1** | Bản đang chạy (nhận thẳng, giữ cấp hoang dã). Đúng P10-D17 |
| P16-D05 | Chỉ ấp ở **Phòng thú cưng**; nở ngay, không chờ (D36-10) | — |
| P16-D06 | Đội đủ 3 linh thú thì **không ấp được** | Giữ P10-D18 |
| P16-D07 | Mỗi trứng chiếm **1 ô túi** | — |
| P16-D08 | Lá Chúc Phúc: con có **tư chất tối thiểu bậc B** ở cả 6 chỉ số | Lá hiện bị trừ nhưng không có tác dụng |
| P16-D09 | Vật phẩm trả linh thú về trứng và tách trứng mua bằng **Tinh Thạch** | — |
| P16-D10 | Thần thú được cường hoá tiếp | P10-O02 |
| P16-D11 | **Ngoài hoang chỉ bắt được 1★** (owner 2026-12-25), kể cả quái gác. 2★ trở lên phải dung hợp. Số ở `rules.capture_max_star` | P19e (tỉ lệ bắt 2★–5★). Phù Nhị Tinh, Phù Linh Ấn, 8 Phù Tộc thôi bán, ai còn giữ thì dùng cho 1★ |
| P16-D12 | Rương Linh Thú 2★–4★ ở Tiệm Tinh Thạch **giữ nguyên** (owner 2026-12-25): mua bằng Tinh Thạch, không phải vàng, nên không coi là lối tắt | — |

## 2. Độ cộng

```
plus_con = min(99, plus_bố + plus_mẹ + thưởng)
thưởng   = max(1, floor((góp(bố) + góp(mẹ)) / 2))
góp(pet) = M[sao] × (min(cấp, trần_gốc[sao]) / trần_gốc[sao]) ^ 2,5
```

| Sao bố mẹ | 1★ | 2★ | 3★ | 4★ | 5★ |
|---|---|---|---|---|---|
| Trần gốc | 60 | 70 | 80 | 90 | 100 |
| M (thưởng khi cả hai max) | 17 | 18 | 20 | 22 | 25 |

- "Max cấp" tính theo **trần gốc**, không theo trần đã tăng nhờ độ cộng [đề xuất]. Nếu tính cả phần tăng thêm, chuỗi 1★ → 5★+99 lên khoảng 1.025 giờ.
- Độ cộng của bố mẹ luôn được tính đủ dù cấp thấp; cấp chỉ ảnh hưởng phần thưởng [cách hiểu D01].
- Độ cộng **chỉ nâng trần cấp**, không cộng chỉ số (P10-D07). Trần hiệu lực = trần gốc + độ cộng; 5★+99 = Lv199.
- Bố và mẹ đổi chỗ không đổi độ cộng. Trong cường hoá, con chính chỉ quyết định loài.
- Tổng vượt 99 thì phần dư mất. Màn ghép phải báo trước "dư N, sẽ mất".
- +99 vẫn cường hoá được, đầu ra giữ +99; lợi ích lúc đó là chỉ số kế thừa.

### Thưởng khi hai con cùng cấp

| | Lv20 | Lv30 | Lv40 | Lv50 | Lv60 | Lv70 | Lv80 | Lv90 | Lv100 | Một max + một Lv20 |
|---|---|---|---|---|---|---|---|---|---|---|
| 1★ | 1 | 3 | 6 | 10 | **17** | | | | | 9 |
| 2★ | 1 | 2 | 4 | 7 | 12 | **18** | | | | 9 |
| 3★ | 1 | 1 | 3 | 6 | 9 | 14 | **20** | | | 10 |
| 4★ | 1 | 1 | 2 | 5 | 7 | 11 | 16 | **22** | | 11 |
| 5★ | 1 | 1 | 2 | 4 | 6 | 10 | 14 | 19 | **25** | 12 |

### Ví dụ

| Bố mẹ | Thưởng | Cường hoá | Nâng sao |
|---|---|---|---|
| 2★+3 và 2★+3, đều Lv20 | 1 | 2★+7 | 3★+7 |
| 2★+3 và 2★+3, đều Lv70 | 18 | 2★+24 | 3★+24 |
| 1★+0 và 1★+0, đều Lv60 | 17 | 1★+17 | 2★+17 |
| 1★+17 và 1★+17, đều Lv60 | 17 | 1★+51 | 2★+51 |

### Vì sao không lách được
Tổng độ cộng luôn bằng **tổng thưởng của mọi lần ghép** trong dòng họ, bất kể ghép theo thứ tự nào. Muốn +99 phải có đủ 99 điểm thưởng, tức là đủ giờ luyện.

| Nuôi 1★ tới +99, luôn ghép ở | Số lần ghép ít nhất | Giờ (có Chia EXP) |
|---|---|---|
| Lv20 | 99 | 174 |
| Lv30 | 33 | 158 |
| Lv40 | 17 | 160 |
| Lv50 | 10 | 158 |
| **Lv60** | **6** | **143** |

Nếu thưởng tăng đều theo cấp (số mũ 1 thay vì 2,5), ghép liên tục ở Lv20 tới +99 chỉ mất 35 giờ. Số mũ 2,5 giữ luyện max là đường nhanh nhất ở 1★.

### Nhịp tới 5★+99 khi luôn max cấp

| Cách nuôi | 2★ | 3★ | 4★ | 5★ | Ghép thêm |
|---|---|---|---|---|---|
| Con phụ luôn +0 | +17 | +35 | +55 | +77 | +99 sau 1 lần cường hoá 5★ |
| Hai bên đều nuôi từ 1★ như nhau | +17 | +52 | +99 | +99 | — |

- Con phụ +0: 5 lần ghép, khoảng 347 giờ có Chia EXP, gấp đôi nếu không có. Hai bên đều nuôi: ít đời hơn nhưng nhiều lần ghép hơn, vì con phụ cũng phải được ghép ra.
- Đường ít giờ nhất tới 5★+99 là nuôi 1★ lên +99 rồi nâng sao ở Lv20 (khoảng 150 giờ). Chấp nhận có chủ ý: 1★ có ích lâu dài, bù lại người chơi lên 5★ muộn. Theo dõi lại ở P04/P05.
- Giờ tính bằng `tools/p15/pacing_sim.py`: 50 giây/trận, EXP quái 40% từ Lv10, luôn ở bãi hợp cấp nhất (kể cả map chưa dựng), bố mẹ bắt đầu Lv1, chưa tính công kiếm con phụ.

## 3. Ba kiểu ghép

| | Nâng sao | Cường hoá | Ghép thần thú |
|---|---|---|---|
| Bố mẹ | Cùng N★, ít nhất một con cùng tộc đích | Cùng sao; con phụ loài/tộc nào cũng được | Đúng cặp trong công thức, cùng sao, không phân biệt thứ tự |
| Ra | Loài đích (N+1)★ | Loài của con chính | Thần thú cùng sao với bố mẹ |
| Bản vẽ đã học | Của loài đích | Của loài con chính (kể cả 1★) | Của thần thú |
| Cấp tối thiểu | Cả hai Lv20 | Cả hai Lv20 | Cả hai Lv20 |

Chung cho cả ba:
- Tiêu cả hai bố mẹ, ra **một trứng**. **Luôn thành công** [đề xuất].
- Giới tính không ảnh hưởng (owner 2026-12-15).
- Tự tháo trang bị của bố mẹ về túi, phần dư vào thư (P19-R03a).
- Từ chối trước khi trừ bất cứ thứ gì nếu: đang trong trận, thiếu ô túi cho trứng, bố mẹ đang chờ trong thư, thiếu nguyên liệu, chưa học bản vẽ.
- Thần thú: dùng 28 công thức P13 v7 (13 cho 4★, 15 cho 5★) thay 17 công thức APK [đề xuất]. Thần thú làm con chính khi cường hoá thì con phụ là bất kỳ con nào cùng sao.
- 5★ không nâng sao được.

### Chi phí [đề xuất, trừ giá nguyên liệu đã chốt ở D36-8]

| Kết quả | Hồn Hợp Thành ×1 | Lá Chúc Phúc ×1 (tuỳ chọn) | Phí vàng |
|---|---|---|---|
| 1★ | 30 vàng | 25 vàng | 50 |
| 2★ | 80 vàng | 70 vàng | 200 |
| 3★ | 200 vàng | 180 vàng | 600 |
| 4★ | 500 vàng | 450 vàng | 2.000 |
| 5★ | 10 Tinh Thạch | 8 Tinh Thạch | 5.000 |
| Thần thú 4★ | 15 Tinh Thạch | 12 Tinh Thạch | 5.000 |
| Thần thú 5★ | 25 Tinh Thạch | 20 Tinh Thạch | 10.000 |

Bậc nguyên liệu theo **sao của kết quả**. `synthesis_soul`/`blessing_leaf` đang có là bậc 1★. Icon đủ bậc đã có trong client.

## 4. Con thừa hưởng gì

| Phần | Luật | Nguồn |
|---|---|---|
| Cấp | Nở Lv1, 0 EXP, đầy HP/MP | P10-D31, P11 §5 |
| Tư chất | Rút mới 6 bậc theo bảng P11 F01, không chép bố mẹ | P10-D13 |
| Tư chất khi có Lá | Mỗi chỉ số ra D hoặc C thì nâng thành B | D08 |
| Chỉ số kế thừa | Công thức P11 F02/F03 đang chạy, giữ nguyên | P11 |
| Kỹ năng đang có | 0 | P10-D36 |
| Kỹ năng được phép học | Gộp kỹ năng **đang có** của bố mẹ, lọc theo tộc | P10-D37, P13 |
| Giới tính | Rút mới | P10-D34 |

- Kế thừa mới bằng 0 nếu một trong hai bố mẹ chỉ Lv20 (P11). Phần kế thừa cũ vẫn giữ. Màn ghép phải nói rõ điều này.
- Hai lợi ích của luyện sâu cộng lại: trần cấp cao hơn (độ cộng) và chỉ số kế thừa.

## 5. Trứng

**Nguồn trứng:** bắt thú hoang, ba kiểu ghép, vật phẩm trả về trứng, Rương Linh Thú [đề xuất, cho cùng một luật]. **Không qua trứng:** linh thú khởi đầu ở bệ đá, linh thú nhận từ thư/admin.

**Chứa:** mỗi trứng 1 ô túi, không xếp chồng, không bán cho shop. Bỏ trứng phải xác nhận.

**Bắt thú khi túi đầy:** từ chối ngay khi bấm Bắt, **không mất phù, không mất lượt**. Ô trống phải tính lại lúc bắt trúng; mỗi trận nhiều quái có thể ra nhiều trứng.

**Ấp:** ở NPC ấp trứng trong Phòng thú cưng → chọn trứng → nở ngay thành Lv1, vào thẳng đội.
- Đội 3/3: nút Ấp khoá, báo "Đội đã đủ 3", kèm nút **Cất bớt** ngay tại đó để đưa một con phụ về kho.
- Đội là phần chọn trong kho, nên kho đầy cũng chặn ấp. Báo kho đầy và cách mở rộng.
- Tài khoản cũ chưa từng xếp đội được tự lấp đủ 3 con (`EffectiveParty`); nút Cất bớt phải ghi đội hình rõ ràng, nếu không đội tự đầy lại.
- Tư chất trứng xem được sau khi giám định (cùng giá giám định linh thú), để quyết định có tẩy hay không.

### Vật phẩm cho trứng (Tinh Thạch, giá [đề xuất])

| Vật phẩm | Tác dụng | Giá |
|---|---|---|
| Đá Tẩy Tư Chất (`grade_reroll`) | Rút lại cả 6 chỉ số, rồi chọn lấy bộ mới hoặc giữ bộ cũ (owner 2026-12-24) | 5 |
| Đá Tẩy Đơn (mới) | Rút lại 1 chỉ số tự chọn, không hơn thì giữ bậc cũ (owner 2026-12-24) | 8 |
| Phù Hoàn Noãn (mới) | Linh thú → trứng. Giữ loài, sao, độ cộng, tư chất, kế thừa, kỹ năng; nở lại Lv1 | 10 |
| Phù Phân Linh (mới) | Tách trứng dung hợp, lấy lại đúng hai bố mẹ như trước khi ghép | 15 |

- Tẩy luôn mất đá nhưng không kéo tư chất xuống ngoài ý muốn: bộ mới hơn hẳn thì tự lấy, không hơn chỗ nào thì tự giữ bộ cũ, có lên có xuống thì phải chọn (`egg.reroll_pick`). Chưa chọn thì chưa tẩy tiếp, chưa ấp được; lựa chọn nằm trong save nên thoát game không mất.
- Tẩy chỉ dùng trên trứng. Muốn tẩy linh thú đã nở: trả về trứng trước.
- Tách: mất con, không hoàn vàng, nguyên liệu, Tinh Thạch. Bố mẹ về kho, thiếu chỗ thì chờ trong thư (P19 §10.7). Bố mẹ không nhận tiến bộ của con.
- Trứng bắt được hoặc từ rương không có bố mẹ nên không tách được.
- Không trả con duy nhất trong đội về trứng.

## 6. Người chơi mới

Chỉ ấp ở Phòng thú cưng nên trứng đầu tiên bắt ở Bìa Rừng phải chờ tới thành phố. Chuỗi hiện tại không kẹt: từ "Người bạn đầu tiên" tới "Báo cáo Quản Sự" chỉ cần linh thú khởi đầu.

- "Người bạn đầu tiên" giữ nguyên điều kiện bắt; lời thoại nói đây là trứng, mang về Phòng thú cưng mới nở.
- Thêm nhiệm vụ **ấp trứng đầu tiên** [đề xuất] ngay sau "Báo cáo Quản Sự", dẫn tới Phòng thú cưng. Nhân vật cũ đã qua mốc này không bắt buộc làm.
- "Rễ và cành": hoàn thành khi dung hợp ra trứng 2★; thêm một bước ấp để người chơi thấy linh thú mới. Quà nhiệm vụ đổi sang Hồn Hợp Thành **bậc 2★**, vì nâng lên 2★ không còn dùng bậc 1★.
- Hai bố mẹ đều phải luyện từ Lv1, nên phải đo lại thời gian tới lần dung hợp đầu bằng hành trình P15.

## 7. Dữ liệu và save

**Trứng:** `Character.eggs[]`, mỗi trứng có `id`, `source` (`capture|fusion|revert|chest`), `appraised` và một `pet` đã chốt tư chất, độ cộng, kế thừa, kỹ năng. Nở là chuyển nguyên `pet` này ra, không rút ngẫu nhiên lại, giữ nguyên `pet.id`. Số trứng cộng vào số ô túi đã dùng, giống trang bị.

**Độ cộng:** trường mới `Pet.plus`. Mọi chỗ dùng trần cấp để lên cấp phải tính cả `plus`; công thức kế thừa P11 vẫn dùng trần gốc.

**Bố mẹ:** giữ như hiện tại (`Retired`), không sửa sau khi ghép, nên chính bản ghi đó là bản chụp để tách. Dòng họ sâu có thể tới gần 200 bản ghi (99 lần ghép Lv20). Engine sao chép cả nhân vật mỗi lệnh, vì vậy bố mẹ đã tiêu phải chuyển sang kho lưu riêng, chỉ đọc khi xem phả hệ hoặc tách. Đo kích thước save trước khi chọn cách lưu.

**Số chỉnh được** (`data/balance/rules.json`):

```json
"fusion": {
  "min_level": 20,
  "plus_max": 99,
  "plus_bonus_max": [17, 18, 20, 22, 25],
  "plus_bonus_exp": 2.5,
  "gold": [50, 200, 600, 2000, 5000],
  "gold_special": {"4": 5000, "5": 10000},
  "leaf_min_grade": "B"
}
```

Server tính sẵn bảng `góp` theo sao và cấp lúc khởi động, đơn vị 1/1000, làm tròn xuống. Khi ghép chỉ cộng số nguyên rồi chia 2000 và lấy tối thiểu 1. Client nhận bảng này để hiện trước kết quả, không tự tính số thực.

**Save cũ**
- `plus` = `strengthening` cũ (0–10): mỗi lần cường hoá kiểu cũ đã tiêu một con, bằng đúng thưởng thấp nhất của luật mới. `refinement` cũ không quy đổi.
- Linh thú đã bắt giữ nguyên cấp, không biến thành trứng. Túi đang đầy vẫn mở được.
- Hồn Hợp Thành và Lá Chúc Phúc đang có thành bậc 1★.

## 8. Lỗi trong bản đang chạy, sửa cùng P16

| Lỗi | Chỗ |
|---|---|
| Lá Chúc Phúc bị trừ nhưng không có tác dụng, trong khi mô tả nói con kế thừa tốt hơn | `breeding_methods.go`, `starup.go` |
| Con thừa hưởng cả danh sách kỹ năng kế thừa cũ của bố mẹ; luật là chỉ kỹ năng đang có | `Inherit` trong `breeding_methods.go` |
| Lệnh `pet.strengthen` cũ vẫn nhận: tiêu một con mà không tăng gì | `apply.go` |

## 9. Màn hình

Dùng khung `Screen` có sẵn, theo kiểu Octopath hiện tại.

- **Bàn dung hợp (Lão Sư Haru), 3 thẻ:** Nâng sao · Cường hoá · Thần thú. Trước khi xác nhận hiện: loài ra, độ cộng ghi rõ từng phần (`+3 +3 +1 = +7`), trần cấp mới, chỉ số kế thừa, kỹ năng học được, chi phí, hai con sẽ mất. Nếu bố mẹ chưa max thì hiện thưởng tối đa có thể đạt.
- **Ổ ấp:** danh sách trứng, giám định, tẩy, tách, ấp.
- **Túi đồ:** thẻ Trứng. Ảnh trứng dùng 8 hình đã có trong client; việc gán hình cho tộc chốt khi làm UI.
- **Art cần Codex:** icon Phù Hoàn Noãn, Phù Phân Linh, Đá Tẩy Đơn; hiệu ứng nở.

## 10. Chia việc

| Bước | Nội dung | Ghi chú |
|---|---|---|
| S01 | Trứng, ô túi, bắt ra trứng, ấp, nhiệm vụ ấp đầu | **Xong 2026-12-23** trên nhánh `p16-breeding` ([bàn giao](P16-S01-20261223.md)); phát hành cùng S02 |
| S02 | `plus`, trần cấp, nâng sao ra trứng, nguyên liệu theo bậc, Lá, sửa kỹ năng kế thừa | **Xong 2026-12-23** ([bàn giao](P16-S02-S05-20261223.md)) |
| S03 | Cường hoá, thần thú, bỏ `pet.strengthen`, bàn dung hợp mới | **Xong 2026-12-23** |
| S04 | Tẩy, trả về trứng, tách, lưu trữ bố mẹ | **Xong 2026-12-23** |
| S05 | Đo lại hành trình, nhiệm vụ, review gameplay | **Xong 2026-12-23**, trừ phần owner chơi thử |

## 11. Nghiệm thu

- Bảng thưởng và mọi ví dụ ở mục 2 đúng từng số; đổi chỗ bố mẹ không đổi độ cộng; tổng quá 99 ra +99.
- Nâng sao, cường hoá, thần thú cho cùng độ cộng với cùng cặp bố mẹ.
- Linh thú 1★+17 lên được Lv77, không lên Lv78.
- Bắt khi túi đầy: phù và lượt còn nguyên. Bắt nhiều con khi còn một ô: chỉ con đầu vào túi, lần sau bị từ chối.
- Ấp ngoài Phòng thú cưng, ấp khi đội 3/3: từ chối, trứng còn nguyên. Tài khoản cũ chưa xếp đội dùng được nút Cất bớt.
- Trả về trứng rồi nở: giữ độ cộng, tư chất, kế thừa, kỹ năng; Lv1.
- Tách: bố mẹ đúng như trước khi ghép, không trang bị, không nhân bản; kho đầy thì chờ thư.
- Gửi lại lệnh hoặc mất kết nối ở mỗi bước: không mất, không nhân đôi linh thú, trứng, đồ, tiền.
- Có Lá: không chỉ số nào dưới B (thử nhiều hạt ngẫu nhiên).
- Một bản vẽ dùng được nhiều lần ghép.
- Account sạch: bắt → ấp → luyện hai con → dung hợp → ấp → dùng con 2★, chỉ với map đang chạy.
- Go race + MySQL, `npm run check`, e2e đạt.

Tên Phù Hoàn Noãn, Phù Phân Linh và việc tiệm Tinh Thạch bán nguyên liệu 5★, thần thú: owner chốt 2026-12-23.

## 12. Còn mở

| Việc | Nơi chốt |
|---|---|
| Chỉnh M và số mũ sau khi EXP quái đổi | P04/P05, sau khi owner chơi thử |
| Trao đổi trứng, linh thú và ràng buộc khoá | P08 |
| Khách vào Phòng thú cưng, trưng bày linh thú | P06 |
