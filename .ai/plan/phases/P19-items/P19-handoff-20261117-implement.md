# P19 — Handoff triển khai 2026-11-17

Phase: P19 — Vật phẩm, Tinh Thạch, hòm thư, EXP share (P19a–d).

## Implemented
- **P19a:** catalog v2 (rarity, stack, binding, sell_price, allowlist nguồn, use/effect; mặc định theo kind, file cũ vẫn nạp); validator; túi theo ô (48 mặc định, tối đa 96) trên `Inventory map[string]int` không đổi định dạng; quầy riêng mỗi NPC (`data/shops/shops.json`); `item.sell`, `item.discard`; sổ nguồn/tiêu (`ledger`) trong mọi sự kiện tiền; `tools/p19/check_items.py`.
- **P19b:** migration `004_mail.sql` (bảng `mail`, `admin_grants`, chỉ thêm bảng); `Store.MutateMail` ghi thư cùng transaction với state + receipt; `mail.claim`, `mail.claim_all` (nhận trọn thư); thưởng quest dư vào thư; `GET /api/mail`; quà event khi mở phiên (một lần); mốc Tinh Thạch (khung, danh sách trống); `cmd/admin` (`phimond-admin`) và binary trong image server; trang Hòm thư.
- **P19c:** bảng rơi (khung, dữ liệu trống), validator chặn 5★/thần thú/thuốc/seal/Tinh Thạch; chia EXP (2 dự bị nhận 100%) và nhân 2/3 EXP (không cộng dồn) theo giờ online (`sys.effects_resume/pause` khi mở/đóng phiên, chặn từ client); quầy Tinh Thạch; 5 item mới (Bùa Đồng Tâm 30'/120', Song Tinh Đan, Tam Tinh Đan, Túi Càn Khôn); `tools/p19/economy_report.py`.
- **P19d:** `holdPetsInMail` cho P16 (pet bố mẹ chờ thư, không dùng được tới khi nhận); lối vào Hòm thư/Tiệm Tinh Thạch từ Túi đồ, chấm báo thư.

## Files changed
71 file, +4530/−100 (xem `git diff 165a85500..0ece4fea4 --stat`). Chính: `apps/game-server/internal/{content,inventory,mail,character,persistence,transport,devstore,pet}`, `cmd/admin`, `Dockerfile`, `migrations/004_mail.sql`, `data/{items,shops,drops,events,milestones,balance}`, `packages/protocol-ts`, `apps/client/src/{ui,game,net,state}`, `apps/client/public/i18n/vi.json` + `art/runtime-src/i18n/vi.json`, `tools/p19`, `tools/check.sh`.

## Architecture decisions
- Thư ở bảng riêng, không trong blob nhân vật: admin/event chỉ INSERT, không bị bản cache phiên live ghi đè. Pet/trang bị trả về không copy vào thư (pet giữ cờ `held_by_mail`).
- Mọi thao tác thư của lệnh người chơi được đệm và ghi trước receipt trong cùng commit; lệnh bị từ chối không để lại thư.
- Khóa `source_key` duy nhất theo nhân vật (`admin:<grant>`, `event:<id>`, `quest:<id>`, `milestone:<id>`).
- Tinh Thạch = trường `crystals` có sẵn; item có nguồn shop Tinh Thạch bắt buộc khóa và không bán lấy vàng.
- Khác biệt với thiết kế: `P19-design.md` §17.

## Tests
- `go test -race ./...`: toàn bộ PASS (cmd/admin, character, content, persistence, transport, world).
- `MYSQL_TEST=1` trên MariaDB 10.11 cục bộ: PASS các test MySQL (gồm `TestMySQLMailExactlyOnce` mới); **`TestMySQLWireRecovery` FAIL — lỗi có sẵn, cũng fail trên mã v1.1.0** (nợ N13).
- `npm run check` (client): typecheck + 27 unit + build PASS.
- `tools/p19/check_items.py`: 0 lỗi, 5 cảnh báo thiếu icon.
- Smoke server thật + MariaDB: đăng ký → tạo nhân vật → CLI gửi quà → `GET /api/mail` → nhận thư → retry cùng request_id (không nhân) → nhận lại (bị từ chối) → mua ở quầy Tinh Thạch → dùng chia EXP → ngắt kết nối → đồng hồ dừng trong DB.
- **Chưa chạy:** `npm run e2e` (môi trường không tải được trình duyệt Playwright), test thiết bị thật, test trên MySQL 8/Aiven.

## Known issues
- 5 item mới chưa có icon (ô trống); cần GPT vẽ theo bộ icon Batch 09.
- Bảng rơi, mốc, event đang trống: quái vẫn chỉ cho EXP + vàng cho tới khi P20/P16/P14/P04/P15 thêm nội dung.
- EXP share 100% không giới hạn chênh cấp: pet Lv1 có thể lên ~Lv20 sau một trận ở map cao (thiết kế §12.5). Map hiện có chỉ Lv1–10 nên chưa thấy rõ; P15 phải xử lý đường cong trước khi mở map cao.
- Lệnh cũ `world.move` không qua hòm thư (không cần).
- `go.mod` khai báo Go 1.25; môi trường build của agent dùng Go 1.24 với `replace` tạm (không commit).

## Trước khi phát hành (owner quyết)
1. Chạy `cd apps/client && npm run e2e` và `sh tools/check.sh` trên máy owner.
2. Truy vấn chỉ đọc trên prod: `SELECT COUNT(*) FROM characters WHERE JSON_EXTRACT(state,'$.crystals') <> 0;` (kỳ vọng 0).
3. Sao lưu MySQL (migration 004 chạy qua `deploy/phimond/jobs/migrate-job.yaml` ở repo infra khi bump image).
4. Push `main` (ra bản minor mới vì có `feat`); người chơi bị ngắt một lần khi rollout.
5. Sau phát hành: thử `phimond-admin grant` (chạy thử) trong pod server với tài khoản `p00_*`.

## Bước tiếp theo đề xuất
- Owner chơi thử 20 phút: túi, quầy từng NPC, bán/bỏ, hòm thư, Tiệm Tinh Thạch, chia EXP (dùng CLI tặng Tinh Thạch cho tài khoản test).
- Đặt vẽ 5 icon; chốt danh sách mốc Tinh Thạch (P04/P15) và quà event đầu tiên.
- Review cuối phase + `P19-closure.md` sau playtest.
