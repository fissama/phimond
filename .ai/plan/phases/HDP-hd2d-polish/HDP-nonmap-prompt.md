# HDP — Vẽ hoàn thiện asset ngoài map (nonmap-fin)

Người vẽ: **Codex**. Duyệt và cài: Claude. Ngày đặt: 2026-12-23. Style: `.ai/design/hd2d-art-master-plan.md`.

**Luật số 1: GIỮ NGUYÊN style và thiết kế đang có trong game.** Đợt `chr-octo` bị huỷ vì tự đổi style. Lô này chỉ vẽ phần còn
thiếu cho khớp bộ đang có. Không đổi tỉ lệ người, không đổi mặt, tóc, trang phục, màu; không "làm cho giống Octopath hơn".

## 1. Khối lượng: 131 file phải vẽ

| Lô | Việc | Số file |
| --- | --- | --- |
| `A` | Khử viền tím 8 NPC + dải đứng thở 19 NPC. **Claude đã làm xong, đừng đụng vào** | (27) |
| `B` | Vẽ lại khung 1–5 của `walker-guard.run.png` | 1 |
| `C` | Icon kỹ năng `skill_<id>.png` | 93 |
| `D` | Hiệu ứng đòn đánh theo tộc `fx-<tộc>.png` | 5 |
| `E` | Chân dung hội thoại `bust-<npc>.png` | 32 |

Nộp phẳng tại `art/src/hd2d/nonmap-fin/<tên file>`. Ảnh sinh thô để trong `raw/`.

## 2. Thứ tự và cổng duyệt

1. **Pilot, 10 file:** `walker-guard.run`, `skill_strike`, `skill_heal`, `skill_bolt_fire`, `skill_wave_fire_light`, `skill_wave_fire_super`,
   `skill_claw_dark`, `fx-dragon`, `bust-pal_healer`, `bust-desert_aven`. Chạy `check.py pilot --sheet`, đạt thì **DỪNG**, báo owner.
2. Owner nhắn **"DUYỆT PILOT"** → làm liền mạch C → E → D đến đủ 131/131, không hỏi giữa chừng, không nộp nửa lô rồi báo xong.
   Pilot đã duyệt là chuẩn khoá cho phần còn lại.
3. Hết quota: ghi `STATUS.md` (file nào đạt, file nào còn), lần sau đọc nó và làm tiếp đúng chỗ. Không vẽ lại file đã đạt.

## 3. Cách làm chung

1. **Mở ảnh tham chiếu thật trước khi vẽ** và đính kèm nó vào mỗi lần sinh ảnh. Không vẽ từ mô tả chữ.
2. Sinh bằng image generation trên nền phẳng một màu **không có trong hình** (không dùng nền tím/magenta cho hình có đỏ, hồng, tím).
3. Tách nền thành alpha 0/255, dọn sạch mép: không viền màu nền, không viền trắng, không pixel rời vô nghĩa.
4. Đưa về lưới pixel bằng màu chiếm đa số (không trung bình), gom bảng màu, rồi sửa tay chỗ vỡ.
5. Đặt cạnh ảnh tham chiếu trên nền tối và nền sáng, xem đúng cỡ trong game. Lạc bộ thì vẽ lại.

**Cấm:** dựng hình bằng code/hình học rồi nộp; đổi màu một hình để thành nhiều icon; chữ, số, logo; khung hoặc nền ô vuông quanh icon; bóng đổ xuống đất.

## 4. Lô B — lính gác

Tham chiếu: `apps/client/public/hd2d/walker-guard.png` và khung 0 của `walker-guard.run.png`.
Dải 1152×192, 6 khung 192×192, nhìn sang phải. **Khung 0 giữ nguyên từng pixel.** Khung 1–5 hiện bị hỏng: tay phải rời khỏi vai,
chân sau cụt hoặc mất ống, vạt áo rách, dư mảnh vụn. Vẽ lại cho cùng một người đang chạy:

- 0 chạm gót → 1 dồn trọng tâm → 2 chân sau vượt, gối cao → 3 chạm gót chân kia → 4 dồn → 5 vượt. Tay ngược chân.
- Đủ hai tay, hai chân liền khối ở mọi khung. Giáo thẳng, liền từ mũi tới cán, cầm chắc trong tay. Mũ, mặt, hình mặt trời không đổi.
- Chân trụ ở y = 183. Alpha 0/255. Dùng bảng màu cũ (thêm tối đa 8 màu).

## 5. Lô C — 93 icon kỹ năng

Tham chiếu: `apps/client/public/ui/skill_*.png` (31 icon đang có) và `status_*.png`. Phải trông như cùng một bộ.

- 256×256 RGBA, **lưới 64×64 phóng đúng ×4 nearest**, alpha 0/255, tối đa 48 màu. Lề từ 8 px, cạnh dài của hình từ 190 px.
- Một vật hoặc một động tác duy nhất, bóng dáng rõ, viền tối theo sắc vật, sáng từ trên-trái. **Game hiện ở 32 px: phải đọc được ở 32 px.**
- Không được trùng nhau hay chỉ khác màu; script so cả với 31 icon cũ.

### 5a. Theo hệ: 6 hệ × 6 hình = 36 icon

Hệ: `fire` lửa đỏ cam · `water` nước/băng xanh lam · `wind` gió xanh ngọc · `earth` đá vàng nâu · `light` ánh sáng vàng trắng · `dark` bóng tối tím đen.

| id | Hình |
| --- | --- |
| `bolt_<hệ>` | Một viên đạn phép bay chéo, có đuôi |
| `claw_<hệ>` | Một bàn vuốt thú đang quào, vuốt mang chất của hệ (khác `skill_dark_strike` chỉ có vệt) |
| `wave_<hệ>_light` | Một đợt nhỏ, một ngọn |
| `wave_<hệ>` | Đợt vừa, ba ngọn, quét ngang |
| `wave_<hệ>_advanced` | Đợt lớn cuộn cao, có mảnh văng |
| `wave_<hệ>_super` | Đại chiêu: nổ toả tròn, lõi trắng, mảnh vàng kim. Khác hẳn ba bậc dưới |

Hình riêng của `wave` theo tên trong game: lửa = sóng lửa; nước = bão tuyết, bậc super là khối băng nhọn; gió = lốc xoáy; đất = mặt đất nứt trồi đá;
quang = nắm đấm ánh sáng giáng xuống; ám = quả cầu huỷ diệt nứt vỡ.

### 5b. 57 icon còn lại

| id | Hình |
| --- | --- |
| `strike` | Nắm đấm thú giáng thẳng, vệt lực |
| `sweep_light` / `sweep` / `sweep_advanced` / `sweep_super` | Một vệt chém vòng cung mảnh / vòng cung dày / hai vòng cung chéo / vòng chém khép kín có tia vàng |
| `pierce` | Mũi thương xuyên thủng tấm giáp |
| `double` | Hai vệt đâm song song liên tiếp |
| `drain` | Răng nanh hút dòng máu đỏ chảy ngược |
| `counter` | Khiên nhỏ có mũi tên bật ngược lại |
| `shield_bash` | Khiên lao tới, tia va chạm ở mặt trước |
| `heal` | Giọt sáng xanh lá hình trái tim có dấu cộng |
| `group_heal` / `group_heal_super` | Ba giọt sáng xanh quanh vòng tròn / vòng hoa sáng lớn có hào quang vàng, ba giọt |
| `regen` | Mầm cây trong vòng xoay |
| `revive` | Lông vũ phượng hoàng bốc lên từ tro |
| `shield` | Khiên pha lê xanh lam |
| `guard` | Giáp ngực thép |
| `protect` | Hai bàn tay che một đốm sáng nhỏ |
| `haste` | Chiếc ủng có cánh |
| `beast_instinct` | Đầu thú gầm, mắt đỏ |
| `meditate` | Hoa sen xanh toả giọt năng lượng |
| `attack_up` | Kiếm có đôi cánh thiên thần, mũi tên lên |
| `magic_up` | Trái tim ác ma tím có sừng nhỏ, đập sáng |
| `magic_focus` | Quả cầu phép với các vòng sáng hội tụ vào tâm |
| `resilience` | Trái tim bọc đai thép |
| `confuse` | Đầu thú choáng, xoáy tím quanh đầu |
| `misfortune` | Con mèo đen với đồng xu vỡ |
| `weaken_atk` | Thanh kiếm gãy, mũi tên xuống |
| `weaken_mag` | Gậy phép nứt, ánh sáng tắt dần |
| `break_def` | Khiên vỡ đôi vì cú búa |
| `slow` | Con ốc sên đeo xích |
| `frailty` | Trái tim héo nứt màu xám |
| `poison` | Cây kim nhỏ giọt độc xanh tím |
| `burn` | Dấu ấn lửa in trên da thú |
| `cleanse` | Dòng nước sáng gột vết đen |
| `wake` | Mặt trời mọc và chuông báo thức nhỏ |
| `free` | Con chim bay ra khỏi dây trói đứt |
| `song` | Cây đàn lia với nốt nhạc |
| `sight` | Con mắt mở sáng, băng vải rơi ra |
| `dissolve` | Đá tan ra lộ bàn tay |
| `order` | Cán cân vàng cân bằng |
| `bless` | Bàn tay ban ánh sáng và cỏ bốn lá xanh |
| `dispel` | Lá bùa giấy bị xé đôi |
| `extinguish` | Giọt nước lớn dập ngọn lửa nhỏ |
| `mana_burn` | Giọt mana xanh đang cháy |
| `dragon_breath` | Đầu rồng trắng vàng phun luồng sáng |
| `death_scythe` | Lưỡi hái đen ánh tím |
| `love_kiss` | Đôi môi hồng và khiên hình trái tim |
| `azure_tide` | Đầu rồng xanh trên ngọn thuỷ triều |
| `tiger_gale` | Đầu hổ trắng trong gió xoáy |
| `vermilion_ember` | Chim lửa đỏ son xoè cánh |
| `turtle_tide` | Mai rùa đen có rắn quấn, viền nước |
| `empress_eclipse` | Vương miện dưới nhật thực tím |
| `giant_bastion` | Nắm đấm khổng lồ bằng đá dộng xuống |
| `flower_radiance` | Bông hoa trắng hồng toả sáng |
| `dual_seal_light` | Hai ấn rồng vàng bắt chéo |
| `inverse_seal_dark` | Ấn ma đỏ đen lộn ngược |

**Đã có, không vẽ:** `sleep`, `bind`, `silence`, `blind`, `petrify`.

## 6. Lô D — 5 hiệu ứng theo tộc

Tham chiếu: `apps/client/public/battle/fx-beast.png`, `fx-insect.png`, `fx-plant.png` (cùng cỡ hạt pixel, cùng nhịp).
Dải 1152×192, 6 khung 192×192, alpha 0/255, tối đa 50 màu, không chạm mép ô. Nhịp: 0 loé nhỏ → 1 bung → **2 lớn nhất** → 3 tan → 4 còn vài mảnh → 5 vài đốm.

| File | Hình |
| --- | --- |
| `fx-bird.png` | Lông vũ trắng xanh xoáy và ba vệt vuốt chim |
| `fx-demon.png` | Vệt vuốt đỏ thẫm viền đen, lửa địa ngục |
| `fx-dragon.png` | Hàm rồng vàng kim ngoạm xuống, vảy văng |
| `fx-spirit.png` | Đốm hồn xanh lam nhạt quấn vòng rồi vỡ |
| `fx-undead.png` | Bàn tay xương trồi lên siết, khói xanh lục xám |

## 7. Lô E — 32 chân dung

Tham chiếu style: 12 file `apps/client/public/ui/bust-*.png`. Tham chiếu người: `apps/client/public/hd2d/npc-<id>.png` của **đúng NPC đó**
(8 NPC từng bị viền tím thì dùng bản sạch trong `nonmap-fin/`).

- 384×384 RGBA, alpha 0/255, không khung, không nền. Nửa người từ thắt lưng, góc 3/4 **nhìn sang phải** như 12 chân dung cũ.
- Đỉnh đầu/mũ ở y 12–40, thân chạm đáy ảnh, cách mép trái/phải từ 4 px. Hạt pixel và độ chi tiết như bộ cũ.
- Đúng người: kiểu tóc, màu tóc, tuổi, râu, trang phục, đạo cụ như ảnh đứng. Người già ra người già. Không dùng chung một khuôn mặt.
- Tên chỉ để biết; **hình theo ảnh đứng**, kể cả khi tên nghe khác (vd. `mk_smith` là nữ kiếm sĩ).

`bia_free` Tuli · `sau_guard` Mero · `sau_free` Tamo · `gate_guild` Ryo · `sq_free` Hanae · `sq_arena` Rena · `sq_exchange` Ketra · `sq_warehouse` Odan ·
`mk_trader` Zhen · `pal_healer` Mina · `act_events` Thalia · `ranch_keeper` Oren · `pet_master` Haru · `arena_master` Vale · `mk_smith` Gorun ·
`beach_guide` Nia · `fish_shop` Coda · `fish_skill` Marin · `fish_free` Bako · `east_camp` Rinka · `east_free` Pua · `west_healer` Kuri · `west_free` Sen ·
`deep_diver` Maro · `isl_captain` Fenn · `desert_aven` Aven · `desert_brisa` Brisa · `desert_calder` Calder · `desert_dalia` Dalia · `desert_edda` Edda ·
`desert_fenwick` Fenwick · `desert_galen` Galen

## 8. Tự kiểm và báo cáo

```sh
python3 art/src/hd2d/nonmap-fin/tools/check.py <pilot|B|C|D|E|all> --sheet
```

- Chỉ báo xong khi dòng cuối của `all` là `có 158/158 file, LỖI 0` (158 = 131 của Codex + 27 của Claude). **Không sửa `check.py`, không nới giới hạn.**
- Script đạt chưa phải là đẹp. Mở `review/` đặt cạnh ảnh gốc trong game, tự vẽ lại những file yếu nhất trước khi nộp.
- Báo cáo: nguyên văn dòng cuối, đường dẫn `review/`, 5 file tự thấy yếu nhất kèm lý do. Chưa đủ thì ghi đúng số đang có.

**Phạm vi:** chỉ ghi trong `art/src/hd2d/nonmap-fin/` (trừ `tools/check.py` và 27 file lô A). Không sửa `apps/`, `data/`, `.ai/`; không commit, không push, không cài vào game.

## 9. Kết quả duyệt pilot (2026-12-23) — bắt buộc áp dụng cho phần còn lại

Pilot đúng style, **đạt có điều kiện**. `skill_heal`, `fx-dragon`, `bust-desert_aven` dùng làm chuẩn khoá. Sửa trước khi vẽ tiếp:

1. **Sót màu nền tách (cyan/xanh lá) ở mép:** `skill_strike`, `skill_bolt_fire`, `skill_wave_fire_light`, `skill_wave_fire_super`, `skill_claw_dark`
   và khung 1–2 của lính gác (dọc cán giáo, mép mũ, vai). Xoá hoặc thay bằng màu viền tối bên cạnh. Không sinh ảnh lại.
   `check.py` đã thêm phép đo này. Nó không bắt hết (`wave_fire_light` vẫn lọt), nên phóng to 4 lần soi mép **từng** file.
   Chọn màu nền xa mọi màu trong hình; hình xanh lam/ngọc không dùng nền cyan.
2. **Lính gác, khung 1–5:** quần đang màu kem, khung 0 là xám đậm nên chạy sẽ nháy màu. Đổi quần về đúng các tông xám của khung 0.
   Áo xanh hạ về đúng tông khung 0. Khung 3: tay trái phía sau không được trông như mọc ra từ cùng vai với tay cầm giáo.
3. **Chân dung, `bust-pal_healer`:** người và đầu nhỏ hơn bộ cũ vì cắt quá thấp. Vẽ lại to hơn: từ đỉnh tóc tới cằm **145–165 px**,
   cắt ngang thắt lưng, như `bust-sq_healer`. Giữ nguyên khuôn mặt, tóc, trang phục đã đạt. Áp dụng cho cả 30 chân dung còn lại.
4. **`bust-desert_aven`:** đạt. Các nam có râu còn lại phải khác mặt Aven và `gate_captain` (mũi, chân mày, kiểu râu, tuổi).
5. **`wave_<hệ>_super`:** 5 hệ còn lại không được là cùng một quả nổ đổi màu; mỗi hệ một bóng dáng riêng theo mục 5a.

## 10. Duyệt pilot vòng 2 (2026-12-23) — pilot đã chốt, vẽ tiếp

- Claude đã sửa xong `walker-guard.run` (quần, áo, tay sau, mép giáo) và mép icon `strike`, `bolt_fire`, `wave_fire_light`. **Cả lính gác và 6 icon pilot: đạt, không đụng nữa.**
- **`bust-pal_healer` phải vẽ lại:** cỡ người đã đúng, nhưng bản phóng to có nét mảnh mịn như tranh minh hoạ, mất hạt pixel. Chuẩn hạt pixel là
  `bust-desert_aven` và `bust-sq_healer`: thấy rõ bậc pixel ở viền tóc, mặt, nếp áo. Sinh lại từ đầu với hai ảnh đó làm tham chiếu;
  không phóng to ảnh cũ, không thu nhỏ rồi phóng lại bằng máy (đã thử: hỏng mắt và viền).
- Mọi chân dung sau đặt cạnh `bust-sq_healer` ở cỡ thật; nét mịn hơn là vẽ lại.
- **Nhịp làm:** từng cụm 8–12 file → `check.py <lô>` → soi mép ×4 → cập nhật `STATUS.md` → **tự làm cụm kế tiếp ngay, không kết thúc lượt để báo cáo.**
  Chỉ dừng khi hết quota hoặc đủ 158/158.
