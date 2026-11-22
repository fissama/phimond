# Kế hoạch triển khai Căn Mạch Linh Viên vào Phimond v1.1.2

Ngày 2026-11-20. Thay mục "Lối vào" của prompt 30 (B2) bằng luồng vào/ra dưới đây; các chặng B1–B4 của prompt 30 giữ nguyên, chỉ thêm các yêu cầu trong tài liệu này.

## 1. Luồng người chơi (yêu cầu của chủ dự án)

| Hành động | Kết quả |
|---|---|
| Ở Điền Trang Lục Dã, đi tới Giếng Linh Mạch và bấm Chọn | Chuyển cảnh rễ khép → vào Căn Mạch Linh Viên |
| Bấm Menu → nút mới "Linh Viên" (ở bất kỳ map nào, ngoài trận đấu) | Vào thẳng Căn Mạch Linh Viên, không cần đi bộ tới Điền Trang |
| Trong vườn bấm Trở về (nút B / nút "Lên mặt đất") | Ra **Quảng Trường Thành Phố** (`city_square`, ô xuất hiện mặc định 15,6, quay mặt xuống), dù đã vào từ đâu |

Mặc định do Claude chọn (chủ dự án đổi được, ghi `docs/garden/DECISIONS.md`):
- **D-G1:** Nút Menu "Linh Viên" dùng được ở mọi map trừ khi đang đánh, đang ở màn kết quả trận, hoặc đang ở map không cho dịch chuyển (nếu server đã có cờ đó). Hệ quả: vào vườn rồi ra là một cách về thành miễn phí. Chấp nhận như vậy; nếu sau này muốn chặn thì thêm cooldown ở data, không sửa code.
- **D-G2:** Đăng nhập lại khi đang ở vườn thì xuất hiện ở Quảng Trường (dùng `respawn_to: city_square`), không tự mở lại vườn.
- **D-G3:** Vườn là cảnh riêng, người chơi không đi lại trong vườn, không thấy người chơi khác, không có quái.

## 2. Kiến trúc chọn

Dùng lại đường đổi map sẵn có thay vì làm hệ cảnh song song:
- **Map ảo `garden_vault`** trong `data/maps/` (kind mới `garden`, `respawn_to: city_square`, không portal, không spawn quái, lưới 1×1). Server dịch chuyển nhân vật vào map này khi vào vườn và ra `city_square` khi rời. Nhờ vậy màn tải, đồng bộ vị trí, reconnect, danh sách người trong map và log khu vực dùng lại cơ chế đang chạy.
- **Client:** khi `currentMap.kind === 'garden'`, `world.ts` không dựng scene world mà bật `GardenScene` (canvas Three.js riêng, port từ `tools/garden_scene`) và UI vườn; ra khỏi vườn thì hủy `GardenScene`, quay về luồng map thường.
- **Server intents mới** (theo chuẩn `op` + `request_id` của `net/session.ts`): `garden.enter { source: 'well' | 'menu' }`, `garden.leave`, cộng các hành động vườn của prompt 30 B1 (`garden.state`, `garden.plant`…).
  - `garden.enter` từ `well`: kiểm tra nhân vật đang ở `city_farm` và đứng trong tầm Giếng (≤1 ô, khoảng cách Chebyshev như luật NPC hiện có).
  - `garden.enter` từ `menu`: kiểm tra không trong trận, không ở map cấm dịch chuyển.
  - `garden.leave`: luôn đưa về `city_square` (15,6).
  - Cả hai dùng chung hàm dịch chuyển mà `pillar.travel` / `world.portal` đang dùng, không viết hàm mới.

## 3. Việc cụ thể theo khu vực

### Dữ liệu (`data/`)
- `data/garden/*.json`: crops, pots, farm_levels, stages, thirst, pests, mutation, orders (như prompt 30 B1), sinh bằng `tools/garden_balance.py`.
- `data/maps/p01/garden_vault.json`: sinh bằng `tools/p01/build_maps.py` (sửa generator, không sửa tay JSON).
- `data/maps/p01/city_farm.json`: thêm Giếng Linh Mạch dạng điểm tương tác qua generator. Đặt ở vùng trống phía nam ruộng (gợi ý quanh ô (26,11)–(28,12), cạnh ô `y` ở hàng 11). Codex đo ô trống thực tế, không chắn lối đi chính (hàng 6–7) và không chắn hai portal. Sprite `gd-entrance-well` (4 khung lặp).
- `data/npcs`: nếu tương tác trong repo đi qua NPC thì khai Giếng là NPC tĩnh `garden_well` (không hội thoại, Chọn = vào vườn). Nếu repo có kiểu "điểm tương tác" riêng (như `pillar`, `pedestal`) thì dùng kiểu đó; Codex chọn theo cách repo đang làm và ghi DECISIONS.

### Server (`apps/game-server`)
- `internal/garden`: logic thuần, repo MySQL, service, handler intents. Migration `migrations/005_garden.sql`.
- Đăng ký intents `garden.enter` và `garden.leave` cạnh `pillar.travel` (cùng module world/transport); quyền và lỗi trả theo chuẩn hiện có (toast tiếng Việt phía client).
- Nội dung (`internal/content`): nạp `data/garden` và map `garden_vault`; `/api/content` trả thêm bảng vườn cho client.
- Test: vào từ giếng (đúng/sai map, xa giếng), vào từ menu (đang đánh → từ chối), rời vườn → `city_square` (15,6), đăng nhập lại khi ở vườn → Quảng Trường, cộng test hành động vườn của prompt 30.

### Client (`apps/client`)
- `state/ui.ts`: thêm `Overlay` loại `{ kind: 'garden'; panel?: 'seed' | 'shop' | 'pot' | 'book' | 'orders' }` cho các bảng trong vườn.
- `ui/Hud.tsx` → `MenuFan`: thêm nút thứ 5 `rbtn garden`, `data-testid="menu-garden"`, `aria-label="Linh Viên"`, nhãn "Linh Viên", gọi `world.enterGarden('menu')`. Icon dùng tạm `seed-bag-H` từ `garden-d/icons.png` cho tới khi chủ dự án vẽ icon nút menu theo bộ `rbtn` (ghi DEBT). Không đổi vị trí và thứ tự 4 nút cũ.
- `game/world.ts`: `enterGarden(source)`, `leaveGarden()` gọi intents; khi `primary()` (nút Chọn) đứng cạnh Giếng thì gọi `enterGarden('well')`. Nút B (`btn-back`) khi đang ở vườn: nếu có bảng đang mở thì đóng bảng, nếu không thì `leaveGarden()`.
- `render/garden/`: `GardenScene` (port `tools/garden_scene/index.html` + `garden_scene.config.json`), loader atlas + anim (nearest, pivot), lazy-load atlas cây. Chuyển cảnh `gd-transition-roots` lúc vào; lúc ra dùng màn tải thường.
- `ui/garden/`: Preact + signals: thanh farm level, popup ô, menu hạt, cửa hàng, bán, nâng cấp/đổi skin chậu, sách sưu tập, order board. Khung UI dùng tạm style hiện có, tách component để thay khung chủ dự án vẽ.
- Asset runtime: chép asset đã duyệt từ `art/src/hd2d/garden-*` qua `art/runtime-src/garden/` + `tools/p01/sync_client_assets.py` vào `apps/client/public/hd2d/`; cập nhật `assets.json` và `atlas-groups.json` (nhóm `garden` tải riêng, không chặn tải map thường).
- Test: unit (chọn hàng atlas theo giai đoạn, pivot, nút B trong vườn), e2e mới `garden.spec.ts`: (a) Quảng Trường → Điền Trang → Giếng → vườn → trồng/tưới/thu → Trở về → đang ở Quảng Trường (15,6); (b) từ map bất kỳ → Menu → Linh Viên → vườn → Trở về → Quảng Trường; (c) đang đánh → nút Linh Viên bị từ chối có toast. Giữ xanh `smoke.spec.ts` hiện có.

## 4. Mốc giao (gửi Codex lần lượt, mỗi mốc tự chạy được)

| Mốc | Nội dung | Xong khi |
|---|---|---|
| M0 | Đọc repo, viết `docs/garden/PLAN.md` theo tài liệu này + prompt 30, lập `ASSET-INDEX.json` | Plan có bảng intents, map, file sẽ đụng |
| M1 | Prompt 30 B1 (data + server) + intents `garden.enter`/`garden.leave` + map `garden_vault` + Giếng trong `city_farm` (phía server) | go test, `tools/check.sh` xanh; test vào/ra đủ 3 nguồn |
| M2 | Client lối vào/ra: nút Menu "Linh Viên", Giếng ở Điền Trang, `GardenScene` tối thiểu (3 tầng, chậu + cây tĩnh), nút B về Quảng Trường | e2e (a)(b)(c) xanh, chụp ảnh |
| M3 | Prompt 30 B2 phần còn lại: vòng trồng → khát → tưới → thu → gieo lại → bán cho 12 cây đầu, sâu, aura, FX, UI vườn | e2e vòng chơi xanh, ảnh Lv1/Lv12 |
| M4 | Prompt 30 B3: đủ 60 cây/10 chậu/10 tầng/3 vùng, cổng phong ấn, `/garden-debug`, mô phỏng cân bằng | BALANCE-REPORT đạt, debug contact sheet |
| M5 | Prompt 30 B4 + phát hành: docs, DEBT, nâng version theo quy ước release (đổi `apps/`, `data/`, `migrations/` sẽ kích hoạt release CI khi push `main`) | check + e2e + go test xanh, server chạy cho chủ dự án thử |

Chủ dự án duyệt sau M1 (số cân bằng) và sau M2 (cảm giác vào/ra) trước khi đi tiếp.

## 5. Rủi ro

- **Map ảo trong pipeline map:** generator `build_maps.py`, kiểm tra content (`tools/check.sh`) và `prefetchNeighbors` có thể giả định mọi map đều đi được và có backdrop. Codex phải chỉnh các chỗ đó cho kind `garden` thay vì nhét dữ liệu giả.
- **Nút menu đứng ngoài bộ icon `rbtn`:** dùng icon tạm cho tới khi có icon thật.
- **Hai cảnh Three.js:** phải hủy hẳn renderer/texture của `GardenScene` khi ra để không rò bộ nhớ; đo bằng `render/bench.ts` nếu dùng được.
- **Migration 005:** chạy trên DB Aiven đang dùng chung; chạy thử trên DB tạm trước (AGENTS.md).
