# Căn Mạch Linh Viên (vườn ngầm)

Vườn trồng Linh Thảo riêng của mỗi nhân vật: 60 loại cây, 10 kiểu chậu (5 hạng), 10 tầng chia 3 vùng độ sâu, sâu bọ, biến dị và sách sưu tập. Quyết định thiết kế ở [DECISIONS.md](DECISIONS.md); kế hoạch cải thiện ở [PLAN-v2.md](PLAN-v2.md); đề bài art vòng 2 cho Codex ở [ART-BRIEF-v2.md](ART-BRIEF-v2.md).

## Chơi

- **Vào:** đứng kề giếng ở Điền Trang Lục Dã (ô 21,5) rồi bấm Chọn (hoặc chạm vào giếng), hoặc mở Menu → **Linh Viên** ở bất kỳ đâu ngoài trận đấu. Cần đã có linh thú.
- **Ra:** nút **Lên mặt đất** (hoặc Esc) → luôn về Quảng Trường Thạch Trụ (15,6). Đăng nhập lại khi đang trong vườn cũng về đó.
- **Chạm một ô** làm việc hiển nhiên: có sâu (bong bóng đỏ) → bắt sâu; chín (bong bóng vàng) → thu hoạch; khát (bong bóng giọt nước) → tưới; chậu trống → gieo hạt vừa dùng (chưa có thì mở Túi hạt). Chạm ô đang lớn chỉ hiện bảng thông tin (tiến độ, thời gian còn lại, nâng/đổi chậu).
- **Chăm vườn** (một chạm, mọi tầng): đã **tắt** (G14, `tend_enabled=false`). Người chơi chăm tay từng chậu; chăm tự động sẽ do pet trợ thủ theo tầng làm, tốn Tinh Thạch theo giờ.
- Cây chín từ 1 giờ trở lên chỉ cần tưới lúc gieo. Sâu không làm cây ngừng lớn, nhưng thu khi còn sâu thì mất 30% sản lượng.
- Ở ngoài vườn, nút Menu có chấm đỏ và nút Linh Viên hiện số chậu cần chăm.
- **Đơn hàng:** mỗi ngày 3 đơn (làm mới 0 giờ giờ VN), giao nông sản để nhận EXP vườn + ít vàng. Kho "Bán phần dư" tự chừa hàng cho đơn.
- **Túi hạt:** mua và gieo hạt; hạt mở theo cấp vườn. **Kho:** bán nông sản và vật phẩm sâu rơi (có nút Bán hết kho). **Sách:** 60 cây, cây chưa thu hiện bóng đen. **Mở tầng:** cần cấp vườn + vàng; tầng 10 là cổng phong ấn.
- Kéo/cuộn chuột để xem các tầng; mũi tên ▲▼ (hoặc phím ↑↓/W S) nhảy tầng.

## Mã nguồn

| Phần | File |
|---|---|
| Dữ liệu (sinh, không sửa tay) | `data/garden/{crops,pots,garden}.json` ← `tools/garden/garden_balance.py` |
| Server: catalog + kiểm dữ liệu | `apps/game-server/internal/content/garden.go` |
| Server: luật chơi + lệnh `garden.*` | `apps/game-server/internal/character/garden.go`, bảng đơn `garden_orders.go` (+ chặn đi lại trong `apply.go`, đưa ra Quảng Trường khi nạp trong `world_methods.go`) |
| Giao thức | `packages/protocol-ts/src/{intents,schema}.ts` |
| Client: luật hiển thị (khớp server) | `apps/client/src/garden/model.ts` |
| Client: cảnh canvas | `apps/client/src/garden/scene.ts`, ảnh `src/garden/art.ts` |
| Client: màn + bảng | `apps/client/src/ui/Garden.tsx`, CSS cuối `src/ui/style.css` |
| Lối vào | Menu: `src/ui/Hud.tsx` (`menu-garden`); giếng: `src/game/world.ts` (`enterGarden`, `gardenWell`) |
| Art runtime | `apps/client/public/hd2d/garden/*.png` ← `tools/garden/install_garden_art.py` (chép art đã duyệt từ `art/src/hd2d/garden-{a,b,c,d}` + tạo `crop-thumbs.png`; lô vòng 2 `garden-e` nếu có → ghi thêm `src/garden/art-v2.gen.ts`) |

Lệnh: `garden.enter {source: well|menu}`, `garden.leave`, `garden.buy_seed`, `garden.plant`, `garden.water`, `garden.harvest`, `garden.clear_pest`, `garden.sell`, `garden.upgrade_pot`, `garden.set_pot`, `garden.unlock_tier`, `garden.tend {crop_id?}`, `garden.orders`, `garden.deliver {slot}`. Ô dùng `tier`/`slot` 1-based. Sự kiện của `garden.tend` gắn `actor_id: "cell:<i>"` (0-based) để client chạy hiệu ứng đúng chậu.

## Chạy và kiểm

```sh
# Đổi số cân bằng: sửa khối THAM SỐ rồi sinh lại data (in bảng kiểm + mô phỏng)
python3 tools/garden/garden_balance.py
# Art mới được duyệt: chép lại vào client (cần Pillow)
python3 tools/garden/install_garden_art.py

# Test
cd apps/game-server && go test ./internal/character/ ./internal/content/ -run Garden
cd apps/client && npx vitest run tests/unit/garden.test.ts
cd apps/client && npx playwright test tests/e2e/garden.spec.ts   # devserver chạy với GAME_GARDEN_TIME_SCALE=12
sh tools/check.sh                                               # gồm kiểm data/garden và art vườn

# Chơi thử nhanh trên máy: cây chín nhanh gấp N lần (chỉ devserver, không có ở server thật)
cd apps/game-server && GAME_ADDR=127.0.0.1:8090 GAME_DATA_DIR=../../data GAME_GARDEN_TIME_SCALE=12 go run ./cmd/devserver
```

## Còn lại

- Công dụng nông sản cho linh thú, hạt rơi từ quái, thăm vườn bạn bè: chưa làm (PLAN-v2 giai đoạn 3).
- Art vòng 2 (`garden-e`) đã cài đủ 12/12. Kit khung UI (`garden-f`) đã cài 14/15, áp bằng `src/garden/skin.ts`; còn chờ Codex vẽ lại `gd-ui-btn-primary` (cài xong là tự dùng, không cần sửa code).
- Số cân bằng là bản nháp, xem mục "Cân bằng" trong DECISIONS.md.
