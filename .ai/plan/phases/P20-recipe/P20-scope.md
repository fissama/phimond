# P20 — Scope: bản vẽ, học công thức, nguồn rơi theo map

- **Ngày:** 2026-12-23. **Trạng thái: owner duyệt 2026-12-23** (gồm bảng loài theo nhánh §3b). S01–S06 xong. **ĐÓNG 2026-12-23** ([closure](P20-closure.md), [review](P20-review.md)).
- **Nguồn yêu cầu:** [master spec P20-R01…R07](../../PHIMOND_MASTER_SPEC.md), P10-D23, P19 D30/D31/D35.

## 1. Quyết định owner (2026-12-23)

| ID | Quyết định | Thay cho |
|---|---|---|
| P20-D01 | Công thức đã học thuộc **nhân vật** | P10-D23 "theo tài khoản" (viết khi 1 tài khoản = 1 nhân vật) |
| P20-D02 | Học trùng: **từ chối, không mất** bản vẽ | — (đúng khuyến nghị P20-R04) |
| P20-D03 | Tỉ lệ mức **Vừa**, **không** có bảo hiểm xui | — |
| P20-D04 | Bản vẽ rơi **theo sao của map**, loài ra **ngẫu nhiên**, không theo loài hay tộc của quái | `foe_species` trong các bảng `bp_*` hiện có |
| P20-D05 | Map cơ bản (Quảng Trường dịch chuyển tới) → 1★; map trung cấp → 2★; U Linh Cổ Thành, Tháp Chim, Cây Thế Giới → 3★; mật thất → 4★; **Mê Thành tầng thường → 4★** với tỉ lệ bằng nửa mật tầng, không rơi 3★ | — |
| P20-D06 | Nhiệm vụ tặng bản vẽ **theo nhánh pet khởi đầu**: 2★ ở mốc map Lv20 (quay về NPC dung hợp), 3★ trong chính tuyến ở vùng trung cấp, 4★ khi đủ cấp vào U Linh Cổ Thành / Cây Thế Giới | Q1 của bản nháp đầu |
| P20-D07 | Một số nhiệm vụ phụ thưởng **ngẫu nhiên** bản vẽ 2★ hoặc 3★ | — |
| P20-D08 | Mật Thất Cổ Thành và Mật Thất Thế Thụ rơi 4★ **cao hơn mật tầng một chút** (0,15% là đề xuất, chỉnh trong dữ liệu) | — |
| P20-D09 | Mật tầng là **map ẩn, quái mạnh hơn** tầng thường cùng cấp | — |
| P20-D10 | Bản vẽ **5★ và thần thú (gồm cả 4 thần thú 4★: Thanh Long, Bạch Hổ, Chu Tước, Huyền Vũ) chỉ từ sự kiện** (và admin gửi); tiệm Tinh Thạch **không bán**, **không map nào rơi**, kể cả mật thất | Phần "bản vẽ 5★" của D30 |

### Cách hiểu D05 (owner sửa nếu sai)

| Nhóm | Map | Bản vẽ | Căn cứ |
|---|---|---|---|
| Cơ bản | 35 map quái Lv1–40: Emerald, Bãi biển, Sa Mạc, Mỏm Đá Gió, Đảo Ác Mộng, Lăng Mộ, Giao Điểm | 1★ | P12-S4 §3: trụ Quảng Trường đi vùng sơ cấp Lv1–40. Emerald không đi bằng trụ nhưng là vùng đầu |
| Trung cấp | 10 map Lv41–60: Di Tích Cổ, Tinh Không | 2★ | Đi từ Hải Tặc Hào, dưới cấp tháp |
| Tháp | U Linh Cổ Thành, Thế Thụ Thâm Lâm, Vân Tiêu Thiên Tầng | 3★ | D05 |
| Mê Thành | Bất Tử Mê Tầng (tầng thường) | 4★ | D05 |
| Mật thất | 4 mật thất/mật tầng của bốn tháp | 4★ | — |

5★ và thần thú: không rơi, không bán, chỉ sự kiện / admin (D10).

## 2. Nguồn bản vẽ

Mỗi quái bị hạ quay **một lần** theo tỉ lệ của map; trúng thì ra đều một trong mọi loài thường đúng sao đó. Vì vậy cả 121 loài thường 1★–4★ đều có nguồn, kể cả 17 loài không có bãi nào.

| Nhóm map | Bản vẽ | Mỗi quái | Một bản bất kỳ: trung bình / 10% xui nhất | Đúng một loài định trước: trung bình |
|---|---|---|---|---|
| Cơ bản (35 map) | 1★, 50 loài | 1,5% | 0,4 / 0,8 giờ | 18 giờ |
| Trung cấp (10 map) | 2★, 30 loài | 0,6% | 0,9 / 2,1 giờ | 27 giờ |
| U Linh Cổ Thành, Cây Thế Giới, Tháp Chim | 3★, 24 loài | 0,25% | 2,1 / 4,9 giờ | 51 giờ |
| Mê Thành, tầng thường | 4★, 17 loài | 0,05% | 10,7 / 24,6 giờ | 182 giờ |
| Mật tầng Tháp Chim, Mê Thành | 4★, 17 loài | 0,1% | 5,3 / 12,3 giờ | 91 giờ |
| Mật Thất Cổ Thành, Mật Thất Thế Thụ | 4★, 17 loài | 0,15% | 3,6 / 8,2 giờ | 61 giờ |

- Giả định: 50 giây/trận, trận 2–3 quái, luôn thắng, không Phúc Duyên Phù. Bìa Rừng (1–2 quái) chậm hơn khoảng 1,7 lần.
- Tính bằng `python3 tools/p20/blueprint_sources.py`; bảng máy đọc: [P20-blueprint-sources.json](P20-blueprint-sources.json).
- Hệ quả: người chơi dùng loài mình **gặp may** có, không nhắm loài. Bản trùng tăng dần khi sổ công thức đầy; bản trùng giữ được để bán, sau này giao dịch (P08).
- **Sức quái mật tầng (D09):** dữ liệu hiện đã đúng hướng: hệ số sức 0,8 so với 0,6 của quái thường (mạnh hơn khoảng 1/3), EXP/vàng 150%. P15 đo thấy pet cùng cấp vẫn thắng gần như mọi trận; cần khó hơn thì tăng `zone_roles.secret.scale` khi dựng map.

## 3. Hệ quả của cách chia (đo bằng mô hình P15, EXP quái 40%)

| Mốc | Cần pet khoảng | Giờ luyện một pet từ Lv1 |
|---|---|---|
| Bản vẽ 2★ đầu tiên | 1★ Lv40 | 9,4 giờ |
| Bản vẽ 3★ đầu tiên | 2★ Lv60 | 27 giờ |
| Bản vẽ 4★ rơi đầu tiên | Lv120 (mật tầng thấp nhất Lv122) | 153 giờ với 3★ |

1. **F01 — Map đang chạy chỉ rơi 1★**, nên lần nâng sao đầu tiên đi bằng bản vẽ 2★ của nhiệm vụ Lv20 (D06), không phải chờ map Lv41+.
2. **F02 — 4★ rơi là đồ cuối game** (mật thất Lv122+, gần như cần độ cộng của P16). Nhiệm vụ Lv61 (D06) cho mỗi người một bản vẽ 4★ sớm hơn nhiều; các loài 4★ khác vẫn phải săn.
3. **F03 — Công thức cũ.** "Người bạn đầu tiên" tặng `snail_refinement` (Hoa Loa + Hoa Tinh Lv20 → Hoa Loa 1★), nên "Rễ và cành" hiện **làm được**, nhưng kết quả vẫn 1★. 5 công thức còn lại không có đường học trong game.

## 3b. Nhiệm vụ tặng bản vẽ (D06, D07)

Loài do Claude đề xuất: cùng tộc với pet khởi đầu và giữ gần vai trò của nó. Cùng tộc nên pet khởi đầu và con cháu luôn đủ điều kiện "một bố mẹ cùng tộc đích".

| Nhánh khởi đầu | 2★ | 3★ | 4★ | Thần thú trên bệ |
|---|---|---|---|---|
| **Tiên Chưởng** (Thực vật, đỡ đòn) | Trúc Linh (đỡ đòn) | Quỷ Nam Qua (đỡ đòn) | Mộc Trưởng Lão (phép) | Linh Tiên Hoa Hương |
| **Sa Hạt** (Trùng, phép) | Độc Giác Trùng (phép) | Thủy Bào Hải Mã (phép) | Ách Vận Trùng (phép) | Đại Vương Bọ Cạp |
| **Xích Ưng** (Thú, vật lý) | Đao Ba Hùng (vật lý) | Cự Nhĩ Tượng (vật lý) | Tuyết Mao Quái (vật lý) | Thú Vàng Một Sừng |

| Mốc | Điều kiện | Luồng | Con bố mẹ thứ hai | Làm khi nào |
|---|---|---|---|---|
| **2★** | Nhân vật Lv20 (~1,6 giờ luyện) | Aven ở Sa Thạch Cổ Thành giao → về gặp Lão Sư Haru ở Phòng thú cưng → nhận bản vẽ → "Rễ và cành": dung hợp ra một pet 2★ | Bất kỳ 1★ Lv20, bắt ở 11 map đang chạy | **P20**, chạy được ngay |
| **3★** | Nhân vật Lv41 (~9,6 giờ) | Chính tuyến ở Di Tích Cổ / Tinh Không | 2★ bắt ở Mỏm Đá Gió, hoặc dung hợp thêm bằng công thức đã học | Khi dựng vùng Lv41–60 |
| **4★** | Nhân vật Lv61 (~24 giờ) | Chính tuyến ở Cổng U Lâu / Thế Thụ Môn | 3★ bắt từ vùng Lv41+, hoặc dung hợp thêm | Khi dựng U Linh Cổ Thành / Cây Thế Giới |

Giờ là giờ đánh quái đúng cấp của nhân vật theo mô hình P15, chưa tính EXP nhiệm vụ và giờ luyện bố mẹ (một pet tới Lv20: 1,8–2,1 giờ).

Luật chi tiết (đề xuất):
- Mỗi mốc nhận **một lần** mỗi nhân vật. Nhánh lấy từ pet đã chọn ở bệ đá, lưu vào nhân vật; thả pet đó cũng không mất nhánh. Nhân vật cũ: suy từ pet khởi đầu còn trong danh sách (kể cả con đã dùng để dung hợp); không suy được thì nhiệm vụ tặng loài ngẫu nhiên đúng sao.
- Đã học công thức đó rồi (do săn được): đổi sang một loài khác cùng tộc, cùng sao chưa học.
- Nhân vật đã xong "Rễ và cành" bản cũ vẫn nhận được nhiệm vụ bản vẽ 2★.
- **Nhiệm vụ phụ (D07):** mỗi nhiệm vụ chỉ thưởng một lần, không lặp hằng ngày; server quay ngẫu nhiên trong các loài 2★ (hoặc 3★) **chưa học**. Danh sách nhiệm vụ do P04/P17 soạn, P20 chỉ làm loại phần thưởng.
- 5★ không bao giờ có trong thưởng nhiệm vụ.

## 4. Phạm vi

**Làm**
- **S01 Học bản vẽ:** mở hiệu ứng `learn_blueprint`; kiểm sở hữu và chưa học; trừ một bản vẽ và ghi quyền trong cùng một lệnh; lưu theo nhân vật, còn sau khi vào lại. Tắt lệnh học 30 vàng `recipe.learn` (D35).
- **S02 Công thức theo loài đích:** bảng luật sinh từ loài và sao thay cho 6 công thức cũ. Loài thường N★: hai bố mẹ cùng (N−1)★, ít nhất một con cùng tộc đích, đủ Lv20 và vật phẩm. Nhân vật đã có công thức cũ: quy đổi sang loài đích, không mất quyền.
- **S03 Nguồn rơi:** thêm loại entry "bản vẽ ngẫu nhiên theo sao" (tương tự entry hạt vườn), thay các bảng `bp_*` lọc theo loài; bật cho 11 map đang chạy, map mới lấy nhóm từ bảng nguồn khi dựng. Validator: đúng sao theo nhóm map, không 5★/thần thú.
- **S04 Giao diện:** nút Học trong túi; danh mục công thức (đã học, chưa học, rơi ở map nào); bàn dung hợp đọc công thức mới.
- **S05 Nhiệm vụ:** lưu nhánh khởi đầu; hai loại thưởng mới (bản vẽ theo nhánh, bản vẽ ngẫu nhiên chưa học); điều kiện cấp nhân vật cho nhiệm vụ; chuỗi 2★ ở Sa Mạc → Haru; "Rễ và cành" đổi thành dung hợp ra pet 2★. Mốc 3★/4★ chỉ ghi dữ liệu thiết kế, làm khi dựng map.
- **S06 Nguồn 5★ và kiểm chứng:** sự kiện, admin (D10: không bán ở tiệm Tinh Thạch); review gameplay (R07).

**Không làm:** trứng, ấp nở, cường hoá, độ cộng, tách trứng (P16); giao dịch bản vẽ (P08); preview/planner nâng cao; công thức 28 thần thú chỉ chuẩn bị dữ liệu, thao tác thuộc P16.

## 5. Nghiệm thu

- Học một bản vẽ mới: mất đúng 1 bản, còn quyền sau khi đăng nhập lại. Gửi lại lệnh không mất thêm.
- Học trùng: báo đã học, số bản vẽ không đổi.
- Nhân vật A học, nhân vật B cùng tài khoản chưa có quyền.
- Quái bất kỳ trong map rơi bản vẽ đúng sao của map, đủ mọi loài với xác suất đều; bắt, thua, chạy, đấu trường theo luật rơi hiện có.
- Server từ chối khởi động nếu bản vẽ sai sao so với nhóm map, hoặc 5★/thần thú nằm trong bảng rơi.
- Ba nhánh khởi đầu nhận đúng bản vẽ 2★ của mình, một lần; từ nhân vật mới chơi được tới pet 2★ chỉ với map đang chạy.
- Thưởng ngẫu nhiên không ra loài đã học, không ra 5★.
- Save có công thức cũ vẫn dùng được. Go race + MySQL, `npm run check`, e2e đạt.

## 6. Tiến độ

| Bước | Trạng thái |
|---|---|
| S01 Học bản vẽ | **Xong 2026-12-23, đã push.** Quyền lưu ở `Character.blueprints` (loài đích). Nút Học trong túi. Tắt `recipe.learn` 30 vàng. Test: `blueprint_test.go`, `blueprint.spec.ts` |
| S02 Công thức theo loài đích | **Xong 2026-12-23, đã push.** `breeding.synthesize` nhận `target_species`; luật ở `character/starup.go`, phí và cấp ở `rules.json` → `star_up` (20 vàng, 1 Hồn Hợp Thành mọi bậc như công thức cũ; P16 chỉnh). Ra thẳng pet Lv1, chưa có trứng (P16). Bản vẽ 1★ và thần thú: học được, bàn dung hợp ghi "dùng được ở bản sau". Test: `starup_test.go`, `breeding.test.ts`, `blueprint.spec.ts` |
| S03 Nguồn rơi | **Xong 2026-12-23, đã push.** Entry `blueprint_star` trong `data/drops/drops.json`; 11 map đang chạy dùng chung bảng `blueprint_1` (1,5%). Server chặn sai sao so với nhóm map; tháp/mật thất thêm vào `mapBlueprintStar` (`content/drops.go`) khi dựng map |
| S04 Giao diện | **Xong 2026-12-23.** Menu → Công thức (`ui/Recipes.tsx`, `game/recipes.ts`): 160 loài theo sao và thần thú, đã học / có bản vẽ / chưa có, cách dung hợp, nơi có bản vẽ, học thẳng tại đây. Map rơi lấy từ `blueprint_maps` do server suy từ bảng rơi (không gửi tỉ lệ), nên map mới tự hiện khi gắn bảng |
| S05 Nhiệm vụ | **Mốc 2★ xong 2026-12-23, đã push.** `haru_blueprint` "Dấu Khắc Trên Cát" (Aven, nhân vật Lv20) → Haru tặng → "Rễ và cành" cần ra pet 2★. Quest có `min_level`, `target_star`, `gift_blueprint {star, by: starter|random}`. Nhánh ở `rules.json` → `starter_branches` (đã có sẵn 3★, 4★). Mốc 3★/4★ và nhiệm vụ phụ ngẫu nhiên: chỉ cần thêm dữ liệu quest khi dựng map |
| S06 Nguồn 5★, review R07 | **Xong 2026-12-23.** Server từ chối khởi động nếu bản vẽ 5★/thần thú có nguồn khác event/admin (`content/items.go`), hoặc nếu sự kiện đặt `created_before` (chưa hỗ trợ, trước đây bị bỏ qua im lặng). Test: `TestHighBlueprintOnlyFromEvents`. [Review](P20-review.md) |

**Đã bỏ:** `data/recipes/recipes.json`, `Quest.recipe`, dung hợp theo hai loài cố định. Save cũ: công thức cũ đổi thành bản vẽ đã học của loài đích; nhánh khởi đầu suy từ linh thú đầu tiên (kể cả đã thả hay đã dung hợp); không suy được thì nhiệm vụ tặng bản vẽ 2★ ngẫu nhiên (`migrateRecipes`).

**Thử nhanh:** tài khoản devserver tên bắt đầu bằng `lv20` tạo nhân vật Lv20 đã xong chuỗi tới Quản Sự Tessa.

**Miễn chạm sau khi Chạy (owner 2026-12-23):** đứng sát quái khác không bị kéo vào trận mới trong 2 giây, đếm từ lúc màn trận đóng; nhân vật nháy nhẹ. Tự bấm vào một con thì đánh ngay; thắng/bắt/thua không áp dụng để cày liền mạch. Chỉ ở client: `apps/client/src/game/fleeGrace.ts` (`FLEE_GRACE_MS`).
