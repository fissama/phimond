# P19 — Báo cáo test "người chơi khó tính" (2026-11-22)

Phạm vi: kiểm tra đối kháng toàn bộ hệ thống vật phẩm (túi theo ô, tiệm theo NPC, bán/bỏ, Tinh Thạch, hòm thư, chia/nhân EXP, thú trong thư).
Môi trường: MariaDB 10.11 cục bộ + server Go + Playwright (Chrome). Chưa chạy trên MySQL 8/Aiven, chưa chạy `npm run e2e` thật, chưa thử thiết bị thật.

## Lỗi thật tìm được và đã sửa
1. Nhân EXP: hết x3 giữa chừng, trận đầu sau đó mất x2 đang chờ → thêm bước bàn giao trong `battleExpBonus`.
2. Thư chứa vật phẩm đã bị gỡ khỏi catalog làm kẹt `claim_all` và không bao giờ đóng → `claimOne` kiểm tra trước, bỏ món lạ (sự kiện `item_lost`), thư vẫn đóng.
3. `claim_all` giờ **bỏ qua** thư lỗi và nhận tiếp (báo "Còn N thư chưa nhận được"); chỉ dừng khi lỗi nghiêm trọng. (Đổi ngữ nghĩa so với P19-design §10.)
4. `Capacity()` không chặn trần khi `BagSlots` hỏng → kẹp theo `BagSlotsMax`.
5. Thông báo từ chối bằng tiếng Anh ở vài lệnh vật phẩm → Việt hóa.
6. Giao diện điện thoại 390px: túi/thư/tiệm bị cắt nút, chữ bị ép một từ/dòng → hàng vật phẩm cho xuống dòng ở ≤520px.
7. Đính chính: `TestMySQLWireRecovery` hỏng là do P19 (tiệm theo NPC), KHÔNG phải lỗi có sẵn như ghi trước đó (N13). Đã sửa test.

## Đã kiểm chứng
- 15 test Go đối kháng (-race) và 6 test đồng thời/exactly-once trên MariaDB + WebSocket (-count=4 -race): không nhân đôi/mất đồ, replay request_id đúng, tranh chấp vàng/Tinh Thạch đúng, payload độc hại không đổi state.
- UI: nhận quà đủ 10 vật phẩm, không lộ tên Anh; từ chối đều bằng tiếng Việt; túi đầy báo "Túi đầy: cần thêm N ô trống"; bấm Mua 5 ×30 lần: vàng trừ đúng giá; 390×844 không còn tràn ngang.

## Còn lại / cần chủ dự án quyết
- Công cụ cũ chưa có `npc_id`/`terms`: tools/smoke.mjs, latency.mjs, load_gameplay.mjs, e2e_full.
- Còn thiếu icon 5 vật phẩm; Bùa Đồng Tâm giá 300 vàng cần xác nhận; UX "Bỏ hết cả chồng".
- Trước khi push: backup MySQL, truy vấn prod `crystals<>0`, `sh tools/check.sh`. Chưa push.
