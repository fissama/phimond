# Căn Mạch Linh Viên v3 — Kế hoạch refactor: hết bị chê, thành game nhiều người chơi

> **Cho người thực thi:** dùng superpowers:executing-plans (hoặc subagent-driven-development), làm từng task, đánh dấu `- [ ]`. Đọc thêm `docs/garden/DECISIONS.md` (G1–G28) và `PLAN-v2.md` trước.

**Mục tiêu:** sửa các điểm bị chê khi chơi thử (bố cục điện thoại, bảng che cảnh, giao diện "mặt web", vòng chơi mỏng), rồi đặt nền cho vườn thành hoạt động xã hội thật (hàng xóm, tặng hạt, bảng xếp hạng) thay vì game đếm giờ một mình.

**Kiến trúc:** giữ nguyên server (authoritative, luật trong `data/garden/*.json`). Giai đoạn 1–2 chỉ đụng client (`apps/client/src/garden/*`, `apps/client/src/ui/Garden.tsx`, `style.css`), không đổi luật. Giai đoạn 3 đổi số/luật nhỏ, mỗi mục phải được owner chốt trước. Giai đoạn 4 cần P06 (bạn bè).

**Công nghệ:** Preact + signals, canvas 2D (`scene.ts`), skin 9-slice (`skin.ts`), Go `Engine.apply`, Playwright e2e.

**Spec:** bản đánh giá "người chơi khó tính" 2026-12-25 (mục "Điều bị chê" bên dưới) + các guide `game-ux-ui-design/game-ui-tells`, `anti-slop`, `game-detail-bar` (mục 9, sim-economy, multiplayer-realtime), `fun-curve`, `balance-economy`.

## Ràng buộc chung

- Không đổi hành vi hiện có ngoài phạm vi từng task; chỗ nào đổi luật/mặc định/Makefile/Dockerfile thì **báo owner trước** (giai đoạn 3 toàn bộ).
- Không động vào file phiên khác đang sửa: P02 battle, P16, P17, P19, `.ai/`, "Claude outputs/". Bộ nút chung (`b05027bf6`) và khung NPC (`334ddb784`) dùng lại, không làm bộ mới.
- Claude không vẽ asset cuối: art mới = viết prompt cho Codex, Claude duyệt (khuôn trong `docs/garden/ART-BRIEF-v2*.md`). Mọi task giai đoạn 1–2 phải làm được **bằng art hiện có**.
- Style HD-2D theo STYLE BIBLE `.ai/design/hd2d-art-master-plan.md`; UI tối, viền trang trí, chữ dễ đọc.
- Server là nguồn sự thật; số cân bằng nằm trong data, không hard-code ở client.
- Chữ trên màn hình: tiếng Việt, giọng của thế giới; không chuỗi "a · b · c", không ghi chú thiết kế, không emoji hệ thống.
- Commit nhỏ, trailer `Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>` và `Claude-Session: https://claude.ai/code/session_019DBYpavs2V6cBVrGiNe5HQ`. Không push.

## Điều bị chê → gốc rễ → task xử lý

| # | Bị chê | Gốc rễ | Task |
|---|---|---|---|
| 1 | Điện thoại dọc: chậu bị cắt hai mép, bảng hạt không mở | 10 chậu xếp 1 hàng ngang, cuộn ngang; `scrollX` đầu = `SLOT_X0-40` | T1, T2 |
| 2 | Bảng chọn hạt to, trống, che 70% màn hình; thẻ bị cắt đáy (điện thoại ngang) | `.garden-sheet` phủ gần hết màn hình, lưới thẻ cố định | T3, T4 |
| 3 | Panel cây che chính cây | `.garden-panel` neo đáy, cảnh không tự dịch | T3 |
| 4 | PC thừa 1/3 màn hình dưới | cảnh vẽ 1 hàng chậu + biển tầng | T5 |
| 5 | Chậu hạng 1 lặp, nút/nhãn lệch, chữ đè thanh tiến độ | một art chậu; nút tự định kiểu | T6, T8 |
| 6 | Mặt web: thẻ bo tròn nền mờ, chuỗi `·`, ghi chú thiết kế, "Kho/Sách/Đơn hàng" kiểu app | `.g-card`, `.g-row`, `.garden-hint` pill; chuỗi ghép trong Garden.tsx | T7 |
| 7 | Vòng chơi chỉ là hẹn giờ + chạm | ít quyết định, không có lý do quay lại, không có người khác | Giai đoạn 3–4 |
| 8 | Cây đầu chín 180 giây: chưa có "đã" trong 2 phút đầu | G24 làm Lv1 chậm hơn, chưa có móc nhử | T10 |

## Quyết định của owner (2026-12-25)

| Mã | Kết quả | Ảnh hưởng tới plan |
|---|---|---|
| D1 | Chốt theo đề xuất: **lần gieo đầu tiên của tài khoản chín trong 45 giây**, các lần sau theo bảng G24 | Task 10 (đổi số, báo owner trước khi commit) |
| D2 | Chốt: **"Triều Mạch"**, mỗi tuần Mạch dâng về một họ cây (Thảo, Hoa, Quả, Củ, Nấm, Tinh thể) | Task 11, art `garden-g`; không đổi bố cục chậu (không làm "cộng sinh") |
| D3 | Chốt: **không** nối vườn với Lò rèn/pet. Nông sản chỉ bán và giao đơn. Owner đang tính thêm game câu cá hoặc nấu ăn làm nơi dùng nông sản sau này | Bỏ mọi việc "nguyên liệu" trong Task 11; để mở chỗ cho game phụ sau |
| D4 | Chốt các mức: trộm ≤ 10% sản lượng ô chín và ≤ 1 quả mỗi loại; 3 lượt/người/ngày; mỗi vườn bị trộm ≤ 5 lượt/ngày; chủ vườn thấy nhật ký "ai đã ghé" | Task 14 |
| D5 | Chốt: **giữ miễn phí**, vườn là game phụ ra vào tùy ý, không chặn người chơi | Không làm hồi 5 phút |
| D6, D7 | Lore viết lại theo truyện chính mới: xem [LORE.md](LORE.md). Không cần ảnh Octopath, dùng style bible | Task 7 lấy từ ngữ ở [LORE.md](LORE.md) mục 5; thoại Oren giao cho P17 |

## Review Focus (các tình huống spec không nêu nhưng dễ vỡ)

1. Điện thoại dọc 390×844 và nhỏ 320×568, tai thỏ: không chậu nào nằm ngoài khung, nút chạm ≥ 44 px.
2. Ngăn kéo mở thì chậu đang chọn vẫn thấy được (mọi cỡ màn hình, kể cả ngang 844×390).
3. Trạng thái căng: kho 60/60, hạt = 0, không đủ vàng, đã mở hết hạt, tên cây dài nhất, 3 đơn đã giao hết.
4. Lên cấp vườn làm mở thẻ hạt mới **khi ngăn kéo đang mở**: không giật, không mất chọn.
5. Giờ máy lệch: đếm ngược theo `serverNow()`, không âm, không nhảy ngược.

---

## Giai đoạn 1 — Sửa bố cục (client, không đổi luật)

### Task 0: Tách Garden.tsx (chỉ di chuyển code)
**Files:** tạo `apps/client/src/ui/garden/{PotPanel,SeedSheet,StoreSheet,OrdersSheet,BookSheet,TierSheet,Sheet}.tsx`; sửa `apps/client/src/ui/Garden.tsx` (còn ≈ 300 dòng điều phối).
**Interfaces — Produces:** mỗi sheet giữ nguyên props hiện có (`SeedSheet`, `StoreSheet`, …); `Garden.tsx` chỉ import.
- [ ] Chạy `npm run check` + `npx playwright test garden` lấy baseline xanh.
- [ ] Di chuyển từng component, không đổi chữ/CSS; chạy lại hai lệnh trên.
- [ ] Commit `refactor(garden): tách Garden.tsx thành từng bảng, không đổi hành vi` (làm trước, riêng một commit để phiên khác merge dễ).

### Task 1: Bố cục chậu tính từ khung nhìn
**Files:** tạo `apps/client/src/garden/layout.ts`, test `apps/client/tests/unit/garden-layout.test.ts`; sửa `scene.ts` (`potOrigin`, `clampScroll`, vẽ biển tầng).
**Interfaces — Produces:** `computeGardenLayout(viewW: number, viewH: number, per: number, tiers: number): GardenLayout` với `GardenLayout = { cols: number; rows: number; cell: number; pitchX: number; pitchY: number; tierGap: number; sceneW: number; sceneH: number }`.
- [ ] Viết test: (a) 1440×900, per=10 → `rows === 1`, mọi chậu nằm trong `sceneW`; (b) 390×844, per=10 → `cols === 5 && rows === 2`, `cell*cols <= viewW - 2*margin`; (c) 844×390 → `cell >= 44` (đủ chạm); (d) `per` không chia hết cols (ví dụ 7) vẫn không tràn.
- [ ] Chạy test → FAIL (chưa có hàm).
- [ ] Cài `computeGardenLayout`: chọn số cột lớn nhất sao cho `cell ≥ 44px` và vừa khung, còn lại xuống hàng; `scene.ts` đọc layout thay hằng `SLOT_X0/PITCH`; dọc thì **không còn cuộn ngang**, cuộn dọc theo tầng.
- [ ] Chạy test → PASS; chạy e2e `garden`; commit `feat(garden): bố cục chậu theo khung nhìn, điện thoại dọc 5×2 không cuộn ngang`.

### Task 2: Giữ chậu đang chọn luôn thấy được
**Files:** `scene.ts` (`revealSlot`), `Garden.tsx`, test `tests/e2e/garden-layout.spec.ts` (mới).
**Interfaces:** `GardenScene.revealSlot(index: number, reservedBottomPx: number): void` — cuộn/ dịch để chậu nằm trong vùng thấy được, trừ phần đáy đã dành cho ngăn kéo; có sẵn `scene.ts:221` làm nền.
- [ ] Viết e2e: ở 3 khung (1440×900, 844×390, 390×844) chọn chậu 1, 5, 10: `scene.potRect(i)` nằm trong khung và **không giao** với `.g-drawer`; (chưa có `.g-drawer` → FAIL).
- [ ] Cài `revealSlot`, gọi khi chọn chậu và khi ngăn kéo đổi chiều cao (ResizeObserver).
- [ ] Chạy e2e PASS; commit `feat(garden): chậu đang chọn luôn nằm trên ngăn kéo`.

### Task 3: Ngăn kéo đáy thay bảng phủ màn hình
**Files:** tạo `apps/client/src/ui/garden/Drawer.tsx`; sửa `PotPanel.tsx`, `SeedSheet.tsx`, `style.css` (`.g-drawer`, bỏ `.garden-sheet` cho hai bảng này).
**Interfaces:** `<Drawer title?: string; onClose(): void; maxVh?: number /* mặc định 42 */; testid: string>`; Kho/Sách/Đơn hàng/Mở tầng vẫn là bảng lớn (chúng là việc "ngồi xử lý"), chỉ **gieo hạt và panel cây** là ngăn kéo.
- [ ] Viết e2e: mở túi hạt ở 3 khung → ngăn kéo cao ≤ 42vh, nút "Gieo" nằm hoàn toàn trong khung (so `boundingBox`), chậu chọn không bị che (dùng test Task 2).
- [ ] Dựng `Drawer` neo đáy, tôn trọng `--safe-b`, đóng bằng chạm ra ngoài/Esc/nút Trở về; chạm chậu khác khi đang mở thì **đổi chậu, không đóng**.
- [ ] Chuyển `SeedSheet` + `PotPanel` sang `Drawer`; chạy e2e PASS; commit `feat(garden): gieo hạt và panel cây thành ngăn kéo đáy, không che cảnh`.

### Task 4: Giá hạt kiểu gói hạt, không lưới thẻ
**Files:** `SeedSheet.tsx` (`SeedRack`), `style.css`, test unit `garden-seedrack.test.ts`.
**Interfaces:** `visibleSeeds(cat: GardenCatalog, g: GardenState): { open: GardenCrop[]; next: GardenCrop | null }` — chỉ hạt đã mở + **một** hạt kế tiếp (mờ, ghi cấp cần), không còn "???" cho cả 60 loại.
- [ ] Test: Lv1 → `open.length===1`, `next.unlock_level===2`; Lv mở hết → `next===null`; hạt = 0 → vẫn trả `open` (UI sẽ hiện "hết hạt, mua ở Kho").
- [ ] Cài `visibleSeeds`; xếp dải ngang cuộn, mỗi gói: tranh cây, tên, số hạt, thời gian chín bằng icon đồng hồ vẽ sẵn (không emoji), nút **Gieo** một chạm = gieo luôn vào chậu đang chọn.
- [ ] Trạng thái rỗng: hết hạt → câu "Hết hạt. Mua thêm ở quầy hạt." kèm nút tới Kho (test e2e).
- [ ] Commit `feat(garden): gói hạt dạng dải, chỉ hiện hạt đã mở và hạt kế tiếp`.

### Task 5: Lấp khoảng trống PC bằng đồ vật trong cảnh
**Files:** `scene.ts`, `Garden.tsx`.
- [ ] Trên màn rộng, vẽ **bảng đơn treo trong cảnh** (dùng art `gd-ui-*` đã có, tấm ván + 3 mảnh giấy): chạm vào = mở Đơn hàng; mảnh giấy nào làm xong thì đóng dấu. Chỗ trống dưới tầng 1 dành cho tầng kế tiếp (tầng 2 hiện bóng chậu mờ, không phải biển chữ).
- [ ] Test e2e: PC 1440×900 → vùng 1/3 dưới có ≥ 1 vật tương tác (bảng đơn); điện thoại thì không vẽ (dùng nút bên).
- [ ] Commit `feat(garden): bảng đơn treo và bóng tầng kế tiếp lấp chỗ trống màn rộng`.

### Task 6: Panel cây gọn, nút đồng bộ
**Files:** `PotPanel.tsx`, `style.css`.
- [ ] Thanh tiến độ: chữ phần trăm **ra ngoài** thanh (đặt bên phải), thanh tô 0/50/100% đều đọc rõ (e2e chụp 3 mức).
- [ ] Hàng nút dùng bộ nút chung (`b05027bf6`): một nút chính (việc một-chạm làm), nút phụ ở dưới; nút chưa đủ điều kiện **hiện lý do** ("Cần vườn cấp 10") thay vì chỉ mờ.
- [ ] Commit `fix(garden): panel cây, thanh tiến độ và nút theo bộ nút chung`.

## Giai đoạn 2 — Gỡ dấu vết "AI slop" (không đổi luật)

### Task 7: Giọng chữ và ngôn ngữ khung
**Files:** `Garden.tsx` + các sheet, `style.css`, test `tests/unit/garden-copy.test.ts` (mới).
**Interfaces:** `gardenStrings` (const ở `ui/garden/strings.ts`) — mọi chuỗi hiển thị lấy từ đây để test quét được.
- [ ] Viết test quét `gardenStrings`: không chứa `" · "`, không chứa `"→"`, không chứa số kiểu công thức (`"×"` kèm `"EXP"` trong cùng chuỗi), không emoji (`/\p{Extended_Pictographic}/u`) → FAIL với chuỗi hiện có (`Tầng 1 · Chậu 1 · Thổ Đào (hạng 1)`, `Chín 15s · thu 2–3 × 1◈ · 6 EXP`, `Tầng 2 · cấp vườn 8 · 300◈`).
- [ ] Viết lại theo bảng từ ở [LORE.md](LORE.md) mục 5 (Túi hạt → "Giỏ hạt", Kho → "Nhà kho", Sách → "Sổ linh thảo", Mở tầng → "Đào sâu", Lên mặt đất → "Lên giếng"); thông số thành bố cục (tên đậm, dòng phụ ngắn, số bên phải) thay chuỗi nối; bỏ câu giải thích cơ chế ("Giao nông sản để nhận EXP…") — để minh họa bằng icon + số.
- [ ] Bỏ nền thẻ bo tròn rgba, `.garden-hint` hình viên thuốc: thay bằng khung 9-slice đã duyệt (`skin.ts`), hint thành "tấm biển cắm đất" xuất hiện khi liên quan (không mờ dần theo giờ).
- [ ] Giữ ngoại lệ có chủ đích: tỉ lệ biến dị hiện khi bấm nhãn (minh bạch), không in cả bảng.
- [ ] Test PASS; commit `fix(garden): giọng chữ theo thế giới, bỏ chuỗi ghép và ghi chú thiết kế, khung 9-slice thay thẻ web`.

### Task 8: Trạng thái căng + phản hồi có vai trò
**Files:** các sheet, `scene.ts`, test e2e `garden-states.spec.ts`.
- [ ] Chụp ma trận trạng thái (kho 60/60, hạt 0, thiếu vàng, đã mở hết hạt, tên dài, 3 đơn xong) ở 3 khung; kiểm tra `boundingBox` mọi chữ nằm trong khung cha (không tràn, không bị cắt).
- [ ] Chuyển động: chỉ phần thưởng/lên cấp có overshoot; chọn chậu bật tức thời; thông tin đếm ngược không động đậy. Âm: tưới/thu/giao đơn mỗi việc một tiếng (kiểm tra bảng `sfx` hiện có, thiếu thì ghi vào danh sách xin của phase âm thanh, không tự thêm file).
- [ ] Commit `fix(garden): trạng thái căng không tràn khung, phản hồi theo vai`.

### Task 9: Art lô `garden-g` cho Codex (song song, không chặn)
**Files:** `docs/garden/ART-BRIEF-v3.md` (đề bài đã viết), `art/src/hd2d/garden-g/` (Codex giao), `tools/garden/install_garden_art.py` (Claude thêm lô g vào danh sách cài).
- Chậu đã có 2 kiểu mỗi hạng, nên **không vẽ thêm chậu**. Owner chốt 2026-12-25: 10 chậu đầu game giữ giống nhau (không xen kẽ kiểu chậu); người chơi biết tới chuyện nâng và đổi chậu qua **quest hướng dẫn** (Task 10b).
- [ ] Codex vẽ 18 asset trong ART-BRIEF-v3 (bảng đơn treo, dấu giao đơn, Triều Mạch, bảng gỗ giếng, 5 icon xã hội, huy hiệu hạng). Claude duyệt ở kích thước trong game, cài bằng `install_garden_art.py`.
- [ ] **Chưa có art thì client dùng bản hiện tại**; task nào cần art ghi rõ id để làm sau.
- [ ] Commit `docs(garden): brief art v3` (đã viết), rồi `feat(garden): cài lô garden-g` khi duyệt xong.

## Giai đoạn 3 — Chiều sâu và nhịp chơi (mỗi task chờ owner chốt D tương ứng)

### Task 10: Móc nhử 2 phút đầu (D1)
**Files:** `data/garden/garden.json` (sinh từ `garden_balance.py`: `FIRST_PLANT_GROW_S = 45`), `internal/character/garden.go` (`rollPlant`), `garden_test.go`.
- [ ] Test Go: lần gieo đầu của tài khoản → `GrowS == 45`, lần hai trở đi theo bảng G24; cờ lưu trong `Garden` để đăng nhập lại không gieo lần "đầu" thứ hai.
- [ ] Cài, chạy `garden_balance.py --check`, báo owner trước khi commit (đổi số).

### Task 10b: Quest hướng dẫn nâng chậu (owner chốt 2026-12-25)
**Files:** đề bài giao P17 (`.ai/plan/phases/P17-campaign/`, quest + thoại Oren), `data/story/quests.json` do phase quest sở hữu; phần vườn chỉ lo mốc sự kiện.
- Ý: ai cũng bắt đầu với 10 chậu Thổ Đào giống nhau; khi vườn đạt cấp 10 (mở chậu hạng 2, giá 400), Oren giao quest "Nâng một chậu lên hạng 2 và thử đổi kiểu chậu". Lời Oren theo giọng ở [LORE.md](LORE.md).
- [ ] Server phát sự kiện sẵn có `garden_pot_upgrade` cho quest đếm; test Go: quest đếm đúng một lần/chậu, nâng chậu bằng quest không đổi giá hay luật.
- [ ] Phần thưởng quest (đề xuất: 3 hạt của cây mở mới nhất + 100 vàng, không Tinh Thạch) **báo owner trước khi commit**.
- [ ] Trước khi quest có, panel cây vẫn hiện sẵn dòng "Cần vườn cấp 10" ở nút nâng chậu (Task 6), nên không bị kẹt.

### Task 11: Đơn đặc biệt và Triều Mạch (D2)
**Files:** `garden_orders.go`, `Orders` UI, test.
- [ ] Đơn 3 là đơn nổi bật (khung riêng, phần thưởng hiện dạng tranh: hạt + Tinh Thạch). "Triều Mạch": mỗi tuần (giờ VN, thứ Hai 0h) một họ cây được tăng tỉ lệ biến dị và cộng EXP khi thu; họ quay vòng theo thứ tự cố định trong data (`tide_cycle`), không ngẫu nhiên để người chơi lên kế hoạch. Test Go: đúng họ theo tuần, qua tuần đổi họ, họ khác không được tăng.
- [ ] Số tăng cụ thể (đề xuất +50% tỉ lệ biến dị, +20% EXP) báo owner trước khi commit; đưa vào mô phỏng của Task 12.

### Task 12: Mô phỏng nhịp phiên chơi và kinh tế
**Files:** `tools/garden/sim_sessions.py` (mới, theo `balance-economy`), `docs/garden/BALANCE-v3.md`.
- [ ] Mô phỏng 3 loại người chơi (ghé 3 lần/ngày × 5 phút, ghé 1 lần/ngày, ngồi 30 phút liền) qua 30 ngày với số thật trong `data/garden/*.json`: in ngày mở từng tầng, tỉ lệ làm xong đơn, vàng/giờ, thời gian chờ dài nhất trong 20 phút đầu.
- [ ] Vẽ đường hứng thú (`fun-curve`, beat list 20 phút đầu: vào vườn → gieo → nảy mầm → tưới → thu → giao đơn → mở hạt mới). Mục tiêu: có điểm ≥ 6 trước phút 2, có điểm giảm tải sau mỗi đỉnh, đỉnh sau cao hơn đỉnh trước. Lưu báo cáo; số kinh tế đối chiếu P15 (chỗ đang chưa kiểm).
- [ ] Commit `docs(garden): mô phỏng nhịp phiên và kinh tế v3`.

## Giai đoạn 4 — Nhiều người chơi (chờ P06 bạn bè; server authoritative)

Mô hình: **server giữ trạng thái, client chỉ gửi ý định** (đúng `multiplayer-realtime`: người lạ/đối kháng nhẹ → authoritative). Không cần thời gian thực; thăm vườn là yêu cầu–trả lời, làm mới mỗi 15 giây khi đang xem.

### Task 13: Danh sách hàng xóm + xem vườn bạn (chỉ đọc)
**Files:** `internal/character/garden_visit.go` (mới), `packages/protocol-ts/src/schema.ts`, `apps/client/src/ui/garden/Neighbors.tsx`.
**Interfaces:** op `garden.neighbors` → `{ id, name, level, ripe: number, thirsty: number, pests: number }[]` (tối đa 50); op `garden.visit {char_id}` → `GardenView` (chỉ ô, cây, giai đoạn; **không** kho, vàng).
- [ ] Test Go: người không phải bạn → từ chối; bạn hai chiều → nhận `GardenView`; không có trường kho/vàng.
- [ ] UI: nút "Hàng xóm" ở cảnh; vào vườn bạn là cùng cảnh canvas, chế độ chỉ xem, banner "Đang thăm vườn của X".

### Task 14: Việc giúp và trộm có hạn mức (D4)
**Files:** `garden_visit.go`, `data/garden/garden.json` (`visit_rules`), test.
- [ ] Ops: `garden.visit.water`, `garden.visit.catch_pest`, `garden.visit.steal` — hạn mức/ngày lưu **trên người đi thăm** và **trên vườn bị thăm** (cả hai phía), hạn mức đọc từ data.
- [ ] Test: vượt hạn mức → lỗi rõ; trộm chỉ ô chín chưa thu; không thể trộm quá 10%/1 quả mỗi loại; giúp tưới/bắt sâu nhận thưởng nhỏ cố định (EXP vườn) để việc tốt có lý do.
- [ ] Chủ vườn thấy nhật ký "Ai đã ghé" (24 giờ) khi vào; ghi sổ server để không gian lận.
- [ ] Ghi chú: làm cả hai bên ghi dữ liệu nhân vật khác cần **ghi chéo an toàn** của P06 — chưa có thì không làm task này.

### Task 15: Tặng hạt giữa bạn bè
- [ ] `garden.gift {char_id, crop_id}`: 1 hạt/loại/bạn/ngày, người nhận phải đủ cấp mở loại đó; ghi vào sổ ledger `garden.gift`. Mục đích: lý do thật để kết bạn, không tạo hố tiền (hạt không bán được lại).

### Task 16: Bảng xếp hạng tuần
- [ ] Server tổng hợp EXP vườn trong tuần (giờ VN), chỉ trong danh sách bạn (không phải toàn server, tránh nản người mới). Xếp hạng, phần thưởng nhỏ nhận được khi sang tuần. Giao diện: "Bảng gỗ ở giếng".

### Task 17 (sau phát hành): vườn bang hội, pet chăm tự động tốn Tinh Thạch/giờ
- Chỉ ghi nhận hướng; làm sau P08 và theo quyết định riêng.

## Giai đoạn 5 — Kiểm chứng trước khi gọi là xong

- [ ] Biến script chơi thử tạm thành `tests/e2e/garden-layout.spec.ts`: 3 khung hình × (vào vườn, mở gói hạt, gieo, chờ chín (time-scale), thu, mở đơn, mở tầng) với khẳng định: không phần tử nào ngoài khung; chậu đang chọn không bị che; nút chạm ≥ 44 px; ảnh chụp lưu để xem bằng mắt.
- [ ] `sh tools/check.sh` xanh (Go vet/test, `tsc`, vitest, e2e).
- [ ] Owner chơi thử một lượt trên Mac **và iPhone Safari** (chưa từng kiểm).
- [ ] Báo cáo trung thực: check đã chạy; chỗ còn tạm (art cũ); 3 lý do người chơi vẫn có thể chê; phần nào là tự động thay người chơi.

## Thứ tự và lịch đề xuất

1. T0 → T1 → T2 → T3 → T4 (sửa nặng nhất, mở khóa điện thoại). Dừng, owner xem.
2. T6, T5, T7, T8 (+ T9 song song).
3. D1–D5 đã chốt: T10, T11 (Triều Mạch), T12 làm được ngay.
4. P06 xong → T13–T16.
