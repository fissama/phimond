# P19 — Kế hoạch triển khai

Ngày: 2026-11-17. Trạng thái: **ĐÃ DUYỆT VÀ TRIỂN KHAI 2026-11-17** (commit `ff9e87858` P19a, `2a831018f` P19b, `73a7219fe` P19c, `2f9b57ce9` P19d, `0ece4fea4` gofmt; chưa push). Kết quả kiểm thử và việc còn lại: [`P19-handoff-20261117-implement.md`](P19-handoff-20261117-implement.md). Thiết kế: [`P19-design.md`](P19-design.md). Review: [`P19-review.md`](P19-review.md).

Nguyên tắc chung cho mọi bước:
- Không đổi định dạng `Inventory map[string]int`; trường mới `omitempty`.
- Không sửa migration 001–003; migration mới chỉ thêm bảng.
- Server là nguồn sự thật; client chỉ hiển thị.
- Mỗi bước kết thúc bằng nghi thức phase của `AGENTS.md` (build, `go test -race`, `npm run check`, e2e, self-review, handoff). **Chỉ push `main` khi owner ra lệnh**; mỗi push đổi `apps/`, `data/`, `migrations/` sẽ ra bản mới và ngắt người chơi.
- Commit nhỏ, conventional (`feat(p19a): ...`, `test(p19a): ...`).

Thứ tự: **P19a → P19b → P19c → P19d**. P19a/P19b/P19c mỗi bước một bản phát hành (1.2.0, 1.3.0, 1.4.0 nếu theo quy tắc `feat` tăng minor). P19d chủ yếu là hook và tài liệu, có thể đi cùng P14/P16.

---

## P19a — Catalog v2, túi theo ô, quầy NPC, bán/bỏ, Tinh Thạch (số dư)

**Mục tiêu:** người chơi thấy tên/mô tả/độ hiếm, số ô túi; mỗi NPC bán đúng quầy; bán/bỏ được; số dư Tinh Thạch hiện trong HUD/menu (chưa có nguồn).

| Loại | File |
|---|---|
| Dữ liệu | `data/items/items.json` (thêm trường v2 cho 5 item, giữ trường cũ); `data/shops/shops.json` (mới); `data/balance/rules.json` (`bag_slots_base`, `bag_slots_max`, `sell_ratio`) |
| Server | `internal/content` (struct item v2 + mặc định theo kind, nạp shops, **validator**: id duy nhất, `sources` hợp lệ, `sell_price < giá mua`, quầy trỏ đúng NPC có role `shop`); `internal/inventory` (mới có code: `SlotsUsed`, `CanAdd`, `Add`, `Remove`, kiểm stack); `internal/character/apply.go` (`shop.buy` theo quầy NPC + kiểm ô; `item.sell`, `item.discard`; `quest.claim` kiểm ô — phần dư tạm **từ chối** claim ở P19a, chuyển sang thư ở P19b); `character.go` (`BagSlots`); `Snapshot` (thêm `bag_slots_used/max`, `crystals`) |
| Client | `apps/client/src/ui/Overlays.tsx` (túi: ô dùng/ô tối đa, tên/mô tả/rarity, nút bán/bỏ có xác nhận; shop đọc quầy theo NPC); `skin.ts` (khung rarity, icon); HUD/menu hiển thị Tinh Thạch |
| Giao thức | `packages/protocol(-ts)`: op `item.sell`, `item.discard`; intent thêm `npc_id` cho `shop.buy` (tương thích: thiếu `npc_id` ⇒ lấy NPC shop gần nhất như hiện tại) |
| Tool | `tools/p19/check_items.py` (kiểm thêm phần server không biết: icon có trong manifest client, tên/mô tả tiếng Việt đủ; gọi trong `tools/check.sh`) |
| Migration | Không |

**Test**
- Unit: mặc định v2 từ item v1; `SlotsUsed` với `n > stack_limit`; mua khi đủ/thiếu ô; bán item `bound` bị từ chối; bỏ đồ quest bị từ chối; lệnh bị từ chối không đổi state/RNG.
- Validator: catalog lỗi (`sell_price ≥ giá mua`, quầy trỏ item không có `shop`) làm server không khởi động.
- **Save cũ:** fixture `testdata/save_v1.0.0.json`, `save_v1.1.0.json` (sinh từ `NewCharacter` ở từng tag + một nhân vật đã chơi có pet/quest/history), nạp → `Apply("character.get")` → so sánh mọi trường cũ không đổi; inventory 500 thuốc dùng 6 ô.
- e2e: mua ở Bìa Rừng chỉ thấy seal/thuốc; bán 1 thuốc; túi hiển thị ô.

**Xong khi:** mọi lệnh xanh; e2e mua/bán/bỏ; chạy server local với save thật dạng v1.1.0 không lỗi; truy vấn chỉ đọc `crystals ≠ 0` trên prod = 0 (owner hoặc agent chạy, không in credentials).

**Rủi ro:** client cũ đang mở lúc release gửi `shop.buy` không có `npc_id` (đã có đường tương thích); icon cho item mới chưa vẽ (dùng fallback rõ, ghi nợ art).

---

## P19b — Hòm thư hệ thống, admin CLI, event, mốc

**Mục tiêu:** có hòm thư trong menu; quest/admin/event/mốc gửi thư; nhận đúng một lần.

| Loại | File |
|---|---|
| Migration | `migrations/004_mail.sql` (bảng `mail`, `admin_grants`) |
| Server | `internal/mail` (mới: `Create`, `Grant`, `List`, `Claim`, gộp thư overflow, trần mềm); `internal/persistence/store.go` (mở rộng `Mutate`: hàm trả thêm `MailOps` — insert/khóa/cập nhật dòng `mail` trong cùng transaction; `HasReceipt` giữ nguyên); `devstore` (bản bộ nhớ tương ứng cho test); `character/apply.go` (`mail.claim`, `mail.claim_all`; `quest.claim` dư ô ⇒ thư `quest_overflow`); `transport` (`mail.list` đọc ngoài `Mutate`; `mail_unclaimed` trong state; gửi thư event khi mở phiên); `data/events/events.json`, `data/milestones/milestones.json` (rỗng hoặc 1 mục test) |
| CLI | `apps/game-server/cmd/admin/main.go` (`grant`, `grant --file`, `mail list`; mặc định chạy thử, `--apply` mới ghi; trần mỗi lệnh; `--reason` bắt buộc) + README cách chạy trên homelab (không chứa credentials) |
| Client | Menu "Hòm thư": danh sách, chi tiết đính kèm, nút Nhận / Nhận tất cả, thông báo thiếu ô; chấm đỏ khi `mail_unclaimed > 0` |
| Giao thức | `mail.list`, `mail.claim`, `mail.claim_all` |

**Test**
- Nhận thư → retry cùng `request_id` → state y hệt, item không nhân đôi.
- Mất ack sau commit (giả lập lỗi sau `tx.Commit`) → client gửi lại → không nhân.
- Hai `mail.claim` song song khác `request_id` cùng thư → đúng một thành công.
- Admin `grant` cùng `grant-id` chạy 2 lần → 1 thư; chạy thử không ghi gì.
- Admin gửi trong lúc nhân vật đang có move chờ checkpoint → sau checkpoint state không mất move, thư vẫn còn (chứng minh không đụng blob).
- Event: mở phiên 2 lần trong cửa sổ → 1 thư; ngoài cửa sổ → 0.
- Trần mềm: 100 thư → overflow mới bị bỏ có event báo; thư `must_deliver` vẫn tạo.
- Nhận thiếu ô → từ chối, không đổi gì, thông điệp có số ô cần.
- Fixture save v1.0.0/v1.1.0 vẫn nạp (state không đổi định dạng).
- `fault_mysql` (nếu môi trường có MySQL thật): ngắt kết nối giữa transaction nhận thư.

**Xong khi:** e2e: hoàn thành quest khi túi đầy → nhận thư → relog → thư đã nhận vẫn đúng; CLI chạy thử và chạy thật trên DB test (`phimond_reconstruction`, nhân vật test `p00_*`), không gửi đồ cho người chơi thật trong lúc kiểm thử (R05).

**Rủi ro:** thay đổi `Store.Mutate` là đường nóng của mọi lệnh ⇒ đo lại metrics `db_*` trước/sau; migration 004 chạy lúc boot trên prod (chỉ CREATE TABLE, nhanh); thứ tự release: server có migration phải lên trước client có menu thư (cùng image nên tự nhiên đúng).

---

## P19c — Bảng rơi, hiệu ứng thời gian (chia EXP, nhân EXP), shop Tinh Thạch

**Mục tiêu:** quái có thể rơi đồ theo bảng; người chơi dùng chia EXP / nhân EXP theo thời gian online; mua ở shop Tinh Thạch.

| Loại | File |
|---|---|
| Dữ liệu | `data/drops/drops.json` (khung + bảng bản vẽ 1★ với `chance_ppm = 0` tới khi P20 chốt; một bảng test chỉ bật trong test); item mới `exp_share_30`, `exp_share_120`, `exp_boost_x2_60`, `exp_boost_x3_60`, `bag_slots_8`; quầy `crystal` trong `shops.json` |
| Server | `internal/content` (nạp + validator bảng rơi: chặn 5★/thần thú/Tinh Thạch/kind cấm; mọi item có `drop`); `internal/economy` (mới có code: `RollDrops`, sổ `currency` có `reason`); `character/battle_action.go` (gọi `RollDrops` ở nhánh `win/capture`, đưa qua `deliverOrMail`; EXP theo §12.3 thiết kế); `character/effects.go` (mới: `TimedEffect`, dùng item, `resume/pause`, tính hết giờ lười, `last_seen_ms`); `transport/live.go` + `server.go` (gửi `effects.resume` khi mở phiên, `effects.pause` khi đóng/AFK/đổi nhân vật, request id `sys:*`); `apply.go` (`shop.buy` với `currency: crystals`) |
| Client | Shop Tinh Thạch (menu); biểu tượng hiệu ứng đang chạy + thời gian còn lại (theo server, client chỉ đếm hiển thị); thông báo rơi đồ trong chat hệ thống (không trong màn hình trận) |
| Tool | `tools/p19/economy_report.py` (đọc `audit_events`, tổng nguồn/tiêu vàng và Tinh Thạch theo ngày/lý do) |
| Migration | Không |

**Test**
- Drop: cùng seed → cùng kết quả; gửi lại lượt cuối → không quay lại; thua/chạy/hòa/đấu trường → không rơi; quái bị bắt không quay; túi đầy → gộp vào thư overflow.
- Validator: thêm bản vẽ 5★ hoặc thần thú vào bảng rơi → server từ chối khởi động; thêm Tinh Thạch vào bảng → từ chối.
- Effect: dùng 2 lần cộng dồn tới trần, vượt trần bị từ chối không mất item; x2 + x3 cùng lúc → chỉ x3 trừ giờ, x2 đứng yên; pause/resume theo phiên; server "sập" (không pause) → resume chỉ trừ tới `last_seen_ms + 60 s`; hết giờ giữa trận → trận đó vẫn tính.
- EXP: share bật → 3 pet nhận `base × m`; pet đầu max cấp vẫn kéo; pet dự bị HP 0 vẫn nhận; pet retired/chờ thư không nhận; không có item → không chia; trainer không nhân (theo O2).
- Shop Tinh Thạch: thiếu Tinh Thạch → từ chối; item mua bằng Tinh Thạch `bound`, không bán được.
- Save cũ vẫn nạp (không có `effects`).

**Xong khi:** playtest: bật chia EXP ở Rừng Sâu, kéo pet Lv1 lên, relog giữa chừng → thời gian còn lại đúng; report kinh tế chạy được trên DB test.

**Rủi ro:** pacing nhảy cấp (thiết kế §12.5) ⇒ chỉ bật bán chia EXP/nhân EXP trên prod khi owner duyệt sau playtest; bản vẽ để tỉ lệ 0 nên không ảnh hưởng kinh tế tới P20.

---

## P19d — Hook cho P14/P16/P20, review cuối phase

**Mục tiêu:** các phase sau dùng chung luật nhận/thư mà không tự viết lại.

| Loại | File |
|---|---|
| Server | `internal/inventory.DeliverOrMail(c, delivery, kind, key)` (đã dùng nội bộ từ P19b/c) được tài liệu hóa làm API cho P14 (tháo đồ) và P16 (tách pet); `pet.Pet.HeldByMail` + mọi chỗ lọc pet dùng được (`findPet`, party, dung hợp, thả) bỏ qua pet đang chờ thư; kind `blueprint` + `use.effect = learn_blueprint` **tắt** (trả lỗi "chưa mở") tới P20; kind `expansion` cho kho pet trả lỗi tới khi P16 có kho |
| Test | Bất biến "mỗi pet id xuất hiện đúng một lần trong state và trong bảng `pets`" sau chuỗi tách giả lập + kho đầy + nhận thư; tháo đồ giả lập (instance giả) túi đầy → thư `equipment_return` |
| Tài liệu | `P19-review.md` (review cuối), `P19-closure.md`, handoff theo `AGENTS.md`, cập nhật master spec/PROJECT_PROGRESS |

**Xong khi:** exit gate master spec §P19: nhận → xem → dùng/tiêu/lưu lại qua relog; retry không nhân item; nguồn cấm bị chặn; contract EXP share được P02/P15 đọc và không còn câu hỏi chặn; liên kết P14/P20 đúng.

---

## Rủi ro chung và giảm thiểu

| Rủi ro | Giảm thiểu |
|---|---|
| Release ngắt người chơi | Gom thay đổi theo bước; chỉ push khi owner ra lệnh; báo trước giờ phát hành |
| Hỏng save người chơi thật | Không đổi định dạng; fixture v1.0.0/v1.1.0 trong CI; sao lưu MySQL trước release có migration (nợ N13 nhắc việc sao lưu) |
| `Mutate` chậm hơn do thư | Chỉ truy vấn bảng `mail` khi lệnh cần; đo metrics `db_*` |
| Lạm phát EXP | Bán chia EXP/nhân EXP sau playtest; P15 chỉnh đường cong |
| Lạm phát vàng từ vườn (P16) | Sổ nguồn/tiêu từ P19c để thấy sớm |
| Tinh Thạch phát quá tay | CLI có trần mỗi lệnh, chạy thử mặc định, ledger `admin_grants` |
| Go 1.24 trong môi trường cloud | Theo P01 handoff: `GOTOOLCHAIN=local`, không commit go.mod sửa tạm |
