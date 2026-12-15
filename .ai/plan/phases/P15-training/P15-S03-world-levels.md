# P15 S03 — Dải cấp toàn thế giới, quái gác, mật thất

Ngày: 2026-12-15. Trạng thái: **xong**. Yêu cầu: P15-R01, D02, D05, D07, D08.

## 1. Sản phẩm

- **`data/world/levels.json`** — dải cấp và bãi quái cho **45 field/map hỗn hợp, 4 tháp (200 tầng), 4 mật thất**. Sinh bằng `tools/p15/build_world_levels.py` từ dữ liệu P12 đã duyệt (map registry, floor templates, đồ thị cổng) và `data/pets/species.json`; **không sửa tay**. `--check` báo lệch khi nguồn đổi.
- **Server nạp và kiểm khi khởi động** (`internal/content/world_levels.go`), sai là không chạy:
  - loài tồn tại; mỗi bãi một loài, một cấp, lệch ≤ 2; nằm trong dải map;
  - hai map đang chạy (`runtime: true`) phải khớp `spawn_zones` trong `data/maps/p01`; map chưa dựng không được có mặt trong runtime;
  - tầng f = cấp `level_first + f − 1`; quái gác đúng tầng gác, 4★/5★, tầng gác cuối 5★; mật thất theo tầng chẵn chỉ ở tầng chẵn;
  - **mọi cấp 1→200 đều có ít nhất một bãi thường** (D03 cần bãi trong ±1 cấp để nhận đủ EXP ở mọi cấp).
  - Test: `TestWorldLevelsLoadedAndValid`, `TestWorldLevelsValidatorRejects` (9 kiểu lỗi).
- Khi dựng map mới (P01/art) chỉ cần copy bãi từ file này vào map rồi đổi `runtime: true`; server tự kiểm khớp.

## 2. Luật chia dải (D02/D07 owner chốt)

- **Mỗi map một dải riêng.** Vùng P12 có nhiều map chung một dải (vd Sa Mạc 5 map cùng Lv15–20) được chia thành dải con **2 cấp**, map càng sâu theo cổng càng cao (`desert_entrance` 15–16 → `desert_disaster_sands` 19–20). Map đã có dải riêng ở P12 (Bãi biển, Tinh Không, Di Tích Cổ) giữ nguyên. Hai vùng Lv41–60 chạy song song như P12.
- **Mỗi bãi một loài, một cấp:** bãi cấp N ra quái N…N+1 (lệch 1, trong giới hạn 2 owner cho phép), xếp N, N+2, … cho phủ kín dải; map lớn thêm bãi cùng cấp khác loài. Nhãn bãi hiện "Loài · Lv N" (S01).
- **Loài theo chủ đề vùng** (tộc/hệ, vd Bãi biển: thú/sâu/chim/rồng hệ thuỷ/phong; Lăng Mộ: bất tử/linh thể hệ ám/thổ); sao quái thường: Lv1–20 1★, Lv21–40 1–2★, Lv41+ 2–3★. Tầng tháp dùng tộc P12 đã chốt (Lâu Đài Ma: linh thể + ác ma, Cây Thế Giới: sâu + thực vật, Tháp Chim: chim, Mê Thành: bất tử).
- **Tầng tháp:** mỗi tầng 1 cấp, 3 bãi cùng cấp. Quái gác ở tầng 9, 19, … cấp tầng + 2; hạ gác mở 10 tầng kế (ghi trong `unlocks`, theo luật P12).
- **Mật thất:** Lâu Đài Ma/Cây Thế Giới Lv190–200 (6 bãi, cấp 190, 192, …); Tháp Chim/Mê Thành theo tầng chẵn đã vào.
- **D05:** quái tới Lv200, không bị trần cấp theo sao của loài (`rules.monster_level_cap`).

## 3. Phần thưởng quái gác, mật thất, đấu trường (D08)

`rules.zone_roles` (Backoffice chỉnh được), áp cho bãi có `role`:

| Vai | EXP (pet + trainer) | Vàng | Sức quái | Số quái |
|---|---|---|---|---|
| Thường | 100% | 100% | `wild_scale` 0,6 (× `pack_scale` khi 2–3 quái) | 1–3 |
| **Quái gác** (`guard`) | **500%** | **500%** | **1,3** | luôn 1 |
| **Mật thất** (`secret`) | **150%** | **150%** | **0,8** | 1–3 |

Đo bằng engine (pet chưa trang bị, lệnh auto, `TestP15CombatSample`): quái gác 4★/5★ cấp +2 — pet 3★ thắng ~1/3, 4★ ~1/3–1/2, 5★ ~3/4 số trận; một trận thắng ≈ EXP 3,4 trận thường. Có trang bị, đánh tay và thuốc thì tỉ lệ cao hơn — đúng vai "cửa ải mở 10 tầng". Mật thất: thắng gần như mọi trận, EXP/trận ≈ 1,5 lần tầng thường — bãi luyện tốt nhất cuối game như P12 mô tả ("quái mạnh hơn, nhiều EXP hơn").

**Đấu trường:** giữ thưởng như trận thường (1 đối thủ Lv10, mở bậc I). Thưởng theo bậc/xếp hạng thuộc P07/P08 (PvP, ranking).

Runtime: `Battle.zone_role` ghi vai lúc vào trận; EXP trainer, EXP từng pet (sau hệ số chênh cấp) và vàng nhân theo vai; quái gác luôn đánh một mình. Test `TestP15GuardAndSecretZoneRewards`. Cờ mở tầng theo quái gác chờ dựng map tháp (dữ liệu đã có).

## 4. Bảng field

| Vùng | Map | Dải | Bãi (loài, cấp) | Trạng thái |
|---|---|---|---|---|
| Emerald | `emerald_forest_main_woods` | 1–5 | Hoa Tinh Lv1–2, Xích Linh Chi Lv3–4 | đang chạy |
| Emerald | `emerald_forest_deep_woods` | 5–10 | Lam Lang Lv5–6, Hoa Loa Lv7–8, Sơn Chu Lv9–10 | đang chạy |
| Bãi biển | `treasure_beach_east_beach` | 10–12 | Dực Long Lv10–11, Phú Quý Quy Lv10–11, Phong Điểu Lv12 | chờ dựng map |
| Bãi biển | `treasure_beach_west_beach` | 12–13 | Dạ Kiêu Lv12–13, Thiết Ưng Lv12–13 | chờ dựng map |
| Bãi biển | `treasure_beach_deep_sea` | 13–14 | Hoa Quan Điểu Lv13–14, Lôi Điểu Lv13–14 | chờ dựng map |
| Bãi biển | `treasure_beach_prosperity_island` | 14–15 | Hoa Loa Lv14–15, Dực Long Lv14–15 | chờ dựng map |
| Sa Mạc | `desert_entrance` | 15–16 | Cốt Binh Lv15–16, Cự Thi Lv15–16, Thi Lang Lv15–16 | chờ dựng map |
| Sa Mạc | `desert_sealed_land` | 16–17 | Xích Quan Long Lv16–17, Cốt Xà Lv16–17, Kim Chủy Thú Lv16–17 | chờ dựng map |
| Sa Mạc | `desert_hulu_tribe` | 17–18 | Xích Ưng Lv17–18, Lâm Yêu Lv17–18 | chờ dựng map |
| Sa Mạc | `desert_barren_sands` | 18–19 | Lam Lang Lv18–19, Xuyên Sơn Giáp Lv18–19, Kiếm Xỉ Hổ Lv18–19 | chờ dựng map |
| Sa Mạc | `desert_disaster_sands` | 19–20 | Độc Phong Lv19–20, Sa Hạt Lv19–20 | chờ dựng map |
| Mỏm Đá Gió | `windrock_mountain_stone_bridge` | 20–21 | Cốt Xà Lv20–21, Kim Chủy Thú Lv20–21, Lâm Yêu Lv20–21 | chờ dựng map |
| Mỏm Đá Gió | `windrock_mountain_howling_canyon` | 21–22 | Thứ Bối Long Lv21–22, Cốt Trảo Long Lv21–22, Nham Long Lv21–22 | chờ dựng map |
| Mỏm Đá Gió | `windrock_mountain_mountain_range` | 22–23 | Tiêm Nha Long Lv22–23, Miên Dương Lv22–23, Đao Ba Hùng Lv22–23 | chờ dựng map |
| Mỏm Đá Gió | `windrock_mountain_mountain_path` | 23–24 | Tê Điểu Lv23–24, Thứ Bối Long Lv23–24, Cốt Trảo Long Lv23–24 | chờ dựng map |
| Mỏm Đá Gió | `windrock_mountain_summit` | 24–25 | Nham Long Lv24–25, Tiêm Nha Long Lv24–25 | chờ dựng map |
| Đảo Ác Mộng | `nightmare_island_east_magic_island` | 25–26 | Âm Chu Lv25–26, Hắc Giải Lv25–26, Triền Thi Lv25–26 | chờ dựng map |
| Đảo Ác Mộng | `nightmare_island_survivor_camp` | 26–27 | Tử Hồn Lv26–27, Quỷ Hỏa Lv26–27 | chờ dựng map |
| Đảo Ác Mộng | `nightmare_island_disaster_gate` | 27–28 | Tiểu Ác Ma Lv27–28, Tiểu Ma Nhãn Lv27–28 | chờ dựng map |
| Đảo Ác Mộng | `nightmare_island_ruins` | 27–28 | Lợi Trảo Thi Lv27–28, Đồ Phu Lv27–28 | chờ dựng map |
| Đảo Ác Mộng | `nightmare_island_resentment_path` | 28–29 | Long Trảo Quỷ Lv28–29, Dạ Xoa Lv28–29, Ngục Khuyển Lv28–29 | chờ dựng map |
| Đảo Ác Mộng | `nightmare_island_despair_land` | 29–30 | Ma Giáp Binh Lv29–30, Ma Trư Lv29–30, Dương Đầu Ma Lv29–30 | chờ dựng map |
| Lăng Mộ | `tomb_region_resentment_path` | 30–31 | Bảo Tương Yêu Lv30–31, Quỷ Diện Thạch Lv30–31, Hư Ảnh Lv30–31 | chờ dựng map |
| Lăng Mộ | `tomb_region_dead_ruins` | 31–32 | Hắc Giải Lv31–32, Triền Thi Lv31–32, Cự Thi Lv31–32 | chờ dựng map |
| Lăng Mộ | `tomb_region_despair_path` | 31–32 | Ma Kiếm Lv31–32, Âm Chu Lv31–32, Cốt Binh Lv31–32 | chờ dựng map |
| Lăng Mộ | `tomb_region_deep_ruins` | 32–33 | Đồ Phu Lv32–33, Bảo Tương Yêu Lv32–33, Quỷ Diện Thạch Lv32–33 | chờ dựng map |
| Lăng Mộ | `tomb_region_soul_cemetery` | 32–33 | Tử Hồn Lv32–33, Lợi Trảo Thi Lv32–33 | chờ dựng map |
| Lăng Mộ | `tomb_region_gods_tomb` | 33–34 | Hư Ảnh Lv33–34, Ma Kiếm Lv33–34, Âm Chu Lv33–34 | chờ dựng map |
| Lăng Mộ | `tomb_region_unnamed_area_01` | 33–34 | Cốt Binh Lv33–34, Hắc Giải Lv33–34 | chờ dựng map |
| Lăng Mộ | `tomb_region_unnamed_area_02` | 34–35 | Triền Thi Lv34–35, Cự Thi Lv34–35 | chờ dựng map |
| Giao Điểm | `crossroads_unnamed_area_02` | 35–36 | Cốt Ngư Lv35–36, Tiên Chưởng Lv35–36, Hoa Tinh Lv35–36 | chờ dựng map |
| Giao Điểm | `crossroads_unnamed_area_05` | 36–37 | Xích Linh Chi Lv36–37, Bích Hồ Thảo Lv36–37 | chờ dựng map |
| Giao Điểm | `crossroads_unnamed_area_03` | 37–38 | Hải Quỳ Lv37–38, Quỷ Mộc Lv37–38, Quỷ Diện Quả Lv37–38 | chờ dựng map |
| Giao Điểm | `crossroads_unnamed_area_04` | 38–39 | Thủy Linh Lv38–39, Trúc Linh Lv38–39 | chờ dựng map |
| Giao Điểm | `crossroads_unnamed_area_06` | 39–40 | Thực Nhân Hoa Lv39–40, Kim Thứ Quả Lv39–40 | chờ dựng map |
| Di Tích Cổ | `ancient_ruins_unnamed_area_02` | 41–44 | Phệ Hồn Thảo Lv41–42, Viêm Long Lv43–44 | chờ dựng map |
| Tinh Không | `astral_realm_unnamed_area_02` | 41–44 | Thái Dương Hoa Lv41–42, Quỷ Nam Qua Lv43–44 | chờ dựng map |
| Di Tích Cổ | `ancient_ruins_unnamed_area_03` | 45–48 | Phỉ Thúy Long Lv45–46, Nham Quy Lv47–48 | chờ dựng map |
| Tinh Không | `astral_realm_unnamed_area_03` | 45–48 | Tiểu Sửu Hạp Lv45–46, Thái Dương Hoa Lv47–48 | chờ dựng map |
| Di Tích Cổ | `ancient_ruins_unnamed_area_04` | 49–52 | Cự Nhĩ Tượng Lv49–50, Cửu Vĩ Hồ Lv49–50, Quỷ Hỏa Lv51–52 | chờ dựng map |
| Tinh Không | `astral_realm_unnamed_area_04` | 49–52 | Ưng Yêu Lv49–50, Độc Nhãn Bức Lv49–50, Mộ Nha Lv51–52 | chờ dựng map |
| Di Tích Cổ | `ancient_ruins_unnamed_area_05` | 53–56 | Phệ Hồn Thảo Lv53–54, Viêm Long Lv53–54, Phỉ Thúy Long Lv55–56 | chờ dựng map |
| Tinh Không | `astral_realm_unnamed_area_05` | 53–56 | Độc Trảo Anh Vũ Lv53–54, Sư Thứu Lv53–54, Ma Đạo Thư Lv55–56 | chờ dựng map |
| Di Tích Cổ | `ancient_ruins_unnamed_area_06` | 57–60 | Miên Dương Lv57–58, Đao Ba Hùng Lv57–58, Nham Quy Lv59–60 | chờ dựng map |
| Tinh Không | `astral_realm_unnamed_area_06` | 57–60 | Quỷ Nam Qua Lv57–58, Ưng Yêu Lv57–58, Độc Nhãn Bức Lv59–60 | chờ dựng map |

## 5. Tháp và quái gác

| Vùng | Map | Tầng / cấp | Quái gác |
|---|---|---|---|
| Lâu Đài Ma | `ghost_castle_deep_woods` | 60 tầng, Lv61–120 | tầng 9: Đại Ác Ma 4★ Lv71; tầng 19: Địa Ngục Ma Vương 4★ Lv81; tầng 29: Thủy Tinh Ma Kính 4★ Lv91; tầng 39: Dung Nham Cự Nhân 4★ Lv101; tầng 49: Đại Ác Ma 4★ Lv111; tầng 59: Đọa Thiên Sứ 5★ Lv121 |
| Cây Thế Giới | `world_tree_deep_woods` | 60 tầng, Lv61–120 | tầng 9: Mộc Trưởng Lão 4★ Lv71; tầng 19: Tam Thủ Thực Hoa 4★ Lv81; tầng 29: Ách Vận Trùng 4★ Lv91; tầng 39: Thạch Thứ Trùng 4★ Lv101; tầng 49: Mộc Trưởng Lão 4★ Lv111; tầng 59: Độc Đằng Nữ 5★ Lv121 |
| Tháp Chim | `tower_region_deep_woods` | 40 tầng, Lv121–160 | tầng 9: Đại Phúc Điểu 4★ Lv131; tầng 19: Liệt Phong Ưng 4★ Lv141; tầng 29: Đại Phúc Điểu 4★ Lv151; tầng 39: Địa Ngục Quái Điểu 5★ Lv161 |
| Mê Thành | `immortal_maze_floor` | 40 tầng, Lv161–200 | tầng 9: Tử Thần 4★ Lv171; tầng 19: Sa Thi Vương 4★ Lv181; tầng 29: Tử Thần 4★ Lv191; tầng 39: Băng Cốt Long 5★ Lv200 |

## 6. Việc mở cho phase sau

- Loài quái gác là đề xuất tự động theo tộc vùng (4★ thường, tầng cuối 5★); P12 ghi "debate với owner khi tới phase" — owner có thể đổi loài trực tiếp trong builder rồi sinh lại.
- Bắt quái gác có được phép không, hành vi/kỹ năng riêng của boss: P16/P13 khi dựng tháp.
- Cờ mở tầng (hạ gác tầng 10k−1 mở 10 tầng) và Bia Hồi Quy: làm cùng lúc dựng map tháp (P01/art).
