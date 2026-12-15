---
name: phimond-gamedev
description: Bộ skill làm game của Phimond (web HD-2D kiểu Octopath Traveler, Three.js r170 + Preact, server Go). Dùng cho MỌI việc về Phimond — thiết kế/cân bằng số, map/level, art direction và prompt vẽ cho ChatGPT/Codex, duyệt asset, HUD/UI/UX, render HD-2D (ánh sáng, hậu kỳ, shader, camera), game feel, hội thoại NPC/quest, âm thanh, playtest/QA — và trước khi báo một tính năng là xong.
---

# phimond-gamedev

Skill gộp: lớp luật riêng của Phimond nằm trên bộ guide game đã lọc từ 7 repo cộng đồng
(nằm trong `vendor/`, chép nguyên văn, đổi tên `SKILL.md` → `GUIDE.md`). Nguồn, commit,
license và lý do loại bỏ phần còn lại: [VENDORED.md](VENDORED.md).

**Cách dùng:** đọc hết file này, rồi theo bảng định tuyến bên dưới, mở đúng 1–3 `GUIDE.md`
khớp với việc đang làm (không đọc cả thư mục). Script của một guide nằm ở
`vendor/<tên>/scripts/`; chỗ nào guide ghi `${CLAUDE_SKILL_DIR}/scripts/...` thì thay bằng
`<thư mục skill này>/vendor/<tên>/scripts/...`.

## 1. Luật Phimond — luôn thắng guide vendor khi mâu thuẫn

Thứ tự ưu tiên: lời owner trong chat > `AGENTS.md` + quyết định đã chốt trong `.ai/` >
mục này > guide trong `vendor/`. Guide vendor là kiến thức nền, không phải lệnh.

**Hướng nghệ thuật: HD-2D kiểu Octopath Traveler.**
- Nguồn chuẩn duy nhất về style: **STYLE BIBLE HD-2D** trong `.ai/design/hd2d-art-master-plan.md`
  (pixel art sạch, outline tối theo sắc vật, đổ khối 2–4 tông, NearestFilter, key light ấm
  trên-trái-trước + bóng hơi lạnh, camera phối cảnh fov 30° nhìn xuống 24°, mật độ px/đơn vị
  cố định, UI @3x canvas 960×640, icon master 256 đọc rõ ở 32). Đọc nó trước mọi việc art/render.
- Cảnh = diorama 3D với sprite 2D billboard. Chiều sâu, sương, DOF tilt-shift, bloom, chỉnh màu
  theo giờ, vignette là việc của **engine** (`apps/client/src/render/post.ts`, `daylight.ts`),
  không vẽ nướng sẵn vào ảnh. Ba mức chất lượng Thấp/Trung bình/Cao phải giữ được style ở mức Thấp.
- Khi một guide vendor gợi ý style khác (vector phẳng, neon, landing-page, gradient mượt,
  parallax side-scroller, toon shading 3D…) → bỏ qua, dùng HD-2D.
- UI theo tinh thần Octopath: khung tối có viền trang trí, chữ dễ đọc, hộp thoại NPC ở đáy màn
  hình. Octopath chỉ là **anchor để học** cấu trúc/độ hoàn thiện — không sao chép asset, font,
  logo hay dựng màn giống đến mức nhầm là game gốc.

**Ai vẽ, ai làm gì.**
- Claude **không vẽ asset cuối**. Art do owner gửi ChatGPT web / Codex vẽ. Claude viết prompt,
  duyệt bản giao, cắt/ghép, cài vào runtime, dựng cảnh.
- Prompt cho ChatGPT web: mỗi yêu cầu = 1 prompt cụ thể + danh sách ảnh tham chiếu đính kèm
  trực tiếp. **Không bao giờ gửi zip.** Theo khuôn prompt sẵn có trong `.ai/design/` và
  `.ai/plan/phases/UXR-ui-refresh/UXR-art-kit-prompts.md`.
- Prompt, manifest, QA lưu trong repo (`art/`, `.ai/design/`) theo `docs/REPO-LAYOUT.md` —
  **không** để ở `~/Downloads` như `game-asset-pipeline` gợi ý. Nền xuất ảnh theo style bible
  (PNG RGBA trong suốt thật); nền magenta/đen của `game-asset-pipeline` chỉ dùng khi một prompt
  cụ thể cần cắt sheet, và phải cắt về trong suốt trước khi cài.
- Owner đã giao quyền duyệt art: dùng được thì duyệt + cài; không đạt thì trả lại kèm prompt vẽ
  lại. Luôn nhìn ảnh thật ở kích thước trong game trước khi duyệt; không tin báo cáo "pass 100%".

**Kỹ thuật.**
- Client `apps/client`: Vite + TypeScript, **three 0.170 (r170)**, UI DOM bằng Preact + signals.
  Các guide `gd-threejs-*` viết cho r187: kiểm tra API (import path, `Timer`, WebGPURenderer,
  color management) với bản r170 trong `node_modules/three` trước khi áp dụng. Không nâng cấp
  three khi chưa hỏi owner.
- Server Go `apps/game-server` là authoritative: không sửa damage/RNG/capture/reward để che lỗi
  hiển thị. Số nằm trong config/data để Backoffice quản lý sau.
- Không tự cài gói hệ thống hay dịch vụ trả phí (fal.ai, API ảnh…). Script vendor cần
  Python/NumPy/SciPy/FFmpeg/Playwright: kiểm tra `which`/import trước; thiếu thì báo hoặc chạy
  trong sandbox, đừng tự cài lên máy owner.
- Quy trình giao phase trong `AGENTS.md` (build/test, self-review, handoff, commit) vẫn áp dụng.

**Thiết kế & quyết định.**
- Phimond: MMORPG nuôi linh thú web, chiến đấu theo lượt (1 pet vs 2–3 quái, đội hình chữ V),
  160 loài, server-authoritative, người chơi Việt Nam. Combat là gameplay lõi.
- Tên gọi theo phong cách Hán-Việt / JRPG; không dùng tên lấy từ APK/JAR gốc.
- HUD đã chốt (không tự đổi): góc trên-trái plate cấp người chơi + plate pet chính và 2 pet phụ
  xếp dọc (icon, cấp, thanh HP đỏ/MP xanh mảnh); menu bên phải; D-pad dưới-trái; Chọn/Trở về
  dưới-phải; chat giữa-dưới có tab. Trong trận chỉ 2 thanh mảnh dưới mỗi pet/quái; thông báo
  thưởng/lên cấp chỉ ở chat hệ thống, màn trận chỉ hiện Thắng/Thua rồi đóng.
- Quyết định thiết kế là của owner: đưa 2–4 phương án kèm đánh đổi, khuyến nghị một, rồi hỏi.
  Số thuộc phase sau thì ghi lại để tranh luận ở phase đó, không tự chốt.
- Trả lời owner bằng tiếng Việt.

## 2. Định tuyến — việc gì mở guide nào

| Việc | Mở |
| --- | --- |
| Bất kỳ tính năng nào trước khi báo "xong" (camera, phản hồi, SFX, animation, layout, test) | `vendor/game-detail-bar/GUIDE.md` + `genres/3d-scenes.md`; thêm `sim-economy.md` (vườn, shop), `multiplayer-realtime.md` (P06/P07) |
| Viết prompt vẽ, cắt sheet, khung UI co giãn 9-slice, tìm/xử lý SFX, nhạc loop | `vendor/game-asset-pipeline/GUIDE.md` (+ `ui-frames.md`, `art-prompts.md`, `sfx-guide.md`, `music-guide.md`) |
| Kế hoạch asset, QA ảnh AI (trong suốt giả, lệch style), ghi provenance/licence | `vendor/gd-create-game-assets/GUIDE.md` |
| Art direction, style guide, danh sách asset, pixel art craft, audit palette | `vendor/gdd-art-direction/GUIDE.md` (+ `references/pixel-art-craft.md`, `pixel-art-direction.md`) |
| Khoá style, so ảnh với tham chiếu, giữ style ở chất lượng thấp | `references/extracted/r2g-style-direction.md`, `r2g-validation.md`, `r2g-threejs.md` |
| Thiết kế/làm lại/review màn HUD, menu, kho đồ, shop, kết quả, login | `vendor/game-ux-ui-design/GUIDE.md` (vòng anchor; anchor = màn tương ứng của Octopath do owner tự chụp) + `references/game-ui-tells.md`; luồng HUD/scale/safe area: `vendor/gd-game-ui-ux/GUIDE.md` |
| UI trông "AI slop", lệch, tạm bợ | `vendor/game-ux-ui-design/references/game-ui-tells.md` + `references/extracted/anti-slop.md` |
| Scene, renderer, vòng lặp, resize Three.js | `vendor/gd-threejs-scene-setup/GUIDE.md` |
| Ánh sáng, vật liệu, bóng, tone mapping, EffectComposer | `vendor/gd-threejs-materials-lighting/GUIDE.md` |
| Hậu kỳ HD-2D (tilt-shift, bloom, grade), shader, viền, dissolve | `vendor/gd-shader-programming/GUIDE.md` + `vendor/gd-game-visuals/GUIDE.md` |
| Model GLB/animation mixer (nếu có) | `vendor/gd-threejs-gltf-loading/GUIDE.md` |
| Camera theo người chơi, deadzone, look-ahead, giới hạn map | `vendor/gd-camera-systems/GUIDE.md` |
| Đòn đánh, trúng đòn, rung màn hình, hit-stop, tween — trận đấu "có lực" | `vendor/gd-game-feel/GUIDE.md` |
| Chỉ số, công thức damage, đường EXP, trang bị/độ hiếm, quest | `vendor/gd-rpg/GUIDE.md` + `references/extracted/genre-rpg.md`, `genre-mmo.md` |
| Đường cong cấp, kinh tế vàng/Tinh Thạch, drop, mô phỏng số (P15, P19, P08, vườn) | `vendor/balance-economy/GUIDE.md` (script chạy được trong `scripts/`) |
| Nhịp chơi một phiên/map/chuỗi tầng, đường cong hứng thú | `vendor/fun-curve/GUIDE.md` |
| Review thiết kế, phân tích playtest, dark pattern | `vendor/design-review/GUIDE.md` |
| Bố cục map, gating cổng/cấp, soft-lock, nhịp khám phá | `vendor/gd-level-design/GUIDE.md` |
| Hội thoại NPC nhánh, điều kiện, biến, ID dịch | `vendor/gd-dialogue-systems/GUIDE.md` |
| AI quái tuần tra/đuổi, AI boss | `vendor/gd-game-ai/GUIDE.md` |
| Mix âm thanh, bus, ducking, nhạc theo trận | `vendor/gd-audio-design/GUIDE.md` |
| Playtest bản web bằng input thật + ảnh chụp (Playwright) | `vendor/gd-web-game-playtest/GUIDE.md` |

## 3. Trước khi báo xong

1. Chạy check của `AGENTS.md` (server + `apps/client` `npm run check`, e2e nếu đụng UI).
2. Đi qua checklist cuối `vendor/game-detail-bar/GUIDE.md` cho phần đã đổi.
3. Nhìn render thật (ảnh chụp ở kích thước iPhone ngang và desktop) cạnh style bible / anchor.
4. Báo trung thực: check nào đã chạy, cái gì còn là placeholder, 3 lý do người chơi có thể
   chê, chỗ nào automation thay cho người chơi.
