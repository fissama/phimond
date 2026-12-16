# HDP — Đặt vẽ art nhóm B cho Codex (2026-12-16)

Kế hoạch gốc: [HDP-plan-20261215.md](HDP-plan-20261215.md) (nhánh `hdp/render`) · style bible: `.ai/design/hd2d-art-master-plan.md`.
Claude không vẽ asset cuối (luật dự án). Codex vẽ trọn **6 lô B1–B6 (68 asset: B1 16, B2–B6 52)** theo file này; Claude nghiệm thu, cắt, cài.

## 0. Luật chung cho mọi lô (bắt buộc)

1. **Pixel art sạch kiểu Octopath Traveler HD-2D, tông trầm.** Không anti-alias, không gradient mịn kiểu vector, không
   nhiễu li ti, không glow/bloom nướng sẵn, không viền trắng quanh vật, không chữ/chữ số trong ảnh.
2. **Không vẽ ánh sáng/bóng đổ của môi trường** (engine tự làm nắng, bóng, sương, DOF). Chỉ đổ khối 2–4 tông trên chính vật,
   nguồn sáng giả định trên-trái-phía trước, ấm; bóng hơi lạnh.
3. **Nền trong suốt thật** (alpha 0 hoặc 255). Ngoại lệ ghi rõ trong từng lô: phần "lòng khung" của UI được dùng **một mức
   alpha duy nhất 204**; texture mặt khối (B1) là ảnh đặc.
4. **UI (B2–B6): cỡ logic ×3** — mỗi pixel nghệ thuật là khối 3×3 tuyệt đối; thu ×1/3 nearest phải sạch. Bảng cỡ dưới đây là
   cỡ **logic**; file nộp = logic × 3.
   **Môi trường (B1): 128 px cho mỗi 1 đơn vị world**, không nhân 3.
5. **9-slice:** asset có cột "slice" là khung co giãn. Bốn góc trong vùng slice không được lặp hoạ tiết lên cạnh; cạnh giữa và
   lòng phải lặp/giãn được không lộ đường nối.
6. **Bảng màu chung:** mực đêm #0B0D14 / #141C30, viền sáng ngà #E8DDBF, vàng đồng #C9A24A (sáng #F0D48A, tối #4A3512),
   son #9E2B25, ngọc lục #2F5A4E, giấy dó #E9DDBF. Octopath dùng **đen trong suốt + viền mảnh sáng**, không dùng khung dày.
7. **Nộp:** mỗi lô một thư mục trong `art/src/hd2d/`; vẽ theo sheet (`sheet-<n>/final.png`), rồi **cắt ra từng asset**
   `<id>/final.png` đúng cỡ; giữ sheet gốc byte-identical. `manifest.json` cùng định dạng `art/src/hd2d/p03-ui-kit/manifest.json`
   (UI: `category: "ui_sprite"`, `ui_scale: 3`, `logical_body`, `slice` = [trái, trên, phải, dưới] logic hoặc `null`;
   môi trường: `category: "tile"` hoặc `"prop"`, `px`, `world`, `seamless`), `approved: false`, `status: "candidate"`.
8. **Tự kiểm trước khi nộp** (Codex chạy, dán kết quả vào `README.md` của lô):
   ```sh
   python3 - hdp-ui-oc <<'PY'   # hoặc: python3 - hdp-diorama
   from PIL import Image; import glob, sys
   lot = sys.argv[1]; ui = lot != 'hdp-diorama'; bad = 0
   for f in sorted(glob.glob(f'art/src/hd2d/{lot}/*/final.png')):
       im = Image.open(f).convert('RGBA'); w, h = im.size
       if ui:
           if w % 3 or h % 3:
               print('cỡ không chia hết 3', f); bad += 1; continue
           s = im.resize((w // 3, h // 3), Image.NEAREST).resize((w, h), Image.NEAREST)
           if list(s.getdata()) != list(im.getdata()):
               print('không phải khối 3x3', f); bad += 1
       a = set(im.getchannel('A').getdata())
       if not a <= {0, 204, 255}:
           print('alpha lẻ', f, sorted(a)[:6]); bad += 1
   print('LỖI', bad); sys.exit(bad > 0)
   PY
   ```
   Seamless (B1): ghép 2×2 chính tile đó, nhìn không thấy đường nối; nộp kèm `seam-check.png`.
9. **Tham chiếu:** Codex mở trực tiếp các file trong repo được liệt kê ở mỗi lô (không zip). Không sao chép asset, font, logo
   của Octopath; chỉ học tinh thần.

**Khối style dán đầu mỗi prompt sinh ảnh:**

```text
Production game art for Phimond, a muted Octopath Traveler-style HD-2D pixel-art RPG. Clean pixel art: crisp color
clusters, 2-4 tone shading, controlled saturation, dark hue-tinted outlines (never pure black), no anti-aliasing, no smooth
vector gradients, no noise, no baked glow or bloom, no white halo, no text or numbers. Light comes from top-left-front,
warm key, slightly cool shade. Match the outline weight and shading of the attached Phimond references exactly.
```

---

## B1 — Texture khối diorama (`art/src/hd2d/hdp-diorama/`)

Dùng cho C1–C2: engine dựng khối 3D thấp (vách, bờ, tường, mái, bậc) và dán các texture này lên **mặt bên** và **mặt trên**.
Chỉ để nhìn, không đổi đường đi.

**Quy cách riêng:** ảnh đặc (trừ dải mép ghi "trong suốt dưới mép"); **lặp liền mạch theo chiều ngang** (mép trái khớp mép phải);
mặt trên (top) lặp liền mạch **cả bốn phía**; mép trên của mặt bên là đường thẳng gọn để khớp với dải mép; 1/6 dưới cùng của mặt bên
tối dần bằng pixel (chân vách khuất sáng), không dùng gradient mịn. Ánh sáng phẳng đều (engine chiếu sáng), chỉ đổ khối của hoạ tiết.

**Tham chiếu mở trong repo:**
1. `apps/client/public/hd2d/dirt-cliff-face.png`, `grass-ledge-top.png`, `edge-grass-roots.png` — vách/mép rừng hiện có (giữ chất liệu, vẽ lại cao hơn, giàu hơn).
2. `apps/client/public/hd2d/grass-floor-01.png`, `dirt-floor-01.png` — mặt đất rừng (mặt trên phải khớp màu).
3. `apps/client/public/hd2d/city-paving-02.png`, `city-facade-townhouse.png`, `city-roof-module.png`, `fence-stone-low.png` — chất liệu đá/gạch/ngói của thành.
4. `.ai/plan/phases/HDP-hd2d-polish/look-20261215/camera-2-forest.jpg`, `camera-4-square.jpg` — cảnh hiện tại (góc camera nhìn xuống ~24°).

**Sheet 1 — Rừng (Bìa Rừng, Rừng Sâu)**

| # | id | Cỡ px | Mô tả |
|---|---|---|---|
| 1 | `cliff-forest-face` | 512×256 | Vách đất đá rừng: lớp đất nâu đỏ, đá xám xanh lồi lõm, rễ cây thòng xuống, rêu xanh vàng ở gờ |
| 2 | `cliff-forest-face-tall` | 512×384 | Biến thể cao của #1, có một khe nứt có dương xỉ nhỏ |
| 3 | `cliff-forest-face-deep` | 512×256 | Như #1 nhưng ẩm, tối, nhiều rêu xanh lam (Rừng Sâu) |
| 4 | `cliff-forest-ledge` | 512×64 | Mép cỏ vắt qua đỉnh vách, lá cỏ rủ xuống; **trong suốt dưới mép** |
| 5 | `earth-bank-face` | 512×128 | Bờ đất thấp (nửa vách), đất nâu, sỏi, vài rễ nhỏ |
| 6 | `forest-step-face` | 512×64 | Mặt đứng bậc đá phiến rêu |
| 7 | `forest-step-top` | 512×128 | Mặt trên bậc đá phiến, lặp bốn phía |

**Sheet 2 — Thành (Quảng Trường, Hoàng Môn)**

| # | id | Cỡ px | Mô tả |
|---|---|---|---|
| 8 | `city-wall-stone-face` | 512×256 | Tường đá khối vàng xám xếp so le, vữa sẫm, vài viên mẻ |
| 9 | `city-wall-plaster-face` | 512×256 | Tường trát vữa kem, khung gỗ nâu chéo (half-timber), khớp nhà ở `city-facade-townhouse` |
| 10 | `city-plinth-face` | 512×128 | Chân tường đá tảng to, sẫm hơn #8 |
| 11 | `city-wall-cap` | 512×64 | Gờ đá đỉnh tường, có bóng gờ bằng pixel; **trong suốt dưới mép** |
| 12 | `city-roof-tiles` | 512×256 | Mái ngói đất nung đỏ cam nhìn chếch từ trên, hàng ngói cong đều, lặp bốn phía |
| 13 | `city-roof-tiles-slate` | 512×256 | Như #12 nhưng ngói đá xám xanh (khu cung điện) |
| 14 | `city-roof-ridge` | 512×64 | Dải nóc mái; **trong suốt** ngoài dải |
| 15 | `city-step-face` | 512×64 | Mặt đứng bậc đá thành, vàng xám |
| 16 | `city-step-top` | 512×128 | Mặt trên bậc đá thành, lặp bốn phía, khớp `city-paving-02` |

Manifest: `category: "tile"`, `world` = px/128, `seamless: "x"` (mặt bên, dải mép) hoặc `"xy"` (mặt trên, ngói).

---

## B2 — Bộ UI kiểu Octopath (`art/src/hd2d/hdp-ui-oc/`, sheet 1–3)

Thay ngôn ngữ khung vàng/xanh dày hiện tại. Octopath: **lòng tối trong suốt, viền rất mảnh sáng ngà, góc có hoa văn nhỏ**,
chữ serif sáng (chữ do engine viết). Lòng khung dùng màu #0B0D14 **alpha 204** (độ mờ dần ra mép do CSS làm, không vẽ).

**Tham chiếu mở trong repo:**
1. `apps/client/public/ui/uk-panel-night.png`, `uk-dialog-frame.png`, `uk-btn-primary-normal.png` — bộ hiện tại (để biết cỡ, KHÔNG theo style dày này).
2. `.ai/plan/phases/HDP-hd2d-polish/look-20261215/hud-forest.jpg` — HUD hiện tại trên cảnh.
3. `.ai/plan/phases/HDP-hd2d-polish/look-20261215/battle-turn-order.png` — thanh thứ tự lượt mới: dải tối mờ dần + viền mảnh là hướng đúng.

**Sheet 1 — Khung và đường kẻ**

| # | id | Cỡ logic | slice | Mô tả |
|---|---|---|---|---|
| 1 | `oc-frame` | 96×96 | 12,12,12,12 | Khung chung: viền 1 px ngà #E8DDBF ở trong 2 px, bốn góc có hoa văn lá nhỏ 8×8 vàng đồng; lòng alpha 204 |
| 2 | `oc-frame-focus` | 96×96 | 12,12,12,12 | Như #1, viền vàng sáng #F0D48A, góc hoa văn to hơn chút (đang chọn) |
| 3 | `oc-frame-thin` | 48×48 | 6,6,6,6 | Khung tooltip: chỉ viền 1 px ngà, góc vuông nhỏ; lòng alpha 204 |
| 4 | `oc-divider-h` | 160×6 | 24,0,24,0 | Đường kẻ ngang 1 px ngà, giữa có hình thoi nhỏ, hai đầu thưa dần bằng chấm (dither) |
| 5 | `oc-divider-v` | 6×120 | 0,24,0,24 | Như #4, dọc |
| 6 | `oc-corner` | 12×12 | – | Hoa văn góc rời (góc trên-trái; engine lật cho 3 góc còn lại) |

**Sheet 2 — Chọn, tab, nút nhỏ**

| # | id | Cỡ logic | slice | Mô tả |
|---|---|---|---|---|
| 7 | `oc-cursor-1` | 14×14 | – | Con trỏ chọn: tam giác nhọn chỉ phải, vàng đồng có cạnh sáng (khung 1) |
| 8 | `oc-cursor-2` | 14×14 | – | Như #7, lệch phải 1 px (khung 2, để nhún) |
| 9 | `oc-row-select` | 120×18 | 30,0,30,0 | Dải sáng chọn dòng: vàng nhạt alpha 204 ở giữa, thưa dần hai đầu bằng dither |
| 10 | `oc-tab` | 64×20 | 8,6,8,6 | Tab thường: chỉ đường gạch dưới 1 px ngà, lòng alpha 204 |
| 11 | `oc-tab-active` | 64×20 | 8,6,8,6 | Tab đang chọn: gạch dưới vàng 2 px + chấm thoi nhỏ ở giữa |
| 12 | `oc-close` | 16×16 | – | Dấu X mảnh 1 px ngà, góc bo |
| 13 | `oc-close-hover` | 16×16 | – | Như #12, vàng sáng |
| 14 | `oc-check-off` | 14×14 | – | Ô vuông viền 1 px ngà |
| 15 | `oc-check-on` | 14×14 | – | Như #14 có dấu tích vàng |
| 16 | `oc-scroll-thumb` | 6×24 | 0,6,0,6 | Thanh cuộn: thanh mảnh ngà |

**Sheet 3 — Điều khiển trên điện thoại**

| # | id | Cỡ logic | Mô tả |
|---|---|---|---|
| 17 | `oc-btn-select` | 56×56 | Nút "Chọn": tròn, lòng đen alpha 204, viền tròn 1 px ngà + vòng trong mảnh vàng, giữa trống (engine viết chữ) |
| 18 | `oc-btn-select-pressed` | 56×56 | Như #17, lòng sáng hơn (#1E2A46 alpha 204), viền vàng sáng |
| 19 | `oc-btn-back` | 48×48 | Nút "Trở về": như #17 nhỏ hơn, vòng trong màu son trầm |
| 20 | `oc-btn-back-pressed` | 48×48 | Như #19 khi nhấn |
| 21 | `oc-dpad` | 112×112 | D-pad chữ thập: lòng đen alpha 204, viền 1 px ngà, tâm có hình thoi nhỏ; KHÔNG vẽ mũi tên |
| 22 | `oc-dpad-arrow` | 20×20 | Mũi tên tam giác ngà chỉ lên (engine xoay 4 hướng) |
| 23 | `oc-dpad-arrow-pressed` | 20×20 | Như #22, vàng sáng |
| 24 | `oc-chat-frame` | 96×48 | Khung chat nổi: không viền trên/dưới, chỉ hai vạch dọc mảnh ngà ở hai đầu, lòng alpha 204 (slice 8,8,8,8) |

---

## B3 — Hộp thoại NPC (`art/src/hd2d/hdp-ui-oc/`, sheet 4)

Hộp thoại kiểu Octopath ở đáy màn: tông **ấm** (không xanh navy), lòng #120E0A alpha 204, viền đồng mảnh.

**Tham chiếu:** `apps/client/public/ui/uk-dialog-frame.png`, `uk-dialog-name.png`, `uk-dialog-next.png`, `uk-dialog-portrait.png` (cỡ hiện tại);
`.ai/plan/phases/UXR-ui-refresh/review-20261203-uk/pc-06-npc-talk.jpg` (hiện trạng cần thay).

| # | id | Cỡ logic | slice | Mô tả |
|---|---|---|---|---|
| 25 | `oc-dialog-frame` | 192×112 | 16,16,16,16 | Viền đồng 1 px + đường chỉ trong ngà mờ cách 3 px; góc hoa văn cuốn nhỏ; giữa cạnh trên có khe trống 40 px cho khung tên đè lên |
| 26 | `oc-dialog-name` | 120×22 | 10,6,10,6 | Khung tên: dải đen alpha 204, viền dưới vàng 1 px, đầu hai bên vát chéo |
| 27 | `oc-dialog-next-1` | 12×10 | – | Dấu ▼ vàng (khung 1) |
| 28 | `oc-dialog-next-2` | 12×10 | – | Dấu ▼ thấp hơn 1 px, sáng hơn (khung 2) |
| 29 | `oc-dialog-portrait` | 64×64 | – | Khung chân dung vuông, viền đồng mảnh, góc hoa văn; lòng trong suốt hoàn toàn (alpha 0) |
| 30 | `oc-dialog-choice` | 160×22 | 10,4,10,4 | Dòng lựa chọn thường: chỉ đường kẻ dưới mờ |
| 31 | `oc-dialog-choice-hover` | 160×22 | 10,4,10,4 | Dòng đang chọn: dải vàng nhạt alpha 204 thưa dần hai đầu |

---

## B4 — Nhãn NPC, vai trò, dấu nhiệm vụ (`art/src/hd2d/hdp-ui-oc/`, sheet 5)

Nhãn tên nổi trên đầu NPC trong cảnh; phải đọc rõ trên cả nền sáng (đá) và tối (rừng).

**Tham chiếu:** `apps/client/public/ui/uk-badge-quest-new.png`, `uk-badge-quest-done.png`, `uk-badge-quest-active.png`;
`.ai/plan/phases/UXR-ui-refresh/review-20261203-uk/pc-01-hud.jpg` (nhãn chữ trơn hiện tại).

| # | id | Cỡ logic | slice | Mô tả |
|---|---|---|---|---|
| 32 | `npc-plate` | 64×14 | 6,4,6,4 | Dải tên: đen alpha 204, hai đầu vát, không viền (gọn, không che cảnh) |
| 33 | `npc-role-main` | 12×12 | – | Icon nhiệm vụ chính: cuộn giấy có dấu ấn vàng |
| 34 | `npc-role-side` | 12×12 | – | Nhiệm vụ phụ: cuộn giấy dải xanh ngọc |
| 35 | `npc-role-shop` | 12×12 | – | Tiệm: túi tiền đồng |
| 36 | `npc-role-heal` | 12×12 | – | Hồi máu: giọt nước đỏ có lá xanh |
| 37 | `npc-role-service` | 12×12 | – | Dịch vụ linh thú: dấu chân thú trong vòng |
| 38 | `mark-quest-new-1` | 12×20 | – | Dấu "!" vàng đậm có viền tối, đuôi tròn (khung 1) |
| 39 | `mark-quest-new-2` | 12×20 | – | Như #38 cao hơn 1 px (khung 2, nhún) |
| 40 | `mark-quest-done-1` | 12×20 | – | Dấu "?" vàng (có thể trả nhiệm vụ) |
| 41 | `mark-quest-done-2` | 12×20 | – | Như #40, khung 2 |
| 42 | `mark-quest-active` | 12×20 | – | Dấu "!" bạc xỉn (đang làm, chưa xong) |

---

## B5 — Minimap và theo dõi nhiệm vụ (`art/src/hd2d/hdp-ui-oc/`, sheet 6)

**Tham chiếu:** `apps/client/public/ui/uk-minimap-frame.png`, `uk-mapname-plate.png`; `.ai/plan/phases/UXR-ui-refresh/review-20261203-uk/pc-01-hud.jpg`, `phone-01-hud.jpg`.

| # | id | Cỡ logic | slice | Mô tả |
|---|---|---|---|---|
| 43 | `oc-minimap-frame` | 96×72 | 10,10,10,10 | Khung minimap: viền 1 px ngà + góc hoa văn nhỏ; lòng trong suốt (alpha 0) |
| 44 | `mm-player` | 10×10 | – | Mũi tên người chơi vàng sáng viền tối, chỉ lên (engine xoay) |
| 45 | `mm-portal` | 8×8 | – | Cổng: vòng xoáy xanh ngọc |
| 46 | `mm-npc-quest` | 8×8 | – | Chấm "!" vàng |
| 47 | `mm-npc-shop` | 8×8 | – | Chấm túi tiền nhỏ |
| 48 | `mm-npc-heal` | 8×8 | – | Chấm đỏ có dấu cộng |
| 49 | `quest-tracker` | 160×40 | 12,10,12,10 | Khung theo dõi nhiệm vụ: giấy dó tối (#3A2E22 alpha 204), mép rách nhẹ bằng pixel, góc dấu sáp son |
| 50 | `quest-arrow` | 12×12 | – | Mũi tên chỉ hướng tới đích: vàng, chỉ lên (engine xoay) |

---

## B6 — Thẻ tên vùng khi vào map (`art/src/hd2d/hdp-ui-oc/`, sheet 7)

Hiện giữa màn 1,5–2 s khi vào map rồi thu về banner trên. Chữ tên vùng do engine viết vào **khoảng trống giữa**.

**Tham chiếu:** `apps/client/public/ui/uk-mapname-plate.png`; `.ai/plan/phases/HDP-hd2d-polish/look-20261215/camera-4-square.jpg`.

| # | id | Cỡ logic | Mô tả |
|---|---|---|---|
| 51 | `area-title` | 320×56 | Hai đường kẻ ngang mảnh ngà trên/dưới, thưa dần hai đầu; giữa hai đầu có hoa văn cuốn vàng đồng; **giữa trống 200×28** cho chữ; không có nền |
| 52 | `area-title-sub` | 200×20 | Đường kẻ nhỏ có hình thoi giữa, để dưới tên vùng (dòng phụ "Cấp 1–5") |

---

## Nghiệm thu của Claude

Chạy script ở §0.8, kiểm cỡ/slice/manifest, ghép thử vào HUD, hộp thoại, trận và cảnh ở 1280×720 và 844×390 trên cả nền sáng/tối;
B1 dựng thử khối ở Bìa Rừng và Quảng Trường. Món lỗi trả về bằng prompt riêng cho đúng món đó.

---

## Vòng 2 — Claude nghiệm thu vòng 1 (2026-12-16): TRẢ LẠI CẢ HAI LÔ

Đính chính đặc tả: tổng là **68 asset** (B1 16 + B2–B6 52), không phải 52. Codex báo đúng.

### Kết quả vòng 1

| Lô | Kết luận | Lỗi chính (xem `Claude outputs/hdp/review/*-contact.png`) |
|---|---|---|
| B1 `hdp-diorama` (16) | **Trả lại toàn bộ** (giữ làm hướng màu/hoạ tiết) | (1) Mọi texture có **viền tối 2–4 px nướng quanh mép** → ghép lặp thấy rõ đường kẻ (`seam-check.png`). (2) `city-roof-ridge`, `city-wall-cap` là **nhiễu ô cờ trắng**, không có hoạ tiết. (3) Lặp liền mạch chỉ được ép bằng chép mép, không thật. Hoạ tiết vách rừng, ngói đỏ/đá, tường đá, tường trát, bậc đá **đúng hướng**, vẽ lại giữ nội dung đó. |
| B2–B6 `hdp-ui-oc` (52) | **Trả lại toàn bộ** | (1) Vẽ **một atlas ~40 hoạ tiết** rồi cắt theo lưới cho 52 id → phần lớn ảnh cắt là **mảnh vụn/rỗng/cắt cụt** (vd `oc-btn-back` chứa nửa minimap + mũi tên, `oc-dialog-portrait` chứa nút quay lại, `mark-quest-*` là sọc đen). (2) Khung **dày, hoa văn to, lòng nâu có vân** — đúng kiểu cũ, **không phải** Octopath (viền mảnh 1 px, lòng tối phẳng alpha 204). (3) Atlas gốc vẽ mịn/khử răng cưa rồi mới ép về khối 3×3. Một số hoạ tiết **dùng được làm hướng**: icon vai trò (cuộn giấy vàng/xanh, túi tiền, giọt máu lá, dấu chân), dấu "?"/"!", vòng xoáy cổng, D-pad chữ thập, nút quay lại viền son. |

### Cách làm bắt buộc ở vòng 2 (thay cho cách vòng 1)

1. **Mỗi asset một lần vẽ, một file.** Cấm vẽ một atlas rồi cắt lưới cho nhiều id. Cấm dùng lại cùng hoạ tiết cho id khác
   (trừ cặp khung 1/khung 2 ghi rõ là biến thể của nhau).
2. **Phân loại cách làm:**
   - **Vẽ bằng code (PIL, từng pixel, không sinh ảnh):** mọi khung/đường kẻ/hình học đơn giản của B2–B6 — `oc-frame`,
     `oc-frame-focus`, `oc-frame-thin`, `oc-divider-h/v`, `oc-row-select`, `oc-tab`, `oc-tab-active`, `oc-close*`,
     `oc-check-*`, `oc-scroll-thumb`, `oc-cursor-1/2`, `oc-btn-*`, `oc-dpad`, `oc-dpad-arrow*`, `oc-chat-frame`,
     `oc-dialog-frame`, `oc-dialog-name`, `oc-dialog-next-*`, `oc-dialog-portrait`, `oc-dialog-choice*`, `npc-plate`,
     `oc-minimap-frame`, `mm-player`, `quest-arrow`, `area-title-sub`. Viết script `art/src/hd2d/hdp-ui-oc/tools/draw_ui.py`
     vẽ ở cỡ **logic** (1 px = 1 px nghệ thuật) rồi phóng ×3 nearest. Viền 1 px ngà #E8DDBF, lòng #0B0D14 alpha 204,
     góc hoa văn nhỏ vẽ tay bằng ma trận pixel trong script. Script nằm trong repo để sửa lại được.
   - **Sinh ảnh rồi pixel hoá:** icon có hình vật thể — `npc-role-*`, `mark-quest-*`, `mm-portal`, `mm-npc-*`,
     `oc-corner`, `area-title`, `quest-tracker`. Sinh từng cái ở nền phẳng một màu, cắt sát, thu về đúng cỡ logic bằng
     nearest + lượng tử hoá ≤ 16 màu theo bảng màu chung, xoá nền thành alpha 0, viền tối theo sắc vật; rồi ×3 nearest.
   - **B1 (môi trường):** sinh **từng texture một**, **không có viền/khung quanh mép**. Làm liền mạch thật: dịch ảnh
     ½ chiều ngang (offset wrap), vẽ lại vùng nối ở giữa, dịch trả lại; với `*-top`, `city-roof-tiles*` làm cả hai chiều.
     `city-roof-ridge`, `city-wall-cap`, `cliff-forest-ledge`: vẽ hoạ tiết thật (ngói nóc / gờ đá / mép cỏ), phần dưới mép trong suốt.
3. **Tự kiểm mở rộng** (thêm vào script §0.8, phải in "LỖI 0"):
   - không có hai asset trùng nhau (so hash ảnh, và so hash ảnh thu nhỏ 16×16);
   - icon (cỡ ≤ 64 logic): vùng có alpha > 0 phủ ≥ 35% khung và không chạm mép trong 1 px đầu (không bị cắt cụt);
   - khung 9-slice: viền chạm đủ cả bốn mép, lòng đúng alpha 204;
   - B1: chênh lệch trung bình giữa cột trái và cột phải (và hàng trên/dưới với `*-top`) ≤ chênh lệch trung bình
     giữa hai cột liền kề ở giữa ảnh × 1.5; không có khung viền tối (4 px sát mép không tối hơn phần giữa > 15%).
4. **Nộp kèm ảnh duyệt** (bắt buộc): `review/contact.png` mỗi lô — mỗi asset trên nền xanh lá và nền be, ghi id + cỡ;
   B1 thêm `review/tile-3x2-<id>.png` cho mọi texture; B2 thêm `review/frames-stretched.png` (mỗi khung 9-slice giãn
   ra 3 cỡ khác nhau). Codex **tự mở các ảnh này xem** và sửa trước khi báo xong; báo cáo liệt kê id nào còn yếu.
5. Chuyển toàn bộ kết quả vòng 1 của mỗi lô vào thư mục con `round1/` (không xoá, để so), rồi vẽ lại toàn bộ 68 asset; script tự kiểm bỏ qua `round1/`.

---

## Vòng 3 — Claude nghiệm thu vòng 2 (2026-12-16)

**Duyệt 58/68** (`approved: true` trong manifest): toàn bộ B1 (16) và 42 asset UI.
B1 hết viền, lặp liền mạch thật; `earth-bank-face` và `cliff-forest-face-tall` lộ chu kỳ khi vách dài — engine sẽ xen kẽ
lật ngang/biến thể, không cần vẽ lại.

**Trả lại 10 asset UI** (`status: "rejected"`, lý do ghi ở trường `review` trong `hdp-ui-oc/manifest.json`):

| id | Sửa |
|---|---|
| `oc-close`, `oc-close-hover` | Dấu X nét **1 px logic**, màu ngà #E8DDBF (hover: vàng #F0D48A), không viền tối, không khối dày. Vẽ bằng `draw_ui.py` |
| `oc-dialog-frame` | **Bỏ khe tên** ở cạnh trên: cạnh trên liền như ba cạnh còn lại (khung tên do engine đặt đè). Giữ nguyên phần còn lại |
| `quest-tracker` | Giấy dó tối #3A2E22 alpha 204, **mép trên/dưới rách răng cưa bằng pixel** (lệch 1–2 px không đều), góc phải trên có dấu sáp son tròn 8×8 logic có viền tối và điểm sáng; slice giữ 12,10,12,10 |
| `npc-role-main` | **Vẽ tay ma trận pixel 12×12** (không sinh ảnh): cuộn giấy nằm chéo màu giấy dó, dải buộc giữa vàng có ấn tròn; ≤ 5 màu, viền tối theo sắc |
| `npc-role-side` | Như trên, dải buộc xanh ngọc #2F5A4E, không có ấn |
| `npc-role-shop` | Ma trận 12×12: túi vải nâu buộc cổ, 2 đồng xu vàng trước túi; ≤ 5 màu |
| `mm-portal` | Ma trận 8×8: vòng xoáy 1 vòng rưỡi xanh ngọc sáng trên tâm tối |
| `mm-npc-shop` | Ma trận 8×8: túi tiền đơn giản (thân tròn + cổ buộc) vàng đồng |
| `mm-npc-quest` | Ma trận 8×8: chấm tròn vàng, giữa có dấu "!" màu tối |

Cách làm: cả 10 món vẽ bằng script (thêm vào `tools/draw_ui.py` hoặc `tools/pixel_icons.py` dạng ma trận ký tự),
không sinh ảnh. Kiểm: mỗi icon thu về cỡ logic phải nhận ra ngay ở 1×; xuất `review/round3.png` (cỡ 1×, 3× và 6×, trên nền tối
và nền be). Chạy lại tự kiểm mở rộng tới "LỖI 0". Chỉ sửa 10 món này; không đụng 58 món đã duyệt. Không commit/push.
