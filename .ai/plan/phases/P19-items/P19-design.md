# P19 — Thiết kế hệ thống vật phẩm, Tinh Thạch và hòm thư

Ngày: 2026-11-17. Trạng thái: **ĐÃ DUYỆT 2026-11-17, ĐÃ TRIỂN KHAI P19a–d** (các con số vẫn là **đề xuất**, P15/P20 chỉnh). Khác biệt giữa thiết kế và bản triển khai: §17.

Nguồn yêu cầu: `PHIMOND_MASTER_SPEC.md` §P19 (R01–R06, R03a, R03b), §2 nguyên tắc 7–8, D22/D23, P10-D19/D32, P11-final-spec §recovery, P13-closure (chi phí học kỹ năng bằng vàng), P14-R02, P16-R04, P20-R02/R05, P08-R02.

Nhãn: **[code]** đã xác minh bằng code/dữ liệu ngày 2026-11-17 · **[owner]** owner chốt ngày 2026-11-17 · **[đề xuất]** mình đề xuất, chờ duyệt · **[chưa xác minh]** không có nguồn game gốc. Không con số nào trong tài liệu là số liệu game gốc 《靈獸世界》: `docs/research/fidelity.md` ghi rõ cơ sở dữ liệu item/drop gốc chưa khôi phục được.

---

## 1. Quyết định owner ngày 2026-11-17

| ID | Quyết định | Ghi chú |
|---|---|---|
| D29 | **Thêm tiền Tinh Thạch** (dùng lại trường `crystals` đã có trong save), là tiền hiếm **kiếm trong game, không nạp tiền thật**. Sở hữu **theo nhân vật**. Nguồn **chỉ** từ event, admin và nhiệm vụ mốc (một lần). **Không bao giờ** rơi từ quái/boss, không đổi từ vàng. | Sửa P19-R01 ("không thêm loại tiền mới"). Nguyên tắc 8 (không tiền thật) giữ nguyên |
| D30 | **Shop Tinh Thạch** bán: vật phẩm chia EXP, nhân 2/nhân 3 EXP, mở rộng túi/kho pet, vật phẩm pet hiếm (reroll tư chất, hồn kết hợp thần thú…), tiện ích, bản vẽ thần thú 4★/5★ và bản vẽ pet 5★ cùng vật phẩm kết hợp/cường hoá đi kèm, vật phẩm cường hoá trang bị 4★/5★. **Sửa D23:** bản vẽ 5★ nhận từ event, admin **hoặc shop Tinh Thạch**; vẫn **không** rơi từ quái kể cả boss | Vì Tinh Thạch không cày được từ quái, tinh thần "5★ không cày quái" được giữ |
| D31 | **Quái rơi:** EXP + vàng + bản vẽ pet 1★–4★ (thường) + hạt giống/sâu vườn (P16) + vật phẩm cường hoá trang bị 4★/5★ ở phòng bí mật (P14). **Thuốc, seal, nguyên liệu dung hợp chỉ mua** ở NPC nhất định | Đồ cường hoá trang bị 4★/5★: cả rơi lẫn shop Tinh Thạch |
| D32 | **Túi theo ô**, mỗi ô một chồng; **binding gắn theo loại, thận trọng**; **thư không hết hạn, có trần mềm**; hòm thư, Tinh Thạch và trang trại **theo nhân vật** | Spec P16-R01 sửa "theo account" → "theo nhân vật" |
| D33 | **EXP share theo thời gian online** (đồng hồ chỉ chạy khi có phiên chơi). Khi bật, **cả 3 pet trong đội nhận 100%** EXP trận. **Không giới hạn chênh cấp**, chỉ chặn bởi cấp tối đa theo sao + độ cộng. **Nhân 2/nhân 3 EXP** cùng kiểu đồng hồ, **không cộng dồn** (dùng mức cao nhất, mức thấp tạm dừng), nhân cho mọi pet nhận EXP, **vàng không nhân** | Mục đích owner: pet 5★/thần thú 5★ kéo pet 1★ dễ dàng, vì vòng chơi là farm kết hợp |
| D34 | **Admin grant bằng CLI tối thiểu** trên server, back office sau dùng chung hàm | |
| D35 | **Shop vàng: mỗi NPC một quầy riêng**; healer vẫn miễn phí. Kỹ năng pet học ở NPC bằng vàng, không có bản vẽ (giữ nguyên). Công thức dung hợp: **giữ tạm** cách học 30 vàng tới khi P20 xong rồi tắt; công thức đã học giữ nguyên | |
| — | Ranh giới: P19 **không** thiết kế trang bị thật (P14 giữ), **không** làm kinh tế giữa người chơi (P08 giữ) | Owner chọn mở rộng sang tiền tệ, không chọn mở rộng sang trang bị |

---

## 2. Hiện trạng đã xác minh [code]

| Hạng mục | Thực tế trong repo (2026-11-17) |
|---|---|
| Catalog | `data/items/items.json`: 5 item `capture_seal` (8 vàng), `potion` (5, hồi 120 HP), `ether` (5, hồi 30 MP), `synthesis_soul` (30), `blessing_leaf` (25); trường `id/name/kind/price/power/confidence/source`, tên tiếng Anh, nhãn `reconstructed`. `data/p10/items.json` là hồ sơ authoring 8 item APK (reroll tư chất, hồn kết hợp thần thú 4★/5★, vật báu tách 4★/5★…), `enabled:false` |
| Túi | `Character.Inventory map[string]int` trong blob `characters.state`; không capacity, không stack limit; khởi đầu `seal 10, potion 5, ether 3, soul 2`, 100 vàng |
| Tiền | `Gold`; `Crystals int json:"crystals"` có trong struct nhưng **không chỗ nào cộng/tiêu**, client không hiển thị |
| Nguồn nhận | `shop.buy` (mọi NPC có role `shop` bán **toàn bộ** catalog có giá, tối đa 99/lần); `quest.claim` (10 quest, tổng 560 vàng, tặng item, một quest tặng thẳng công thức `snail_refinement`); trận thắng: `battle_xp × level quái` EXP mỗi quái bị hạ (cho pet đầu **và** trainer), `battle_gold = 12` vàng mỗi quái; **không rơi item** |
| Nguồn tiêu | `item.use` (heal/mp ngoài trận, từ chối nếu đầy); trong trận dùng thuốc và `capture_seal` (bắt hụt vẫn tốn seal); dung hợp tiêu `synthesis_soul` + `blessing_leaf` + `gold_cost`; `recipe.learn` 30 vàng; thẩm định 5 vàng; học kỹ năng `20 + 10×learn_level` vàng (rank2 ×3, rank3 ×6); hồi máu ở healer **0 vàng** |
| Exactly-once | Mỗi lệnh WS có `request_id`; `Store.Mutate` khóa dòng nhân vật (`FOR UPDATE`), kiểm `command_receipts`, ghi state + `audit_events` + receipt trong **một transaction**; `Apply` copy-on-success (lệnh bị từ chối không tốn RNG/item) |
| Phiên live | `transport/live.go` giữ bản `raw` trong bộ nhớ và gom `world.move` chờ checkpoint ⇒ **ghi thẳng vào blob từ ngoài phiên (admin) có thể bị bản cache ghi đè** |
| Hòm thư | `internal/mail` chỉ README "TBD" |
| Migration | 001–003; server tự áp lúc khởi động, kiểm checksum ⇒ migration mới là `004_*.sql` |
| Map có quái | 2 map: Bìa Rừng Lục Bảo (Lv1–5, 4 loài), Rừng Sâu Lục Bảo (Lv5–10); quái riêng từng người, hiện lại sau 25–30 s |
| Shop NPC | `bia_shop` (Bìa Rừng), `mk_general` (Thương Phố), `pet_shop` (Phòng thú cưng) |
| Đường cong EXP | Lên cấp L cần `L × 25` EXP. Lv1→Lv40 cần 19.500 EXP |
| RNG | RNG theo nhân vật/trận lưu trong state; `Snapshot` không lộ RNG ra client (có test) |

---

## 3. Mâu thuẫn đã phát hiện và cách xử lý

| # | Mâu thuẫn | Xử lý |
|---|---|---|
| M1 | P19-R01 cấm thêm loại tiền mới ↔ owner chọn Tinh Thạch | D29; sửa P19-R01 trong master spec |
| M2 | D23/P20-R02/R05: 5★ chỉ event/admin, không shop ↔ owner muốn bán 5★ ở shop Tinh Thạch | D30: Tinh Thạch chỉ từ event/admin/mốc ⇒ shop Tinh Thạch là kênh phân phối có kiểm soát; sửa D23 |
| M3 | P16-R01 "farm riêng theo account" ↔ code lưu pet/túi theo nhân vật (3 ô/tài khoản từ 2026-10-23) | D32: theo nhân vật; P16 xác nhận khi vào phase |
| M4 | Thiết kế công thức dung hợp: tiêu bản vẽ (D23/P20) ↔ code: 30 vàng ở NPC + quest tặng thẳng | D35: giữ tạm, P20 tắt |
| M5 | Owner nói "quái chỉ rơi EXP + vàng + bản vẽ" ↔ đã chốt trước đó "quái rơi hạt giống/sâu vườn" và "phòng bí mật rơi đồ cường hoá trang bị" | Owner xác nhận cả ba nguồn rơi (D31) |
| M6 | P19-R04 "không nâng thẳng pet mới nở lên level bố mẹ" ↔ owner chọn không giới hạn chênh cấp | Giữ đúng chữ của R04: EXP vẫn cộng qua từng trận, không có thao tác chuyển cấp. Rủi ro nhảy cấp rất nhanh được ghi ở §12.5 để P15 chỉnh đường cong |
| M7 | Binding theo **loại item** nhưng `Inventory map[string]int` không phân biệt cùng một id đến từ nguồn khác nhau | Binding gắn với **id item**; item có cả nguồn rơi lẫn nguồn Tinh Thạch phải cùng một binding (§6.4) |
| M8 | PROJECT_PROGRESS ghi P11 "Scaffold NOT STARTED", master §5 ghi P11 design CLOSED 2026-10-12 | Sửa PROJECT_PROGRESS theo master (đã có `P11-closure.md`) |
| M9 | Scope nháp ghi "ra cùng bản 1.0.z/1.1.0" | Đã lỗi thời; bản live là v1.1.0, P19 ra từ 1.2.0 (§ kế hoạch) |

---

## 4. Catalog theo chức năng

`kind` cũ (`capture/heal/mp/breeding/blessing`) giữ nguyên chuỗi vì client đang kiểm `heal/mp`. Kind mới thêm bên dưới.

| Nhóm | `kind` | Ví dụ id | Nguồn | Tiêu | Stack [đề xuất] | Binding [đề xuất] | Bán NPC | Bỏ | Phase sở hữu nội dung |
|---|---|---|---|---|---|---|---|---|---|
| Hồi HP | `heal` | `potion` (+ bậc cao sau) | shop vàng, quest, admin | dùng trong/ngoài trận | 99 | giao dịch được khi P08 mở | 25% giá | được | P19 (giá P15) |
| Hồi MP | `mp` | `ether` | như trên | như trên | 99 | như trên | 25% | được | P19 |
| Bắt pet | `capture` | `capture_seal` | shop vàng, quest, admin | bắt (hụt vẫn tốn) | 99 | như trên | 25% | được | P19 |
| Nguyên liệu dung hợp | `breeding`, `blessing` | `synthesis_soul`, `blessing_leaf` | shop vàng (Phòng thú cưng), quest, admin | dung hợp/cường hoá | 999 | như trên | 25% | được | P16 (số lượng tiêu) |
| Vật liệu thần thú | `special_material` | `special_fusion_s4`, `special_fusion_s5` (id authoring `item_special_fusion_s4/s5`) | shop Tinh Thạch, event, admin | dung hợp/cường hoá thần thú | 999 | **khóa** | không | được (xác nhận 2 lần) | P16/P20 |
| Reroll tư chất | `reroll` | `growth_reroll_all`, `growth_reroll_strength`… (từ authoring APK) | shop Tinh Thạch, event, admin | P16-R03a | 99 | **khóa** | không | được | P16 |
| Bản vẽ pet 1★–4★ thường | `blueprint` | `bp_<species>` | **rơi quái**, quest, event, admin | học công thức (P20) | 99 | giao dịch được khi P08 mở | 10–50 vàng theo sao | được | P20 (loài, tỉ lệ) |
| Bản vẽ 5★ thường, thần thú 4★/5★ | `blueprint` (`special`/`star:5`) | `bp_<species>` | shop Tinh Thạch, event, admin. **Cấm trong mọi drop table** | học công thức | 99 | **khóa** | không | được (xác nhận 2 lần) | P20 |
| Chia EXP | `exp_share` | `exp_share_30`, `exp_share_120` (đều Tinh Thạch) | shop Tinh Thạch, event, admin | kích hoạt hiệu ứng thời gian | 99 | **khóa** | không | được | P19 (thời lượng/giá P15) |
| Nhân EXP | `exp_boost` | `exp_boost_x2_60`, `exp_boost_x3_60` | shop Tinh Thạch, event, admin | kích hoạt hiệu ứng thời gian | 99 | **khóa** | không | được | P19/P15 |
| Mở rộng | `expansion` | `bag_slots_8`, `pet_storage_5` | shop Tinh Thạch, event, admin | dùng ngay: +ô túi / +chỗ kho pet | 99 | **khóa** | không | không | P19 (túi), P16 (kho pet) |
| Tiện ích | `utility` | vé dịch chuyển về safe zone, đổi tên… | shop Tinh Thạch (+ có thể vàng) | theo item | 99 | **khóa** | không | được | P19 khung, nội dung phase liên quan |
| Cường hoá trang bị 4★/5★ | `equip_enhance` | do P14 đặt | rơi phòng bí mật U Linh Cổ Thành/Thế Thụ Thâm Lâm + shop Tinh Thạch | P14 | 999 | **khóa** (vì có nguồn Tinh Thạch, xem M7) | không | được | P14 |
| Vườn | `garden_seed`, `garden_bug` | do P16 đặt | rơi quái (+ shop vườn nếu P16 chọn) | trồng/nâng chậu | 999 | P16 quyết, mặc định giao dịch được khi P08 mở | P16 | được | P16 |
| Nhiệm vụ | `quest` | theo quest | quest | quest | 1–99 | **khóa** | không | không khi quest còn mở | P04/P17 |
| Trang bị | `equipment` (tham chiếu) | **instance** của P14, không nằm trong `Inventory` | P14 | P14 | không chồng (1 ô/món) | P14 | P14 | P14 | P14. P19 chỉ lo đếm ô và trả về túi/thư |

Tinh Thạch không phải item: là số dư `crystals` của nhân vật, giống vàng.

---

## 5. Schema dữ liệu

### 5.1. Catalog v2 — `data/items/items.json`

Giữ dạng map `id → item`; mọi trường cũ giữ nguyên, trường mới **tùy chọn** và có mặc định suy ra từ `kind`, nên file cũ vẫn nạp được.

```json
{
  "potion": {
    "id": "potion",
    "name": "Wildroot tonic",
    "kind": "heal",
    "price": 5,
    "power": 120,
    "confidence": "reconstructed",
    "source": "...",

    "schema": 2,
    "name_vi": "Thuốc Rễ Dại",
    "desc_vi": "Hồi 120 HP cho một linh thú.",
    "icon": "item_potion",
    "rarity": 1,
    "stack_limit": 99,
    "binding": "tradable_p08",
    "sell_price": 1,
    "discardable": true,
    "use": { "contexts": ["field", "battle"], "effect": { "type": "heal_hp", "amount": 120 } },
    "sources": ["shop", "quest", "admin", "event"]
  }
}
```

| Trường | Kiểu | Mặc định khi thiếu | Ý nghĩa |
|---|---|---|---|
| `schema` | int | 1 | 2 = đã có trường v2 |
| `name_vi`, `desc_vi` | string | lấy từ i18n client nếu có | Tên/mô tả tiếng Việt hiển thị |
| `icon` | string | id | Khóa icon trong manifest client; `tools/p19/check_items.py` kiểm tồn tại (server không phụ thuộc client) |
| `rarity` | 1–5 | 1 | Độ hiếm hiển thị (khung màu); bản vẽ = sao của pet đích |
| `stack_limit` | int | theo kind (§4) | Số tối đa mỗi ô |
| `binding` | `bound` \| `tradable_p08` | theo kind | Chỉ là nhãn; chưa có giao dịch tới P08 |
| `sell_price` | int vàng | `floor(price × 0.25)` nếu `binding=tradable_p08` và có `price`, ngược lại 0 | 0 = không bán được |
| `discardable` | bool | `kind != quest && kind != expansion` | |
| `use` | object \| null | suy từ `kind` cũ: `heal`→`heal_hp`, `mp`→`restore_mp` | `contexts`: `field`, `battle`; `effect.type`: `heal_hp`, `restore_mp`, `timed_exp_share`, `timed_exp_boost`, `expand_bag`, `expand_pet_storage`, `learn_blueprint` (P20), `utility_*` |
| `sources` | []string | `["shop","quest","admin"]` cho 5 item cũ | **Allowlist nguồn**: `shop`, `crystal_shop`, `drop`, `quest`, `event`, `admin`, `milestone`, `system_return`. Mọi đường cấp item kiểm allowlist |
| `ref` | object | — | `blueprint`: `{species_id, star, special}`; `equip_enhance`: `{p14_grade}`; `garden_*`: `{p16_id}` |
| `effect_params` | object | — | `timed_exp_share`: `{duration_ms}`; `timed_exp_boost`: `{multiplier, duration_ms}`; `expand_bag`: `{slots}` |

`price` giữ lại trong giai đoạn chuyển tiếp vì client hiện lọc shop theo `price > 0`; giá thật chuyển sang quầy NPC (§5.2). Sau P19a client đọc quầy, `price` chỉ còn là giá tham chiếu để tính `sell_price`.

### 5.2. Quầy shop — `data/shops/shops.json` (mới)

```json
{
  "bia_shop":   { "currency": "gold", "stock": [ {"item": "capture_seal", "price": 8}, {"item": "potion", "price": 5} ] },
  "mk_general": { "currency": "gold", "stock": [ {"item": "capture_seal", "price": 8}, {"item": "potion", "price": 5}, {"item": "ether", "price": 5} ] },
  "pet_shop":   { "currency": "gold", "stock": [ {"item": "synthesis_soul", "price": 30}, {"item": "blessing_leaf", "price": 25} ] },
  "crystal":    { "currency": "crystals", "where": "menu", "stock": [ {"item": "exp_share_120", "price": 20}, {"item": "exp_boost_x2_60", "price": 30} ] }
}
```

[đề xuất] Quầy theo NPC như trên (D35). Chia/nhân EXP chỉ bán bằng Tinh Thạch (owner chốt 26/11; trước đó đề xuất 300 vàng đã bỏ). Giá Tinh Thạch (`exp_share_30` = 8) là **giá giữ chỗ để test**: chưa có số đo thu nhập vàng/giờ thật (P15 đo; xem §9). Shop Tinh Thạch mở từ menu (không cần NPC) là đề xuất, chờ owner chốt (§16). Validator: mỗi `item` tồn tại, có `shop` hoặc `crystal_shop` trong `sources` đúng loại tiền; `sell_price < giá mua thấp nhất` ở mọi quầy vàng (chống mua-bán lãi).

### 5.3. Bảng rơi — `data/drops/drops.json` (mới)

```json
{
  "tables": {
    "bia_blueprints": { "rolls": "per_defeated_foe", "entries": [
      { "item": "bp_species_0111", "chance_ppm": 0, "qty": [1, 1], "foe_species": ["species_0111"] }
    ]},
    "garden_common": { "rolls": "per_battle", "entries": [] }
  },
  "maps": { "emerald_forest_main_woods": ["bia_blueprints"], "emerald_forest_deep_woods": [] },
  "species": {}
}
```

- `chance_ppm`: phần triệu (số nguyên, tránh sai số float). Tất cả tỉ lệ bản vẽ **để 0** tới khi P20 chốt; P19 chỉ ship khung + test bằng bảng giả.
- **Entry hạt vườn (G27, đã làm 2026-11-27):** `{ "garden_seed": {"window": 3}, "chance_ppm": 20000, "qty": [1,1], "foe_level_min": .., "foe_level_max": .. }` + khóa cấp bảng `garden_seed_max_per_battle` (2). Không dùng `item`/`rolls` ở entry này. Chi tiết ở `data/drops/README.md`.
- `rolls`: `per_defeated_foe` (mỗi quái bị hạ quay một lần) hoặc `per_battle`.
- Điều kiện tùy chọn: `foe_species`, `foe_level_min/max`, `result` (`win` mặc định; `capture` có/không rơi — [đề xuất] quái bị bắt **không** quay rơi, chỉ quái bị hạ).
- Validator **chặn cứng** (server không khởi động): item trong bảng rơi không có `drop` trong `sources`; bất kỳ `blueprint` có `star = 5` hoặc `special = true`; bất kỳ entry cấp Tinh Thạch; item kind `exp_share/exp_boost/expansion/special_material/reroll/utility`.

### 5.4. Event — `data/events/events.json` (mới)

```json
{ "launch_gift_2026_12": { "window": ["2026-12-01T00:00:00+07:00", "2026-12-15T00:00:00+07:00"],
  "eligibility": { "created_before": null, "min_trainer_level": 1 },
  "mail": { "title_vi": "Quà ra mắt", "items": {"potion": 10}, "crystals": 20 } } }
```

Gửi khi nhân vật mở phiên trong cửa sổ event (§11.2). Item phải có `event` trong `sources`.

### 5.5. Trường mới trong `characters.state` (đều `omitempty`, thiếu = mặc định)

| Trường | Kiểu | Mặc định khi đọc save cũ | Ghi chú |
|---|---|---|---|
| `inventory` | `map[string]int` | **giữ nguyên định dạng** | Không đổi |
| `crystals` | int | 0 (trường đã có) | Bắt đầu được dùng |
| `bag_slots` | int | 0 ⇒ dùng `rules.bag_slots_base` | Chỉ lưu khi đã mở rộng |
| `effects` | `[]TimedEffect` | rỗng | Hiệu ứng thời gian (§12) |
| `milestones` | `map[string]bool` | rỗng | Mốc Tinh Thạch đã nhận (chống nhận lại) |
| `events_seen` | không lưu trong blob | — | Dùng `mail.source_key` duy nhất (§10) |
| Pet: `held_by_mail` | string | rỗng | Pet đang chờ trong thư (R03b) |

`rules.json` thêm: `bag_slots_base: 48`, `bag_slots_max: 96`, `mailbox_soft_cap: 100`, `effect_max_ms: 36000000` (600 phút), `sell_ratio: 0.25` — đều [đề xuất].

---

## 6. Túi đồ

### 6.1. Sức chứa (D32)

- Mỗi id có số lượng `n > 0` chiếm `ceil(n / stack_limit)` ô. Mỗi trang bị (P14) chiếm 1 ô. Bản cũ không có trần chồng nên một save có 500 thuốc sẽ chiếm `ceil(500/99) = 6` ô: **không mất đồ, không cần chuyển dữ liệu**.
- Ô tối đa = `bag_slots` (mặc định 48 [đề xuất]); `expansion` +8/món tới 96 [đề xuất].
- Save cũ: tối đa 5 id ⇒ luôn còn chỗ. Nếu một save vượt trần (không thể với dữ liệu hiện có, nhưng phòng khi đổi stack_limit sau này) thì **không xóa gì**: túi ở trạng thái "quá tải", chặn nhận thêm cho tới khi dọn bớt.

### 6.2. Nhận đồ khi túi đầy

| Đường nhận | Hành vi khi không đủ ô [đề xuất] | Lý do |
|---|---|---|
| `shop.buy` | Từ chối cả lệnh, không trừ tiền | Người chơi chủ động, sửa được ngay |
| `quest.claim` | Quest vẫn hoàn thành; phần không vừa vào **thư hoàn trả** (cùng giao dịch) | Không bắt quay lại NPC |
| Rơi từ quái | Phần không vừa gộp vào **một** thư "Đồ chờ do túi đầy" đang mở (§10.4); nếu hòm thư đã vượt trần mềm thì bỏ và báo ở chat hệ thống | Không spam thư; người chơi luôn được báo |
| Tháo trang bị (R03a), pet bố mẹ khôi phục (R03b) | Phần không vừa vào thư, **luôn nhận** kể cả vượt trần mềm | Không được mất/nhân |
| Event, admin, mốc | Luôn qua thư (không nhét thẳng vào túi) | Có ledger, nhận đúng một lần |

### 6.3. Bán và bỏ

- `item.sell {npc_id, item_id, quantity}`: phải đứng gần NPC shop vàng; `sell_price > 0`; không bán item `bound`. Thu `sell_price × quantity` vàng.
- `item.discard {item_id, quantity}`: chỉ `discardable`; client xác nhận, item `rarity ≥ 4` xác nhận 2 lần. Không có hoàn tác (ghi audit).
- Đồ nhiệm vụ không bán/bỏ khi quest còn mở; sau khi quest xong, server tự thu hồi lúc `quest.claim`.

### 6.4. Binding (D32)

- `bound`: không bao giờ chuyển nhân vật khác, kể cả khi P08 mở. Gồm: quest, mọi item có nguồn `crystal_shop`/`event`/`admin` độc quyền, bản vẽ 5★ và thần thú, chia/nhân EXP, mở rộng, vật liệu thần thú, reroll, cường hoá trang bị 4★/5★.
- `tradable_p08`: P08 mới quyết có mở giao dịch hay không; P19 chỉ gắn nhãn.
- Binding theo **id** (M7): vì `Inventory` chỉ lưu số lượng, một id không thể vừa khóa vừa mở. Nếu P14/P16 muốn một món "rơi thì giao dịch được, mua Tinh Thạch thì khóa", phải dùng hai id khác nhau. Mặc định [đề xuất]: không tách, khóa cả hai.
- Tinh Thạch và mọi item `bound` không bao giờ chuyển giữa 3 nhân vật cùng tài khoản (chống dùng nhân vật phụ cày mốc).

---

## 7. Ma trận nguồn nhận / nguồn tiêu

| Item / tiền | Rơi quái | Shop vàng | Shop Tinh Thạch | Quest | Mốc | Event | Admin | Tiêu |
|---|---|---|---|---|---|---|---|---|
| Vàng | ✓ 12/quái [code] | — | — | ✓ | — | ✓ | ✓ (bồi thường) | shop, kỹ năng, thẩm định, dung hợp, học công thức (tới P20), chia EXP 30' |
| Tinh Thạch | **✗ cấm** | **✗ (không đổi vàng→TT)** | — | ✗ (trừ quest mốc một lần) | ✓ | ✓ | ✓ | chỉ shop Tinh Thạch |
| Seal, thuốc | ✗ | ✓ | — | ✓ | — | ✓ | ✓ | dùng |
| Hồn dung hợp, lá chúc phúc | ✗ | ✓ (Phòng thú cưng) | — | ✓ | — | ✓ | ✓ | P16 |
| Bản vẽ 1★–4★ thường | ✓ (P20 chốt tỉ lệ) | ✗ | ✗ | có thể | — | ✓ | ✓ | học công thức |
| Bản vẽ 5★, thần thú 4★/5★ | **✗ cấm** | ✗ | ✓ | ✗ | — | ✓ | ✓ | học công thức |
| Chia EXP | ✗ | ✓ bản 30' | ✓ bản 120' | — | có thể | ✓ | ✓ | kích hoạt |
| Nhân 2/3 EXP | ✗ | ✗ | ✓ | — | có thể | ✓ | ✓ | kích hoạt |
| Mở rộng túi/kho | ✗ | ✗ | ✓ | — | có thể | ✓ | ✓ | dùng ngay |
| Cường hoá trang bị 4★/5★ | ✓ phòng bí mật | ✗ | ✓ | — | — | ✓ | ✓ | P14 |
| Hạt giống/sâu | ✓ | P16 | — | — | — | ✓ | ✓ | P16 |

"Quest" của bản vẽ 1★–4★ và "mốc" của chia EXP là tùy chọn của P04/P20; không quest/shop thường nào được cấp nguồn bị cấm.

---

## 8. Bảng rơi

### 8.1. Cách quay

1. Chỉ khi `Result` là `win` hoặc `capture` (giữ đúng chỗ đang cộng EXP/vàng ở `battle_action.go`). Thua, chạy, hòa, đấu trường: **không rơi**.
2. Với mỗi quái **bị hạ** (HP ≤ 0): gom các bảng của map hiện tại + bảng theo loài quái; mỗi entry quay `chance_ppm` bằng `b.RNG` (RNG của trận, đã lưu và không lộ ra client).
3. Kết quả gom thành danh sách, đưa qua bộ "nhận vào túi" (§6.2) trong **cùng** lần `Mutate` của lượt kết thúc trận. Event `item_gain` liệt kê từng món cho chat hệ thống (đúng luật "thông báo chỉ ở chat hệ thống").

Vì cả trận nằm trong state và lượt cuối là một giao dịch duy nhất có receipt, ngắt mạng hay gửi lại lượt cuối **không quay lại** được.

### 8.2. Nội dung bản đầu (D31)

| Map | Bảng | Ghi chú |
|---|---|---|
| Bìa Rừng Lục Bảo (Lv1–5) | bản vẽ 1★ của 4 loài ở map | Tỉ lệ = 0 tới khi P20 chốt loài/công thức |
| Rừng Sâu Lục Bảo (Lv5–10) | bản vẽ 1★ (có thể 2★) của loài ở map | như trên |
| Map chưa mở (sa mạc, biển, Lv40+…) | bản vẽ 2★–4★, hạt/sâu, phòng bí mật: cường hoá trang bị 4★/5★ | Nội dung theo P15/P16/P14/P20 |

**Hạt vườn (G27, 2026-11-27):** cả hai map có quái rơi hạt Căn Mạch Linh Viên 2%/quái, cấp cây ∈ [cấp quái−3, cấp quái], tối đa 2 hạt/trận, vào thẳng Kho hạt (không chiếm túi). Sâu vườn do vườn tự quản (bắt sâu), không rơi từ quái.

### 8.3. Chống khai thác drop

| Rủi ro | Chặn |
|---|---|
| Ngắt mạng/gửi lại để quay lại | RNG trận lưu trong state; lượt cuối exactly-once |
| Thoát trận để đổi bầy quái | Chạy không rơi; quái ẩn 25–30 s sau trận (P01-R05) |
| Đoán RNG | `Snapshot` không lộ RNG (đã có test); P19 thêm test bảng rơi không lộ |
| Farm nhanh bằng nhiều nhân vật | Bản vẽ 1★–4★ nhãn `tradable_p08` nhưng chưa giao dịch được; P08 quyết khi mở |
| Bảng rơi lỡ chứa 5★/thần thú/Tinh Thạch | Validator chặn cứng lúc khởi động + test |
| Auto farm không giám sát | Ngoài scope (master §2 nguyên tắc 8); AFK 10 phút ngắt phiên [code] |

[đề xuất] Chưa đặt trần rơi theo ngày; P15 đo và quyết. Có thể thêm "bảo hiểm" (pity) cho bản vẽ hiếm ở P20.

---

## 9. Kinh tế vàng và Tinh Thạch

### 9.1. Vàng — nguồn và tiêu hiện có [code] + mới [đề xuất]

| Nguồn | Mức | Ghi chú |
|---|---|---|
| Khởi đầu | 100 | |
| Quái bị hạ | 12/quái, 1–3 quái/trận | Ước tính thô ~30 vàng/trận thắng; **chưa đo số trận/giờ** |
| Quest chuỗi đầu | 560 tổng | Một lần |
| Bán item | 25% giá | Mới |
| Vườn ngầm (P16) | Không trần theo ngày (owner 2026-11-06) | **Nguồn lớn tiềm năng**, cần sink tương xứng |
| Admin | bồi thường | Có ledger |

| Tiêu | Mức |
|---|---|
| Seal / thuốc / ẩn dược | 8 / 5 / 5 |
| Hồn dung hợp / lá chúc phúc | 30 / 25 |
| Học công thức (tới P20) | 30 |
| Thẩm định | 5 |
| Dung hợp | `gold_cost` theo recipe (20) |
| Học kỹ năng | `20 + 10×learn_level` (rank1 tới 420), rank2 ×3, rank3 ×6 mỗi lần nâng (P13) |
| Hồi máu healer | 0 (D35) |
| Chia EXP 30' | 300 [đề xuất] |

Nhận xét: đầu game nguồn > tiêu khi chưa học kỹ năng cao; sink lớn nhất là học/nâng kỹ năng Lv30–40 và (sau này) trang bị P14, vườn P16. P15 phải đo thu nhập/giờ ở từng map trước khi chốt giá chia EXP và các sink mới. P19 chỉ thêm **sổ ghi** để đo.

### 9.2. Sổ ghi nguồn/tiêu

Mọi thay đổi vàng/Tinh Thạch ghi `audit_events` với `data = {"currency":"gold|crystals","delta":-30,"reason":"shop.buy|battle|quest|sell|mail|admin|milestone|skill|fusion|...","ref":"<id>","balance":<sau>}` (hiện `data` thường rỗng, message chỉ là chữ). Script `tools/p19/economy_report.py` tổng hợp theo ngày/lý do (chỉ đọc).

### 9.3. Tinh Thạch (D29/D30)

- Nguồn: event (cửa sổ thời gian), admin (CLI có lý do), mốc một lần/nhân vật (ví dụ: dung hợp đầu tiên, pet 2★ đầu tiên, trainer Lv10/20/30… — danh sách mốc và lượng thuộc P04/P15).
- Tiêu: chỉ shop Tinh Thạch.
- Cấm: rơi quái/boss, đổi từ vàng, bán item Tinh Thạch lấy vàng (`sell_price = 0`), chuyển giữa nhân vật, giao dịch P08.
- Không có tiền thật. Nếu sau này muốn nạp tiền, phải có quyết định mới cùng phần pháp lý (G1, Nghị định 147) mà owner đã hoãn.
- Rủi ro cân bằng: shop Tinh Thạch bán nhân EXP, mở rộng, 5★. Vì nguồn chỉ do owner phát (event/admin/mốc), tổng Tinh Thạch trong game do owner kiểm soát; report §9.2 theo dõi tổng phát hành và tổng tiêu.

---

## 10. Hòm thư hệ thống

### 10.1. Phương án lưu trữ

| | A. Thư nằm trong blob `characters.state` | B. Bảng `mail` riêng (khuyến nghị) |
|---|---|---|
| Nhất quán với dung hợp/tháo đồ | Tự nhiên (cùng blob) | Cần mở rộng `Store.Mutate` ghi dòng `mail` trong **cùng** transaction (giống `audit_events`, `pets` đang làm) |
| Admin/event gửi thư | Phải sửa blob của nhân vật khác ⇒ **đụng bản cache live** (`live.go` giữ `raw` và move chờ checkpoint) ⇒ có thể bị ghi đè | Chỉ INSERT dòng thư, không đụng blob ⇒ an toàn khi người chơi đang online |
| Chống gửi trùng | Receipt `admin_grant:<id>` | Khóa duy nhất `(character_id, source_key)` |
| Truy vấn back office / P08 | Khó (JSON trong blob) | Dễ |
| Kích thước blob | Phình theo thư | Không ảnh hưởng |

**Khuyến nghị B.** Riêng **pet và trang bị** (là instance) thì không copy vào thư: chúng **ở lại trong state** với cờ `held_by_mail = <mail_id>` (pet) / vị trí `mail:<mail_id>` (trang bị P14). Thư chỉ tham chiếu id. Nhờ vậy không bao giờ có hai bản của cùng một pet, phép chiếu bảng `pets` vẫn đúng, phả hệ giữ nguyên.

### 10.2. Migration `004_mail.sql`

```sql
CREATE TABLE IF NOT EXISTS mail (
 id CHAR(32) PRIMARY KEY,
 character_id CHAR(32) NOT NULL,
 kind VARCHAR(24) NOT NULL,            -- overflow | equipment_return | pet_return | quest_overflow | event | admin | milestone
 source_key VARCHAR(160) NOT NULL,     -- khóa chống trùng: admin:<grant_id>, event:<event_id>, fusion:<request_id>:<n>, overflow:open ...
 title VARCHAR(120) NOT NULL,
 body VARCHAR(1000) NOT NULL DEFAULT '',
 attachments JSON NOT NULL,            -- {"items":{"potion":3},"gold":0,"crystals":0,"pet_ids":[],"equipment_ids":[],"grant_pets":[]}
 must_deliver BOOLEAN NOT NULL,        -- true: không bao giờ bị trần mềm chặn
 created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
 claimed_at DATETIME(6) NULL,
 claim_request_id VARCHAR(128) NULL,
 expires_at DATETIME(6) NULL,          -- luôn NULL ở P19 (D32: không hết hạn)
 UNIQUE KEY uq_mail_source (character_id, source_key),
 INDEX idx_mail_open (character_id, claimed_at),
 FOREIGN KEY (character_id) REFERENCES characters(id)
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS admin_grants (
 id CHAR(32) PRIMARY KEY,
 operator VARCHAR(64) NOT NULL,
 reason VARCHAR(300) NOT NULL,
 character_id CHAR(32) NOT NULL,
 payload JSON NOT NULL,
 mail_id CHAR(32) NOT NULL,
 created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
 FOREIGN KEY (character_id) REFERENCES characters(id)
) ENGINE=InnoDB;
```

Chỉ thêm bảng, không sửa bảng/migration cũ.

### 10.3. Thao tác

| Op | Mô tả | Exactly-once |
|---|---|---|
| `mail.list` | Đọc danh sách thư chưa nhận (+ 20 thư đã nhận gần nhất), không qua `Mutate` | Đọc |
| `mail.claim {mail_id}` | Trong `Mutate`: khóa dòng thư `FOR UPDATE`, kiểm đúng chủ và `claimed_at IS NULL`, kiểm đủ ô túi / chỗ kho pet cho **toàn bộ** đính kèm, áp vào state (cộng item/vàng/Tinh Thạch; gỡ `held_by_mail` khỏi pet; tạo pet từ `grant_pets`), đặt `claimed_at`, `claim_request_id`. Thiếu chỗ ⇒ từ chối, không đổi gì, báo cần bao nhiêu ô | Receipt `request_id` + `claimed_at` dưới khóa |
| `mail.claim_all` | Lần lượt từng thư theo thứ tự cũ→mới, dừng ở thư đầu tiên không vừa | Như trên, cùng một transaction |

[đề xuất] Nhận **trọn thư** (không nhận một phần) để luật đơn giản; vì thế khi sinh thư pet/trang bị, mỗi pet là **một thư riêng**, trang bị gom một thư cho mỗi lần tháo.

Thông báo: server trả `mail_unclaimed` (số thư chưa nhận) cùng state khi đăng nhập, sau các lệnh có tạo/nhận thư và khi client hỏi định kỳ (mỗi 60 s khi menu mở). Không cần push thời gian thực ở P19.

Mở hòm thư từ menu ở mọi nơi (thư hệ thống), không cần NPC bưu cục. Nợ N04 "NPC chưa có thư" coi là xong khi có menu; NPC kho/hội vẫn thuộc P16/P08.

### 10.4. Thư "Đồ chờ do túi đầy"

- Mỗi nhân vật có tối đa **một** thư `overflow` đang mở (`source_key = overflow:<số thứ tự>`). Đồ rơi/quest không vừa túi được **gộp** vào thư này (cộng số lượng trong `attachments.items`) cho tới khi người chơi nhận; nhận xong lần sau mở thư mới với số thứ tự kế tiếp.
- Gộp dùng `SELECT ... FOR UPDATE` trên thư đang mở trong cùng transaction lượt kết thúc trận.

### 10.5. Trần mềm (D32)

- `mailbox_soft_cap = 100` thư chưa nhận [đề xuất]. Vượt trần: thư `must_deliver = false` (chỉ thư `overflow` mở mới) **không được tạo**, đồ đó bỏ và báo chat hệ thống; thư `must_deliver = true` (trả trang bị, pet, quest, event, admin, mốc) **luôn tạo**.
- Không bao giờ tự xóa thư. `expires_at` để NULL.

### 10.6. Luồng R03a — tháo trang bị khi dung hợp / Pet → Egg (P14/P16 gọi)

Trong cùng giao dịch dung hợp/hoàn nguyên: (1) tháo theo thứ tự pet chính rồi pet phụ, slot theo thứ tự P14; (2) đặt từng món vào túi tới khi hết ô; (3) phần còn lại chuyển vị trí `mail:<id>` và tạo **một** thư `equipment_return` `must_deliver` với `source_key = equip:<request_id>`. P19 cung cấp hàm `deliverOrMail(c, list, kind, key)` dùng chung; P14/P16 không tự ghi thư.

### 10.7. Luồng R03b — pet bố mẹ khôi phục khi tách (P16 gọi)

Trong giao dịch tách: tiêu trứng con; khôi phục bố mẹ theo thứ tự `parent_a`, `parent_b`; pet nào kho còn chỗ thì vào kho; pet nào không còn chỗ thì `held_by_mail = <mail_id>` + một thư `pet_return` riêng (`source_key = split:<request_id>:<pet_id>`). Pet đang chờ thư: không ra trận, không vào đội, không dung hợp, không thả, không giao dịch, không tính vào sức chứa kho, hiển thị "đang chờ trong hòm thư". Nhận thư khi kho có chỗ: chỉ gỡ cờ, không reset level, không đổi thành trứng.

---

## 11. Event, admin và mốc

### 11.1. CLI admin (D34)

`apps/game-server/cmd/admin` (binary riêng, cùng image server), chạy trên homelab bởi owner hoặc agent opencode với biến môi trường MySQL sẵn có (không in, không ghi credentials).

```
phimond-admin grant --character <id> | --account <username> --slot <0..2>
                    --item potion=10 --item bp_species_0028=1 --crystals 20 --gold 0
                    --pet species_0028:lv1 \
                    --reason "Bồi thường lỗi 2026-12-02" --operator owner \
                    [--grant-id <id>] [--apply]
phimond-admin grant --file grants.csv [--apply]
phimond-admin mail list --character <id>
```

- Mặc định **chạy thử** (in ra người nhận, đính kèm, cảnh báo); chỉ ghi khi có `--apply`.
- `--grant-id` tự sinh nếu thiếu và in ra; chạy lại cùng `grant-id` không gửi lần hai (khóa `admin:<grant-id>`).
- Kiểm: item có `admin` trong `sources`; trần mỗi lệnh [đề xuất] (Tinh Thạch ≤ 1.000, vàng ≤ 100.000, mỗi item ≤ 999) để chống gõ nhầm, vượt trần cần `--force` có lý do; `--reason` bắt buộc.
- Ghi `admin_grants` + `mail` trong một transaction. Pet tặng ghi dạng **spec** (`grant_pets`), tạo instance lúc nhận thư nên không đụng blob.
- Back office sau này gọi cùng package `internal/mail` (hàm `Grant`), không viết lại luật.

### 11.2. Event

- `data/events/events.json`; khi nhân vật mở phiên (sau `character.get` đầu tiên) và đang trong cửa sổ event, đủ điều kiện: INSERT thư `source_key = event:<event_id>` (bỏ qua nếu trùng). Không đụng blob.
- Event kết thúc: không xóa thư đã gửi; không xóa công thức đã học (P20-R05).

### 11.3. Mốc Tinh Thạch

- Danh sách mốc trong `data/milestones/milestones.json` (id, điều kiện, phần thưởng). Khi một lệnh làm thỏa điều kiện (ví dụ dung hợp đầu tiên), trong cùng `Mutate`: đặt `milestones[id] = true` và tạo thư `milestone` (`source_key = milestone:<id>`). Khóa duy nhất + cờ trong state chống nhận lại.

---

## 12. EXP share và nhân EXP — contract cho P02/P15/P07 (R04, D33)

### 12.1. Hiệu ứng thời gian

```json
"effects": [ { "kind": "exp_share", "remaining_ms": 1800000, "running_since_ms": 0, "last_seen_ms": 0 },
             { "kind": "exp_boost", "multiplier": 3, "remaining_ms": 3600000, "running_since_ms": 0, "last_seen_ms": 0 } ]
```

- Dùng item ⇒ cộng `duration_ms` vào hiệu ứng cùng loại (cùng multiplier); tổng không vượt `effect_max_ms` (600 phút [đề xuất]); vượt thì từ chối dùng, không mất item.
- Nhân 2 và nhân 3 là hai hiệu ứng riêng; **chỉ hiệu ứng multiplier cao nhất chạy**, hiệu ứng thấp hơn đứng yên (không trừ giờ).

### 12.2. Đồng hồ chỉ chạy khi online

- "Online" = có phiên WebSocket đã xác thực cho nhân vật đó và chưa bị ngắt AFK.
- Mở phiên: server gửi lệnh nội bộ `effects.resume` (request id `sys:resume:<session>`), đặt `running_since_ms = now`.
- Đóng phiên/AFK/đổi nhân vật: `effects.pause` (`sys:pause:<session>`), trừ `remaining_ms -= now - running_since_ms`, đặt `running_since_ms = 0`.
- Mỗi lệnh bền (`Mutate`) cập nhật `last_seen_ms = now`. Nếu server sập không kịp pause, lần resume sau tính phần đã chạy tối đa tới `last_seen_ms + 60 s` (không trừ thời gian offline).
- Hết giờ được tính lười: lúc kết thúc trận, `còn = remaining_ms - (now - running_since_ms)`; ≤ 0 thì hiệu ứng hết, xóa khỏi `effects`, event chat hệ thống "Bùa chia EXP đã hết". Trận bắt đầu trước khi hết giờ nhưng kết thúc sau: [đề xuất] **vẫn tính** (khóa hiệu ứng theo thời điểm bắt đầu trận) để người chơi không thấy mất oan.
- Thời gian lấy từ đồng hồ server; client chỉ hiển thị.

### 12.3. Công thức EXP khi kết thúc trận (PvE solo)

```
base   = Σ (battle_xp × level quái) cho mỗi quái bị hạ          # như hiện tại
m      = multiplier của exp_boost đang chạy (1 nếu không có)
pet đầu ra trận         nhận base × m
nếu exp_share đang chạy: mỗi pet trong party slot 2–3 nhận base × m
trainer                 nhận base (không nhân) [đề xuất, chờ duyệt]
vàng                    không nhân
```

- Người nhận share = **ảnh chụp party lúc bắt đầu trận** (đổi đội trong trận đã bị chặn bởi luật "finish your battle first" [code]).
- Pet dự bị nhận EXP **bất kể HP** (không ra trận nên không "gục"); pet `retired`, đang chờ thư hoặc là trứng: không nhận.
- Pet đầu đã chạm cấp tối đa: vẫn kích hoạt share cho pet dự bị (vì tính từ `base`, không từ EXP thực nhận).
- Pet dự bị chỉ bị chặn bởi cấp tối đa theo sao + độ cộng (D33: **không** giới hạn chênh cấp). EXP thừa khi chạm cap bị bỏ (như `petXP` hiện tại).
- Không có item thì không chia (giữ "không chia EXP miễn phí").
- Thua, chạy, hòa: không EXP (như hiện tại). Bắt pet: EXP của quái bị hạ khác trong trận vẫn tính như hiện tại.

### 12.4. Party (P07) và PvP

- Party 3 người, mỗi người góp 1 pet: EXP share của mỗi người chỉ áp lên **2 pet dự bị của chính người đó**; nhân EXP của ai áp cho người đó. Chia EXP giữa các người chơi trong party là luật P07.
- PvP: không EXP, hiệu ứng không trừ thêm gì ngoài đồng hồ online.

### 12.5. Rủi ro pacing cần P15 xử lý

Với đường cong hiện tại (cấp L cần `L × 25` EXP) và D33 không giới hạn: một trận 3 quái Lv100 cho `3 × 20 × 100 = 6.000` EXP mỗi pet; pet Lv1 dự bị lên khoảng Lv21 sau **một** trận, nhân 3 EXP lên khoảng Lv38. Đây đúng ý owner (kéo pet 1★ dễ), nhưng sẽ làm việc luyện lại sau khi nở gần như tức thì ở map cao. P15 cần chốt đường cong EXP theo cấp/sao và có thể là giới hạn **EXP mỗi trận theo chênh cấp với quái** (khác với giới hạn chênh cấp pet đã bị owner bỏ). Contract trên cho phép P15 thêm hệ số vào `base` mà không đổi dữ liệu save.

---

## 13. Tương tác với phase khác

| Phase | P19 cung cấp | Phase kia tự quyết |
|---|---|---|
| P02 | Dùng thuốc/seal trong trận (đã có), contract EXP §12, hook drop lúc kết thúc trận nhiều quái | Lệnh trận, auto, xử lý mục tiêu chết |
| P14 | Kind `equipment` (instance, 1 ô), `equip_enhance`, hàm `deliverOrMail` cho tháo đồ, binding mặc định | Slot, chỉ số, nâng cấp, rơi phòng bí mật |
| P15 | Sổ vàng/Tinh Thạch, tham số `battle_xp`, giá chia EXP, thời lượng hiệu ứng, trần túi | Đường cong EXP, cân bằng, mốc |
| P16 | Thư pet (`held_by_mail`), thư trang bị, kind `special_material`/`reroll`/`garden_*`, `expansion` kho pet | Sức chứa kho (gốc 30), dung hợp, vườn, có shop vườn hay không |
| P20 | Kind `blueprint` + `ref`, engine rơi, allowlist (5★/thần thú cấm rơi), hook `learn_blueprint` | Loài/công thức đích, tỉ lệ, học trùng, tắt học 30 vàng |
| P03 | Dữ liệu hiển thị (tên/mô tả/rarity/icon/ô/hạn hiệu ứng), lệnh sell/discard/mail | UI tích hợp cuối |
| P04 | Allowlist `quest`, mốc Tinh Thạch | Phần thưởng quest, danh sách mốc |
| P07 | Luật share theo người | Chia EXP party |
| P08 | Nhãn `binding`, bảng `mail` dùng lại cho đấu giá/giao dịch, ledger admin | Có mở giao dịch hay không; Tinh Thạch và item `bound` không bao giờ giao dịch |

---

## 14. Lỗ hổng đã rà soát

| # | Kịch bản | Chặn |
|---|---|---|
| L1 | Gửi lại `mail.claim` sau khi mất ack | Receipt `request_id` trả lại state đã commit; `claimed_at` dưới khóa |
| L2 | Hai tab cùng nhận một thư | `FOR UPDATE` trên dòng nhân vật + dòng thư; tab thứ hai thấy `claimed_at` ≠ NULL |
| L3 | Admin chạy lệnh hai lần | Khóa `admin:<grant-id>` |
| L4 | Admin gửi lúc người chơi online, bản cache live ghi đè | Thư không đụng blob (§10.1 B) |
| L5 | Tháo đồ khi túi đầy làm mất đồ | `deliverOrMail` trong cùng transaction, thư `must_deliver` không bị trần |
| L6 | Tách pet tạo bản sao | Pet ở lại state, thư chỉ giữ id; test bất biến "mỗi pet id xuất hiện đúng một lần" |
| L7 | Mua rẻ bán đắt | Validator `sell_price < giá mua thấp nhất` |
| L8 | Đổi vàng ⇄ Tinh Thạch | Không có lệnh; item Tinh Thạch `sell_price = 0` |
| L9 | Nhân vật phụ cày mốc rồi dồn | Tinh Thạch/item `bound` theo nhân vật, không chuyển |
| L10 | Tua giờ client cho EXP share | Đồng hồ server |
| L11 | Server sập khi hiệu ứng đang chạy | `last_seen_ms` chặn phần trừ oan ≤ 60 s |
| L12 | Dùng item sai điều kiện bị mất | Copy-on-success (đã có) + test cho mọi `effect.type` |
| L13 | Bảng rơi lỡ cấp 5★ | Validator + test |
| L14 | Item bị bỏ khỏi quầy shop | Người chơi vẫn giữ, vẫn dùng/bán |
| L15 | Save có id item không còn trong catalog | Giữ nguyên số lượng, hiển thị "vật phẩm cũ", không cho dùng, vẫn chiếm ô; không xóa |
| L16 | Thư hàng trăm cái làm chậm | Trần mềm + index `(character_id, claimed_at)` |

---

## 15. Tương thích save v1.0.0 / v1.1.0

- `Inventory map[string]int`: không đổi khóa, không đổi kiểu.
- Trường mới đều `omitempty`, thiếu ⇒ mặc định; `Apply` đang `DisallowUnknownFields` cho **intent**, không ảnh hưởng đọc state.
- `crystals` đã có từ trước ⇒ save cũ có `0`. Trước release P19a chạy **truy vấn chỉ đọc** đếm nhân vật `crystals ≠ 0` (kỳ vọng 0); nếu có, báo owner trước khi bật shop Tinh Thạch.
- Công thức đã học (`recipes`) giữ nguyên sau khi P20 tắt học 30 vàng.
- Test bắt buộc: nạp state tạo bởi code ở tag `v1.0.0` và `v1.1.0` (fixture sinh từ `git show <tag>` + `NewCharacter`, cộng một fixture "đã chơi" có pet, quest, battle history), round-trip qua Engine mới, so sánh không mất trường.
- Không có migration dữ liệu blob; migration 004 chỉ thêm bảng.

---

## 16. Câu hỏi còn mở (đã áp mặc định khi triển khai 2026-11-17; owner có thể đổi sau)

| # | Câu hỏi | Mặc định nếu owner không trả lời |
|---|---|---|
| O1 | Shop Tinh Thạch mở từ menu hay từ một NPC (ví dụ ở Vạn Sự Hội Sảnh)? | Menu |
| O2 | Trainer có được nhân EXP không? | Không |
| O3 | Có bán chia EXP bằng vàng (bản 30 phút) không, hay chỉ Tinh Thạch? | Có, ở Phòng thú cưng |
| O4 | Bản vẽ thần thú **4★**: chỉ shop Tinh Thạch/event/admin (như owner liệt kê), hay vẫn có thể rơi như bản vẽ 1★–4★ thường? | Không rơi |
| O5 | Các con số đề xuất (48/96 ô, chồng 99/999, trần thư 100, giá 25%, 600 phút) | Dùng tạm, P15 chỉnh |
| O6 | Tên tiếng Việt cho item cũ (hiện tên tiếng Anh trong catalog) | Mình đề xuất danh sách Hán-Việt ở P19a để owner duyệt |

---

## 17. Ghi chú triển khai 2026-11-17 (khác biệt so với thiết kế)

| Mục | Thiết kế | Bản triển khai | Lý do |
|---|---|---|---|
| O1–O6 | Câu hỏi mở | Áp mặc định: shop Tinh Thạch mở từ menu; trainer không nhân EXP; (đã đổi 26/11: chia EXP 30 phút chỉ bán bằng Tinh Thạch, không bán vàng); bản vẽ thần thú 4★ không rơi; các con số đề xuất; tên tiếng Việt: catalog đã có sẵn trong `i18n/vi.json`, không cần đặt lại | Owner duyệt plan, không trả lời O1–O6 |
| `mail.id` | `CHAR(32)` | `VARCHAR(64)` (id thư = `<id nhân vật>_mail_<n>` hoặc `grant_<grant id>`) | Id sinh trong engine theo bộ đếm nhân vật, không cần UUID |
| Thưởng quest khi túi đầy | P19a từ chối, P19b chuyển thư | Bản cuối: quest hoàn thành, phần dư vào thư `quest_overflow` (khóa `quest:<id>`) | Hai bước đi cùng một lượt phát hành |
| Lối vào Hòm thư / Tiệm Tinh Thạch | Menu | Trang Túi đồ (nút Hòm thư, Tiệm Tinh Thạch) + menu gốc (nút B); chấm đỏ trên nút Menu và Túi đồ khi có thư | Quạt Menu trên HUD chỉ có 4 icon đã vẽ; thêm icon cần art |
| Số dư Tinh Thạch | HUD | Hiện ở Túi đồ và Tiệm Tinh Thạch, không thêm vào HUD | Không đổi bố cục HUD đã chốt |
| Thông báo thư mới | `mail_unclaimed` trong state | Client đọc `GET /api/mail` khi vào game, khi mở hòm thư và khi có sự kiện `mail_new` | Không thêm truy vấn DB vào mọi gói state |
| Bảng rơi, mốc, event | Khung + nội dung đầu | Khung chạy được, **dữ liệu để trống** (`drops.json`, `milestones.json`, `events.json`) | Loài/tỉ lệ bản vẽ thuộc P20, hạt/sâu P16, cường hoá trang bị P14, mốc P04/P15 |
| Lệnh hệ thống | `effects.resume/pause` | `sys.effects_resume/pause`; transport chặn mọi op tiền tố `sys.` từ client | Không cho người chơi tự dừng đồng hồ |
| Trang bị trong thư | Instance P14 | `claimOne` từ chối thư có `equipment_ids` ("chưa mở") | P14 chưa có |
| Icon 5 item mới | — | Chưa có (`check_items.py` cảnh báo) | Nợ art |
