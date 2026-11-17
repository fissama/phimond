# P19 — Hệ thống vật phẩm và hòm thư: scope

Ngày tạo: 2026-11-05 (bản nháp). Cập nhật: 2026-11-17. Trạng thái: **ĐÃ DUYỆT 2026-11-17** (owner duyệt design + implement plan). **P19a–P19d đã triển khai 2026-11-17** trên `main` local (chưa push, chưa phát hành). Xem [`P19-handoff-20261117-implement.md`](P19-handoff-20261117-implement.md).

Nguồn yêu cầu: `PHIMOND_MASTER_SPEC.md` §P19 (R01–R06, R03a, R03b) và quyết định D29–D35 (2026-11-17).

Tài liệu đi kèm:
- [`P19-design.md`](P19-design.md): catalog, schema v2, túi, nguồn/tiêu, bảng rơi, kinh tế vàng/Tinh Thạch, hòm thư, admin/event/mốc, contract EXP share, lỗ hổng, save cũ.
- [`P19-implement-plan.md`](P19-implement-plan.md): bước P19a–P19d, file, migration, test, tiêu chí xong, rủi ro, thứ tự release.
- [`P19-review.md`](P19-review.md): review gameplay R06 (đầu phase đã làm từ code; giữa/cuối phase làm khi có bản chơi được).

## 1. Hiện trạng trong repo (đã đối chiếu 2026-11-17)

| Hạng mục | Hiện có | Thiếu so với P19 |
|---|---|---|
| Catalog | `data/items/items.json`: 5 item (`capture_seal`, `potion`, `ether`, `synthesis_soul`, `blessing_leaf`), tên tiếng Anh. `data/p10/items.json` chỉ là hồ sơ authoring | Tên/mô tả Việt, rarity, icon, stack, binding, bán/bỏ, allowlist nguồn, kind mới |
| Túi | `Inventory map[string]int` trong `characters.state`, không giới hạn | Sức chứa theo ô |
| Tiền | `gold`; trường `crystals` có nhưng chưa dùng | Tinh Thạch (D29) |
| Nguồn nhận | Shop (mọi NPC bán mọi thứ), quest, khởi đầu; quái chỉ cho EXP + vàng | Quầy theo NPC, bảng rơi, event, admin, mốc, shop Tinh Thạch |
| Nguồn tiêu | `item.use`, dùng trong trận, seal, dung hợp, học kỹ năng/công thức bằng vàng | Bán/bỏ, chia/nhân EXP, mở rộng |
| Hòm thư | `internal/mail` chỉ README | Toàn bộ |

## 2. Quyết định đã chốt (owner, 2026-11-17)

| Câu hỏi cũ §3 | Quyết định |
|---|---|
| 1. Capacity túi | Theo ô, mỗi ô một chồng (D32). Số đề xuất: 48 ô, tối đa 96; chồng 99/999 |
| 2. Binding/trade | Gắn nhãn theo loại, thận trọng (D32): đồ quest, quà event/admin, mọi thứ có nguồn Tinh Thạch, bản vẽ 5★/thần thú, chia/nhân EXP khóa vĩnh viễn; còn lại "giao dịch được khi P08 mở" |
| 3. Hạn lưu thư | Không hết hạn, trần mềm 100 thư chưa nhận; thư trả pet/đồ/quà luôn nhận (D32) |
| 4. EXP share | Tiêu hao theo thời gian online; cả 3 pet nhận 100%; không giới hạn chênh cấp; có thêm nhân 2/nhân 3 EXP không cộng dồn (D33) |
| 5. Admin grant | CLI tối thiểu trên server (D34) |
| 6. Drop | EXP + vàng + bản vẽ 1★–4★ + hạt/sâu vườn + đồ cường hoá trang bị 4★/5★ ở phòng bí mật; thuốc/seal/nguyên liệu chỉ mua (D31) |
| Thêm: ranh giới | Mở rộng sang tiền tệ: **Tinh Thạch** kiếm trong game, không nạp tiền thật, chỉ event/admin/mốc (D29); shop Tinh Thạch có cả bản vẽ 5★ (D30, sửa D23). Không mở rộng sang trang bị (P14) |
| Thêm: chủ sở hữu | Hòm thư, Tinh Thạch, trang trại theo **nhân vật** (D32) |
| Thêm: shop vàng | Mỗi NPC một quầy; healer miễn phí; học công thức 30 vàng giữ tới P20 (D35) |

## 3. Phạm vi

**P19a — Catalog v2, túi theo ô, quầy NPC, bán/bỏ, số dư Tinh Thạch.**
**P19b — Hòm thư (migration 004), CLI admin, event, mốc.**
**P19c — Bảng rơi, chia EXP và nhân EXP theo giờ online, shop Tinh Thạch, sổ nguồn/tiêu.**
**P19d — Hook cho P14 (tháo đồ), P16 (pet chờ thư), P20 (bản vẽ); review cuối, closure.**

Chi tiết từng bước: `P19-implement-plan.md`.

**Ngoài scope P19:** trang bị thật (P14); nội dung và tỉ lệ bản vẽ, tắt học 30 vàng (P20); sức chứa kho pet và vườn (P16); đường cong EXP, giá cuối (P15); giao dịch/đấu giá/thư giữa người chơi (P08); tiền thật, crafting, housing, auto farm offline.

## 4. Câu hỏi còn mở (không chặn P19a)

Xem `P19-design.md` §16: chỗ mở shop Tinh Thạch (menu hay NPC), trainer có nhân EXP không, có bán chia EXP bằng vàng không, bản vẽ thần thú 4★ có rơi không, các con số đề xuất, tên tiếng Việt cho item cũ.

## 5. Rủi ro chính

- Save người chơi thật: không đổi định dạng `Inventory`; trường mới `omitempty`; test nạp save v1.0.0/v1.1.0.
- Nhân đôi/mất đồ ở thư, rơi đồ, tháo đồ, tách pet: mọi đường nhận qua một transaction + khóa idempotency; pet/trang bị không copy vào thư.
- Admin gửi khi người chơi online: thư nằm ở bảng riêng, không ghi vào blob nhân vật (tránh bị bản cache phiên live ghi đè).
- Pacing: EXP share 100% không giới hạn chênh cấp có thể làm pet Lv1 lên ~Lv20 sau một trận ở map cao; chỉ bật bán trên prod sau playtest, P15 chỉnh.
- Kinh tế: vườn ngầm (P16) là nguồn vàng không trần theo ngày; P19c thêm sổ nguồn/tiêu để đo.

## 6. Thứ tự

P19a → P19b → P19c → P19d; mỗi bước commit nhỏ; mỗi bước có thay đổi `apps/`, `data/`, `migrations/` là một bản phát hành (từ 1.2.0), **chỉ push khi owner ra lệnh**.
